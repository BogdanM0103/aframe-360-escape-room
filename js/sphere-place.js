/*
 * Placement helpers for putting things "on" the 360 panorama.
 *
 *  sphere-place   : positions an entity at a yaw/pitch/distance from the camera and turns it to face the camera.
 *  sphere-outline : draws a closed outline (thin tubes) through yaw/pitch corners, e.g. around a door.
 *  debug-readout  : with ?debug=1, shows a crosshair and the current look direction (press P to log a spot).
 */
(function () {
  var CAMERA_HEIGHT = 1.6;
  var DEG = Math.PI / 180;

  /** Converts a look direction (degrees) and a distance to a world position around the camera. */
  function toPosition(yaw, pitch, distance, out) {
    out = out || new THREE.Vector3();
    var y = yaw * DEG;
    var p = pitch * DEG;
    return out.set(
      -Math.sin(y) * Math.cos(p) * distance,
      Math.sin(p) * distance + CAMERA_HEIGHT,
      -Math.cos(y) * Math.cos(p) * distance
    );
  }

  /** Looks up "intro" or "clues.2" inside window.ROOM_CONFIG. */
  function getSpot(path) {
    return path.split('.').reduce(function (obj, key) {
      return obj == null ? undefined : obj[key];
    }, window.ROOM_CONFIG);
  }

  window.SpherePlace = { toPosition: toPosition, getSpot: getSpot, CAMERA_HEIGHT: CAMERA_HEIGHT };

  AFRAME.registerComponent('sphere-place', {
    schema: {
      spot: { type: 'string', default: '' }, // key in ROOM_CONFIG; overrides the values below
      yaw: { default: 0 },
      pitch: { default: 0 },
      distance: { default: 5 },
      roll: { default: 0 }
    },

    update: function () {
      var d = this.data;
      var s = d.spot ? getSpot(d.spot) : null;
      if (d.spot && !s) {
        console.warn('[sphere-place] unknown spot "' + d.spot + '" in ROOM_CONFIG');
      }
      var yaw = s && s.yaw !== undefined ? s.yaw : d.yaw;
      var pitch = s && s.pitch !== undefined ? s.pitch : d.pitch;
      var distance = s && s.distance !== undefined ? s.distance : d.distance;
      var roll = s && s.roll !== undefined ? s.roll : d.roll;

      var o = this.el.object3D;
      toPosition(yaw, pitch, distance, o.position);
      // Yaw first, then pitch, so the front (+Z) of the entity points back at the camera.
      o.rotation.order = 'YXZ';
      o.rotation.set(pitch * DEG, yaw * DEG, roll * DEG);
    }
  });

  AFRAME.registerComponent('sphere-outline', {
    schema: {
      spot: { type: 'string', default: 'doorOutline' },
      distanceSpot: { type: 'string', default: 'doorOutlineDistance' },
      color: { type: 'color', default: '#ff4444' },
      opacity: { default: 0.9 },
      radius: { default: 0.025 }
    },

    init: function () {
      this.material = new THREE.MeshBasicMaterial({ transparent: true });
      this.group = new THREE.Group();
      this.el.setObject3D('outline', this.group);
    },

    update: function (old) {
      var d = this.data;
      this.material.color.set(d.color);
      this.material.opacity = d.opacity;
      // Only rebuild the geometry when the shape changes, not on every opacity/color animation frame.
      if (old.spot === d.spot && old.distanceSpot === d.distanceSpot && old.radius === d.radius) {
        return;
      }
      this.rebuild();
    },

    rebuild: function () {
      var d = this.data;
      var corners = getSpot(d.spot) || [];
      var distance = getSpot(d.distanceSpot) || 5;
      var group = this.group;
      while (group.children.length) {
        group.children[0].geometry.dispose();
        group.remove(group.children[0]);
      }
      var pts = corners.map(function (c) { return toPosition(c.yaw, c.pitch, distance); });
      var up = new THREE.Vector3(0, 1, 0);
      for (var i = 0; i < pts.length; i++) {
        var a = pts[i];
        var b = pts[(i + 1) % pts.length];
        var dir = new THREE.Vector3().subVectors(b, a);
        var len = dir.length();
        var mesh = new THREE.Mesh(new THREE.CylinderGeometry(d.radius, d.radius, len + d.radius * 2, 8), this.material);
        mesh.position.copy(a).addScaledVector(dir, 0.5);
        mesh.quaternion.setFromUnitVectors(up, dir.normalize());
        group.add(mesh);
      }
    },

    remove: function () {
      this.el.removeObject3D('outline');
      this.material.dispose();
    }
  });

  AFRAME.registerComponent('debug-readout', {
    init: function () {
      var box = document.createElement('div');
      box.style.cssText =
        'position:fixed;top:8px;left:8px;z-index:10;padding:8px 10px;background:rgba(0,0,0,.7);' +
        'color:#0f0;font:13px/1.4 monospace;border-radius:4px;pointer-events:none;white-space:pre';
      var cross = document.createElement('div');
      cross.textContent = '+';
      cross.style.cssText =
        'position:fixed;top:50%;left:50%;transform:translate(-50%,-50%);z-index:10;' +
        'color:#0f0;font:32px monospace;pointer-events:none;text-shadow:0 0 3px #000';
      document.body.appendChild(box);
      document.body.appendChild(cross);
      this.box = box;
      this.onKey = this.onKey.bind(this);
      window.addEventListener('keydown', this.onKey);
    },

    getLook: function () {
      var cam = this.el.sceneEl.camera;
      if (!cam) { return null; }
      var e = new THREE.Euler().setFromQuaternion(cam.getWorldQuaternion(new THREE.Quaternion()), 'YXZ');
      var yaw = e.y / DEG;
      yaw = ((yaw + 180) % 360 + 360) % 360 - 180;
      var pitch = e.x / DEG;
      var r = window.ROOM_CONFIG.skyRotationY || 0;
      var u = (((r + 270 - yaw) / 360) % 1 + 1) % 1;
      var v = (90 - pitch) / 180;
      return { yaw: yaw, pitch: pitch, u: u, v: v };
    },

    tick: function () {
      var l = this.getLook();
      if (!l) { return; }
      this.box.textContent =
        'DEBUG (press P to log spot)\n' +
        'yaw   ' + l.yaw.toFixed(1) + '\n' +
        'pitch ' + l.pitch.toFixed(1) + '\n' +
        'image u ' + l.u.toFixed(3) + '  v ' + l.v.toFixed(3);
    },

    onKey: function (e) {
      if (e.key !== 'p' && e.key !== 'P') { return; }
      var l = this.getLook();
      var snippet = '{ yaw: ' + l.yaw.toFixed(1) + ', pitch: ' + l.pitch.toFixed(1) + ', distance: 5 }';
      console.log('[debug] spot:', snippet);
      if (navigator.clipboard) { navigator.clipboard.writeText(snippet).catch(function () {}); }
    },

    remove: function () {
      window.removeEventListener('keydown', this.onKey);
    }
  });
})();
