/*
 * keypad: an interactive 3x4 numeric keypad built from A-Frame primitives.
 *
 * Listens for:  'keypad-open', 'keypad-close' (events on the keypad entity)
 * Emits:        'keypad-correct', 'keypad-wrong' (detail: { attempts })
 */
(function () {
  /** Restarts a named animation on an element (re-setting the same attribute would not replay it). */
  function playAnim(el, name, cfg) {
    el.removeAttribute('animation__' + name);
    el.setAttribute('animation__' + name, cfg);
  }
  window.playAnim = playAnim;

  function refreshRaycaster(sceneEl) {
    var rc = sceneEl.components.raycaster;
    if (rc) { rc.refreshObjects(); }
  }

  var LAYOUT = [
    ['1', '2', '3'],
    ['4', '5', '6'],
    ['7', '8', '9'],
    ['C', '0', 'OK']
  ];

  AFRAME.registerComponent('keypad', {
    schema: {
      code: { type: 'string', default: '0000' },
      hintAfter: { default: 2 } // wrong attempts before a hint is shown
    },

    init: function () {
      this.input = '';
      this.attempts = 0;
      this.locked = false; // ignore input while showing feedback / after success
      this.buttons = [];
      this.build();
      this.el.object3D.visible = false;
      this.el.addEventListener('keypad-open', this.open.bind(this));
      this.el.addEventListener('keypad-close', this.close.bind(this));
    },

    build: function () {
      var el = this.el;

      // Panel: an orange frame behind a dark body.
      el.appendChild(this.make('a-plane', {
        width: 1.28, height: 1.98, position: '0 -0.075 -0.01', color: '#e8a828', shader: 'flat'
      }));
      el.appendChild(this.make('a-plane', {
        width: 1.2, height: 1.9, position: '0 -0.075 0', color: '#1b1f27', shader: 'flat'
      }));
      el.appendChild(this.make('a-text', {
        value: 'ENTER EXIT CODE', align: 'center', width: 2.2, color: '#e8a828', position: '-0.08 0.76 0.01'
      }));

      // Close button.
      var close = this.makeButton('X', 0.5, 0.76, 0.16, 0.14, '#7a2a2a');
      close.addEventListener('click', this.close.bind(this));

      // Display.
      this.display = this.make('a-entity', { position: '0 0.5 0.01' });
      this.display.appendChild(this.make('a-plane', { width: 1.0, height: 0.28, color: '#0b130b', shader: 'flat' }));
      // A thin line under the digits, like an LCD separator (line component = "lines" requirement).
      this.display.appendChild(this.make('a-entity', {
        line: 'start: -0.42 -0.1 0.005; end: 0.42 -0.1 0.005; color: #2f6f2f'
      }));
      this.displayText = this.make('a-text', {
        value: '', align: 'center', width: 5, color: '#5cff7a', position: '0 0.01 0.01'
      });
      this.display.appendChild(this.displayText);
      el.appendChild(this.display);

      // Number grid.
      var self = this;
      LAYOUT.forEach(function (row, r) {
        row.forEach(function (key, c) {
          var color = key === 'OK' ? '#2f7d46' : key === 'C' ? '#7d5a2f' : '#3a4150';
          var btn = self.makeButton(key, -0.35 + c * 0.35, 0.15 - r * 0.28, 0.3, 0.24, color);
          btn.addEventListener('click', function () { self.press(key); });
        });
      });

      this.hintText = this.make('a-text', {
        value: '', align: 'center', width: 1.1, color: '#ffd36b', position: '0 -0.93 0.01', 'wrap-count': 26
      });
      el.appendChild(this.hintText);

      this.render();
    },

    make: function (tag, attrs) {
      var e = document.createElement(tag);
      Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
      return e;
    },

    makeButton: function (label, x, y, w, h, color) {
      var btn = this.make('a-box', {
        width: w, height: h, depth: 0.05, color: color,
        position: x + ' ' + y + ' 0.03'
      });
      btn.appendChild(this.make('a-text', {
        value: label, align: 'center', width: label.length > 1 ? 3 : 4, color: '#ffffff', position: '0 0 0.03'
      }));
      btn.addEventListener('mouseenter', function () { btn.setAttribute('material', 'emissive', '#444'); btn.object3D.scale.set(1.06, 1.06, 1.06); });
      btn.addEventListener('mouseleave', function () { btn.setAttribute('material', 'emissive', '#000'); btn.object3D.scale.set(1, 1, 1); });
      btn.addEventListener('click', function () {
        // Small "pressed" feedback.
        btn.object3D.position.z = 0.005;
        setTimeout(function () { btn.object3D.position.z = 0.03; }, 110);
      });
      this.el.appendChild(btn);
      this.buttons.push(btn);
      return btn;
    },

    render: function () {
      var len = this.data.code.length;
      var shown = [];
      for (var i = 0; i < len; i++) { shown.push(this.input[i] || '_'); }
      this.displayText.setAttribute('value', shown.join(' '));
      this.displayText.setAttribute('color', '#5cff7a');
    },

    press: function (key) {
      if (this.locked) { return; }
      if (key === 'C') {
        this.input = '';
      } else if (key === 'OK') {
        this.check();
        return;
      } else if (this.input.length < this.data.code.length) {
        this.input += key;
      }
      this.render();
    },

    check: function () {
      var self = this;
      if (this.input === this.data.code) {
        this.locked = true;
        this.displayText.setAttribute('value', 'OPEN');
        this.displayText.setAttribute('color', '#5cff7a');
        setTimeout(function () {
          self.el.emit('keypad-correct', { attempts: self.attempts + 1 });
        }, 600);
        return;
      }

      this.attempts++;
      this.locked = true;
      this.displayText.setAttribute('value', 'WRONG');
      this.displayText.setAttribute('color', '#ff4d4d');
      playAnim(this.display, 'shake', {
        property: 'position', from: '-0.04 0.5 0.01', to: '0.04 0.5 0.01',
        dur: 60, dir: 'alternate', loop: 6, easing: 'linear'
      });
      this.el.emit('keypad-wrong', { attempts: this.attempts });

      if (this.attempts >= this.data.hintAfter) {
        this.hintText.setAttribute('value', 'Hint: look UP at the ceiling and DOWN at the table.');
      }

      setTimeout(function () {
        self.display.object3D.position.set(0, 0.5, 0.01);
        self.input = '';
        self.locked = false;
        self.render();
      }, 800);
    },

    setClickable: function (on) {
      this.buttons.forEach(function (b) {
        if (on) { b.classList.add('clickable'); } else { b.classList.remove('clickable'); }
      });
      refreshRaycaster(this.el.sceneEl);
    },

    open: function () {
      if (this.el.object3D.visible) { return; }
      this.el.object3D.visible = true;
      this.el.object3D.scale.set(0.01, 0.01, 0.01);
      playAnim(this.el, 'pop', { property: 'scale', to: '1 1 1', dur: 300, easing: 'easeOutBack' });
      this.setClickable(true);
    },

    close: function () {
      if (!this.el.object3D.visible) { return; }
      var el = this.el;
      this.setClickable(false);
      playAnim(el, 'pop', { property: 'scale', to: '0.01 0.01 0.01', dur: 200, easing: 'easeInQuad' });
      setTimeout(function () { el.object3D.visible = false; }, 220);
    }
  });
})();
