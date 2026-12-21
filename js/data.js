/* ============================================================
   data.js — Oyun verileri: karakterler, silahlar, kaplamalar, haritalar
   Tüm dünyalar 20x20 ızgaraya dayanır; bir hücre 4 birim = 80x80 alan.
   ============================================================ */
(function () {
  'use strict';
  const B = window.BS = window.BS || {};

  /* ad, can, hız, gövde rengi, vurgu rengi, seviye, açıklama */
  B.HEROES = [
    ['Kurt',     100, 6.0, 0x4a5d3a, 0xc7a55a, 1,  'Dengeli operatör. Her işe uygun.'],
    ['Gölge',     80, 7.2, 0x252b36, 0xff2a4a, 1,  'Hızlı ve sessiz. Canı az, reflexes yüksek.'],
    ['Kaya',     160, 5.0, 0x7a6248, 0xd8a437, 1,  'Ağır zırhlı dev. Yavaş ama dayanıklı.'],
    ['Şahin',     90, 6.5, 0x2f5573, 0xff8a2b, 3,  'Keskin gözlü nişancı.'],
    ['Buz Kurdu',120, 5.8, 0xdbe8f2, 0x4fd8ff, 8,  'Soğukkanlı avcı. Dayanıklılık + hız.'],
    ['Alev',     110, 6.8, 0xa3261c, 0xffa21a, 20, 'Ateşten doğmuş. Defansif savaşçı.']
  ];

  /* ad, hasar, atış aralığı, şarjör, yayılma, geri tepme, seviye, otomatik,
     nişan FOV, gövde genişliği, namlu boyu, dolum süresi, dürbün, kabza, renk, tür, saçma */
  B.PRIMARY = [
    ['M4A1',     28, .09, 30, 1.0, .016, 1,  1, 50, .42, .30, 1.8, 0, .20, 0x252a33, 'rifle',   1],
    ['AK-47',    36, .11, 30, 1.0, .024, 3,  1, 50, .40, .34, 2.0, 0, .24, 0x6b3a18, 'rifle',   1],
    ['MP5',      20, .065,35, 1.0, .026, 2,  1, 55, .30, .14, 1.6, 0, .10, 0x1b1e24, 'smg',     1],
    ['Pompalı',  17, .85,  7, 9.0, .070, 5,  0, 55, .36, .45, 2.4, 0, .22, 0x4b2e1a, 'shotgun', 9],
    ['Scout',    90, .75, 10, 1.0, .001, 7,  0, 28, .46, .50, 2.2, 1, .24, 0x5a5f45, 'sniper',  1],
    ['AWP',     220,1.40,  5, 1.0, .000,12,  0, 18, .56, .62, 2.6, 1, .28, 0x3f5a2a, 'sniper',  1]
  ];
  B.SECONDARY = [
    ['Glock',  24, .14, 18, 1.0, .018, 1, 0, 60, .20, .04, 1.5, 0, 0, 0x1b1d20, 'pistol', 1],
    ['Deagle', 65, .40,  7, 1.0, .012, 1, 0, 55, .27, .08, 1.7, 0, 0, 0xb8bcc2, 'pistol', 1],
    ['USP',    35, .18, 12, 1.0, .010, 4, 0, 57, .22, .06, 1.5, 0, 0, 0x2b3040, 'pistol', 1]
  ];
  /* ad, hasar, vuruş aralığı, hız çarpanı, seviye */
  B.KNIVES = [
    ['Klasik Bıçak', 60, .45, 1.25, 1],
    ['Kelebek',      55, .30, 1.40, 4],
    ['Karambit',     85, .45, 1.32,10]
  ];

  /* ad, seviye, ana renk, ikincil renk, desen */
  B.SKINS = [
    ['Standart',  1, '#3a3f46', '#23262b', 'solid'],
    ['Çöl Kumu',  2, '#c2a36b', '#7b6038', 'stripes'],
    ['Kızıl Ejder',8, '#d4231c', '#240606', 'dragon'],
    ['Karbon',   20, '#222831', '#0b0d12', 'carbon'],
    ['Neon',     35, '#19f0d0', '#7a1cff', 'neon'],
    ['Altın',    50, '#ffe27a', '#a87400', 'gold'],
    ['Galaksi',  75, '#5a2bd6', '#ff4fa8', 'galaxy'],
    ['Buz',     100, '#bfefff', '#2b7ad6', 'ice']
  ];

  B.BANNERS = [
    ['Acemi',1,'#35495c'], ['Çelik',5,'#5c6f80'], ['Alev',20,'#b8321f'],
    ['Efsane',100,'#9a6b00'], ['Yönetici',999,'#6d1fb8']
  ];

  /* ============================================================
     HARİTALAR
     w = ızgara x, d = ızgara z, h = yükseklik (varsayılan 4.4)
     Tüm haritaların CT ve T doğuş noktaları ile A/B alanları açık hücrelerdedir.
     ============================================================ */
  B.MAPS = [
    {
      key:'dust2', name:'Dust II', desc:'Klasik çöl haritası. Uzun A koridoru, dar B ve orta savaş alanı.',
      floor:'#c9a567', sky:0x9fc4ea, wall:'#b58a55', crate:'#8a5a2b', fog:[42,105],
      walls:[
        [2,1,4,1],[1,2,1,4],[6,2,1,3],        /* B odası */
        [15,1,4,1],[14,2,1,3],                 /* A odası */
        [9,6,1,4],[10,12,1,4],                 /* orta geçit */
        [2,8,3,1],[15,9,3,1],                  /* yan kanatlar */
        [5,11,2,1],[13,11,2,1],
        [7,15,2,1],[11,15,2,1],
        [4,5,1,2],[16,5,1,2]
      ],
      crates:[[3,4],[4,4],[16,4],[17,4],[9,10],[10,10],[7,7],[13,7],[5,16],[14,16],[9,17],[10,17]],
      sites:{A:[16,3],B:[3,3]}, spawns:{ct:[10,2],t:[10,17]}
    },
    {
      key:'mirage', name:'Mirage', desc:'Açık avlu, connector ve çoklu kapatma noktaları. Ateş gücü öne çıkar.',
      floor:'#c4ae84', sky:0x8fc6ef, wall:'#a89070', crate:'#7a6038', fog:[40,100],
      walls:[
        [3,2,5,1],[2,3,1,3],[7,3,1,2],
        [13,2,5,1],[17,3,1,3],[12,3,1,2],
        [8,6,4,1],[8,9,1,3],[11,9,1,3],
        [4,7,3,1],[13,7,3,1],
        [2,12,4,1],[14,12,4,1],
        [6,14,1,3],[13,14,1,3],
        [8,16,4,1]
      ],
      crates:[[4,4],[5,4],[15,4],[16,4],[9,8],[10,8],[3,11],[17,11],[7,17],[12,17],[9,6],[11,6]],
      sites:{A:[15,3],B:[4,3]}, spawns:{ct:[9,2],t:[9,18]}
    },
    {
      key:'inferno', name:'Inferno', desc:'Dar sokaklar ve yakın mesafe çatışmaları. Bomba kurmak riskli.',
      floor:'#8a7460', sky:0xc9a07a, wall:'#7a5c46', crate:'#5a3820', fog:[34,88],
      walls:[
        [2,2,2,1],[2,3,1,3],[5,3,1,2],
        [16,2,2,1],[17,3,1,3],[14,3,1,2],
        [7,5,1,5],[12,5,1,5],
        [4,8,3,1],[13,8,3,1],
        [8,11,4,1],
        [3,12,1,4],[16,12,1,4],
        [5,14,3,1],[12,14,3,1],
        [8,16,1,2],[11,16,1,2]
      ],
      crates:[[3,4],[4,4],[15,4],[16,4],[9,9],[10,9],[6,16],[13,16],[8,6],[11,6],[9,13],[10,13]],
      sites:{A:[15,3],B:[3,3]}, spawns:{ct:[9,2],t:[9,18]}
    },
    {
      key:'nuke', name:'Nuke', desc:'Soğuk endüstriyel kompleks. Katlar arası geçişler ve kısa görüş mesafesi.',
      floor:'#6e7b86', sky:0x8fa9bd, wall:'#5b6874', crate:'#3e4a55', fog:[32,86],
      walls:[
        [2,2,5,1],[2,3,1,3],[6,3,1,2],
        [13,2,5,1],[17,3,1,3],[12,3,1,2],
        [8,6,4,1],[4,7,1,4],[15,7,1,4],
        [7,10,6,1],
        [3,12,3,1],[14,12,3,1],
        [2,15,4,1],[14,15,4,1],
        [9,15,2,1]
      ],
      crates:[[4,4],[5,4],[14,4],[15,4],[9,8],[10,8],[3,10],[17,10],[6,13],[13,13],[9,17],[10,17]],
      sites:{A:[15,3],B:[3,3]}, spawns:{ct:[9,2],t:[9,18]}
    },
    {
      key:'office', name:'Ofis Baskını', desc:'Kabinler, koridorlar ve cam bölmeler. Taktiksel ve sessiz ilerleme gerekir.',
      floor:'#7f8896', sky:0xb8c8d8, wall:'#8d939c', crate:'#4c5460', fog:[30,80],
      walls:[
        [2,2,4,1],[6,2,1,3],[13,2,4,1],[13,3,1,3],
        [3,6,3,1],[8,6,4,1],[14,6,3,1],
        [3,8,1,3],[8,9,1,3],[11,9,1,3],[16,8,1,3],
        [3,13,3,1],[14,13,3,1],
        [6,15,1,3],[13,15,1,3],
        [9,16,2,1]
      ],
      crates:[[4,4],[15,4],[9,8],[10,8],[4,11],[15,11],[8,14],[11,14],[9,18],[10,18]],
      sites:{A:[16,3],B:[3,3]}, spawns:{ct:[9,2],t:[9,18]}
    },
    {
      key:'train', name:'Train Yard', desc:'Uzun görüş hatları ve yüksek vagonlar. Dürbünlü silahlar avantajlı.',
      floor:'#6f8f4a', sky:0x9cc7e8, wall:'#6a7560', crate:'#8a6a3a', fog:[45,110],
      walls:[
        [2,2,5,1],[2,3,1,3],[6,3,1,2],
        [13,2,5,1],[17,3,1,3],[13,3,1,2],
        [4,7,5,1],[11,7,5,1],
        [8,9,4,1],
        [2,11,4,1],[14,11,4,1],
        [6,14,2,1],[12,14,2,1],
        [3,16,4,1],[13,16,4,1]
      ],
      crates:[[4,4],[5,4],[15,4],[16,4],[9,11],[10,11],[3,13],[17,13],[7,17],[12,17],[9,6],[11,6]],
      sites:{A:[16,3],B:[3,3]}, spawns:{ct:[9,2],t:[9,18]}
    }
  ];

  B.MODES = [
    ['bomb',      'C4 · Bomba',        'CT ve T arasında 5v5 taktiksel raunt. Bombayı kur veya çöz.'],
    ['deathmatch','Serbest Atış',      'Herkes herkese. En çok leşi toplayan kazanır.'],
    ['zombie',    'Zombi Dalgası',     'Gittikçe artan zombi dalgalarına karşı hayatta kal.'],
    ['knife',     'Bıçak Kapışması',   'Sadece bıçak. Hız ve yakın mesafe hakimiyeti.'],
    ['sniper',    'Keskin Nişancı',    'Sadece dürbünlü tüfek. Tek atış, tek ölüm.'],
    ['team',      'Takım Savaşı',      'Çevrimiçi odalarda takım halinde savaş.']
  ];

  /* yardımcılar */
  B.weaponOf = function (slot, i) {
    if (slot === 0) return B.PRIMARY[i] || B.PRIMARY[0];
    if (slot === 1) return B.SECONDARY[i] || B.SECONDARY[0];
    return B.KNIVES[i] || B.KNIVES[0];
  };
  B.skinOf = function (adminSkin, skinIdx) {
    return B.SKINS[(adminSkin === undefined ? skinIdx : adminSkin) | 0] || B.SKINS[0];
  };
  B.cellToWorld = function (gx, gz) { return [gx * 4 - 38, gz * 4 - 38]; };
})();
