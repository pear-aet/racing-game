// Sunset Ridge Grand Prix — input.
// Keyboard (arrows or WASD, Space to drift, R to restart, Enter to start)
// and mouse (click the start and restart buttons). One object is the whole
// input state the game reads each frame; nothing else touches the keys.

import { KEYS } from './config.js';

export function makeInput() {
  return {
    up: 0, down: 0, left: 0, right: 0, drift: 0,
    keys: new Set(),
    clicked: null,
    attach(windowObj, canvas) {
      const down = (e) => {
        if (KEYS.drift.includes(e.code) || KEYS.up.includes(e.code) || KEYS.down.includes(e.code)) e.preventDefault();
        this.keys.add(e.code);
        this.refresh();
      };
      const up = (e) => { this.keys.delete(e.code); this.refresh(); };
      windowObj.addEventListener('keydown', down);
      windowObj.addEventListener('keyup', up);
      windowObj.addEventListener('blur', () => { this.keys.clear(); this.refresh(); });
      canvas.addEventListener('pointerdown', (e) => {
        const rect = canvas.getBoundingClientRect();
        this.clicked = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      });
      this._detach = () => {
        windowObj.removeEventListener('keydown', down);
        windowObj.removeEventListener('keyup', up);
      };
    },
    refresh() {
      const has = (list) => list.some((c) => this.keys.has(c)) ? 1 : 0;
      this.up = has(KEYS.up);
      this.down = has(KEYS.down);
      this.left = has(KEYS.left);
      this.right = has(KEYS.right);
      this.drift = has(KEYS.drift);
    },
    pressed(codeList) {
      return codeList.some((c) => this.keys.has(c));
    },
    takeClick() {
      const c = this.clicked;
      this.clicked = null;
      return c;
    },
  };
}
