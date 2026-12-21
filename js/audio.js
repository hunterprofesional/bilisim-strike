/* ============================================================
   audio.js — WebAudio ile üretilen efektler + kullanıcı müziği
   Harici ses dosyası gerektirmez; tarayıcıyı yormaz.
   ============================================================ */
(function () {
  'use strict';
  const B = window.BS = window.BS || {};
  let ctx = null, master = null, sfxGain = null, musGain = null;
  let sfxVol = .7, musVol = .35;

  function init() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 1; master.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.gain.value = sfxVol; sfxGain.connect(master);
    musGain = ctx.createGain(); musGain.gain.value = musVol; musGain.connect(master);
    return ctx;
  }
  function resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); }

  /* tek ses: frekans, süre, ses düzeyi, dalga tipi, kayma */
  function tone(freq, dur, vol, wave, slide, delay) {
    if (!ctx || sfxVol <= 0) return;
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = wave || 'square';
    o.frequency.setValueAtTime(Math.max(20, freq), t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(Math.max(.0001, vol), t);
    g.gain.exponentialRampToValueAtTime(.0001, t + dur);
    o.connect(g); g.connect(sfxGain);
    o.start(t); o.stop(t + dur + .02);
  }
  function noise(dur, vol, filterFreq) {
    if (!ctx || sfxVol <= 0) return;
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ctx.createBufferSource(); s.buffer = buf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq || 1800;
    const g = ctx.createGain(); g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(sfxGain); s.start();
  }

  const SFX = {
    rifle:   () => { noise(.14, .5, 2600); tone(150, .12, .32, 'square', 60); },
    smg:     () => { noise(.08, .36, 3200); tone(210, .07, .22, 'square', 90); },
    shotgun: () => { noise(.30, .7, 1300); tone(90, .25, .4, 'sawtooth', 35); },
    sniper:  () => { noise(.36, .8, 2100); tone(110, .3, .45, 'square', 40); },
    pistol:  () => { noise(.11, .4, 2800); tone(190, .1, .25, 'square', 70); },
    knife:   () => { tone(650, .07, .16, 'triangle', 180); },
    hit:     () => { tone(880, .06, .18, 'sine', 620); },
    head:    () => { tone(1400, .09, .24, 'sine', 800); tone(700, .1, .12, 'square', 300, .02); },
    reload:  () => { tone(320, .05, .14, 'square', 220); tone(420, .05, .14, 'square', 300, .16); },
    empty:   () => { tone(900, .03, .12, 'square', 600); },
    explode: () => { noise(.9, .95, 700); tone(70, .8, .55, 'sawtooth', 28); },
    beep:    () => { tone(1750, .05, .22, 'sine'); },
    plant:   () => { tone(520, .08, .2, 'sine', 760); tone(760, .12, .2, 'sine', 520, .09); },
    step:    () => { noise(.05, .07, 500); },
    hurt:    () => { tone(240, .18, .28, 'sawtooth', 90); },
    kill:    () => { tone(680, .1, .2, 'sine', 900); tone(1100, .14, .18, 'sine', 1400, .08); },
    level:   () => { [523, 659, 784, 1046].forEach((f, i) => tone(f, .22, .18, 'triangle', f, i * .1)); },
    ui:      () => { tone(520, .04, .10, 'sine', 700); },
    wave:    () => { tone(180, .4, .24, 'sawtooth', 320); },
    growl:   () => { tone(90, .45, .2, 'sawtooth', 55); }
  };

  /* ============================================================
     MÜZİK — kullanıcı dosyaları IndexedDB'de saklanır
     ============================================================ */
  const M = {
    list: [], index: 0, url: null, off: false, el: null,
    setup(el) {
      this.el = el; el.loop = false; el.preload = 'auto'; el.volume = musVol;
      el.addEventListener('ended', () => this.next());
      el.addEventListener('play', () => this.ui && this.ui());
      el.addEventListener('pause', () => this.ui && this.ui());
      el.addEventListener('error', () => {
        if (this.list.length > 1) setTimeout(() => this.next(), 600);
      });
    },
    idb(fn) {
      try {
        const q = indexedDB.open('bs-music', 1);
        q.onupgradeneeded = () => q.result.createObjectStore('s');
        q.onsuccess = () => { try { fn(q.result.transaction('s', 'readwrite').objectStore('s')); } catch (e) {} };
      } catch (e) {}
    },
    load() {
      this.idb(s => {
        const r = s.get('songs');
        r.onsuccess = () => {
          if (Array.isArray(r.result) && r.result.length) { this.list = r.result; this.set(0); }
          else this.ui && this.ui();
        };
      });
    },
    save() { this.idb(s => s.put(this.list, 'songs')); },
    set(i) {
      if (!this.list.length) return;
      this.index = (i + this.list.length) % this.list.length;
      if (this.url) URL.revokeObjectURL(this.url);
      this.url = URL.createObjectURL(this.list[this.index].blob);
      this.el.src = this.url; this.el.load(); this.ui && this.ui();
    },
    play() {
      if (!this.list.length) return false;
      this.off = false;
      if (!this.url) this.set(this.index);
      this.el.volume = musVol;
      this.el.play().catch(() => {});
      return true;
    },
    pause() { this.off = true; this.el && this.el.pause(); },
    toggle() { this.el && !this.el.paused ? this.pause() : this.play(); },
    next() { this.set(this.index + 1); this.play(); },
    prev() { this.set(this.index - 1); this.play(); },
    add(files) {
      const first = this.list.length;
      [...files].forEach(f => this.list.push({ name: f.name.replace(/\.[^.]+$/, ''), blob: f }));
      if (this.list.length > first) { this.save(); this.set(first); this.play(); }
    },
    clear() {
      this.pause(); if (this.url) URL.revokeObjectURL(this.url);
      this.url = null; this.el.removeAttribute('src'); this.list = []; this.index = 0; this.save();
    },
    resumeIfWanted() { if (!this.off && this.list.length && this.el && this.el.paused) this.play(); }
  };

  B.audio = {
    init, resume, music: M,
    setSfx(v) { sfxVol = +v; if (sfxGain) sfxGain.gain.value = sfxVol; },
    setMus(v) { musVol = +v; if (musGain) musGain.gain.value = musVol; if (M.el) M.el.volume = musVol; },
    play(name) { if (SFX[name]) SFX[name](); },
    playWeapon(kind) { SFX[kind] ? SFX[kind]() : SFX.rifle(); }
  };
})();
