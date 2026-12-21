/* ============================================================
   ui.js — Menü, kartlar, modallar, ayarlar, müzik, dokunmatik
   ============================================================ */
(function () {
  'use strict';
  const B = window.BS = window.BS || {};
  const G = B.game, $ = id => document.getElementById(id);
  const KEY_STATE = 'bs-state', KEY_OPT = 'bs-options', KEY_NAMES = 'bs-names';

  const U = B.ui = {
    tab: 'maps', isTouch: false, toastT: 0,

    /* ---------- kalıcılık ---------- */
    loadState() {
      try { Object.assign(B.state, JSON.parse(localStorage.getItem(KEY_STATE) || '{}')); } catch (e) {}
      try { Object.assign(B.options, JSON.parse(localStorage.getItem(KEY_OPT) || '{}')); } catch (e) {}
      G.applyQuality(B.options.qual);
      G.setHz(B.options.hz);
      B.audio.setSfx(B.options.sfx);
      B.audio.setMus(B.options.mus);
    },
    saveState() {
      try { localStorage.setItem(KEY_STATE, JSON.stringify(B.state)); } catch (e) {}
      try {
        const l = JSON.parse(localStorage.getItem(KEY_NAMES) || '[]');
        if (!l.includes(B.state.n)) { l.push(B.state.n); localStorage.setItem(KEY_NAMES, JSON.stringify(l)); }
      } catch (e) {}
    },
    saveOptions() { try { localStorage.setItem(KEY_OPT, JSON.stringify(B.options)); } catch (e) {} },
    typing() { const e = document.activeElement; return e && /INPUT|SELECT|TEXTAREA/.test(e.tagName) && !e.hidden; },

    /* ---------- menü ---------- */
    showMenu() {
      document.body.classList.remove('playing', 'paused');
      $('pause').classList.remove('show');
      this.closeModals();
      this.updateBanner(); this.drawCards();
    },
    closeModals() { document.querySelectorAll('.modal.open').forEach(m => m.classList.remove('open')); },
    toast(text) {
      const el = $('toast'); el.textContent = text; el.classList.add('on');
      clearTimeout(this.toastT); this.toastT = setTimeout(() => el.classList.remove('on'), 2600);
    },
    updateBanner() {
      const st = B.state, bn = B.BANNERS[st.b] || B.BANNERS[0];
      const el = $('banner');
      el.textContent = `${st.n} · Seviye ${st.lv} · En iyi dalga ${st.best}`;
      el.style.background = `linear-gradient(90deg,${bn[2]}55,transparent)`;
      $('lvl').textContent = 'SV ' + st.lv;
      $('best').textContent = 'En iyi: ' + (st.best || '—');
      $('xpbar').style.width = Math.min(100, st.xp / Math.max(1, st.lv * 80) * 100) + '%';
    },

    renderModes() {
      const box = $('modes'); box.innerHTML = '';
      B.MODES.forEach(m => {
        const b = document.createElement('button'); b.className = 'chip' + (B.state.md === m[0] ? ' on' : '');
        b.textContent = m[1]; b.title = m[2];
        b.onclick = () => {
          B.state.md = m[0]; this.saveState(); this.renderModes();
          const show = m[0] === 'bomb' || m[0] === 'team';
          $('teams').parentElement.hidden = !show;
          $('sizes').parentElement.hidden = !(m[0] === 'bomb');
          this.drawCards();
        };
        box.appendChild(b);
      });
      const show = B.state.md === 'bomb' || B.state.md === 'team';
      $('teams').parentElement.hidden = !show;
      $('sizes').parentElement.hidden = !(B.state.md === 'bomb');
    },
    renderTeams() {
      document.querySelectorAll('#teams .chip').forEach(b => b.classList.toggle('on', +b.dataset.team === B.state.team));
    },
    renderSizes() {
      document.querySelectorAll('#sizes .chip').forEach(b => b.classList.toggle('on', +b.dataset.size === B.state.size));
    },

    /* ---------- kartlar ---------- */
    tabItems() {
      if (this.tab === 'maps') return { arr: B.MAPS, idx: () => B.state.m, set: i => B.state.m = i, type: 'maps' };
      if (this.tab === 'skins') return { arr: B.SKINS, idx: () => B.state.s, set: i => B.state.s = i, type: 'skins' };
      if (this.tab === 'heroes') return { arr: B.HEROES, idx: () => B.state.c, set: i => B.state.c = i, type: 'heroes' };
      const arr = [];
      B.PRIMARY.forEach((w, i) => arr.push({ w, slot: 0, i, level: w[6] }));
      B.SECONDARY.forEach((w, i) => arr.push({ w, slot: 1, i, level: w[6] }));
      B.KNIVES.forEach((w, i) => arr.push({ w, slot: 2, i, level: w[4] }));
      return {
        arr, type: 'guns', idx: () => ({ 0: B.state.p, 1: B.state.q, 2: B.state.k }),
        set: null,
        choose: o => { if (o.slot === 0) B.state.p = o.i; else if (o.slot === 1) B.state.q = o.i; else B.state.k = o.i; },
        isOn: o => ({ 0: B.state.p, 1: B.state.q, 2: B.state.k })[o.slot] === o.i
      };
    },
    drawCards() {
      const t = this.tabItems(), box = $('cards');
      box.innerHTML = '';
      t.arr.forEach((item, i) => {
        const o = t.type === 'guns' ? item : { item, i };
        const locked = t.type === 'guns' ? B.state.lv < item.level : t.type === 'skins' ? B.state.lv < item[1] : t.type === 'heroes' ? B.state.lv < item[5] : false;
        const on = t.type === 'guns' ? t.isOn(item) : t.idx() === i;
        const name = t.type === 'maps' ? item.name : item[0];
        const desc = t.type === 'guns' ? (item[15] === 'pistol' ? 'Tabanca' : item[15] === 'knife' || item[15] === undefined ? 'Bıçak' : item[15]) :
          t.type === 'maps' ? item.key : t.type === 'skins' ? item[4] : item[6];
        const card = document.createElement('div');
        card.className = 'card' + (on ? ' on' : '') + (locked ? ' locked' : '');
        const cv = document.createElement('canvas');
        card.appendChild(cv);
        const nm = document.createElement('b'); nm.textContent = name; card.appendChild(nm);
        const sm = document.createElement('small'); sm.textContent = locked ? 'Seviye ' + (t.type === 'guns' ? item.level : t.type === 'skins' ? item[1] : item[5]) + ' gerekli' : desc; card.appendChild(sm);
        if (locked) { const lk = document.createElement('span'); lk.className = 'lock-tag'; lk.textContent = '🔒'; card.appendChild(lk); }
        card.onclick = () => {
          if (locked) { this.toast('Bu eşya için daha fazla seviye gerekli.'); return; }
          if (t.type === 'guns') t.choose(o); else t.set(i);
          this.saveState(); B.audio.play('ui'); this.drawCards(); this.drawBig();
        };
        box.appendChild(card);
        const skin = B.SKINS[B.state.s];
        B.preview.card(cv, t.type, t.type === 'guns' ? item.w || item : item, skin);
      });
      this.drawBig();
    },
    drawBig() {
      const t = this.tabItems(), cv = $('preview');
      let item;
      if (this.tab === 'guns') {
        const cur = { 0: B.state.p, 1: B.state.q, 2: B.state.k }[this.gunSlot || 0];
        item = [B.PRIMARY[cur], B.SECONDARY[cur], B.KNIVES[cur]][this.gunSlot || 0];
      } else item = t.arr[t.idx()];
      if (!item) return;
      B.preview.big(cv, this.tab, item, B.SKINS[B.state.s]);
      let name = this.tab === 'maps' ? item.name : item[0], desc = '';
      if (this.tab === 'maps') desc = item.desc;
      else if (this.tab === 'guns') desc = `Hasar ${item[1]} · Şarjör ${item[3]} · ${item[15] || 'bıçak'}`;
      else if (this.tab === 'skins') desc = `${item[4]} deseni · Seviye ${item[1]}`;
      else desc = `${item[6]} · Can ${item[1]} · Hız ${item[2]}`;
      $('pvName').textContent = name;
      $('pvDesc').textContent = desc;
    },

    drawArsenal() {
      const box = $('arsenalBody'); box.innerHTML = '';
      const groups = [
        ['ANA SİLAHLAR', B.PRIMARY.map((w, i) => ({ w, i, slot: 0, lv: w[6], cur: B.state.p }))],
        ['TABANCALAR', B.SECONDARY.map((w, i) => ({ w, i, slot: 1, lv: w[6], cur: B.state.q }))],
        ['BIÇAKLAR', B.KNIVES.map((w, i) => ({ w, i, slot: 2, lv: w[4], cur: B.state.k }))],
        ['KAPLEMILAR', B.SKINS.map((w, i) => ({ w, i, slot: -1, lv: w[1], cur: B.state.s }))],
        ['OPERATÖRLER', B.HEROES.map((w, i) => ({ w, i, slot: -2, lv: w[5], cur: B.state.c }))]
      ];
      groups.forEach(([title, list]) => {
        const sec = document.createElement('div'); sec.className = 'arsenal-group';
        const h = document.createElement('h3'); h.textContent = title; sec.appendChild(h);
        const grid = document.createElement('div'); grid.className = 'arsenal-grid';
        list.forEach(o => {
          const locked = B.state.lv < o.lv;
          const card = document.createElement('div'); card.className = 'card' + (o.cur === o.i ? ' on' : '') + (locked ? ' locked' : '');
          const cv = document.createElement('canvas'); card.appendChild(cv);
          const b = document.createElement('b'); b.textContent = o.w[0]; card.appendChild(b);
          const s = document.createElement('small'); s.textContent = locked ? 'Seviye ' + o.lv : o.w[15] || ''; card.appendChild(s);
          card.onclick = () => {
            if (locked) return this.toast('Seviye yetersiz.');
            if (o.slot === 0) B.state.p = o.i; else if (o.slot === 1) B.state.q = o.i;
            else if (o.slot === 2) B.state.k = o.i; else if (o.slot === -1) B.state.s = o.i; else B.state.c = o.i;
            this.saveState(); this.updateBanner(); this.drawArsenal(); this.drawCards();
          };
          grid.appendChild(card);
          const type = o.slot === -1 ? 'skins' : o.slot === -2 ? 'heroes' : 'guns';
          B.preview.card(cv, type, o.w, B.SKINS[B.state.s]);
        });
        sec.appendChild(grid); box.appendChild(sec);
      });
    },

    netStatus() {
      const el = $('netStatus'); if (!el) return;
      el.textContent = B.net.on ? `Bağlı · Oda ${B.net.code} · ${Object.keys(B.net.others).length + 1} oyuncu`
        : B.net.want ? 'Bağlanıyor…' : 'Bağlantı yok';
      const code = $('roomCode');
      if (code) code.textContent = B.net.on && B.net.want === 1 ? B.net.code : '—';
    },

    /* ---------- dokunmatik ---------- */
    setupTouch() {
      this.isTouch = true;
      const box = $('mobileControls');
      const mk = (id, label, down, up) => {
        const b = document.createElement('div'); b.id = id; b.className = 'mb'; b.textContent = label;
        b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); down && down(); });
        const end = () => { b.classList.remove('on'); up && up(); };
        b.addEventListener('pointerup', end); b.addEventListener('pointercancel', end);
        box.appendChild(b); return b;
      };
      mk('mFire', '✦', () => { if (G.run && !G.pause) G.fire = true; }, () => G.fire = false);
      mk('mAim', '◎', () => { if (G.run && !G.pause) G.aim = !G.aim; });
      mk('mJump', '↑', () => G.keys.Space = true, () => G.keys.Space = false);
      mk('mReload', '↻', () => G.run && G.reload());
      mk('mNade', '◉', () => G.run && G.throwNade());
      mk('mSwap', '⇄', () => G.run && G.equip((G.slot + 1) % 3));
      mk('mUse', 'E', () => G.keys.KeyE = true, () => G.keys.KeyE = false);
      mk('mPauseM', 'Ⅱ', () => G.run && G.setPause(true));
      const joy = document.createElement('div'); joy.id = 'mJoy';
      const knob = document.createElement('div'); knob.id = 'mKnob'; joy.appendChild(knob); box.appendChild(joy);
      let jid = null;
      const reset = () => { G.keys.KeyW = G.keys.KeyA = G.keys.KeyS = G.keys.KeyD = G.keys.ShiftLeft = false; knob.style.transform = ''; };
      const move = e => {
        const r = joy.getBoundingClientRect();
        let dx = (e.clientX - r.left - r.width / 2) / (r.width / 2), dy = (e.clientY - r.top - r.height / 2) / (r.height / 2);
        const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
        knob.style.transform = `translate(${dx * 44}px,${dy * 44}px)`;
        G.keys.KeyA = dx < -.3; G.keys.KeyD = dx > .3; G.keys.KeyW = dy < -.3; G.keys.KeyS = dy > .3;
        G.keys.ShiftLeft = m > 1.1 && dy < -.3;
      };
      joy.addEventListener('pointerdown', e => { e.preventDefault(); jid = e.pointerId; joy.setPointerCapture(jid); move(e); });
      joy.addEventListener('pointermove', e => { if (e.pointerId === jid) move(e); });
      ['pointerup', 'pointercancel'].forEach(ev => joy.addEventListener(ev, e => { if (e.pointerId === jid) { jid = null; reset(); } }));
      /* ekranda sürükleyerek bakış */
      let lid = null, lx = 0, ly = 0;
      const cv = G.canvas;
      cv.addEventListener('pointerdown', e => { if (lid !== null) return; lid = e.pointerId; lx = e.clientX; ly = e.clientY; });
      cv.addEventListener('pointermove', e => {
        if (e.pointerId !== lid || !G.run || G.pause) return;
        const k = .0022 * B.options.sens * G.camera.fov / B.options.fov * 1.7;
        G.yaw -= (e.clientX - lx) * k; G.pitch = Math.max(-1.5, Math.min(1.5, G.pitch - (e.clientY - ly) * k));
        lx = e.clientX; ly = e.clientY;
      });
      ['pointerup', 'pointercancel'].forEach(ev => cv.addEventListener(ev, e => { if (e.pointerId === lid) lid = null; }));
    }
  };

  /* ============================================================
     BAĞLAMALAR
     ============================================================ */
  function bind() {
    /* giriş */
    const saved = JSON.parse(localStorage.getItem(KEY_NAMES) || '[]');
    const sel = $('saved');
    saved.forEach(n => sel.add(new Option(n, n)));
    sel.onchange = () => { if (sel.value) $('nick').value = sel.value; };
    const enter = () => {
      const n = $('nick').value.trim().slice(0, 14) || 'Operatör';
      B.state.n = n; U.saveState(); U.updateBanner();
      $('login').classList.remove('show'); $('menu').classList.add('show');
      U.renderModes(); U.renderTeams(); U.renderSizes(); U.drawCards();
      B.audio.init(); B.audio.resume(); B.audio.play('ui');
    };
    $('enter').onclick = enter;
    $('nick').onkeydown = e => { if (e.key === 'Enter') enter(); };
    if (saved.length) { $('nick').value = saved[saved.length - 1]; }

    $('switchUser').onclick = () => {
      G.end();
      $('menu').classList.remove('show'); $('login').classList.add('show');
      const l = JSON.parse(localStorage.getItem(KEY_NAMES) || '[]');
      $('saved').innerHTML = '<option value="">Kayıtlı operatörler</option>';
      l.forEach(n => $('saved').add(new Option(n, n)));
    };

    /* sekmeler */
    document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => {
      document.querySelectorAll('#tabs button').forEach(x => x.classList.remove('on'));
      b.classList.add('on'); U.tab = b.dataset.tab;
      if (U.tab === 'guns') U.gunSlot = 0;
      U.drawCards(); B.audio.play('ui');
    });

    /* modlar / takım / boyut */
    document.querySelectorAll('#teams .chip').forEach(b => b.onclick = () => {
      B.state.team = +b.dataset.team; U.saveState(); U.renderTeams();
    });
    document.querySelectorAll('#sizes .chip').forEach(b => b.onclick = () => {
      B.state.size = +b.dataset.size; U.saveState(); U.renderSizes();
    });

    /* oyna */
    $('play').onclick = () => { B.audio.init(); G.start(B.state.md, B.state.m); };

    /* modallar */
    document.querySelectorAll('[data-modal]').forEach(b => b.onclick = () => {
      const m = $(b.dataset.modal);
      m.classList.add('open');
      if (b.dataset.modal === 'arsenal') U.drawArsenal();
      B.audio.play('ui');
    });
    document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => U.closeModals());
    $('advanced').onclick = () => { U.closeModals(); $('admin').classList.add('open'); B.admin.sync(); };

    /* duraklatma */
    $('resume').onclick = () => G.setPause(false);
    $('pauseSettings').onclick = () => $('settings').classList.add('open');
    $('pauseAdmin').onclick = () => $('admin').classList.add('open');
    $('toMenu').onclick = () => G.end();

    /* ayarlar */
    const ob = [
      ['setSens', 'sens', v => +v], ['setFov', 'fov', v => +v],
      ['setSfx', 'sfx', v => +v], ['setMus', 'mus', v => +v],
      ['setCross', 'cross', v => v], ['setQual', 'qual', v => +v],
      ['setHz', 'hz', v => +v], ['setShadow', 'shadow', v => !!v]
    ];
    ob.forEach(([id, key, cvt]) => {
      const el = $(id);
      if (!el) return;
      if (el.type === 'checkbox') el.checked = !!B.options[key];
      else el.value = B.options[key];
      el.onchange = () => {
        B.options[key] = cvt(el.value);
        if (key === 'qual' || key === 'shadow') G.applyQuality(B.options.qual);
        if (key === 'hz') G.setHz(B.options.hz);
        if (key === 'sfx') B.audio.setSfx(B.options.sfx);
        if (key === 'mus') B.audio.setMus(B.options.mus);
        U.saveOptions();
      };
      if (el.type === 'range') el.oninput = el.onchange;
    });

    /* müzik */
    const M = B.audio.music;
    M.setup(new Audio());
    M.ui = () => {
      const t = M.list[M.index];
      $('musInfo').textContent = t ? `${t.name} (${M.index + 1}/${M.list.length})` : 'Şarkı yok';
      $('musPlay').textContent = M.el && !M.el.paused ? '❚❚' : '▶';
    };
    $('musPrev').onclick = () => M.prev();
    $('musNext').onclick = () => M.next();
    $('musPlay').onclick = () => M.toggle();
    $('musClear').onclick = () => { M.clear(); M.ui(); };
    $('musicFile').onchange = e => { M.add(e.target.files); e.target.value = ''; };
    M.load(); M.ui();

    /* çevrimiçi oda */
    $('hostRoom').onclick = () => {
      B.net.stop(); B.net.want = 1;
      U.toast('Oda kuruluyor…');
      B.link.host(10 + Math.floor(Math.random() * 89));
    };
    $('joinRoom').onclick = () => {
      const code = $('joinCode').value.trim();
      if (!/^\d{2}$/.test(code)) return U.toast('2 haneli oda kodu gir.');
      B.net.stop(); B.net.want = 2; B.link.join(code);
    };
    $('scanRooms').onclick = () => {
      U.toast('PeerJS ile oda tarama tarayıcıda sınırlıdır. Kod ile katılabilirsin.');
    };
    $('leaveRoom').onclick = () => { B.net.stop(); U.netStatus(); U.toast('Odadan ayrıldın.'); };

    addEventListener('keydown', e => {
      if (e.code === 'Escape' && !G.run) U.closeModals();
      if (!G.run) return;
      const typing = U.typing(), open = document.querySelector('.modal.open');
      if (typing || open) { if (e.code === 'Escape' && open) U.closeModals(); e.stopImmediatePropagation(); return; }
      if (e.code === 'KeyN') M.next();
      if (e.code === 'KeyJ') M.toggle();
    }, true);

    if (matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent)) {
      U.setupTouch();
      try { screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape').catch(() => {}); } catch (e) {}
    }
  }

  U.bind = bind;
})();
