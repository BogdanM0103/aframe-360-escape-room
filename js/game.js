/*
 * Game logic for "Locked in Room 401".
 *
 *  clue             : a sticky note with one digit of the code; click it to collect it.
 *  padlock-hotspot  : the padlock on the exit door; click it to open the keypad.
 *  game-manager     : (on <a-scene>) applies the config, tracks found clues, runs the win sequence.
 */
(function () {
  var CFG = window.ROOM_CONFIG;

  function setClickable(el, on) {
    if (on) { el.classList.add('clickable'); } else { el.classList.remove('clickable'); }
    var rc = el.sceneEl.components.raycaster;
    if (rc) { rc.refreshObjects(); }
  }

  AFRAME.registerComponent('clue', {
    schema: { index: { type: 'int', default: 0 } },

    init: function () {
      var el = this.el;
      var c = CFG.clues[this.data.index];
      this.found = false;

      el.setAttribute('sphere-place', 'spot', 'clues.' + this.data.index);

      // Sticky note: transparent PNG, with the digit and its order written on it.
      this.note = document.createElement('a-entity');
      var img = document.createElement('a-image');
      img.setAttribute('material', 'transparent: true; alphaTest: 0.05; side: double');
      img.setAttribute('src', '#img-note');
      img.setAttribute('width', 0.7);
      img.setAttribute('height', 0.7);
      // The raycaster only tests an entity's own meshes, so the class goes on the image, not the wrapper.
      // Events from the image bubble up to this entity.
      img.classList.add('clickable');
      this.note.appendChild(img);

      var label = document.createElement('a-text');
      label.setAttribute('value', c.label);
      label.setAttribute('align', 'center');
      label.setAttribute('width', 2.2);
      label.setAttribute('color', '#6b5200');
      label.setAttribute('position', '0 0.24 0.01');
      this.note.appendChild(label);

      var digit = document.createElement('a-text');
      digit.setAttribute('value', c.digit);
      digit.setAttribute('align', 'center');
      digit.setAttribute('width', 9);
      digit.setAttribute('color', '#1d2a6b');
      digit.setAttribute('font', 'exo2bold');
      digit.setAttribute('position', '0 -0.02 0.01');
      this.note.appendChild(digit);

      this.check = document.createElement('a-text');
      this.check.setAttribute('value', '');
      this.check.setAttribute('align', 'center');
      this.check.setAttribute('width', 1.6);
      this.check.setAttribute('color', '#1f8a3c');
      this.check.setAttribute('position', '-0.04 -0.22 0.01');
      this.note.appendChild(this.check);

      el.appendChild(this.note);

      var note = this.note;
      el.addEventListener('mouseenter', function () { note.object3D.scale.set(1.08, 1.08, 1.08); });
      el.addEventListener('mouseleave', function () { note.object3D.scale.set(1, 1, 1); });
      el.addEventListener('click', this.collect.bind(this));
    },

    collect: function () {
      if (this.found) { return; }
      this.found = true;
      this.check.setAttribute('value', 'FOUND');
      window.playAnim(this.note, 'collect', {
        property: 'scale', from: '1 1 1', to: '1.35 1.35 1.35', dur: 180, dir: 'alternate', loop: 2, easing: 'easeOutQuad'
      });
      var c = CFG.clues[this.data.index];
      this.el.sceneEl.emit('clue-found', { index: this.data.index, digit: c.digit });
    }
  });

  // Clickable parts are the children marked .clickable (padlock image + dark circle behind it).
  AFRAME.registerComponent('padlock-hotspot', {
    init: function () {
      var el = this.el;
      var self = this;
      this.enabled = true;
      this.icon = el.querySelector('.padlock-icon');
      var icon = this.icon;
      el.addEventListener('mouseenter', function () { if (self.enabled) { icon.object3D.scale.set(1.12, 1.12, 1.12); } });
      el.addEventListener('mouseleave', function () { icon.object3D.scale.set(1, 1, 1); });
      el.addEventListener('click', function () {
        if (!self.enabled) { return; }
        document.querySelector('#keypad').emit('keypad-open');
      });
    },

    disable: function () {
      this.enabled = false;
      this.icon.object3D.scale.set(1, 1, 1);
      this.el.querySelectorAll('.clickable').forEach(function (c) { setClickable(c, false); });
    }
  });

  AFRAME.registerComponent('game-manager', {
    init: function () {
      // Wait until every child entity (keypad, HUD, ...) has initialised its components.
      if (this.el.hasLoaded) { this.start(); } else { this.el.addEventListener('loaded', this.start.bind(this)); }
    },

    start: function () {
      var scene = this.el;
      this.found = CFG.clues.map(function () { return null; });
      this.startTime = performance.now();
      this.won = false;

      // Apply config values that are not handled by sphere-place.
      document.querySelector('#sky').setAttribute('rotation', { x: 0, y: CFG.skyRotationY, z: 0 });
      document.querySelector('#keypad').setAttribute('keypad', 'code', CFG.code);

      if (/[?&]debug=1\b/.test(location.search)) {
        scene.setAttribute('debug-readout', '');
      }

      this.hudText = document.querySelector('#hud-text');
      this.updateHud();

      scene.addEventListener('clue-found', this.onClueFound.bind(this));
      document.querySelector('#keypad').addEventListener('keypad-correct', this.win.bind(this));
      document.querySelector('#btn-replay').addEventListener('click', function () { location.reload(); });
    },

    onClueFound: function (e) {
      this.found[e.detail.index] = e.detail.digit;
      this.updateHud();
    },

    updateHud: function () {
      if (this.won) { return; }
      var count = this.found.filter(function (d) { return d !== null; }).length;
      var slots = this.found.map(function (d, i) { return (i + 1) + ':' + (d === null ? '?' : d); }).join('   ');
      var msg = count === this.found.length
        ? 'All notes found! Unlock the padlock on the door.'
        : 'Sticky notes found: ' + count + '/' + this.found.length;
      this.hudText.setAttribute('value', slots + '\n' + msg);
    },

    win: function (e) {
      if (this.won) { return; }
      this.won = true;
      var secs = Math.round((performance.now() - this.startTime) / 1000);
      var time = Math.floor(secs / 60) + ':' + ('0' + (secs % 60)).slice(-2);
      var attempts = e.detail.attempts;

      // Door: padlock opens, outline and label turn green.
      var hotspot = document.querySelector('#padlock');
      hotspot.components['padlock-hotspot'].disable();
      hotspot.querySelector('.padlock-icon').setAttribute('src', '#img-padlock-open');
      hotspot.querySelector('a-ring').setAttribute('color', '#3cdc78');
      var outline = document.querySelector('#door-outline');
      outline.setAttribute('sphere-outline', 'color', '#3cdc78');
      document.querySelector('#exit-label-bg').setAttribute('color', '#1f8a3c');
      document.querySelector('#exit-label-text').setAttribute('value', 'OPEN');

      document.querySelector('#keypad').emit('keypad-close');
      this.hudText.setAttribute('value', 'ESCAPED in ' + time);

      // Success panel.
      var success = document.querySelector('#success');
      document.querySelector('#success-details').setAttribute('value',
        'You escaped Room 401 in ' + time + '\n' +
        'Code entered in ' + attempts + (attempts === 1 ? ' attempt' : ' attempts'));
      success.object3D.visible = true;
      success.object3D.scale.set(0.01, 0.01, 0.01);
      window.playAnim(success, 'pop', { property: 'scale', to: '1 1 1', dur: 500, easing: 'easeOutElastic' });
      setClickable(document.querySelector('#btn-replay'), true);
      this.confetti(success);
    },

    confetti: function (parent) {
      var colors = ['#ff4d4d', '#ffd23f', '#3cdc78', '#4da6ff', '#c77dff', '#ff9f1c'];
      for (var i = 0; i < 70; i++) {
        var p = document.createElement('a-plane');
        var x = (Math.random() - 0.5) * 2.6;
        var y = 1.0 + Math.random() * 0.8;
        var z = 0.1 + Math.random() * 0.4;
        var dur = 2200 + Math.random() * 2000;
        p.setAttribute('width', 0.05);
        p.setAttribute('height', 0.09);
        p.setAttribute('material', 'shader: flat; side: double; color: ' + colors[i % colors.length]);
        p.setAttribute('position', x + ' ' + y + ' ' + z);
        p.setAttribute('animation__fall', {
          property: 'position', to: (x + (Math.random() - 0.5) * 0.8) + ' -1.6 ' + z,
          dur: dur, delay: Math.random() * 600, easing: 'easeInQuad'
        });
        p.setAttribute('animation__spin', {
          property: 'rotation', to: (Math.random() * 720) + ' ' + (Math.random() * 720) + ' 0',
          dur: dur, delay: 0, easing: 'linear'
        });
        parent.appendChild(p);
        (function (plane, ms) {
          setTimeout(function () { if (plane.parentNode) { plane.parentNode.removeChild(plane); } }, ms);
        })(p, dur + 800);
      }
    }
  });
})();
