/* ============================================================
   bomb.js — C4 Bomba modu: CT vs T, botlar, kurma/çözme, rauntlar
   ============================================================ */
(function () {
  'use strict';
  const B = window.BS = window.BS || {};
  const T = THREE, G = B.game, $ = id => document.getElementById(id);

  const BM = B.bomb = {
    on: false, dead: false, team: 0, size: 5,
    bots: [], s: null, prog: 0, who: null, bombMesh: null, lastMsg: '',
    get host() { return !B.net.on || B.net.want === 1; },

    start() {
      this.on = true; this.dead = false; this.team = B.state.team | 0;
      this.size = B.state.size || 5;
      this.s = null; this.prog = 0; this.who = null;
      this.clear();
      G.next = 1e12;
      if (this.host) this.newRound();
      else this.respawn();
    },
    stop() {
      if (!this.on) return;
      this.on = false; this.dead = false;
      this.clear();
    },
    clear() {
      this.bots.forEach(f => { this.live(f, false); G.removeFoe(f); });
      this.bots = [];
      if (this.bombMesh) { G.scene.remove(this.bombMesh); this.bombMesh.geometry.dispose(); this.bombMesh = null; }
    },
    live(f, alive) {
      f.alive = alive; f.o.visible = alive;
      const i = G.foes.indexOf(f), want = alive && f.team !== this.team;
      if (want && i < 0) G.foes.push(f);
      if (!want && i >= 0) G.foes.splice(i, 1);
    },
    mkBot(id, team) {
      const f = G.createFoe({ id, team, c: team ? 1 : 3, n: (team ? 'T ' : 'CT ') + id, hp: 100, bot: true });
      f.team = team; f.m.color.set(team ? 0xc2682a : 0x2a5fd0);
      this.live(f, true);
      return f;
    },
    freeAt(team) {
      const sp = B.world.spawns[team ? 't' : 'ct'] || [0, 30];
      for (let i = 0; i < 30; i++) {
        const a = Math.random() * 8 - 4, b = Math.random() * 5 - 2.5;
        if (!B.world.hits(sp[0] + a, 0, sp[1] + b, .6)) return [sp[0] + a, sp[1] + b];
      }
      return sp;
    },
    respawn() {
      this.dead = false;
      const [x, z] = this.freeAt(this.team), hero = B.HEROES[B.state.c] || B.HEROES[0];
      G.pos.set(x, 0, z); G.yaw = this.team ? 0 : Math.PI; G.pitch = 0; G.vy = 0;
      G.hp = G.maxHp = B.admin.active ? B.admin.hp : hero[1];
      G.ammo = [B.PRIMARY[B.state.p][3], B.SECONDARY[B.state.q][3]];
      G.nade = 1; G.reloadT = 0; G.cd = 0;
      B.admin.sync && B.admin.sync();
    },
    newRound() {
      const old = this.s || { ct: 0, t: 0, r: 0 };
      this.clear();
      this.s = {
        ct: old.win ? 0 : old.ct, t: old.win ? 0 : old.t, r: old.r + 1,
        time: 100, bomb: null, over: 0, msg: '', win: false,
        n: this.size, site: Math.random() < .5 ? 'A' : 'B'
      };
      this.respawn();
      const others = Object.values(B.net.others);
      let id = 1;
      for (const team of [0, 1]) {
        let n = this.size - (this.team === team ? 1 : 0) - others.filter(f => f.team === team).length;
        while (n-- > 0) {
          const f = this.mkBot('b' + (id++), team);
          const [x, z] = this.freeAt(team);
          f.o.position.set(x, 0, z);
          Object.assign(f, { hp: 100, cd: 1, see: 0, path: [], pt: 0, guard: Math.random() < .5 ? 'A' : 'B' });
          this.bots.push(f);
        }
      }
      G.say(`RAUND ${this.s.r} · ${this.team ? 'T: bombayı kur (E)' : 'CT: alanları koru, C4\'ü çöz (E)'}`, 3.2);
    },

    /* ---------- yol bulma ---------- */
    path(a, b) {
      const s = B.world.toCell(a.x, a.z), e = B.world.toCell(b[0], b[1]);
      const key = p => p[0] + p[1] * 20, prev = { [key(s)]: -1 }, q = [s];
      let guard = 0;
      while (q.length && guard++ < 600) {
        const p = q.shift();
        if (key(p) === key(e)) break;
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const c = p[0] + dx, r = p[1] + dz;
          if (B.world.blocked(c, r) || key([c, r]) in prev) continue;
          prev[key([c, r])] = key(p); q.push([c, r]);
        }
      }
      const out = [];
      for (let i = key(e); i in prev && prev[i] >= 0; i = prev[i]) out.unshift(B.world.fromCell(i % 20, i / 20 | 0));
      return out;
    },
    eye(p) { return new T.Vector3(p.x, p.y + 1.6, p.z); },
    near(p, q) { return Math.hypot(p.x - q[0], p.z - q[1]); },

    actors() {
      return [
        { id: B.net.id, team: this.team, p: G.pos, alive: !this.dead, use: !!G.keys.KeyE, me: true },
        ...Object.values(B.net.others).map(f => ({ id: f.net, team: f.team | 0, p: f.o.position, alive: f.alive, use: f.use })),
        ...this.bots.filter(f => f.alive).map(f => ({ id: f.net, team: f.team, p: f.o.position, alive: true, use: f.use, bot: f }))
      ];
    },
    damageTo(a, d) {
      if (a.me) G.hurt(d);
      else if (a.bot) { a.bot.hp -= d; if (a.bot.hp <= 0) this.live(a.bot, false); }
      else B.net.send({ t: 'hit', to: a.id, dmg: d });
    },
    botAI(f, all, dt) {
      if (!f.alive) return;
      const s = this.s, p = f.o.position;
      f.use = false; f.cd -= dt;
      let tgt = null, bd = 34;
      for (const a of all) {
        if (!a.alive || a.team === f.team) continue;
        const d = Math.hypot(a.p.x - p.x, a.p.z - p.z);
        if (d < bd && B.world.sees(this.eye(p), this.eye(a.p))) { tgt = a; bd = d; }
      }
      if (tgt) {
        f.see += dt;
        f.o.rotation.y = Math.atan2(tgt.p.x - p.x, tgt.p.z - p.z);
        if (f.see > .35 && f.cd < 0) {
          f.cd = .35 + Math.random() * .4;
          const a = this.eye(p), b = this.eye(tgt.p);
          G.tracer(a, b, 0xffd45a); B.audio.play('rifle');
          if (B.net.on) B.net.send({ t: 'f', a: a.toArray(), b: b.toArray() });
          if (Math.random() < .8 - bd * .015) this.damageTo(tgt, 12 + Math.random() * 12);
        }
        if (bd > 6) return;
      } else f.see = 0;

      const goal = s.bomb || B.world.sites[f.team ? s.site : f.guard] || [0, 0];
      const dGoal = this.near(p, goal);
      if (dGoal < (s.bomb ? 2.4 : 3)) {
        f.use = !tgt && (f.team ? !s.bomb : !!s.bomb);
        return;
      }
      if ((f.pt -= dt) < 0 || !f.path.length) { f.pt = 1; f.path = this.path(p, goal); f.path.push(goal); }
      const w = f.path[0], dx = w[0] - p.x, dz = w[1] - p.z, d = Math.hypot(dx, dz);
      if (d < .6) { f.path.shift(); return; }
      const v = Math.min(d, 4.5 * dt);
      B.world.move(p, dx / d * v, dz / d * v, .36);
      if (!tgt) f.o.rotation.y = Math.atan2(dx, dz);
    },
    finish(w, why) {
      const s = this.s;
      s[w]++; s.over = 5; s.win = s[w] >= 8;
      s.msg = why + (w === 'ct' ? ' CT ' : ' T ') + (s.win ? 'MAÇI KAZANDI!' : 'raundu aldı');
    },
    hostStep(dt) {
      const s = this.s;
      if (s.over > 0) { if ((s.over -= dt) <= 0) this.newRound(); return; }
      const all = this.actors();
      this.bots.forEach(f => this.botAI(f, all, dt));
      const T1 = all.some(a => a.team === 1 && a.alive), C1 = all.some(a => a.team === 0 && a.alive);
      const u = all.find(a => a.alive && a.use && (
        s.bomb ? a.team === 0 && this.near(a.p, s.bomb) < 2.8
               : a.team === 1 && (this.near(a.p, B.world.sites.A) < 5 || this.near(a.p, B.world.sites.B) < 5)
      ));
      if (u) { if (this.who !== u.id) { this.who = u.id; this.prog = 0; } this.prog += dt; }
      else this.prog = 0;
      const need = s.bomb ? 5 : 3;
      s.p = u ? [u.id, this.prog / need] : null;
      if (u && this.prog >= need) {
        this.prog = 0;
        if (s.bomb) { this.finish('ct', 'C4 ÇÖZÜLDÜ!'); return; }
        s.bomb = [u.p.x, u.p.z]; s.time = 35; B.audio.play('plant');
      }
      s.time -= dt;
      if (s.bomb) {
        if (s.time <= 0) { G.explode(new T.Vector3(s.bomb[0], .3, s.bomb[1])); this.finish('t', 'C4 PATLADI!'); }
        else if (!C1) this.finish('t', 'CT kalmadı.');
      } else if (!C1) this.finish('t', 'CT kalmadı.');
      else if (!T1) this.finish('ct', 'T kalmadı.');
      else if (s.time <= 0) this.finish('ct', 'Süre doldu.');
    },

    damage(f, d) {
      if (!this.on || !G.foes.includes(f) || f.team === this.team) return;
      if (B.admin.active) d *= B.admin.dmg;
      if (this.host && f.bot) {
        f.hp -= d;
        if (f.hp <= 0) { this.live(f, false); G.kills++; B.audio.play('kill'); G.killFeedPush(B.state.n + ' ☠ ' + f.name); G.gainXP(40); }
      } else B.net.send({ t: 'hit', to: f.net, dmg: d });
    },
    hurt(d) {
      if (!this.on || this.dead || (B.admin.active && B.admin.god)) return;
      G.hp -= d; G.hurtT = 1; B.audio.play('hurt');
      if (G.hp <= 0) {
        this.dead = true; G.hp = 0; G.say('ÖLDÜN · raund bitince doğacaksın', 4);
        if (B.net.on) B.net.send({ t: 'dead', by: B.net.last });
      }
    },
    die() { this.dead = true; G.hp = 0; },

    netMsg(o) {
      if (!this.on || !B.net.on) return;
      if (o.t === 's') {
        const f = B.net.others[o.id];
        if (f) {
          f.team = o.tm | 0; f.use = !!o.use;
          f.m.color.set(f.team ? 0xc2682a : 0x2a5fd0);
          this.live(f, !o.dead);
        }
      } else if (o.t === 'hit' && B.net.want === 1) {
        const f = this.bots.find(b => b.net === o.to);
        if (f && f.alive) { f.hp -= o.dmg; if (f.hp <= 0) this.live(f, false); }
      } else if (o.t === 'r' && B.net.want === 2 && o.s) {
        const fresh = !this.s || this.s.r !== o.s.r;
        this.s = o.s;
        if (fresh) { this.clear(); this.respawn(); }
        for (const [id, team, x, z, ry, alive] of (o.b || [])) {
          let f = this.bots.find(b => b.net === id);
          if (!f) { f = this.mkBot(id, team); this.bots.push(f); }
          f.o.position.lerp(new T.Vector3(x, 0, z), .6);
          f.o.rotation.y = ry; this.live(f, alive);
        }
      }
    },

    updateHUD() {
      const s = this.s; if (!s) return;
      const n = t => this.actors().filter(a => a.team === t && a.alive).length;
      $('topRight').textContent = `CT ${s.ct} : ${s.t} T`;
      $('roundBar').textContent = `${s.bomb ? 'C4 ' : ''}${Math.max(0, Math.ceil(s.time))} sn\nHayatta ${n(0)} v ${n(1)}\nSen: ${this.team ? 'T' : 'CT'}` +
        (B.net.on && B.net.want === 1 ? '\nOda: ' + B.net.code : '');
      if (this.dead) $('hpText').textContent = 'ÖLDÜN';
    }
  };

  /* ---------- ana döngüye bağlanma ---------- */
  const step0 = G.step;
  G.step = function (dt) {
    if (!BM.on) return step0.call(this, dt);
    if (BM.dead) {
      this.fire = false;
      this.camera.position.set(0, 58, 32); this.camera.lookAt(0, 0, 0);
      this.gun.visible = false;
      if (BM.s) BM.updateHUD();
      return;
    }
    step0.call(this, dt);
    if (!this.run || !BM.s) return;
    BM.updateHUD();
  };
  const hud0 = G.updateHUD;
  G.updateHUD = function () { hud0.call(this); if (BM.on && BM.s) BM.updateHUD(); };

  /* ---------- raunt / bomba görseli / ses ---------- */
  let last = performance.now(), sent = 0, beat = 0;
  setInterval(() => {
    const now = performance.now(), dt = Math.min(.1, (now - last) / 1000); last = now;
    if (!G.run || !BM.on || (G.pause && !B.net.on) || !BM.s) return;
    G.next = 1e12;
    if (BM.host) {
      BM.hostStep(dt);
      if (B.net.on && now - sent > 80) {
        sent = now;
        B.net.send({
          t: 'r', s: BM.s,
          b: BM.bots.map(f => [f.net, f.team, +f.o.position.x.toFixed(1), +f.o.position.z.toFixed(1), +f.o.rotation.y.toFixed(2), f.alive])
        });
      }
    }
    const s = BM.s;
    if (s.bomb && !BM.bombMesh) {
      BM.bombMesh = new T.Mesh(new T.BoxGeometry(.5, .25, .35), new T.MeshBasicMaterial({ color: 0xff2020 }));
      BM.bombMesh.position.set(s.bomb[0], .13, s.bomb[1]);
      G.scene.add(BM.bombMesh); G.say('C4 KURULDU!', 2);
    }
    if (!s.bomb && BM.bombMesh) { G.scene.remove(BM.bombMesh); BM.bombMesh.geometry.dispose(); BM.bombMesh = null; }
    if (s.bomb && !s.over && now - beat > Math.max(150, s.time * 30)) { beat = now; B.audio.play('beep'); }
    if (s.msg && s.msg !== BM.lastMsg) { BM.lastMsg = s.msg; G.say(s.msg, 4); }
    if (s.p && s.p[0] === B.net.id) G.say((s.bomb ? 'C4 ÇÖZÜLÜYOR ' : 'C4 KURULUYOR ') + Math.round(s.p[1] * 100) + '%', .2);
  }, 40);
})();
