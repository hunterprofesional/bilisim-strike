/* ============================================================
   maps.js — Harita oluşturma, çarpışma ve görüş (line-of-sight)
   ============================================================ */
(function () {
  'use strict';
  const B = window.BS = window.BS || {};
  const T = THREE;

  const texCache = {};
  function texture(base, mark, mode, repeat) {
    const key = base + '|' + mark + '|' + mode + '|' + repeat;
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = base; x.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 900; i++) {
      x.fillStyle = Math.random() < .5 ? '#00000022' : '#ffffff12';
      x.fillRect(Math.random() * 128, Math.random() * 128, 1 + Math.random() * 3, 1 + Math.random() * 3);
    }
    if (mode === 1) {
      x.strokeStyle = mark; x.lineWidth = 6; x.strokeRect(4, 4, 120, 120);
      x.beginPath(); x.moveTo(5, 5); x.lineTo(123, 123); x.stroke();
    } else if (mode === 2) {
      x.fillStyle = mark;
      for (let i = 0; i < 16; i++) {
        x.beginPath(); x.ellipse(Math.random() * 128, Math.random() * 128, 4 + Math.random() * 20, 3 + Math.random() * 8, Math.random() * 3, 0, 7); x.fill();
      }
    } else if (mark && mark !== '#0002' && mark !== '#0005') {
      x.fillStyle = mark;
      for (let i = 0; i < 10; i++) x.fillRect(Math.random() * 128, Math.random() * 128, 2 + Math.random() * 12, 1);
    }
    const t = new T.CanvasTexture(c);
    t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat, repeat);
    texCache[key] = t; return t;
  }

  function labelTexture(letter, color) {
    const key = 'L' + letter + color;
    if (texCache[key]) return texCache[key];
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    x.fillStyle = '#0000'; x.clearRect(0, 0, 128, 128);
    x.font = '900 96px Arial'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.lineWidth = 9; x.strokeStyle = '#000a'; x.strokeText(letter, 64, 68);
    x.fillStyle = color; x.fillText(letter, 64, 68);
    const t = new T.CanvasTexture(c); texCache[key] = t; return t;
  }

  const lam = o => new T.MeshLambertMaterial(o);
  const basic = o => new T.MeshBasicMaterial(o);

  const W = B.world = {
    group: null, solid: [], walls: [], sites: {}, spawns: {},
    map: null, ray: new T.Raycaster(),

    build(index, scene) {
      this.dispose();
      const M = B.MAPS[index] || B.MAPS[0];
      this.map = M;
      const g = this.group = new T.Group();
      scene.add(g);
      this.solid = []; this.walls = []; this.sites = {}; this.spawns = {};

      scene.background = new T.Color(M.sky);
      if (scene.fog) { scene.fog.color.set(M.sky); scene.fog.near = M.fog[0]; scene.fog.far = M.fog[1]; }

      /* zemin */
      const groundMat = lam({ map: texture(M.floor, '#0002', 0, 16) });
      const ground = new T.Mesh(new T.PlaneGeometry(80, 80), groundMat);
      ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
      g.add(ground); this.walls.push(ground);

      const wallMat = lam({ map: texture(M.wall, '#0005', 1, 1) });
      const crateMat = lam({ map: texture(M.crate, '#0005', 1, 1) });

      const addBlock = (x, z, w, d, h, mat) => {
        const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), mat);
        mesh.position.set(x, h / 2, z);
        mesh.castShadow = mesh.receiveShadow = true;
        g.add(mesh); this.walls.push(mesh);
        this.solid.push({ x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, h });
        return mesh;
      };
      /* dış sınırlar */
      for (const s of [-1, 1]) {
        addBlock(s * 40.5, 0, 1, 82, 6, wallMat);
        addBlock(0, s * 40.5, 82, 1, 6, wallMat);
      }
      /* iç duvarlar */
      for (const [gx, gz, cw, cd, h] of M.walls) {
        const [x, z] = B.cellToWorld(gx + (cw - 1) / 2, gz + (cd - 1) / 2);
        addBlock(x, z, cw * 4, cd * 4, h || 4.4, wallMat);
      }
      /* sandıklar */
      for (const [gx, gz] of M.crates) {
        const [x, z] = B.cellToWorld(gx, gz);
        addBlock(x, z, 2.4, 2.4, 1.5, crateMat).userData.crate = true;
      }
      /* bomba alanları */
      for (const k of ['A', 'B']) {
        const [gx, gz] = M.sites[k], [x, z] = B.cellToWorld(gx, gz);
        this.sites[k] = [x, z];
        const size = 8.5;
        const mark = new T.Mesh(new T.PlaneGeometry(size, size), basic({
          map: labelTexture(k, k === 'A' ? '#ffb057' : '#6fc8ff'),
          transparent: true, opacity: .42, depthWrite: false
        }));
        mark.rotation.x = -Math.PI / 2; mark.position.set(x, .035, z); g.add(mark);
        const ring = new T.Mesh(new T.RingGeometry(size / 2 - .12, size / 2, 40), basic({
          color: k === 'A' ? 0xff7a2f : 0x4aa8ff, transparent: true, opacity: .5, side: T.DoubleSide
        }));
        ring.rotation.x = -Math.PI / 2; ring.position.set(x, .04, z); g.add(ring);
      }
      for (const k of ['ct', 't']) {
        const [gx, gz] = M.spawns[k];
        this.spawns[k] = B.cellToWorld(gx, gz);
      }
      /* çevre binaları (az sayıda, sadece siluet) */
      const far = lam({ color: new T.Color(M.wall).multiplyScalar(.65) });
      for (let side = 0; side < 4; side++) {
        const grp = new T.Group(); grp.rotation.y = side * Math.PI / 2; g.add(grp);
        for (let x = -44; x <= 44; x += 16) {
          const h = 8 + Math.random() * 14;
          const b = new T.Mesh(new T.BoxGeometry(13, h, 7), far);
          b.position.set(x, h / 2, -48); grp.add(b);
        }
      }
      /* aydınlatma noktaları */
      const lampMat = basic({ color: 0xffe7b0 });
      for (const [x, z] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) {
        const pole = new T.Mesh(new T.CylinderGeometry(.08, .1, 4, 6), lam({ color: 0x2a3040 }));
        pole.position.set(x, 2, z); g.add(pole);
        const l = new T.Mesh(new T.SphereGeometry(.22, 8, 6), lampMat);
        l.position.set(x, 4.1, z); g.add(l);
      }
      return this;
    },

    dispose() {
      if (!this.group) return;
      this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
      this.group.parent && this.group.parent.remove(this.group);
      this.group = null;
    },

    /* AABB çarpışması: göz yüksekliği y'ye göre */
    hits(x, y, z, r) {
      return this.solid.some(s => y < s.h - .05 && x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r);
    },
    move(p, dx, dz, r) {
      if (!this.hits(p.x + dx, p.y, p.z, r)) p.x += dx;
      if (!this.hits(p.x, p.y, p.z + dz, r)) p.z += dz;
    },
    floorAt(x, z, r) {
      let f = 0;
      for (const s of this.solid) {
        if (x > s.x0 - r && x < s.x1 + r && z > s.z0 - r && z < s.z1 + r) f = Math.max(f, s.h);
      }
      return f;
    },
    sees(from, to) {
      const d = to.clone().sub(from), len = d.length();
      this.ray.set(from, d.normalize());
      const hit = this.ray.intersectObjects(this.walls, false)[0];
      return !hit || hit.distance > len - .1;
    },
    /* ızgara hücresi → dünya (bot yol bulma için) */
    toCell(x, z) { return [Math.max(0, Math.min(19, Math.round((x + 38) / 4))), Math.max(0, Math.min(19, Math.round((z + 38) / 4)))]; },
    fromCell(c, r) { return B.cellToWorld(c, r); },
    blocked(c, r) {
      if (c < 0 || r < 0 || c > 19 || r > 19) return true;
      const [x, z] = this.fromCell(c, r);
      return this.hits(x, .5, z, .8);
    }
  };
})();
