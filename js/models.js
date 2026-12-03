// Sculpt Pop - original voxel sculptures.
// Every sculpture is built from simple shapes at load time, so no image files are needed.
(function () {
  'use strict';

  // Palette: picked to stay distinct for players, each color also has its own glyph.
  const PALETTE = [
    { name: 'red', hex: '#ef4646', glyph: 'circle' },
    { name: 'orange', hex: '#ff9524', glyph: 'tri' },
    { name: 'yellow', hex: '#ffd630', glyph: 'star' },
    { name: 'green', hex: '#3fc456', glyph: 'diamond' },
    { name: 'teal', hex: '#1ec8c0', glyph: 'square' },
    { name: 'blue', hex: '#3a72ff', glyph: 'plus' },
    { name: 'purple', hex: '#9a55ff', glyph: 'hex' },
    { name: 'pink', hex: '#ff6fb8', glyph: 'heart' },
    { name: 'white', hex: '#f4f0e6', glyph: 'ring' },
    { name: 'brown', hex: '#a0612f', glyph: 'cross' },
    { name: 'charcoal', hex: '#34344a', glyph: 'bars' },
  ];
  const R = 0, O = 1, Y = 2, G = 3, T = 4, B = 5, P = 6, K = 7, W = 8, N = 9, C = 10;

  function Builder() { this.m = new Map(); }
  Builder.prototype = {
    k(x, y, z) { return x + ',' + y + ',' + z; },
    put(x, y, z, c) { this.m.set(this.k(Math.round(x), Math.round(y), Math.round(z)), c); },
    del(x, y, z) { this.m.delete(this.k(x, y, z)); },
    has(x, y, z) { return this.m.has(this.k(x, y, z)); },
    get(x, y, z) { return this.m.get(this.k(x, y, z)); },
    // filled ellipsoid
    ell(cx, cy, cz, rx, ry, rz, c) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
        for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
          for (let z = Math.floor(cz - rz); z <= Math.ceil(cz + rz); z++) {
            const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 + ((z - cz) / rz) ** 2;
            if (d <= 1.0) this.put(x, y, z, typeof c === 'function' ? c(x, y, z) : c);
          }
    },
    sph(cx, cy, cz, r, c) { this.ell(cx, cy, cz, r + 0.3, r + 0.3, r + 0.3, c); },
    // vertical cylinder, radius may be a function of y
    cyl(cx, cz, y0, y1, r, c) {
      for (let y = y0; y <= y1; y++) {
        const rr = (typeof r === 'function' ? r(y) : r) + 0.35;
        for (let x = Math.floor(cx - rr); x <= Math.ceil(cx + rr); x++)
          for (let z = Math.floor(cz - rr); z <= Math.ceil(cz + rr); z++)
            if ((x - cx) ** 2 + (z - cz) ** 2 <= rr * rr) this.put(x, y, z, typeof c === 'function' ? c(x, y, z) : c);
      }
    },
    box(x0, y0, z0, x1, y1, z1, c) {
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++)
        this.put(x, y, z, typeof c === 'function' ? c(x, y, z) : c);
    },
    // recolor existing voxels
    paint(fn) {
      for (const [k, c] of this.m) {
        const [x, y, z] = k.split(',').map(Number);
        const n = fn(x, y, z, c);
        if (n === null) this.m.delete(k); else if (n !== undefined) this.m.set(k, n);
      }
    },
    // only recolor voxels on the surface
    paintSurface(fn) {
      const out = [];
      for (const [k, c] of this.m) {
        const [x, y, z] = k.split(',').map(Number);
        if (!this.has(x + 1, y, z) || !this.has(x - 1, y, z) || !this.has(x, y + 1, z) || !this.has(x, y - 1, z) || !this.has(x, y, z + 1) || !this.has(x, y, z - 1)) out.push([k, x, y, z, c]);
      }
      for (const [k, x, y, z, c] of out) { const n = fn(x, y, z, c); if (n !== undefined) this.m.set(k, n); }
    },
  };

  const hash = (x, y, z) => { let h = x * 374761393 + y * 668265263 + z * 2147483647; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

  const MODELS = [
    { id: 'toadstool', name: { en: 'Toadstool', vi: 'Nấm đỏ' }, build(b) {
      b.ell(0, 5, 0, 4.4, 3.2, 4.4, R);
      b.paint((x, y, z, c) => (y < 5 ? null : c));
      b.cyl(0, 0, 0, 4, 1.6, W);
      b.paintSurface((x, y, z, c) => (c === R && y >= 6 && hash(x >> 1, y >> 1, z >> 1) < 0.28 ? W : undefined));
    } },
    { id: 'cactus', name: { en: 'Potted Cactus', vi: 'Chậu xương rồng' }, build(b) {
      b.cyl(0, 0, 0, 3, (y) => 2.4 + y * 0.25, O);
      b.cyl(0, 0, 3, 3, 3.4, N);
      b.cyl(0, 0, 4, 11, 1.4, G);
      b.box(-4, 7, -1, -2, 7, 0, G); b.box(-4, 8, -1, -4, 9, 0, G);
      b.box(2, 6, -1, 4, 6, 0, G); b.box(4, 7, -1, 4, 8, 0, G);
      b.ell(0, 12, 0, 1.3, 1, 1.3, K);
    } },
    { id: 'snowman', name: { en: 'Snow Buddy', vi: 'Người tuyết' }, build(b) {
      b.sph(0, 3, 0, 3.6, W);
      b.sph(0, 8.5, 0, 2.7, W);
      b.cyl(0, 0, 6, 6, 2.6, R);
      b.box(2, 6, -1, 3, 4, 0, R);
      b.put(0, 9, 3, O); b.put(0, 9, 4, O); b.put(0, 9, 5, O);
      b.put(-1, 10, 2, C); b.put(1, 10, 2, C);
      b.put(0, 4, 4, C); b.put(0, 2, 4, C);
      b.cyl(0, 0, 11, 11, 2.4, C); b.cyl(0, 0, 12, 14, 1.6, C);
    } },
    { id: 'rocket', name: { en: 'Tiny Rocket', vi: 'Tên lửa tí hon' }, build(b) {
      b.cyl(0, 0, 3, 11, 2.4, W);
      b.cyl(0, 0, 12, 16, (y) => 2.4 - (y - 12) * 0.55, R);
      b.paint((x, y, z, c) => (c === W && z >= 2 && y >= 8 && y <= 10 && Math.abs(x) <= 1 ? B : undefined));
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 3; i <= 4; i++) for (let y = 1; y <= 5 - (i - 3) * 2; y++) b.put(dx * i, y + 1, dz * i, R);
      b.cyl(0, 0, 0, 2, (y) => 0.6 + y * 0.6, O);
      b.paint((x, y, z, c) => (y <= 0 && c === O ? Y : undefined));
    } },
    { id: 'strawberry', name: { en: 'Berry Bite', vi: 'Dâu tây' }, build(b) {
      b.cyl(0, 0, 0, 9, (y) => Math.min(4.2, 0.9 + y * 0.75) - (y > 7 ? (y - 7) * 0.6 : 0), R);
      b.paintSurface((x, y, z, c) => (hash(x, y, z) < 0.12 && y > 0 ? Y : undefined));
      b.cyl(0, 0, 10, 10, 2.6, G);
      for (const [dx, dz] of [[3, 0], [-3, 0], [0, 3], [0, -3]]) b.put(dx, 9, dz, G);
      b.cyl(0, 0, 11, 12, 0.4, G);
    } },
    { id: 'lighthouse', name: { en: 'Harbor Light', vi: 'Hải đăng' }, build(b) {
      b.cyl(0, 0, 0, 1, 5.2, N);
      b.paintSurface((x, y, z, c) => (hash(x, y, z) < 0.25 ? C : undefined));
      b.cyl(0, 0, 2, 13, (y) => 3.2 - (y - 2) * 0.12, (x, y) => (Math.floor((y - 2) / 3) % 2 ? W : R));
      b.cyl(0, 0, 14, 14, 2.8, C);
      b.cyl(0, 0, 15, 16, 1.8, Y);
      b.cyl(0, 0, 17, 18, (y) => 2.2 - (y - 17) * 1.2, R);
      b.box(-1, 2, 3, 1, 4, 3, N);
    } },
    { id: 'pumpkin', name: { en: 'Harvest Pumpkin', vi: 'Bí ngô' }, build(b) {
      b.ell(0, 4, 0, 6.2, 4.3, 6.2, (x, y, z) => {
        const a = Math.atan2(z, x); const rib = Math.abs(Math.sin(a * 4));
        return rib < 0.22 ? N : O;
      });
      b.paint((x, y, z, c) => (Math.sqrt(x * x + z * z) < 3.6 ? O : undefined));
      b.cyl(0, 0, 8, 10, 0.9, G);
      b.box(1, 10, 0, 2, 10, 0, G);
      b.ell(-2, 8, 1, 2, 0.7, 1.2, G);
    } },
    { id: 'planet', name: { en: 'Ringed World', vi: 'Hành tinh vành đai' }, build(b) {
      b.sph(0, 0, 0, 5, (x, y) => (Math.abs(y) % 4 < 2 ? P : K));
      for (let x = -10; x <= 10; x++) for (let z = -10; z <= 10; z++) {
        const d = Math.sqrt(x * x + z * z);
        if (d > 6.6 && d < 9.6) { const y = Math.round(z * 0.35); b.put(x, y, z, d < 8.1 ? T : W); }
      }
      b.sph(8, 6, -2, 1.6, Y);
    } },
    { id: 'teapot', name: { en: 'Tea Time', vi: 'Ấm trà' }, build(b) {
      b.ell(0, 4, 0, 5.4, 4, 5.4, T);
      b.paintSurface((x, y, z, c) => (y === 4 ? W : undefined));
      b.cyl(0, 0, 8, 8, 3.2, W); b.cyl(0, 0, 9, 9, 1.4, W); b.put(0, 10, 0, K);
      for (let i = 0; i < 5; i++) { b.put(6 + i, 3 + i, 0, T); b.put(6 + i, 4 + i, 0, T); }
      for (let a = 0; a <= Math.PI; a += 0.15) b.put(-5 - Math.round(Math.sin(a) * 3), 4 + Math.round(Math.cos(a) * 3), 0, W);
      b.cyl(0, 0, 0, 0, 3.6, W);
    } },
    { id: 'appletree', name: { en: 'Apple Tree', vi: 'Cây táo' }, build(b) {
      b.cyl(0, 0, 0, 6, 1.4, N);
      b.box(1, 5, 0, 3, 5, 0, N);
      b.sph(0, 10, 0, 5.4, G);
      b.sph(3, 8, 2, 3.2, G);
      b.paintSurface((x, y, z, c) => (c === G && hash(x, y, z) < 0.07 ? R : undefined));
      b.cyl(0, 0, 0, 0, 4.4, G);
    } },
    { id: 'penguin', name: { en: 'Waddle Penguin', vi: 'Chim cánh cụt' }, build(b) {
      b.ell(0, 5, 0, 4, 5.4, 3.6, C);
      b.ell(0, 4.5, 1.6, 2.8, 4.2, 2.4, W);
      b.sph(0, 11, 0, 3, C);
      b.box(-2, 11, 2, -1, 12, 3, W); b.box(1, 11, 2, 2, 12, 3, W);
      b.put(-1, 12, 3, C); b.put(1, 12, 3, C);
      b.box(0, 10, 3, 0, 10, 4, O); b.put(0, 10, 5, O);
      b.box(-3, 0, 1, -1, 0, 3, O); b.box(1, 0, 1, 3, 0, 3, O);
      b.ell(-4, 6, 0, 1, 3, 1.4, C); b.ell(4, 6, 0, 1, 3, 1.4, C);
    } },
    { id: 'sailboat', name: { en: 'Breezy Sailboat', vi: 'Thuyền buồm' }, build(b) {
      b.ell(0, 0, 0, 10, 0.6, 6, B);
      for (let y = 1; y <= 3; y++) b.box(-6 + y, y, -2, 6 - y + 1, y, 2, N);
      b.cyl(0, 0, 4, 16, 0.3, C);
      for (let y = 5; y <= 15; y++) for (let x = 1; x <= Math.round((15 - y) * 0.6); x++) b.put(x, y, 0, W);
      for (let y = 6; y <= 12; y++) for (let x = -1; x >= -Math.round((12 - y) * 0.5); x--) b.put(x, y, 0, K);
      b.box(1, 16, 0, 3, 16, 0, R);
      b.paintSurface((x, y, z, c) => (c === B && hash(x, y, z) < 0.15 ? T : undefined));
    } },
    { id: 'icecream', name: { en: 'Double Scoop', vi: 'Kem hai viên' }, build(b) {
      b.cyl(0, 0, 0, 8, (y) => 0.5 + y * 0.42, (x, y, z) => ((x + y + z) % 3 === 0 ? N : O));
      b.sph(0, 10.5, 0, 3.8, K);
      b.sph(0, 15, 0, 3.1, W);
      b.paintSurface((x, y, z, c) => (c === W && y >= 15 && hash(x, y, z) < 0.25 ? P : undefined));
      b.sph(0, 18.6, 0, 1, R);
      b.put(0, 20, 0, G);
    } },
    { id: 'robot', name: { en: 'Bolt Bot', vi: 'Rô bốt Bu lông' }, build(b) {
      b.box(-3, 4, -2, 3, 10, 2, W);
      b.box(-1, 7, 3, 1, 9, 3, R);
      b.box(-2, 11, -2, 2, 14, 2, B);
      b.put(-1, 13, 3, Y); b.put(1, 13, 3, Y);
      b.box(-1, 12, 3, 1, 12, 3, C);
      b.cyl(0, 0, 15, 16, 0.3, C); b.put(0, 17, 0, R);
      b.box(-3, 0, -1, -2, 3, 1, C); b.box(2, 0, -1, 3, 3, 1, C);
      b.box(-5, 6, -1, -4, 10, 1, B); b.box(4, 6, -1, 5, 10, 1, B);
      b.box(-5, 5, 0, -5, 5, 0, Y); b.box(5, 5, 0, 5, 5, 0, Y);
    } },
    { id: 'owl', name: { en: 'Night Owl', vi: 'Cú đêm' }, build(b) {
      b.box(-7, 0, -1, 7, 1, 1, N);
      b.ell(0, 7, 0, 4.4, 5.6, 4, N);
      b.ell(0, 6, 2, 3.2, 3.8, 2.4, W);
      b.paint((x, y, z, c) => (c === W && y < 6 && (x + y) % 2 === 0 ? O : undefined));
      b.cyl(-2, 3, 9, 10, 1.4, Y); b.cyl(2, 3, 9, 10, 1.4, Y);
      b.box(-2, 9, 4, -2, 10, 4, C); b.box(2, 9, 4, 2, 10, 4, C);
      b.put(0, 8, 4, O); b.put(0, 7, 4, O);
      b.box(-4, 12, -1, -3, 13, 0, N); b.box(3, 12, -1, 4, 13, 0, N);
    } },
    { id: 'whale', name: { en: 'Big Blue', vi: 'Cá voi xanh' }, build(b) {
      b.ell(0, 4, 0, 9, 4.2, 4.6, B);
      b.ell(1, 2.4, 0, 7, 2.2, 3.6, W);
      b.paint((x, y, z, c) => (c === W && y > 3 ? B : undefined));
      for (let i = 0; i < 5; i++) b.box(-9 - i, 4 + Math.floor(i / 2), -i - 1, -9 - i, 4 + Math.floor(i / 2), i + 1, B);
      b.put(6, 5, 4, C); b.put(6, 5, -4, C);
      for (let y = 9; y <= 11; y++) b.put(3, y, 0, T);
      b.put(2, 12, 0, T); b.put(4, 12, 0, T); b.put(1, 12, -1, T); b.put(5, 12, 1, T);
    } },
    { id: 'tower', name: { en: 'Castle Tower', vi: 'Tháp lâu đài' }, build(b) {
      b.cyl(0, 0, 0, 12, 4, (x, y, z) => ((x * 3 + y * 5 + z * 7) % 11 === 0 ? C : W));
      b.cyl(0, 0, 13, 13, 4.8, W);
      b.paint((x, y, z, c) => (y === 13 && Math.sqrt(x * x + z * z) > 3.8 && Math.round(Math.atan2(z, x) * 3) % 2 ? null : undefined));
      b.cyl(0, 0, 14, 20, (y) => 4.2 - (y - 14) * 0.7, P);
      b.cyl(0, 0, 21, 23, 0.2, C);
      b.box(1, 22, 0, 3, 23, 0, Y);
      b.box(-1, 0, 4, 1, 3, 4, N);
      b.box(-1, 8, 4, 1, 9, 4, B);
    } },
    { id: 'crystal', name: { en: 'Crystal Cave', vi: 'Hang pha lê' }, build(b) {
      b.ell(0, 1, 0, 8, 2.4, 7, N);
      b.paintSurface((x, y, z, c) => (hash(x, y, z) < 0.2 ? C : undefined));
      const spike = (cx, cz, h, r, c, lean) => b.cyl(cx, cz, 2, 2 + h, (y) => Math.max(0.3, r * (1 - (y - 2) / (h + 1))), c);
      spike(0, 0, 12, 2.4, P); spike(-4, 2, 8, 1.8, K); spike(4, -2, 9, 1.8, T); spike(3, 4, 6, 1.4, P); spike(-3, -4, 7, 1.6, T); spike(-6, -1, 5, 1.2, K);
    } },
    { id: 'duck', name: { en: 'Bath Duck', vi: 'Vịt cao su' }, build(b) {
      b.cyl(0, 0, 0, 0, 9, B);
      b.paintSurface((x, y, z, c) => (hash(x, y, z) < 0.18 ? T : undefined));
      b.ell(0, 4, 0, 6, 3.6, 4.6, Y);
      b.box(-7, 5, -1, -5, 7, 1, Y);
      b.sph(3, 9.5, 0, 3, Y);
      b.box(6, 9, -1, 7, 9, 1, O); b.box(6, 8, -1, 6, 8, 1, O);
      b.put(5, 11, 2, C); b.put(5, 11, -2, C);
      b.ell(0, 5, 4, 2.6, 1.6, 0.8, O); b.ell(0, 5, -4, 2.6, 1.6, 0.8, O);
    } },
    { id: 'cottage', name: { en: 'Cozy Cottage', vi: 'Nhà gỗ ấm áp' }, build(b) {
      b.box(-8, 0, -7, 8, 0, 7, G);
      b.box(-5, 1, -4, 5, 7, 4, W);
      for (let i = 0; i <= 5; i++) b.box(-6, 8 + i, -5 + i, 6, 8 + i, 5 - i, R);
      b.box(-1, 1, 5, 1, 4, 5, N);
      b.box(-4, 4, 5, -3, 5, 5, B); b.box(3, 4, 5, 4, 5, 5, B);
      b.box(3, 10, -2, 4, 14, -1, N);
      b.sph(-6, 2, 5, 1.6, G); b.sph(6, 2, 5, 1.6, G);
      b.put(-6, 3, 6, K); b.put(6, 3, 6, Y);
    } },
  ];

  // Build, recenter, and return voxel arrays for a model.
  function buildModel(index, remix) {
    const def = MODELS[index % MODELS.length];
    const b = new Builder();
    def.build(b);
    let minX = 1e9, minY = 1e9, minZ = 1e9, maxX = -1e9, maxY = -1e9, maxZ = -1e9;
    for (const k of b.m.keys()) {
      const [x, y, z] = k.split(',').map(Number);
      minX = Math.min(minX, x); minY = Math.min(minY, y); minZ = Math.min(minZ, z);
      maxX = Math.max(maxX, x); maxY = Math.max(maxY, y); maxZ = Math.max(maxZ, z);
    }
    // Remix cycles recolor sculptures so endless play keeps looking fresh.
    let map = null;
    if (remix > 0) {
      const order = [R, O, Y, G, T, B, P, K, N];
      map = order.slice();
      let s = (index + 1) * 9301 + remix * 49297;
      for (let i = map.length - 1; i > 0; i--) { s = (s * 9301 + 49297) % 233280; const j = Math.floor((s / 233280) * (i + 1)); [map[i], map[j]] = [map[j], map[i]]; }
    }
    const vox = [];
    for (const [k, c0] of b.m) {
      const [x, y, z] = k.split(',').map(Number);
      let c = c0;
      if (map && c !== W && c !== C) c = map[[R, O, Y, G, T, B, P, K, N].indexOf(c)];
      vox.push([x - minX, y - minY, z - minZ, c]);
    }
    return { def, vox, size: [maxX - minX + 1, maxY - minY + 1, maxZ - minZ + 1] };
  }

  window.CC_MODELS = { PALETTE, MODELS, buildModel };
})();
