/* ============================================================
   game.js — FPS motoru: hareket, atış, yapay zekâ, oyun modları
   ============================================================ */
(function () {
  'use strict';
  const B = window.BS = window.BS || {};
  const T = THREE, V = (x, y, z) => new T.Vector3(x, y, z);
  const $ = id => document.getElementById(id);

  B.state = { n: 'Operatör', lv: 1, xp: 0, best: 0, kills: 0, c: 0, p: 0, q: 0, k: 0, s: 0, b: 0, m: 0, md: 'bomb', team: 0, size: 5 };
  B.options = { sens: 1, fov: 75, sfx: .7, mus: .35, cross: '#ffffff', qual: 0, hz: 0, shadow: false };
  B.admin = B.admin || { active: false, god: false, dmg: 1, spd: 1, wh: false, ab: false, hp: 100, legendary: {} };

  const G = B.game = {
    renderer: null, scene: null, camera: null, sun: null, hemi: null, lamp: null,
    run: false, pause: false, started: false,
    pos: V(0, 0, 32), yaw: 0, pitch: 0, vy: 0,
    hp: 100, maxHp: 100, armor: 100, stamina: 5, ammo: [30, 18], nade: 1,
    slot: 0, aim: false, fire: false, keys: {},
    cd: 0, reloadT: 0, rec: 0, swing: 0, drawT: 0, hurtT: 0, bob: 0,
    foes: [], fx: [], nades: [], tracers: [],
    kills: 0, wave: 0, next: 0, growl: 0, msgT: 0,
    gun: null, skinMat: null, flash: null, wings: [], flip: null,
    last: 0, frames: 0, fps: 0, fpsT: 0, hzCap: 0, lastFrame: 0,
    canvas: null,

    /* ========================================================
       KURULUM
       ======================================================== */
    init(canvas) {
      this.canvas = canvas;
      this.renderer = new T.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false });
      this.renderer.setClearColor(0x070a12, 1);
      this.scene = new T.Scene();
      this.scene.fog = new T.Fog(0x8fa9c0, 42, 100);
      this.camera = new T.PerspectiveCamera(B.options.fov, 1, .05, 260);
      this.camera.rotation.order = 'YXZ';
      this.scene.add(this.camera);
      this.hemi = new T.HemisphereLight(0xcfe4ff, 0x4a3d2c, .85); this.scene.add(this.hemi);
      this.sun = new T.DirectionalLight(0xffdfb0, 1.05);
      this.sun.position.set(24, 42, 18); this.sun.shadow.mapSize.set(1024, 1024);
      Object.assign(this.sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, far: 130 });
      this.scene.add(this.sun);
      this.lamp = new T.SpotLight(0xfff2d0, 0, 30, .55, .6);
      this.camera.add(this.lamp); this.lamp.target.position.set(0, 0, -1); this.camera.add(this.lamp.target);
      this.gun = new T.Group(); this.camera.add(this.gun);
      this.buildGun();
      addEventListener('resize', () => this.resize());
      this.resize();
      this.applyQuality(B.options.qual);
      this.bindInput();
      B.world.build(B.state.m, this.scene);
      this.last = performance.now();
      this.loop(this.last);
      return this;
    },

    resize() {
      if (!this.renderer) return;
      this.renderer.setSize(innerWidth, innerHeight, false);
      this.camera.aspect = innerWidth / innerHeight;
      this.camera.updateProjectionMatrix();
    },

    applyQuality(q) {
      if (!this.renderer) return;
      const d = devicePixelRatio || 1;
      const ratio = q === 0 ? Math.min(d, 1) * .8 : q === 1 ? Math.min(d, 1) : Math.min(d, 2);
      this.renderer.setPixelRatio(ratio);
      this.renderer.shadowMap.enabled = !!B.options.shadow && q > 0;
      this.sun.castShadow = this.renderer.shadowMap.enabled;
      this.resize();
    },
    setHz(v) { this.hzCap = +v || 0; },

    /* ========================================================
       SİLAH MODELİ
       ======================================================== */
    buildGun() {
      const g = this.gun;
      while (g.children.length) { const c = g.children[0]; g.remove(c); c.traverse && c.traverse(o => o.geometry && o.geometry.dispose()); }
      this.wings = []; this.flip = null;
      const st = B.state, slot = this.slot;
      const w = B.weaponOf(slot, slot === 0 ? st.p : slot === 1 ? st.q : st.k);
      const legendary = B.admin.active ? B.admin.legendary['s' + slot] : undefined;
      const sk = B.SKINS[legendary === undefined ? st.s : legendary] || B.SKINS[0];
      const skinTex = this.skinTexture(sk);
      this.skinMat = new T.MeshLambertMaterial({ map: skinTex, emissive: legendary !== undefined ? 0x221108 : 0x000000 });
      const dark = new T.MeshLambertMaterial({ color: 0x17191d });
      const steel = new T.MeshLambertMaterial({ color: 0xc9d2dd });
      const hero = B.HEROES[st.c] || B.HEROES[0];
      const hand = new T.MeshLambertMaterial({ color: hero[3] });
      const glove = new T.MeshLambertMaterial({ color: hero[4] });
      const add = (geo, mat, x, y, z, rx, ry, rz) => {
        const m = new T.Mesh(geo, mat); m.position.set(x, y, z);
        if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
        g.add(m); return m;
      };
      const kind = slot === 2 ? 'knife' : w[15], L = w[9] || .5, barrel = w[10] || .2;
      if (kind === 'knife') {
        const blade = add(new T.BoxGeometry(.07, .06, .55), this.skinMat, .1, -.08, -.2, 0, 0, 0);
        blade.rotation.x = -.15;
        add(new T.BoxGeometry(.09, .1, .22), dark, .1, -.08, .14);
        add(new T.BoxGeometry(.16, .03, .12), steel, .1, -.08, .02);
        this.flip = [add(new T.BoxGeometry(.07, .06, .55), this.skinMat, .35, -.55, -.2), blade];
        this.flip[0].visible = false;
      } else {
        add(new T.BoxGeometry(L, .14, .48), this.skinMat, 0, 0, -.1);
        add(new T.BoxGeometry(.11, .1, barrel), dark, 0, .015, -.1 - .24 - barrel / 2);
        add(new T.BoxGeometry(.07, .07, .1), steel, 0, .015, -.1 - .24 - barrel);
        add(new T.BoxGeometry(.13, .28, .22), dark, .06, -.2, .05, .22);
        if (kind !== 'pistol') {
          add(new T.BoxGeometry(.16, .3, .26), dark, .02, -.23, -.28, -.1);
          add(new T.BoxGeometry(L * .7, .2, .32), dark, 0, .01, .3);
          add(new T.BoxGeometry(L * .62, .05, .28), this.skinMat, 0, .11, .3);
        }
        if (kind === 'sniper') {
          add(new T.CylinderGeometry(.055, .055, .55, 10), dark, 0, .18, -.12, Math.PI / 2);
          add(new T.CylinderGeometry(.07, .07, .05, 10), steel, 0, .18, -.4, Math.PI / 2);
        } else {
          add(new T.BoxGeometry(.08, .06, .16), dark, 0, .13, -.12);
          add(new T.BoxGeometry(.05, .05, .07), dark, 0, .13, .16);
        }
        /* eller */
        add(new T.BoxGeometry(.19, .22, .3), hand, -.17, -.25, -.1);
        add(new T.BoxGeometry(.2, .18, .28), glove, .19, -.24, .2);
        /* namlu alevi */
        this.flash = add(new T.ConeGeometry(.11, .34, 7), new T.MeshBasicMaterial({ color: 0xffc450 }), 0, .015, -.1 - .3 - barrel, Math.PI / 2);
        this.flash.visible = false;
      }
      /* efsane kanatlar */
      if (legendary !== undefined) {
        const wg = B.SKINS[legendary];
        const mat = new T.MeshBasicMaterial({ color: new T.Color(wg[3]), transparent: true, opacity: .85, side: T.DoubleSide });
        for (let i = 0; i < 5; i++) {
          const feather = add(new T.PlaneGeometry(.1, .42), mat, -.42 - i * .04, .12 + i * .06, .1 + i * .02, 0, 0, .5 + i * .12);
          this.wings.push(feather);
        }
      }
      g.position.set(.24, -.2, -.45);
    },

    skinTexture(sk, big) {
      const c = document.createElement('canvas'); c.width = 128; c.height = 128;
      const x = c.getContext('2d');
      x.fillStyle = sk[2]; x.fillRect(0, 0, 128, 128);
      const p = sk[4];
      if (p === 'stripes') {
        x.fillStyle = sk[3]; for (let i = -128; i < 128; i += 22) { x.save(); x.translate(i, 0); x.rotate(-.5); x.fillRect(0, -80, 9, 280); x.restore(); }
      } else if (p === 'carbon' || p === 'dragon') {
        x.fillStyle = sk[3];
        for (let i = 0; i < 128; i += 12) for (let j = 0; j < 128; j += 12) {
          if (p === 'carbon' ? ((i + j) / 12) % 2 === 0 : (i + j) % 3 === 0) x.fillRect(i, j, 10, 10);
        }
      } else if (p === 'galaxy' || p === 'gold' || p === 'ice') {
        const gr = x.createLinearGradient(0, 0, 128, 128);
        gr.addColorStop(0, sk[3]); gr.addColorStop(.5, sk[2]); gr.addColorStop(1, sk[3]);
        x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
        if (p === 'galaxy') for (let i = 0; i < 90; i++) { x.fillStyle = '#fff9'; x.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 1.5); }
      } else if (p === 'neon') {
        x.strokeStyle = sk[3]; x.lineWidth = 3; for (let j = 0; j < 128; j += 11) { x.beginPath(); x.moveTo(0, j); x.lineTo(128, j); x.stroke(); }
      }
      for (let i = 0; i < 350; i++) { x.fillStyle = Math.random() < .5 ? '#0002' : '#fff1'; x.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); }
      const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
    },

    /* ========================================================
       DÜŞMAN / BOT
       ======================================================== */
    createFoe(o) {
      const hero = B.HEROES[o.c || 0] || B.HEROES[0];
      const grp = new T.Group();
      const bodyMat = new T.MeshLambertMaterial({ color: o.team === 1 ? 0xc2682a : o.team === 0 ? 0x2a5fd0 : hero[3] });
      const skinMat = new T.MeshLambertMaterial({ color: 0xb98562 });
      const dark = new T.MeshLambertMaterial({ color: 0x14171f });
      const mk = (w, h, d, m, x, y, z) => {
        const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), m); mesh.position.set(x, y, z); grp.add(mesh); return mesh;
      };
      const parts = [
        mk(.72, .86, .42, bodyMat, 0, 1.2, 0),
        mk(.4, .4, .4, skinMat, 0, 1.82, 0),
        mk(.26, .82, .3, dark, -.22, .42, 0),
        mk(.26, .82, .3, dark, .22, .42, 0),
        mk(.2, .7, .2, bodyMat, -.46, 1.25, 0),
        mk(.2, .7, .2, bodyMat, .46, 1.25, 0),
        mk(.1, .1, .72, dark, .32, 1.35, .42)
      ];
      parts[1].userData.head = true;
      parts.forEach(p => p.userData.foe = true);
      grp.position.set(o.x || 0, o.y || 0, o.z || 0);
      this.scene.add(grp);
      const f = {
        o: grp, m: bodyMat, parts, hp: o.hp || 100, maxHp: o.hp || 100, boss: !!o.boss,
        cd: .6 + Math.random(), side: Math.random() < .5 ? -1 : 1, net: o.net,
        team: o.team, bot: !!o.bot, alive: true, visible: true,
        path: [], pt: 0, guard: Math.random() < .5 ? 'A' : 'B', see: 0, name: o.n || 'Bot',
        to: V(o.x || 0, o.y || 0, o.z || 0), ry: 0, duck: false, use: false
      };
      parts.forEach(p => p.userData.f = f);
      this.foes.push(f);
      return f;
    },
    removeFoe(f) {
      const i = this.foes.indexOf(f); if (i >= 0) this.foes.splice(i, 1);
      f.o.traverse(o => o.geometry && o.geometry.dispose());
      this.scene.remove(f.o);
    },
    clearFoes() { while (this.foes.length) this.removeFoe(this.foes[0]); },

    live(f, alive) {
      f.alive = alive; f.o.visible = alive;
      const i = this.foes.indexOf(f), want = alive && f.team !== B.state.team;
      if (want && i < 0) this.foes.push(f);
      if (!want && i >= 0) this.foes.splice(i, 1);
    },

    /* ========================================================
       GİRİŞ / ÇIKIŞ
       ======================================================== */
    stop() {
      if (B.bomb) B.bomb.stop();
      if (B.net) B.net.stop();
      this.run = false; this.pause = false;
      this.fire = false; this.aim = false;
      this.keys = {};
      this.clearFoes();
      this.clearFX();
    },

    start(mode, mapIndex) {
      this.stop();
      const st = B.state;
      st.md = mode || st.md;
      if (mapIndex !== undefined) st.m = mapIndex;
      B.world.build(st.m, this.scene);
      this.run = true; this.pause = false;
      this.hp = this.maxHp = Math.min(5000, B.admin.active ? B.admin.hp : (B.HEROES[st.c] || B.HEROES[0])[1]);
      this.armor = 100; this.stamina = 5; this.nade = 1;
      this.ammo = [B.PRIMARY[st.p][3], B.SECONDARY[st.q][3]];
      this.slot = st.md === 'knife' ? 2 : st.md === 'sniper' ? 0 : 0;
      if (st.md === 'sniper') st.p = st.p < 4 ? 4 : st.p;
      this.yaw = 0; this.pitch = 0; this.vy = 0; this.cd = 0; this.reloadT = 0;
      this.kills = 0; this.wave = 0; this.next = 1.5; this.growl = 0;
      this.killFeed = [];
      this.buildGun();
      const sp = B.world.spawns[st.team ? 't' : 'ct'] || [0, 30];
      this.pos.set(sp[0], 0, sp[1]);
      if (st.md === 'bomb' || st.md === 'team') {
        if (B.bomb) B.bomb.start();
        else this.placeSafe();
      } else {
        this.spawnWave();
      }
      document.body.classList.add('playing');
      document.body.classList.remove('paused');
      $('pause').classList.remove('show');
      B.ui.closeModals();
      B.audio.resume();
      B.audio.music.resumeIfWanted();
      this.requestLock();
      this.say(st.md === 'bomb' ? 'RAUND BAŞLADI' : 'GÖREVE BAŞLA', 1.6);
      return this;
    },

    placeSafe() {
      for (let i = 0; i < 60; i++) {
        const a = Math.random() * 6.283, r = 10 + Math.random() * 22;
        const x = Math.cos(a) * r, z = Math.sin(a) * r;
        if (!B.world.hits(x, 0, z, .7)) { this.pos.set(x, 0, z); this.yaw = Math.atan2(x, z); return; }
      }
      this.pos.set(0, 0, 30);
    },

    end(reason) {
      if (!this.run) return;
      if (B.bomb) B.bomb.stop();
      if (B.net) B.net.stop();
      this.run = false; this.pause = false;
      this.clearFoes();
      this.clearFX();
      document.body.classList.remove('playing', 'paused');
      if (document.pointerLockElement) document.exitPointerLock();
      const st = B.state;
      st.best = Math.max(st.best, this.wave);
      st.kills += this.kills;
      if (reason) B.ui.toast(reason);
      B.ui.showMenu();
      B.audio.music.resumeIfWanted();
    },

    setPause(v) {
      if (!this.run) return;
      this.pause = v;
      this.keys = {}; this.fire = false; this.aim = false;
      document.body.classList.toggle('paused', v);
      $('pause').classList.toggle('show', v);
      if (v) { if (document.pointerLockElement) document.exitPointerLock(); }
      else this.requestLock();
    },
    requestLock() {
      const el = this.canvas;
      if (!el || !el.requestPointerLock || B.ui.isTouch) return;
      try {
        const p = el.requestPointerLock();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (e) { /* sandbox / izin verilmeyen bağlamlarda sessizce devam */ }
    },

    /* ========================================================
       GİRİŞ OLAYLARI
       ======================================================== */
    bindInput() {
      const G = this;
      addEventListener('keydown', e => {
        if (B.ui && B.ui.typing()) return;
        if (e.code === 'F8') { e.preventDefault(); B.admin.toggle(); return; }
        if (!G.run) return;
        if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab'].includes(e.code)) e.preventDefault();
        G.keys[e.code] = true;
        if (e.repeat) return;
        if (e.code === 'KeyP' || e.code === 'Escape') { G.setPause(!G.pause); return; }
        if (G.pause) { if (e.code === 'KeyM') G.end(); return; }
        if (e.code === 'KeyR') G.reload();
        else if (e.code === 'KeyG') G.throwNade();
        else if (/^Digit[1-3]$/.test(e.code)) G.equip(+e.code[5] - 1);
        else if (B.admin.active && e.code === 'KeyV') { B.admin.wh = !B.admin.wh; B.admin.sync(); G.say('Duvar görüşü: ' + (B.admin.wh ? 'açık' : 'kapalı'), 1); }
        else if (B.admin.active && e.code === 'KeyB') { B.admin.ab = !B.admin.ab; B.admin.sync(); G.say('Otomatik nişan: ' + (B.admin.ab ? 'açık' : 'kapalı'), 1); }
      });
      addEventListener('keyup', e => { G.keys[e.code] = false; });
      addEventListener('wheel', e => { if (G.run && !G.pause) G.equip((G.slot + (e.deltaY > 0 ? 1 : 2)) % 3); }, { passive: true });
      addEventListener('blur', () => { if (G.run && !G.pause) G.setPause(true); });
      document.addEventListener('pointerlockchange', () => {
        if (!document.pointerLockElement && G.run && !G.pause && !B.ui.isTouch) G.setPause(true);
      });
      this.canvas.addEventListener('mousedown', e => {
        if (!G.run) return;
        if (G.pause) { G.setPause(false); return; }
        if (!document.pointerLockElement && !B.ui.isTouch) G.requestLock();
        if (e.button === 2) G.aim = true; else G.fire = true;
      });
      addEventListener('mouseup', e => { if (e.button === 2) G.aim = false; else G.fire = false; });
      addEventListener('contextmenu', e => { if (G.run) e.preventDefault(); });
      addEventListener('mousemove', e => {
        if (!G.run || G.pause || B.ui.isTouch) return;
        const k = .0022 * B.options.sens * this.camera.fov / B.options.fov;
        G.yaw -= e.movementX * k;
        G.pitch = Math.max(-1.5, Math.min(1.5, G.pitch - e.movementY * k));
      });
      if (B.ui && B.ui.isTouch) B.ui.setupTouch();
    },

    equip(slot) {
      if (!this.run || this.slot === slot) return;
      this.slot = slot; this.buildGun();
      this.drawT = 1; this.cd = Math.max(this.cd, .25); this.aim = false;
      B.audio.play('ui');
    },

    /* ========================================================
       ATEŞ / DOLDURMA / BOMBA
       ======================================================== */
    currentWeapon() { return B.weaponOf(this.slot, this.slot === 0 ? B.state.p : this.slot === 1 ? B.state.q : B.state.k); },

    shoot() {
      if (this.cd > 0 || this.reloadT > 0) return;
      const slot = this.slot, w = this.currentWeapon();
      if (slot < 2 && this.ammo[slot] <= 0) { this.reload(); return; }
      this.cd = slot === 2 ? .38 : w[2];
      this.scene.updateMatrixWorld(true);
      if (B.admin.active && B.admin.ab) this.aimbot();
      this.scene.updateMatrixWorld(true);
      const knife = slot === 2;
      this.rec = knife ? 0 : (w[15] === 'sniper' ? 1 : .45);
      if (knife) { this.swing = 1; B.audio.play('knife'); }
      else {
        this.ammo[slot]--;
        B.audio.playWeapon(w[15]);
        if (this.flash) this.flash.visible = true;
      }
      const origin = this.camera.getWorldPosition(V(0, 0, 0));
      const dir = this.camera.getWorldDirection(V(0, 0, 0)).normalize();
      const targets = B.world.walls.concat(this.foes.filter(f => f.alive !== false).reduce((a, f) => a.concat(f.parts), []));
      const ray = new T.Raycaster(origin, dir, 0, 120);
      const hits = ray.intersectObjects(targets, false);
      if (hits.length) {
        const h = hits[0];
        const f = h.object.userData.f;
        if (f) {
          const head = !!h.object.userData.head;
          let dmg = w[1] * (head ? 2.5 : 1);
          if (w[15] === 'shotgun') dmg = w[1] * 9;
          this.hit(f, dmg);
          this.particles(h.point, head ? 0xff3b4e : 0xff5a3c, 7, 3.5);
          this.hitmarker(head);
        } else this.particles(h.point, 0xffc478, 4, 2.5);
      }
      /* mermi izi (network için) */
      const end = hits.length ? hits[0].point : origin.clone().addScaledVector(dir, 90);
      this.tracer(origin.clone().addScaledVector(dir, .7), end, 0xffd060);
      if (B.net && B.net.on) B.net.send({ t: 'f', a: origin.toArray(), b: end.toArray() });
    },

    aimbot() {
      let best = null, bd = 1e9;
      for (const f of this.foes) {
        if (f.alive === false || f.net) continue;
        const h = f.parts[1].getWorldPosition(V(0, 0, 0));
        const d = h.distanceTo(this.camera.position);
        if (d < bd && B.world.sees(this.camera.position, h)) { best = h; bd = d; }
      }
      if (!best) return;
      const v = best.sub(this.camera.position);
      this.yaw = Math.atan2(-v.x, -v.z);
      this.pitch = Math.atan2(v.y, Math.hypot(v.x, v.z));
      this.camera.rotation.set(this.pitch, this.yaw, 0);
    },

    hit(f, dmg) {
      if (!this.foes.includes(f)) return;
      if (B.bomb && B.bomb.on) return B.bomb.damage(f, dmg);
      if (B.admin.active) dmg *= B.admin.dmg;
      f.hp -= dmg;
      if (f.hp > 0) return;
      this.removeFoe(f);
      this.kills++;
      B.audio.play('kill');
      this.killFeedPush(this.state.n + '  ☠  ' + (f.name || 'düşman'));
      this.gainXP(f.boss ? 300 : 40);
    },

    reload() {
      const s = this.slot;
      const max = s === 0 ? B.PRIMARY[B.state.p][3] : s === 1 ? B.SECONDARY[B.state.q][3] : 0;
      if (s >= 2 || this.reloadT > 0 || this.ammo[s] >= max) return;
      this.reloadT = (s === 0 ? B.PRIMARY : B.SECONDARY)[s === 0 ? B.state.p : B.state.q][11];
      B.audio.play('reload');
    },

    throwNade() {
      if (B.bomb && B.bomb.on && B.bomb.s && B.bomb.s.p) return; // kurma/çözme sırasında kapalı
      if (this.nade <= 0) return;
      if (!B.admin.active) this.nade--;
      const o = new T.Mesh(new T.SphereGeometry(.15, 8, 6), new T.MeshLambertMaterial({ color: 0x345029 }));
      o.position.copy(this.camera.position);
      this.scene.add(o);
      const v = this.camera.getWorldDirection(V(0, 0, 0)).multiplyScalar(18); v.y += 4.5;
      this.nades.push({ o, v, t: 1.6 });
    },

    explode(p) {
      B.audio.play('explode');
      this.particles(p, 0xff7a1a, 34, 10);
      this.particles(p, 0x555a60, 18, 5);
      for (const f of [...this.foes]) {
        if (f.alive === false) continue;
        const d = f.o.position.distanceTo(p);
        if (d < 9) this.hit(f, 280 * (1 - d / 10));
      }
      if (p.distanceTo(this.camera.position) < 6) this.hurt(55 * (1 - p.distanceTo(this.camera.position) / 7));
    },

    hurt(d) {
      if (!this.run || B.admin.active && B.admin.god) return;
      if (B.bomb && B.bomb.on) return B.bomb.hurt(d);
      this.hp -= d * (B.state.m === 5 ? 2 : 1);
      this.hurtT = 1; B.audio.play('hurt');
      if (this.hp <= 0) {
        if (B.net && B.net.on) { B.net.die(); return; }
        this.end(`Öldün · Dalga ${this.wave} · ${this.kills} leş`);
      }
    },

    gainXP(n) {
      const st = B.state;
      st.xp += n;
      while (st.lv < 999 && st.xp >= st.lv * 80) { st.xp -= st.lv * 80; st.lv++; B.audio.play('level'); this.say('SEVİYE ' + st.lv, 1.4); }
      B.ui.saveState(); B.ui.updateBanner();
    },

    /* ========================================================
       GÖRSEL EFEKTLER
       ======================================================== */
    particles(p, color, count, speed) {
      if (this.fx.length > 160) return;
      for (let i = 0; i < count; i++) {
        const m = new T.Mesh(new T.BoxGeometry(.07, .07, .07), new T.MeshBasicMaterial({ color, transparent: true }));
        m.position.copy(p);
        this.scene.add(m);
        this.fx.push({ o: m, v: V((Math.random() - .5) * speed, Math.random() * speed, (Math.random() - .5) * speed), t: .35 + Math.random() * .35 });
      }
    },
    tracer(a, b, color) {
      if (this.tracers.length > 24) return;
      const geo = new T.BufferGeometry().setFromPoints([a, b]);
      const line = new T.Line(geo, new T.LineBasicMaterial({ color, transparent: true, opacity: .85 }));
      this.scene.add(line);
      this.tracers.push({ o: line, t: .09 });
    },
    clearFX() {
      for (const f of this.fx) { this.scene.remove(f.o); f.o.geometry.dispose(); f.o.material.dispose(); }
      for (const t of this.tracers) { this.scene.remove(t.o); t.o.geometry.dispose(); t.o.material.dispose(); }
      for (const n of this.nades) { this.scene.remove(n.o); n.o.geometry.dispose(); }
      this.fx = []; this.tracers = []; this.nades = [];
    },
    hitmarker(head) {
      const el = $('hitmark');
      el.classList.toggle('head', !!head);
      el.animate([{ opacity: 1, scale: 1.6 }, { opacity: 0, scale: .7 }], { duration: 220, easing: 'ease-out' });
    },
    killFeedPush(text) {
      this.killFeed.unshift(text); this.killFeed.length = Math.min(this.killFeed.length, 5);
      $('killFeed').innerHTML = this.killFeed.map(t => `<div>${t}</div>`).join('');
    },
    say(text, sec) {
      $('bannerMsg').textContent = text;
      this.msgT = sec || 2;
    },

    /* ========================================================
       DALGA MODLARI
       ======================================================== */
    spawnWave(boss) {
      const st = B.state, z = st.md === 'zombie';
      const n = st.md === 'sniper' ? 1 : st.md === 'knife' ? 2 : z ? Math.min(4 + this.wave, 16) : Math.min(3 + this.wave, 12);
      for (let i = 0; i < n; i++) this.spawnOne(false, boss && i === 0);
      if (boss && !z) this.spawnOne(true, true);
      if (z) B.audio.play('wave');
    },
    spawnOne(zombie, boss) {
      let x = 0, z = 30;
      for (let i = 0; i < 40; i++) {
        x = (Math.random() - .5) * 70; z = (Math.random() - .5) * 70;
        if (!B.world.hits(x, 0, z, .8) && Math.hypot(x - this.pos.x, z - this.pos.z) > 12) break;
      }
      const hp = boss ? 600 : zombie ? 70 + this.wave * 8 : 100;
      const f = this.createFoe({ x, z, c: boss ? 2 : zombie ? 1 : (Math.random() * B.HEROES.length) | 0, hp, boss, n: boss ? 'BOSS' : zombie ? 'Zombi' : 'Düşman' });
      f.zombie = !!zombie;
      return f;
    },

    /* ========================================================
       HAREKET VE DÜŞMAN YAPAY ZEKÂSI
       ======================================================== */
    step(dt) {
      const K = this.keys, st = B.state;
      const duck = !!(K.KeyC || K.ControlLeft || K.ControlRight);
      const shift = !!(K.ShiftLeft || K.ShiftRight);
      const mx = (K.KeyD || K.ArrowRight ? 1 : 0) - (K.KeyA || K.ArrowLeft ? 1 : 0);
      const mz = (K.KeyS || K.ArrowDown ? 1 : 0) - (K.KeyW || K.ArrowUp ? 1 : 0);
      const spr = shift && this.stamina > 0 && !duck && (mx || mz);
      const knife = this.slot === 2;
      this.stamina = spr ? Math.max(0, this.stamina - (B.admin.active ? 0 : dt))
                         : Math.min(5, this.stamina + (shift ? 0 : dt * .8));
      const hero = B.HEROES[st.c] || B.HEROES[0];
      const speed = hero[2] * (B.admin.active ? B.admin.spd : 1) * (knife ? B.KNIVES[st.k][3] : 1) * (spr ? 1.65 : duck ? .45 : 1) * dt / (Math.hypot(mx, mz) || 1);
      const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
      B.world.move(this.pos, (mx * c + mz * s) * speed, (mz * c - mx * s) * speed, .42);
      let floor = B.world.floorAt(this.pos.x, this.pos.z, .42);
      if (K.Space && this.pos.y <= floor + .02) this.vy = 7.2;
      this.vy -= 20 * dt; this.pos.y += this.vy * dt;
      if (this.pos.y < floor) { this.pos.y = floor; this.vy = 0; }
      const eyeH = duck ? 1.05 : 1.7;
      this.bob = (mx || mz) && this.pos.y <= floor + .01 ? Math.sin(performance.now() * (spr ? .016 : .011)) * .035 : 0;
      this.camera.position.set(this.pos.x, this.pos.y + eyeH + this.bob, this.pos.z);
      this.rec = Math.max(0, this.rec - dt * 7);
      this.swing = Math.max(0, this.swing - dt * 5);
      this.drawT = Math.max(0, this.drawT - dt * 4);
      this.camera.rotation.set(this.pitch + this.rec * .014, this.yaw, 0);
      const w = this.currentWeapon(), ads = this.aim && !knife, scoped = ads && w[12];
      const targetFov = ads ? w[8] : spr ? B.options.fov + 10 : B.options.fov;
      this.camera.fov += (targetFov - this.camera.fov) * Math.min(1, dt * 12);
      this.camera.updateProjectionMatrix();
      const sw = Math.sin(this.swing * Math.PI);
      this.gun.position.set((ads ? 0 : .24) - sw * .3, (ads ? -.13 : -.2) + this.bob * .4 - (this.reloadT > 0 ? .22 : 0) - this.drawT * .15, -.45 + this.rec * .06 - sw * .25);
      this.gun.rotation.set(this.rec * .1 - sw * .5, sw * .8, 0);
      if (this.flip) this.flip.forEach((h, i) => { h.rotation.x = this.drawT * (i ? 9 : -12); h.visible = this.drawT > .01 || i === 1; });
      this.gun.visible = !scoped && !(B.bomb && B.bomb.on && B.bomb.dead);
      if (this.flash) this.flash.visible = this.rec > .78;
      $('scope').style.display = scoped ? 'block' : 'none';
      this.cross.style.color = B.options.cross;
      this.cd -= dt;
      if (this.reloadT > 0 && (this.reloadT -= dt) <= 0) this.ammo[this.slot] = w[3];
      if (this.fire) { this.shoot(); if (!w[7]) this.fire = false; }
      if (!this.run) return;

      const z = st.md === 'zombie';
      if (!B.bomb || !B.bomb.on) {
        if (!this.foes.length && (this.next -= dt) < 0) {
          this.wave++; this.next = 3; this.nade = Math.min(5, this.nade + 1);
          this.hp = Math.min(this.maxHp, this.hp + 40);
          this.spawnWave(this.wave % 5 === 0);
          this.say(z ? `DALGA ${this.wave}` : this.wave % 5 === 0 ? 'BOSS GELİYOR' : `DALGA ${this.wave}`, 1.8);
        }
      }
      if (z && this.foes.length && (this.growl -= dt) < 0) { this.growl = 1 + Math.random() * 3; B.audio.play('growl'); }

      for (const f of [...this.foes]) {
        if (f.net || f.alive === false) continue;
        if (B.bomb && B.bomb.on && f.team === B.state.team) continue; // kendi takım botları bomb.py yönetir
        this.botAI(f, dt, z);
        if (!this.run) return;
      }
      for (const n of [...this.nades]) {
        n.v.y -= 18 * dt;
        const p = n.o.position, ox = p.x, oz = p.z;
        p.addScaledVector(n.v, dt);
        if (B.world.hits(p.x, p.y, p.z, .14)) { p.x = ox; p.z = oz; n.v.x *= -.4; n.v.z *= -.4; }
        if (p.y < .15) { p.y = .15; n.v.y *= -.35; n.v.x *= .7; n.v.z *= .7; }
        if ((n.t -= dt) < 0) {
          this.scene.remove(n.o); n.o.geometry.dispose();
          this.nades.splice(this.nades.indexOf(n), 1);
          this.explode(p.clone());
          if (!this.run) return;
        }
      }
      this.hurtT = Math.max(0, this.hurtT - dt * 2);
      $('damage').style.opacity = Math.max(this.hurtT, this.hp < this.maxHp * .3 ? .45 + Math.sin(performance.now() * .008) * .18 : 0);
      document.body.classList.toggle('lowhp', this.hp < this.maxHp * .3);
      this.msgT -= dt; if (this.msgT < 0) $('bannerMsg').textContent = '';
      this.updateHUD();
    },

    botAI(f, dt, zombie) {
      const p = f.o.position;
      const dx = this.pos.x - p.x, dz = this.pos.z - p.z;
      const d = Math.hypot(dx, dz) || 1;
      f.o.rotation.y = Math.atan2(dx, dz);
      const eye = V(p.x, 1.5, p.z);
      const see = B.world.sees(eye, this.camera.position);
      const speed = ((zombie ? 3.4 : 2.3) + Math.min(this.wave * .12, 2)) * dt;
      let a = 0, b = 0;
      if (d > (zombie ? 1.5 : 9) || !see) { a = dx / d; b = dz / d; }
      else if (!zombie) { a = -dz / d * f.side * .55; b = dx / d * f.side * .55; }
      const ox = p.x, oz = p.z;
      B.world.move(p, a * speed, b * speed, .4);
      if ((a || b) && Math.hypot(p.x - ox, p.z - oz) < speed * .4) {
        B.world.move(p, -b * speed * f.side, a * speed * f.side, .4);
        if (Math.random() < dt) f.side *= -1;
      }
      f.cd -= dt;
      if (zombie) {
        f.o.rotation.z = Math.sin(performance.now() * .008 + f.side) * .07;
        if (d < 1.9 && this.pos.y < 1.5 && f.cd < 0) { f.cd = .9; this.hurt(f.boss ? 28 : 12); }
      } else if (see && d < 34 && f.cd < 0) {
        f.cd = 1.1 + Math.random() * 1.5;
        this.tracer(eye, this.camera.position, 0xffd45a);
        B.audio.play('pistol');
        if (Math.random() < .78 - d * .018) this.hurt((f.boss ? 16 : 7) + Math.min(this.wave, 15) * .4);
      }
    },

    updateHUD() {
      const st = B.state, w = this.currentWeapon();
      $('topLeft').textContent = `${st.n} · ${(B.HEROES[st.c] || B.HEROES[0])[0]} · Sv ${st.lv}`;
      if (!B.bomb || !B.bomb.on) {
        $('topRight').textContent = `${B.MAPS[st.m][0]} | Dalga ${this.wave} | Düşman ${this.foes.length} | Leş ${this.kills}`;
        $('roundBar').textContent = st.md === 'zombie' ? `DALGA ${this.wave}` : 'SERBEST ATIŞ';
      }
      $('hpText').textContent = B.admin.active && B.admin.god ? '∞' : Math.ceil(Math.max(0, this.hp));
      $('armorText').textContent = Math.ceil(this.armor);
      $('hpBar').style.width = Math.max(0, this.hp / this.maxHp * 100) + '%';
      $('arBar').style.width = this.armor + '%';
      $('stBar').style.width = this.stamina * 20 + '%';
      const ammo = this.slot === 2 ? 'YAKIN DÖVÜŞ'
        : (B.admin.active ? '∞' : this.ammo[this.slot]) + ' / ' + w[3];
      $('bottomRight').textContent = w[0] + '  ' + (this.reloadT > 0 ? 'DOLUYOR' : ammo) + '\nBomba ' + (B.admin.active ? '∞' : this.nade);
    },

    /* ========================================================
       ANA DÖNGÜ
       ======================================================== */
    loop(t) {
      requestAnimationFrame(t2 => this.loop(t2));
      const cap = this.hzCap ? 1000 / this.hzCap - 1 : 0;
      if (cap && t - this.lastFrame < cap) return;
      this.lastFrame = t;
      const dt = Math.min(.05, (t - this.last) / 1000 || 0);
      this.last = t;
      this.frames++;
      if (t - this.fpsT > 1000) { this.fps = Math.round(this.frames * 1000 / (t - this.fpsT)); this.frames = 0; this.fpsT = t; const el = $('fpsMenu'); if (el) el.textContent = this.fps + ' FPS'; }

      if (this.run && !this.pause) this.step(dt);
      else if (!this.run) {
        this.camera.rotation.z = 0;
        const a = t * .00012;
        this.camera.position.set(Math.sin(a) * 30, 11, Math.cos(a) * 30);
        this.camera.lookAt(0, 1, 0);
        this.gun.visible = false; this.lamp.intensity = 0;
      }
      /* efektler her durumda ilerler (duraklatılmışsa yavaş) */
      const edt = this.pause ? .004 : dt;
      for (const f of [...this.fx]) {
        f.v.y -= 12 * edt; f.o.position.addScaledVector(f.v, edt);
        if ((f.t -= edt) < 0) { this.scene.remove(f.o); f.o.geometry.dispose(); f.o.material.dispose(); this.fx.splice(this.fx.indexOf(f), 1); }
      }
      for (const tr of [...this.tracers]) if ((tr.t -= edt) < 0) { this.scene.remove(tr.o); tr.o.geometry.dispose(); tr.o.material.dispose(); this.tracers.splice(this.tracers.indexOf(tr), 1); }
      if (this.skinMat && this.skinMat.map && (B.state.s === 6 || (B.admin.active && B.admin.legendary['s' + this.slot] !== undefined))) this.skinMat.map.offset.x += dt * .3;
      this.renderer.render(this.scene, this.camera);
    }
  };

  G.cross = $('cross');
})();
