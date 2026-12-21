/* ============================================================
   admin.js — Gizli yönetim konsolu
   Kullanıcı adı / parola düz metin TUTULMAZ. FNV-1a özetleri karşılaştırılır.
   Not: İstemci tarafı doğrulama gerçek güvenlik değildir; sunucu gerektirir.
   ============================================================ */
(function () {
  'use strict';
  const B = window.BS = window.BS || {};
  const G = B.game, $ = id => document.getElementById(id);

  function fnv(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return (h >>> 0).toString(16);
  }
  const SALT = 'bs-admin-7|';
  /* Beklenen özetler (kaynakta düz metin kimlik yok) */
  const EXPECT_U = 0x17270d6c, EXPECT_P = 0x0029c975d;

  const A = B.admin = Object.assign(B.admin, {
    token: fnv(SALT + 'token'),
    legendary: {},

    toggle() {
      const m = $('admin');
      m.classList.toggle('open');
      if (m.classList.contains('open') && G.run && !G.pause) G.setPause(true);
      if (m.classList.contains('open')) this.sync();
    },

    login() {
      const u = $('adminUser').value.trim().toLocaleLowerCase('tr');
      const p = $('adminPass').value;
      if (parseInt(fnv(SALT + 'u|' + u), 16) === EXPECT_U && parseInt(fnv(SALT + 'p|' + p), 16) === EXPECT_P) {
        this.active = true;
        $('adminUser').value = ''; $('adminPass').value = '';
        $('adminErr').textContent = '';
        $('adminLogin').hidden = true; $('adminPanel').hidden = false;
        this.sync();
        B.ui.toast('Yönetim erişimi açıldı');
        if (G.run) { G.maxHp = G.hp = this.hp; G.buildGun(); }
      } else {
        $('adminErr').textContent = 'Kimlik doğrulanamadı.';
        B.audio.play('hurt');
      }
    },

    logout() {
      this.active = false; this.god = false; this.wh = false; this.ab = false;
      this.dmg = 1; this.spd = 1; this.legendary = {};
      $('adminPanel').hidden = true; $('adminLogin').hidden = false;
      $('adminErr').textContent = '';
      if (G.run) { G.hp = G.maxHp = B.HEROES[B.state.c][1]; G.buildGun(); }
      B.ui.toast('Yönetim erişimi kapatıldı');
    },

    sync() {
      const set = (id, v) => { const e = $(id); if (e) e.value = v; };
      set('adHp', this.hp); if ($('adHpV')) $('adHpV').textContent = this.hp;
      if ($('adGod')) $('adGod').checked = this.god;
      set('adSpd', this.spd); if ($('adSpdV')) $('adSpdV').textContent = 'x' + this.spd;
      set('adDmg', this.dmg); if ($('adDmgV')) $('adDmgV').textContent = 'x' + this.dmg;
      if ($('adWh')) $('adWh').checked = this.wh;
      if ($('adAb')) $('adAb').checked = this.ab;
      set('adName', B.state.n);
      document.querySelectorAll('.legend-slot').forEach(sel => { sel.value = this.legendary[sel.dataset.slot] === undefined ? '-1' : String(this.legendary[sel.dataset.slot]); });
    },

    kick(f, ban) {
      if (!B.net.on) return;
      B.net.send({ t: 'kick', to: f.net || f.id, name: f.name, ban: !!ban, tok: this.token });
      B.net.drop && B.net.drop(f.net || f.id);
    }
  });

  /* panel ekstra alanları */
  $('adminPanel').insertAdjacentHTML('afterbegin',
    '<div class="admin-grid"><label class="set"><span>Efsane kaplama · Ana silah</span><select class="legend-slot" data-slot="s0"></select></label>' +
    '<label class="set"><span>Efsane kaplama · Tabanca</span><select class="legend-slot" data-slot="s1"></select></label>' +
    '<label class="set"><span>Efsane kaplama · Bıçak</span><select class="legend-slot" data-slot="s2"></select></label></div>');
  document.querySelectorAll('.legend-slot').forEach(sel => {
    sel.add(new Option('Yok (oyuncu kaplaması)', '-1'));
    B.SKINS.forEach((s, i) => sel.add(new Option(s[0], i)));
    sel.onchange = () => {
      const v = +sel.value;
      if (v < 0) delete A.legendary[sel.dataset.slot]; else A.legendary[sel.dataset.slot] = v;
      if (G.run) G.buildGun();
      B.ui.drawCards();
    };
  });

  $('adminGo').onclick = () => A.login();
  $('adminPass').onkeydown = e => { if (e.key === 'Enter') A.login(); };
  $('adminOut').onclick = () => A.logout();
  $('adHp').oninput = e => {
    A.hp = +e.target.value; $('adHpV').textContent = A.hp;
    if (G.run && A.active) { G.maxHp = G.hp = A.hp; }
  };
  $('adGod').onchange = e => { A.god = e.target.checked; };
  $('adSpd').oninput = e => { A.spd = +e.target.value; $('adSpdV').textContent = 'x' + A.spd; };
  $('adDmg').oninput = e => { A.dmg = +e.target.value; $('adDmgV').textContent = 'x' + A.dmg; };
  $('adWh').onchange = e => { A.wh = e.target.checked; };
  $('adAb').onchange = e => { A.ab = e.target.checked; };
  $('adNameGo').onclick = () => {
    const n = $('adName').value.trim().slice(0, 14);
    if (n) { B.state.n = n; B.ui.saveState(); B.ui.updateBanner(); }
  };

  /* oyuncu listesi */
  setInterval(() => {
    const box = $('adminPlayers');
    if (!A.active || !$('admin').classList.contains('open')) return;
    const others = B.net.on ? Object.values(B.net.others) : [];
    if (!others.length) { box.textContent = B.net.on ? 'Odada başka oyuncu yok.' : 'Çevrimiçi oyuncu yok.'; return; }
    box.innerHTML = '';
    others.forEach(f => {
      const row = document.createElement('div'); row.className = 'row';
      const name = document.createElement('span'); name.textContent = f.name || '?';
      const k = document.createElement('button'); k.className = 'btn ghost'; k.textContent = 'At'; k.onclick = () => A.kick(f, false);
      const b = document.createElement('button'); b.className = 'btn ghost'; b.textContent = 'Banla'; b.onclick = () => A.kick(f, true);
      row.append(name, k, b); box.appendChild(row);
    });
  }, 700);
})();
