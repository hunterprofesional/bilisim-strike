/* ============================================================
   preview.js — Ana menü için hafif 2D önizlemeler
   Ek WebGL bağlamı açmaz; canvas 2D ile anında çizer.
   ============================================================ */
(function () {
  'use strict';
  const B = window.BS = window.BS || {};

  function fit(cv) {
    const r = cv.getBoundingClientRect();
    const w = Math.max(2, Math.round(r.width || cv.width || 200));
    const h = Math.max(2, Math.round(r.height || cv.height || 100));
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    }
    const x = cv.getContext('2d');
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
    x.clearRect(0, 0, w, h);
    return { x, w, h };
  }
  function bg(x, w, h, c1, c2) {
    const g = x.createRadialGradient(w / 2, h * .58, 4, w / 2, h * .5, Math.max(w, h) * .72);
    g.addColorStop(0, c1 || '#1b2946'); g.addColorStop(1, c2 || '#070b14');
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.strokeStyle = '#ffffff08'; x.lineWidth = 1;
    for (let i = 0; i < w; i += 22) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); }
    for (let i = 0; i < h; i += 22) { x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); }
  }
  function roundRect(x, a, b, w, h, r) {
    x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r);
    x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
  }
  function pattern(x, a, b, w, h, skin) {
    x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip();
    const p = skin[4], c1 = skin[2], c2 = skin[3];
    if (p === 'solid') { x.fillStyle = c1; x.fillRect(a, b, w, h); }
    else if (p === 'gold' || p === 'ice' || p === 'galaxy') {
      const g = x.createLinearGradient(a, b, a + w, b + h);
      g.addColorStop(0, c2); g.addColorStop(.45, c1); g.addColorStop(1, c2);
      x.fillStyle = g; x.fillRect(a, b, w, h);
      if (p === 'galaxy') for (let i = 0; i < 40; i++) { x.fillStyle = '#ffffff99'; x.fillRect(a + Math.random() * w, b + Math.random() * h, 1.5, 1.5); }
    } else {
      x.fillStyle = c1; x.fillRect(a, b, w, h);
      x.fillStyle = c2;
      if (p === 'stripes') for (let i = -h; i < w; i += 13) { x.save(); x.translate(a + i, b); x.rotate(-.45); x.fillRect(0, -20, 5, h + 40); x.restore(); }
      else if (p === 'carbon') for (let i = 0; i < w; i += 9) for (let j = 0; j < h; j += 9) if ((i / 9 + j / 9) % 2 < 1) x.fillRect(a + i, b + j, 8, 8);
      else if (p === 'dragon') for (let i = 0; i < w; i += 14) for (let j = 0; j < h; j += 10) { x.beginPath(); x.moveTo(a + i, b + j); x.lineTo(a + i + 7, b + j + 5); x.lineTo(a + i, b + j + 10); x.fill(); }
      else if (p === 'neon') { x.strokeStyle = c2; x.lineWidth = 2; x.shadowColor = c2; x.shadowBlur = 8; for (let j = 4; j < h; j += 9) { x.beginPath(); x.moveTo(a, b + j); x.lineTo(a + w, b + j); x.stroke(); } }
    }
    x.restore();
  }

  function drawWeapon(cv, weapon, skin, big) {
    const { x, w, h } = fit(cv);
    bg(x, w, h, big ? '#202f4f' : '#18233d');
    if (!weapon) return;
    const kind = weapon.length <= 5 ? 'knife' : weapon[15];
    const s = Math.min(w / (big ? 300 : 170), h / (big ? 120 : 74));
    x.save(); x.translate(w / 2, h / 2 + (big ? 4 : 2)); x.scale(s, s);
    const dark = '#141820', steel = '#aab4c2';
    const shadow = () => { x.shadowColor = '#000'; x.shadowBlur = 10; x.shadowOffsetY = 5; };
    shadow();

    if (kind === 'knife') {
      const blade = skin[2], edge = skin[3];
      x.fillStyle = blade;
      x.beginPath(); x.moveTo(-58, 10); x.lineTo(30, -6); x.lineTo(62, 0); x.lineTo(30, 8); x.lineTo(-58, 18); x.closePath(); x.fill();
      x.strokeStyle = edge; x.lineWidth = 2; x.beginPath(); x.moveTo(-56, 12); x.lineTo(58, 1); x.stroke();
      x.fillStyle = dark; roundRect(x, -78, 4, 26, 12, 3); x.fill();
      x.fillStyle = edge; x.fillRect(-52, 8, 8, 8);
      x.restore(); return;
    }
    const isPistol = kind === 'pistol';
    const isSniper = kind === 'sniper';
    const isShot = kind === 'shotgun';
    const bodyL = isPistol ? 54 : (isSniper ? 96 : 78);
    const barrel = weapon[10] * 55;
    /* namlu */
    x.fillStyle = dark; roundRect(x, bodyL - 6, -6, barrel, 12, 3); x.fill();
    x.fillStyle = steel; x.fillRect(bodyL + barrel - 8, -7, 3, 14);
    if (isShot) { x.fillStyle = dark; x.fillRect(bodyL, 6, barrel - 4, 7); }
    /* gövde */
    x.fillStyle = dark; roundRect(x, -bodyL * .55, -16, bodyL, 30, 5); x.fill();
    x.save(); pattern(x, -bodyL * .55 + 2, -14, bodyL - 4, 16, skin); x.restore();
    x.fillStyle = '#ffffff22'; x.fillRect(-bodyL * .55 + 4, -14, bodyL - 8, 2);
    /* kabza */
    x.fillStyle = dark; x.beginPath(); x.moveTo(-8, 12); x.lineTo(6, 12); x.lineTo(2, 44); x.lineTo(-18, 42); x.closePath(); x.fill();
    /* şarjör */
    if (!isPistol) {
      x.fillStyle = dark; x.beginPath(); x.moveTo(20, 13); x.lineTo(44, 13); x.lineTo(38, 46); x.lineTo(14, 44); x.closePath(); x.fill();
      x.fillStyle = skin[3] + 'aa'; x.fillRect(17, 15, 24, 3);
    }
    /* dipçik / kol */
    if (!isPistol) {
      x.fillStyle = dark; x.beginPath(); x.moveTo(-bodyL * .55, -12); x.lineTo(-bodyL * .55 - 34, -16); x.lineTo(-bodyL * .55 - 38, 16); x.lineTo(-bodyL * .55 - 4, 14); x.closePath(); x.fill();
      x.fillStyle = skin[2] + '55'; x.fillRect(-bodyL * .55 - 30, -10, 26, 22);
    }
    /* dürbün */
    if (isSniper) {
      x.fillStyle = dark; roundRect(x, 8, -26, 52, 11, 4); x.fill();
      x.fillStyle = steel; x.fillRect(2, -25, 5, 9); x.fillRect(60, -25, 5, 9);
      x.fillStyle = '#4de3ff88'; x.fillRect(62, -24, 2, 7);
    } else {
      x.fillStyle = dark; x.fillRect(6, -22, 10, 7); x.fillRect(26, -21, 6, 6);
    }
    /* tetik */
    x.strokeStyle = steel; x.lineWidth = 2; x.beginPath(); x.arc(-2, 16, 8, .2, 1.5); x.stroke();
    x.restore();
  }

  function drawHero(cv, hero, big) {
    const { x, w, h } = fit(cv);
    bg(x, w, h, big ? '#24334f' : '#18233d');
    if (!hero) return;
    const body = '#' + hero[3].toString(16).padStart(6, '0');
    const acc = '#' + hero[4].toString(16).padStart(6, '0');
    const s = Math.min(w / (big ? 140 : 90), h / (big ? 200 : 130));
    x.save(); x.translate(w / 2, h / 2); x.scale(s, s);
    x.shadowColor = '#000'; x.shadowBlur = 12; x.shadowOffsetY = 6;
    /* bacaklar */
    x.fillStyle = '#1b2230'; roundRect(x, -30, 20, 25, 66, 7); x.fill(); roundRect(x, 5, 20, 25, 66, 7); x.fill();
    /* gövde */
    x.fillStyle = body; roundRect(x, -40, -48, 80, 78, 16); x.fill();
    x.fillStyle = acc; x.fillRect(-40, -6, 80, 7);
    /* omuz */
    x.fillStyle = body; roundRect(x, -56, -44, 22, 48, 9); x.fill(); roundRect(x, 34, -44, 22, 48, 9); x.fill();
    /* kafa + kask */
    x.fillStyle = '#c99a72'; x.beginPath(); x.arc(0, -72, 20, 0, 7); x.fill();
    x.fillStyle = body; x.beginPath(); x.arc(0, -78, 22, Math.PI, 0); x.fill();
    x.fillStyle = acc; x.fillRect(-22, -82, 44, 5);
    /* göz */
    x.shadowBlur = 0; x.fillStyle = acc; x.fillRect(-12, -74, 8, 3); x.fillRect(4, -74, 8, 3);
    x.restore();
  }

  function drawMap(cv, map, big) {
    const { x, w, h } = fit(cv);
    bg(x, w, h, big ? '#20304d' : '#141f36');
    if (!map) return;
    const pad = big ? 20 : 8;
    const cs = Math.min((w - pad * 2) / 20, (h - pad * 2) / 20);
    const ox = (w - cs * 20) / 2, oy = (h - cs * 20) / 2;
    x.fillStyle = map.floor; x.globalAlpha = .82; x.fillRect(ox, oy, cs * 20, cs * 20); x.globalAlpha = 1;
    x.strokeStyle = '#ffffff0d'; x.lineWidth = 1;
    for (let i = 0; i <= 20; i++) {
      x.beginPath(); x.moveTo(ox + i * cs, oy); x.lineTo(ox + i * cs, oy + 20 * cs); x.stroke();
      x.beginPath(); x.moveTo(ox, oy + i * cs); x.lineTo(ox + 20 * cs, oy + i * cs); x.stroke();
    }
    x.fillStyle = map.wall;
    for (const [gx, gz, cw, cd] of map.walls) x.fillRect(ox + gx * cs, oy + gz * cs, cw * cs, cd * cs);
    x.fillStyle = '#00000066';
    for (const [gx, gz] of map.crates) { x.fillRect(ox + gx * cs + cs * .2, oy + gz * cs + cs * .2, cs * .6, cs * .6); }
    for (const k of ['A', 'B']) {
      const [gx, gz] = map.sites[k];
      x.fillStyle = k === 'A' ? '#ff7a2f99' : '#4aa8ff99';
      x.fillRect(ox + (gx - 1) * cs, oy + (gz - 1) * cs, cs * 3, cs * 3);
      x.fillStyle = k === 'A' ? '#ffd0a0' : '#cfe9ff';
      x.font = `900 ${Math.max(9, cs * 1.5)}px Arial`; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.fillText(k, ox + (gx + .5) * cs, oy + (gz + .5) * cs);
    }
    for (const [k, col] of [['ct', '#4aa8ff'], ['t', '#ff7a2f']]) {
      const [gx, gz] = map.spawns[k];
      x.fillStyle = col; x.beginPath(); x.arc(ox + (gx + .5) * cs, oy + (gz + .5) * cs, Math.max(3, cs * .55), 0, 7); x.fill();
    }
  }

  function drawSkin(cv, skin, big) {
    const { x, w, h } = fit(cv);
    bg(x, w, h, '#1a2440');
    x.save();
    const m = big ? 24 : 12;
    /* üç renk şerit: desenin gerçek görünümü */
    pattern(x, m, h * .22, w - m * 2, h * .56, skin);
    x.strokeStyle = '#ffffff44'; x.lineWidth = 2; roundRect(x, m, h * .22, w - m * 2, h * .56, 8); x.stroke();
    x.restore();
  }

  B.preview = {
    card(cv, type, item, skin) {
      if (type === 'maps') drawMap(cv, item, false);
      else if (type === 'guns') drawWeapon(cv, item, skin, false);
      else if (type === 'skins') drawSkin(cv, item, false);
      else drawHero(cv, item, false);
    },
    big(cv, type, item, skin) {
      if (type === 'maps') drawMap(cv, item, true);
      else if (type === 'guns') drawWeapon(cv, item, skin || B.SKINS[0], true);
      else if (type === 'skins') drawSkin(cv, item, true);
      else drawHero(cv, item, true);
    }
  };
})();
