/* ============================================================
   main.js — Başlatma
   ============================================================ */
(function () {
  'use strict';
  const B = window.BS;
  const $ = id => document.getElementById(id);

  function boot() {
    B.ui.loadState();
    B.game.init($('game'));
    B.ui.bind();
    B.ui.renderModes();
    B.ui.renderTeams();
    B.ui.renderSizes();
    B.ui.updateBanner();
    B.ui.drawCards();
    B.admin.sync();

    /* kayıtlı operatör varsa doğrudan menüye geç */
    if (B.state.n && B.state.n !== 'Operatör') {
      $('login').classList.remove('show');
      $('menu').classList.add('show');
    }
    /* ilk açılışta varsayılan grafik ayarı uygulansın */
    B.game.applyQuality(B.options.qual);
    B.game.setHz(B.options.hz);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
