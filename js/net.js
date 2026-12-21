/* ============================================================
   net.js — PeerJS ile 2 haneli oda sistemi ve durum senkronizasyonu
   ============================================================ */
(function () {
  'use strict';
  const B = window.BS = window.BS || {};
  const T = THREE, G = B.game, $ = id => document.getElementById(id);
  const ID = 'bs-r7-';

  const link = B.link = {
    p: null, c: [], ws: null,
    host(code) {
      if (this.p) this.leave();
      const p = this.p = new Peer(ID + code);
      p.on('open', () => B.net.begin(code));
      p.on('error', e => {
        if (e.type === 'unavailable-id' && code < 99) { p.destroy(); link.host(code + 1); return; }
        B.ui.toast('Oda kurulamadı: ' + e.type);
      });
      p.on('connection', c => {
        if (this.c.length >= 7) { c.on('open', () => c.close()); return; }
        c.on('open', () => this.c.push(c));
        c.on('data', d => {
          if (typeof d !== 'string') return;
          this.c.forEach(o => o !== c && o.send(d));
          B.net.msg(d);
        });
        c.on('close', () => { this.c = this.c.filter(o => o !== c); if (c.peer) B.net.drop(c.peer); });
      });
      return code;
    },
    join(code) {
      if (this.p) this.leave();
      const p = this.p = new Peer();
      p.on('error', () => B.ui.toast('Oda bulunamadı.'));
      p.on('open', () => {
        const c = p.connect(ID + code, { reliable: true });
        c.on('open', () => { this.c = [c]; B.net.begin(code); });
        c.on('data', d => B.net.msg(d));
        c.on('close', () => B.net.close('Oda kapandı.'));
      });
    },
    send(s) {
      if (this.ws && this.ws.readyState === 1) this.ws.send(s);
      else this.c.forEach(c => c.open && c.send(s));
    },
    leave() {
      if (this.ws) { const w = this.ws; this.ws = null; w.close(); }
      if (this.p) { this.p.destroy(); this.p = null; }
      this.c = [];
    }
  };

  const N = B.net = {
    on: false, want: 0, code: '', id: Math.random().toString(36).slice(2, 9),
    others: {}, order: [], k: 0, d: 0, last: null, safe: 0,

    begin(code) {
      this.code = String(code);
      this.on = true; this.k = 0; this.d = 0; this.others = {};
      this.order = this.want === 1 ? [this.id] : [];
      G.start(B.state.md, B.state.m);
      G.say(this.want === 1 ? 'ODA AÇIK: ' + this.code : 'ODAYA KATILDI', 3);
      this.safe = performance.now() + 2200;
      B.ui.netStatus();
    },
    stop() {
      this.want = 0; this.on = false; this.others = {};
      link.leave();
      B.ui.netStatus();
    },
    close(why) {
      const was = this.want;
      this.stop();
      if (was && G.run) G.end(why);
      else if (why) B.ui.toast(why);
    },
    team(id) { return Math.max(0, this.order.indexOf(id || this.id)) % 2; },
    send(o) { o.id = this.id; link.send(JSON.stringify(o)); },

    die() {
      this.d++; this.send({ t: 'dead', by: this.last });
      const c = B.HEROES[B.state.c] || B.HEROES[0];
      G.hp = c[1]; G.ammo = [B.PRIMARY[B.state.p][3], B.SECONDARY[B.state.q][3]];
      G.nade = 1; G.reloadT = 0; G.placeSafe();
      G.say('Öldün, yeniden doğdun', 1.4);
    },

    avatar(o) {
      const f = G.createFoe({ id: o.id, c: o.c || 0, n: o.n || '?', x: o.x, y: o.y, z: o.z });
      f.net = o.id;
      f.team = this.team(o.id);
      f.m.color.set(f.team ? 0xc2682a : 0x2a5fd0);
      f.parts.forEach(p => p.userData.f = f);
      return f;
    },
    bye() { /* bağlantı kapandığında gelen bye mesajları msg() içinde işlenir */ },
    drop(id) {
      const f = this.others[id]; if (!f) return;
      G.removeFoe(f);
      delete this.others[id];
    },

    msg(str) {
      let o; try { o = JSON.parse(str); } catch (e) { return; }
      if (!this.on) return;
      if (o.t === 's') {
        let f = this.others[o.id];
        if (!f) f = this.others[o.id] = this.avatar(o);
        Object.assign(f, { name: o.n, k: o.k, d: o.d, ry: o.ry, duck: o.duck, seen: Date.now(), use: o.use });
        f.to.set(o.x || 0, o.y || 0, o.z || 0);
        if (Array.isArray(o.order)) this.order = o.order;
        if (this.want === 1 && !this.order.includes(o.id)) this.order.push(o.id);
        if (o.tm !== undefined) {
          f.team = o.tm | 0;
          f.m.color.set(f.team ? 0xc2682a : 0x2a5fd0);
          if (B.bomb && B.bomb.on) B.bomb.live(f, !o.dead);
        }
      } else if (o.t === 'bye') this.drop(o.id);
      else if (o.t === 'hit' && o.to === this.id) {
        if (performance.now() > this.safe) { this.last = o.id; G.hurt(o.dmg); }
      } else if (o.t === 'dead' && o.by === this.id) {
        this.k++; B.state.xp += 100; G.gainXP(0); G.killFeedPush(this.id + ' ☠ ' + (o.id || 'rakip'));
      } else if (o.t === 'f') {
        const a = new T.Vector3().fromArray(o.a), d = a.distanceTo(G.camera.position);
        G.tracer(a, new T.Vector3().fromArray(o.b), 0xffd45a);
      } else if (o.t === 'kick') {
        if (o.tok !== B.admin.token) return;
        if (o.to === this.id) this.close(o.ban ? 'Yönetici seni yasakladı.' : 'Yönetici seni odadan attı.');
      } else if (B.bomb && B.bomb.on && B.bomb.netMsg) B.bomb.netMsg(o);

      if (this.want === 1 && o.t !== 'bye' && o.id && !this.order.includes(o.id)) this.order.push(o.id);
    },

    score() {
      const t = id => B.state.md === 'team' || (B.bomb && B.bomb.on) ? (this.team(id) ? '[Mavi] ' : '[Kırmızı] ') : '';
      return ['Online', t(this.id) + 'Sen: ' + this.k + ' leş, ' + this.d + ' ölüm',
        ...Object.values(this.others).map(f => t(f.net) + f.name + ': ' + f.k + ' leş, ' + f.d + ' ölüm')].join('\n');
    }
  };

  /* periyodik durum yayını + avatar yumuşatma */
  setInterval(() => {
    if (!N.on || !G.run) return;
    const h = N.want === 1;
    N.send({
      t: 's', host: h, order: h ? N.order : undefined, md: B.state.md, m: B.state.m,
      n: B.state.n.slice(0, 14), c: B.state.c, k: N.k, d: N.d,
      x: +G.pos.x.toFixed(2), y: +G.pos.y.toFixed(2), z: +G.pos.z.toFixed(2),
      ry: +(G.yaw + Math.PI).toFixed(2), duck: G.keys.KeyC || false,
      tm: B.bomb && B.bomb.on ? B.bomb.team : undefined,
      dead: B.bomb && B.bomb.on ? B.bomb.dead : undefined,
      use: !!(G.keys.KeyE)
    });
    for (const id in N.others) if (Date.now() - N.others[id].seen > 6000) N.drop(id);
  }, 60);

  (function smooth() {
    requestAnimationFrame(smooth);
    for (const f of Object.values(N.others)) {
      f.o.position.lerp(f.to, .3);
      f.o.rotation.y = f.ry || 0;
      f.o.scale.y = f.duck ? .65 : 1;
    }
  })();
})();
