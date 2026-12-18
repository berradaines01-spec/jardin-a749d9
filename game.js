// ============================================================
//  Le jardin des souvenirs — jeu (vue du dessus, style Stardew Valley)
//  - un chemin en serpentin, 11 chapitres, ~37 étapes (souvenirs)
//  - chaque étape = un lieu (décor + monument) et plusieurs photos
// ============================================================
(function () {
  'use strict';
  const C = window.CONFIG, S = window.Sprites, ST = window.STORY, LM = window.Landmarks || {};
  const T = 16, MW = 62, MH = 64, VW = 320, VH = 180;
  const SPEED = 70;

  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  canvas.width = VW; canvas.height = VH;
  ctx.imageSmoothingEnabled = false;
  const $ = (id) => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  function R(x, y, w, h, col) { ctx.fillStyle = col; ctx.fillRect(Math.round(x), Math.round(y), w, h); }
  const rnd = S.rngMaker(20241214);
  const lm = (name, arg) => (LM[name] ? LM[name](arg) : null);

  // ------------------------------------------------------------
  //  HISTOIRE : chapitres -> étapes
  // ------------------------------------------------------------
  const chapters = ST.chapters;
  const stops = [];
  chapters.forEach((ch, ci) => ch.stops.forEach((st, si) => {
    stops.push(Object.assign(st, { ch: ci, first: si === 0, seen: false, bloom: 0, idx: stops.length }));
  }));
  const NS = stops.length;
  const TOTAL_PHOTOS = stops.reduce((a, s) => a + s.photos.length, 0);

  // ------------------------------------------------------------
  //  CHEMIN (serpentin)
  // ------------------------------------------------------------
  const PTS = [[3, 59], [57, 59], [57, 46], [4, 46], [4, 33], [57, 33], [57, 20], [4, 20], [4, 7], [58, 7]]
    .map(([x, y]) => [x * T + 8, y * T + 8]);
  const segs = [];
  let PATH_LEN = 0;
  for (let i = 0; i < PTS.length - 1; i++) {
    const a = PTS[i], b = PTS[i + 1];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    segs.push({ a, b, len, s0: PATH_LEN, dx: (b[0] - a[0]) / len, dy: (b[1] - a[1]) / len });
    PATH_LEN += len;
  }
  function nearest(px, py) {
    let best = null;
    segs.forEach((sg, k) => {
      const t = clamp((px - sg.a[0]) * sg.dx + (py - sg.a[1]) * sg.dy, 0, sg.len);
      const qx = sg.a[0] + sg.dx * t, qy = sg.a[1] + sg.dy * t;
      const d = Math.hypot(px - qx, py - qy);
      if (!best || d < best.d) best = { d, s: sg.s0 + t, qx, qy, k, horiz: Math.abs(sg.dx) > 0.5 };
    });
    return best;
  }
  function pointAt(s) {
    s = clamp(s, 0, PATH_LEN);
    for (const sg of segs) {
      if (s <= sg.s0 + sg.len + 0.001) {
        const t = s - sg.s0;
        return { x: sg.a[0] + sg.dx * t, y: sg.a[1] + sg.dy * t, dx: sg.dx, dy: sg.dy, horiz: Math.abs(sg.dx) > 0.5 };
      }
    }
    const l = segs[segs.length - 1];
    return { x: l.b[0], y: l.b[1], dx: l.dx, dy: l.dy, horiz: true };
  }

  // positions des étapes le long du chemin
  // les étapes sont posées sur les longues lignes droites, loin des virages
  const FREE_M = 150;
  const freeIv = segs.filter((sg) => Math.abs(sg.dx) > 0.5).map((sg) => [sg.s0 + FREE_M, sg.s0 + sg.len - FREE_M]);
  const freeLen = freeIv.reduce((a, iv) => a + iv[1] - iv[0], 0);
  stops.forEach((st, i) => {
    let u = (i + 0.5) / NS * freeLen;
    for (const iv of freeIv) { const L = iv[1] - iv[0]; if (u <= L) { st.s = iv[0] + u; break; } u -= L; }
  });
  const bounds = stops.map((st, i) => (i === 0 ? 0 : (stops[i - 1].s + st.s) / 2));
  function zoneOf(s) { let z = 0; for (let i = 0; i < NS; i++) if (s >= bounds[i]) z = i; return z; }
  const chapterStart = chapters.map((ch, ci) => bounds[stops.findIndex((s) => s.ch === ci)]);

  // ------------------------------------------------------------
  //  BIOMES (décors)
  // ------------------------------------------------------------
  const G3 = (a, b, c) => [a, b, c];
  const BIOMES = {
    meadow: { lawn: G3('#6fbd5b', '#69b657', '#76c363'), outer: G3('#4b9145', '#448a40', '#509a4a'), path: G3('#dcc590', '#d6be88', '#e2cc98'), pd: '#c4a974', pl: '#f3e6c0', pe: ['#9c8150', '#c3a96f'], deco: 'flowers', outerKind: 'trees', trees: ['pink', 'green', 'pink', 'green', 'dark'] },
    forest: { lawn: G3('#5fae4f', '#58a64a', '#66b556'), outer: G3('#3f853c', '#397d38', '#468f42'), path: G3('#d2b883', '#ccb07b', '#d9c08b'), pd: '#b69a68', pl: '#ecdcb0', pe: ['#8e7646', '#b59c62'], deco: 'flowers', outerKind: 'trees', trees: ['green', 'dark', 'dark', 'green', 'autumn'] },
    alps: { lawn: G3('#7cc965', '#75c15e', '#83d06d'), outer: G3('#4f9a48', '#488f42', '#56a24e'), path: G3('#dccf9e', '#d6c897', '#e3d8aa'), pd: '#c4b27c', pl: '#f5ecc8', pe: ['#9c8a55', '#c7b97d'], deco: 'flowers', outerKind: 'trees', trees: ['green', 'dark', 'green', 'dark'], houses: 'tudor' },
    final: { lawn: G3('#6fbd5b', '#69b657', '#76c363'), outer: G3('#4b9145', '#448a40', '#509a4a'), path: G3('#e0c690', '#dabe88', '#e6cd98'), pd: '#c4a974', pl: '#f6e0d0', pe: ['#9c8150', '#c3a96f'], deco: 'flowers', outerKind: 'trees', trees: ['pink', 'pink', 'green', 'autumn', 'pink'] },
    bridge: { lawn: G3('#74bf62', '#6eb85c', '#7bc869'), outer: G3('#3b7fae', '#3978a6', '#4087b6'), path: G3('#cfc5b0', '#c8bea9', '#d6ccb8'), pd: '#aaa08b', pl: '#ebe3d1', pe: ['#8a8070', '#b3a995'], deco: 'flowers', outerKind: 'sea', sea: true, water: ['#3d86bd', '#377db2'], foam: ['#d7eefc', '#86bde0'] },
    paris: { lawn: G3('#bdb6aa', '#b5aea2', '#c5beb3'), outer: G3('#8d877d', '#857f75', '#948e84'), path: G3('#dcd5c6', '#d5cebf', '#e3dccd'), pd: '#b9b1a1', pl: '#f1ebdc', pe: ['#857d6e', '#b7af9f'], deco: 'cobble', outerKind: 'buildings', southWater: true, water: ['#5d8fae', '#55859f'], foam: ['#cfe6ef', '#8db6c9'], lamp: 'paris' },
    beach: { lawn: G3('#f0dba3', '#ebd49a', '#f5e2b0'), outer: G3('#e0c88c', '#dac182', '#e6cf96'), path: G3('#dbbf80', '#d5b878', '#e1c78c'), pd: '#c4a566', pl: '#f7ebc4', pe: ['#b39455', '#cdb072'], deco: 'shells', outerKind: 'sea', sea: true, water: ['#46b3d9', '#3fa7cf'], foam: ['#f1fbff', '#9fdcf0'] },
    lagoon: { lawn: G3('#cfe093', '#c7d88a', '#d6e79b'), outer: G3('#4aa0c8', '#4398c0', '#51a8d0'), path: G3('#e0c98f', '#dac288', '#e7d29a'), pd: '#c4a974', pl: '#f4e9c4', pe: ['#a68a54', '#cdb274'], deco: 'tufts', outerKind: 'sea', sea: true, water: ['#4aa6cc', '#429dc3'], foam: ['#e3f5fa', '#9ccfe3'] },
    winter: { lawn: G3('#f2f7fb', '#e9f0f7', '#f8fbfe'), outer: G3('#dbe5f0', '#d3deeb', '#e2ebf5'), path: G3('#c9d4e1', '#c1ccda', '#d1dbe7'), pd: '#aebccd', pl: '#eef4fa', pe: ['#98a6b8', '#b5c1d0'], deco: 'snow', outerKind: 'snowtrees', trees: ['dark', 'green'], lamp: 'paris' },
    maroc: { lawn: G3('#e8cd96', '#e2c48c', '#eed49f'), outer: G3('#c99f63', '#c29859', '#d0a76c'), path: G3('#d7b078', '#d0a870', '#ddb884'), pd: '#b98f55', pl: '#f0d8a8', pe: ['#a47c45', '#c79e63'], deco: 'dots', outerKind: 'medina' },
    vegas: { lawn: G3('#e3ab6a', '#dba262', '#ebb577'), outer: G3('#b9824a', '#b27b44', '#c08a52'), path: G3('#96918c', '#8e8984', '#9e9994'), pd: '#6f6b67', pl: '#b9b4ae', pe: ['#55524f', '#aaa49d'], deco: 'cracks', outerKind: 'skyscrapers', lamp: 'paris' },
  };
  const biomeKeys = Object.keys(BIOMES);

  // ------------------------------------------------------------
  //  CARTE : 0 chemin, 1 pelouse, 2 extérieur (solide), 3 eau (solide)
  // ------------------------------------------------------------
  const kind = new Uint8Array(MW * MH), dist = new Float32Array(MW * MH);
  const tBiome = new Array(MW * MH), tSouth = new Uint8Array(MW * MH), tHoriz = new Uint8Array(MW * MH);
  for (let ty = 0; ty < MH; ty++) {
    for (let tx = 0; tx < MW; tx++) {
      const cx = tx * T + 8, cy = ty * T + 8;
      const n = nearest(cx, cy);
      const d = n.d / T, i = ty * MW + tx;
      const bk = stops[zoneOf(n.s)].biome, b = BIOMES[bk];
      dist[i] = d; tBiome[i] = bk; tHoriz[i] = n.horiz ? 1 : 0;
      const south = (cy - n.qy) > 20 && n.horiz;
      tSouth[i] = south ? 1 : 0;
      let k = d <= 1.5 ? 0 : d <= 3.5 ? 1 : 2;
      if (k === 2 && (b.sea || (b.southWater && south))) k = 3;
      kind[i] = k;
    }
  }
  const K = (tx, ty) => (tx < 0 || ty < 0 || tx >= MW || ty >= MH) ? 2 : kind[ty * MW + tx];
  const tileSolid = (tx, ty) => K(tx, ty) >= 2;

  // ------------------------------------------------------------
  //  PERSONNAGES & SPRITES
  // ------------------------------------------------------------
  const him = S.buildCharacter(C.him), her = S.buildCharacter(C.her), hug = S.buildHug(C.him, C.her);
  const TREES = {};
  ['green', 'dark', 'pink', 'autumn'].forEach((k) => { TREES[k] = [1, 2, 3].map((v) => S.tree(k, v * 13 + k.length)); });
  const BUSHES = [S.bush(3), S.bush(8)];
  const LAMP = S.lamp(), BENCH = S.bench(), ROCK = S.rock(), REED = S.reed(), SIGN = S.sign(), ARCH = S.arch();
  const HER = { x: 56 * T + 8, y: 7 * T + 12 };
  const START = { x: 3 * T + 8, y: 59 * T + 12 };

  // ------------------------------------------------------------
  //  SOL (pré-rendu)
  // ------------------------------------------------------------
  const ground = document.createElement('canvas');
  ground.width = MW * T; ground.height = MH * T;
  const g = ground.getContext('2d'); g.imageSmoothingEnabled = false;
  const gR = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  function gflower(x, y, col) { gR(x, y - 1, 1, 3, col); gR(x - 1, y, 3, 1, col); gR(x, y, 1, 1, '#ffe066'); }
  const FLOWER_COLS = ['#ff9ec0', '#ffd24a', '#ffffff', '#b59bff', '#ff7a7a', '#7ad0ff', '#ffb27a'];

  for (let ty = 0; ty < MH; ty++) {
    for (let tx = 0; tx < MW; tx++) {
      const i = ty * MW + tx, k = kind[i], x = tx * T, y = ty * T, b = BIOMES[tBiome[i]];
      const h = Math.floor(rnd() * 3);
      if (k === 0) {
        gR(x, y, T, T, b.path[h]);
        if (b.deco === 'cobble') {
          for (let r = 0; r < 4; r++) { gR(x, y + r * 4 + 3, T, 1, b.pd); const o = (r % 2) * 4; for (let c = 0; c < 4; c++) gR(x + o + c * 8, y + r * 4, 1, 3, b.pd); }
        } else {
          for (let q = 0; q < 4; q++) gR(x + Math.floor(rnd() * 14), y + Math.floor(rnd() * 14), 2, 1, b.pd);
          for (let q = 0; q < 3; q++) gR(x + Math.floor(rnd() * 14), y + Math.floor(rnd() * 14), 1, 1, b.pl);
        }
        const nb = [[0, -1, 'u'], [0, 1, 'd'], [-1, 0, 'l'], [1, 0, 'r']];
        for (const [dx, dy, s] of nb) {
          if (K(tx + dx, ty + dy) !== 0) {
            if (s === 'u') { gR(x, y, T, 1, b.pe[0]); gR(x, y + 1, T, 1, b.pe[1]); }
            if (s === 'd') { gR(x, y + T - 1, T, 1, b.pe[0]); gR(x, y + T - 2, T, 1, b.pe[1]); }
            if (s === 'l') { gR(x, y, 1, T, b.pe[0]); gR(x + 1, y, 1, T, b.pe[1]); }
            if (s === 'r') { gR(x + T - 1, y, 1, T, b.pe[0]); gR(x + T - 2, y, 1, T, b.pe[1]); }
          }
        }
      } else if (k === 3) {
        const w = b.water || ['#46b3d9', '#3fa7cf'];
        gR(x, y, T, T, (tx + ty) % 2 ? w[0] : w[1]);
        const f = b.foam || ['#f1fbff', '#9fdcf0'];
        for (const [dx, dy, s] of [[0, -1, 'u'], [0, 1, 'd'], [-1, 0, 'l'], [1, 0, 'r']]) {
          if (K(tx + dx, ty + dy) !== 3) {
            if (s === 'u') { gR(x, y, T, 1, f[0]); gR(x, y + 1, T, 1, f[1]); }
            if (s === 'd') { gR(x, y + T - 1, T, 1, f[0]); gR(x, y + T - 2, T, 1, f[1]); }
            if (s === 'l') { gR(x, y, 1, T, f[0]); gR(x + 1, y, 1, T, f[1]); }
            if (s === 'r') { gR(x + T - 1, y, 1, T, f[0]); gR(x + T - 2, y, 1, T, f[1]); }
          }
        }
      } else {
        const pal = k === 2 ? b.outer : b.lawn;
        gR(x, y, T, T, pal[h]);
        const dec = b.deco;
        if (dec === 'cobble' && k === 1) {
          for (let r = 0; r < 4; r++) { gR(x, y + r * 4 + 3, T, 1, '#a39c90'); const o = (r % 2) * 4; for (let c = 0; c < 4; c++) gR(x + o + c * 8, y + r * 4, 1, 3, '#a39c90'); }
        } else if (dec === 'snow') {
          for (let q = 0; q < 4; q++) { gR(x + Math.floor(rnd() * 14), y + Math.floor(rnd() * 14), 2, 1, '#ffffff'); gR(x + Math.floor(rnd() * 14), y + Math.floor(rnd() * 14), 1, 1, '#c6dcf2'); }
        } else if (dec === 'shells' && k === 1) {
          if (rnd() < 0.5) gR(x + Math.floor(rnd() * 14), y + Math.floor(rnd() * 14), 2, 1, '#fff3e0');
          if (rnd() < 0.18) { const sx = x + 2 + Math.floor(rnd() * 12), sy = y + 2 + Math.floor(rnd() * 12); gR(sx, sy, 2, 2, '#ffb0a0'); gR(sx, sy, 1, 1, '#ff8f7a'); }
          if (rnd() < 0.6) gR(x + Math.floor(rnd() * 14), y + Math.floor(rnd() * 14), 2, 1, '#e4c98a');
        } else if (dec === 'dots' || dec === 'cracks') {
          for (let q = 0; q < 4; q++) gR(x + Math.floor(rnd() * 14), y + Math.floor(rnd() * 14), 2, 1, dec === 'dots' ? '#c9a468' : '#b8844a');
        } else if (dec === 'tufts' && k === 1) {
          for (let q = 0; q < 3; q++) { const px = x + Math.floor(rnd() * 14), py = y + 1 + Math.floor(rnd() * 14); gR(px, py, 2, 1, '#9ab85a'); gR(px, py - 1, 1, 1, '#b8d575'); }
          if (rnd() < 0.15) gflower(x + 3 + Math.floor(rnd() * 10), y + 3 + Math.floor(rnd() * 10), '#ffe066');
        } else {
          const n = k === 2 ? 6 : 4;
          for (let q = 0; q < n; q++) {
            const px = x + Math.floor(rnd() * 14), py = y + 1 + Math.floor(rnd() * 14);
            gR(px, py, 2, 1, k === 2 ? '#3b7c39' : '#58a64a'); gR(px, py - 1, 1, 1, k === 2 ? '#5aa352' : '#8ad675');
          }
          if (k === 1 && dist[i] > 1.8 && rnd() < 0.3 && (dec === 'flowers')) {
            const c = 1 + Math.floor(rnd() * 3);
            for (let q = 0; q < c; q++) gflower(x + 2 + Math.floor(rnd() * 12), y + 2 + Math.floor(rnd() * 12), FLOWER_COLS[Math.floor(rnd() * FLOWER_COLS.length)]);
          }
        }
      }
    }
  }
  // parterre de fleurs autour de l'arche finale
  for (let q = 0; q < 220; q++) {
    const ang = rnd() * Math.PI * 2, r = 14 + rnd() * 70;
    const fx = Math.round(HER.x - 4 + Math.cos(ang) * r * 1.2), fy = Math.round(HER.y + 6 + Math.sin(ang) * r * 0.7);
    if (K(Math.floor(fx / T), Math.floor(fy / T)) >= 2) continue;
    gflower(fx, fy, ['#ff6f91', '#ffb3c7', '#ffffff', '#ff4d6d', '#ffd24a'][Math.floor(rnd() * 5)]);
  }
  for (let q = 0; q < 80; q++) gR(Math.round(HER.x - 90 + rnd() * 100), Math.round(HER.y - 10 + rnd() * 26), 2, 1, ['#ffb3c7', '#ff8fab', '#ffd6e2'][q % 3]);

  // ------------------------------------------------------------
  //  OBJETS
  // ------------------------------------------------------------
  const objs = [], colliders = [];
  function addObj(spr, x, y, col, extra) {
    if (!spr) return null;
    const o = Object.assign({ x, y, spr, col: col || null }, extra || {});
    objs.push(o);
    if (col) colliders.push([x + col[0], y + col[1], col[2], col[3]]);
    return o;
  }
  const hash = (a, b) => { let h = (a * 73856093) ^ (b * 19349663); h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const snowTrees = [0, 1, 2].map((v) => lm('snowTree', v));
  const haussmann = [0, 1, 2].map((v) => lm('haussmann', v));
  const skyscr = [0, 1, 2].map((v) => lm('skyscraper', v));
  const palms = [0, 1, 2].map((v) => lm('palm', v));
  const parasols = [0, 1, 2, 3].map((v) => lm('parasol', v));
  const sailboat = lm('sailboat'), medina = lm('medina'), tudor = lm('tudor'), cactus = lm('adobeCactus'), snowBush = lm('snowBush');
  const lampParis = lm('streetLampParis'), flowerPots = [0, 1, 2].map((v) => lm('flowerPot', v));

  // extérieur (arbres, immeubles, maisons…)
  for (let ty = 0; ty < MH; ty++) {
    for (let tx = 0; tx < MW; tx++) {
      const i = ty * MW + tx, k = kind[i];
      const bk = tBiome[i], b = BIOMES[bk], d = dist[i], horiz = tHoriz[i] === 1;
      const px = tx * T + 8, py = ty * T + 14;
      if (k === 3) {
        // reflets : roseaux, voiliers au large
        let shore = false;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (K(tx + dx, ty + dy) !== 3) shore = true;
        if (shore && bk === 'lagoon' && rnd() < 0.3) addObj(REED, px, py, null);
        else if (!shore && sailboat && bk !== 'paris' && rnd() < 0.012) addObj(sailboat, px, py, null, { boat: true });
        continue;
      }
      if (k !== 2) continue;
      let nearLawn = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (K(tx + dx, ty + dy) === 1) nearLawn = true;
      const ok = b.outerKind;
      const jx = Math.floor(rnd() * 9) - 4, jy = Math.floor(rnd() * 5) - 2;
      if (ok === 'trees' || ok === 'snowtrees') {
        if (rnd() < (nearLawn ? 0.95 : 0.6)) {
          if (ok === 'snowtrees' && snowTrees[0]) addObj(snowTrees[Math.floor(rnd() * 3)], px + jx, py + jy, null);
          else {
            const kd = b.trees[Math.floor(rnd() * b.trees.length)];
            addObj(TREES[kd][Math.floor(rnd() * 3)], px + jx, py + jy, null);
          }
          if (b.houses === 'tudor' && tudor && nearLawn && rnd() < 0.05 && !tSouth[i]) addObj(tudor, px, py, null);
        }
      } else if (ok === 'buildings' || ok === 'skyscrapers' || ok === 'medina') {
        const first = d <= 4.6;
        const sprList = ok === 'buildings' ? haussmann : ok === 'skyscrapers' ? skyscr : [medina];
        const sp = sprList[(tx * 7 + ty * 3) % sprList.length];
        const step = ok === 'medina' ? 3 : (horiz ? 3 : 6);
        const gridOk = horiz ? (tx % 3 === 0) : (ty % step === 0);
        const tall = ok !== 'medina';
        if (first && gridOk && sp && !(tall && tSouth[i])) addObj(sp, px, py, null);
        else if (!first && rnd() < 0.25) addObj(TREES.dark[Math.floor(rnd() * 3)], px + jx, py + jy, null);
        else if (first && !gridOk && ok === 'medina' && palms[0] && rnd() < 0.2) addObj(palms[Math.floor(rnd() * 3)], px, py, null);
        else if (first && !gridOk && ok === 'skyscrapers' && cactus && rnd() < 0.25) addObj(cactus, px, py, null);
      }
    }
  }
  // pelouse : buissons, palmiers, parasols, cactus…
  for (let ty = 0; ty < MH; ty++) {
    for (let tx = 0; tx < MW; tx++) {
      const i = ty * MW + tx;
      if (kind[i] !== 1) continue;
      const bk = tBiome[i], d = dist[i], px = tx * T + 8, py = ty * T + 15;
      const nearEnd = Math.hypot(tx * T - HER.x, ty * T - HER.y) < 110;
      const nearStart = Math.hypot(tx * T - START.x, ty * T - START.y) < 40;
      if (nearEnd || nearStart || d < 2.3) continue;
      const r = rnd();
      if (bk === 'beach' || bk === 'lagoon') {
        if (r < 0.05 && palms[0]) addObj(palms[Math.floor(rnd() * 3)], px, py, [-5, -5, 10, 5]);
        else if (r < 0.09 && parasols[0] && bk === 'beach') addObj(parasols[Math.floor(rnd() * 4)], px, py, [-9, -5, 18, 5]);
        else if (r < 0.11) addObj(ROCK, px, py - 1, [-6, -4, 12, 4]);
      } else if (bk === 'winter') {
        if (r < 0.07 && snowBush) addObj(snowBush, px, py, [-10, -6, 20, 6]);
        else if (r < 0.09) addObj(ROCK, px, py - 1, [-6, -4, 12, 4]);
      } else if (bk === 'vegas') {
        if (r < 0.06 && cactus) addObj(cactus, px, py, [-5, -5, 10, 5]);
        else if (r < 0.09) addObj(ROCK, px, py - 1, [-6, -4, 12, 4]);
      } else if (bk === 'maroc') {
        if (r < 0.05 && palms[0]) addObj(palms[Math.floor(rnd() * 3)], px, py, [-5, -5, 10, 5]);
        else if (r < 0.08 && flowerPots[0]) addObj(flowerPots[Math.floor(rnd() * 3)], px, py, [-5, -4, 10, 4]);
      } else if (bk === 'paris') {
        if (r < 0.05 && flowerPots[0]) addObj(flowerPots[Math.floor(rnd() * 3)], px, py, [-5, -4, 10, 4]);
      } else {
        if (r < 0.07) addObj(BUSHES[Math.floor(rnd() * 2)], px, py, [-11, -6, 22, 6]);
        else if (r < 0.09) addObj(ROCK, px, py - 1, [-6, -4, 12, 4]);
      }
    }
  }
  // lampadaires
  const lamps = [];
  for (let s = 70, n = 0; s < PATH_LEN - 40; s += 110, n++) {
    const p = pointAt(s), side = n % 2 ? 1 : -1;
    const lx = p.x + (-p.dy) * side * T * 2.3, ly = p.y + p.dx * side * T * 2.3 + 10;
    if (K(Math.floor(lx / T), Math.floor(ly / T)) !== 1) continue;
    if (PTS.some((c) => Math.hypot(c[0] - p.x, c[1] - p.y) < 7 * T)) continue;
    const bk = tBiome[Math.floor(ly / T) * MW + Math.floor(lx / T)];
    const useParis = BIOMES[bk].lamp === 'paris' && lampParis;
    lamps.push(addObj(useParis ? lampParis : LAMP, lx, ly, [-3, -3, 6, 3], { lamp: true, lampH: useParis ? 34 : 28 }));
  }

  // panneaux-souvenirs + monuments par étape
  const BIG = new Set(['eiffel', 'fourviere', 'castle', 'tudor', 'lighthouse', 'goldenGate', 'vegasSign', 'cinema', 'medina', 'muralWall', 'school',
    'notreDameGarde', 'tourHassan', 'niceSign', 'strasbourgCathedral', 'fernsehturm', 'vesuvius', 'palmaCathedral', 'alcazaba', 'satherTower', 'hecChateau']);
  stops.forEach((st, i) => {
    const p = pointAt(st.s);
    const side = i % 2 ? 1 : -1;     // pour les tronçons verticaux : ouest/est en alternance
    const dirx = p.horiz ? Math.sign(p.dx) : 0, diry = p.horiz ? 0 : Math.sign(p.dy);
    // vecteur "côté" (nord pour l'horizontal)
    const off = (dist_t, along) => p.horiz
      ? { x: p.x + dirx * along, y: p.y - dist_t * T }
      : { x: p.x + side * dist_t * T, y: p.y + diry * along };
    const offOpp = (dist_t, along) => p.horiz
      ? { x: p.x + dirx * along, y: p.y - dist_t * T }
      : { x: p.x - side * dist_t * T, y: p.y + diry * along };
    const sp = off(2.1, 0);
    st.sx = sp.x; st.sy = sp.y + 8; st.cx = p.x; st.cy = p.y + 4;
    addObj(SIGN, st.sx, st.sy, [-4, -3, 8, 3]);
    // petit banc
    if (i % 3 === 1) {
      const bp = offOpp(2.5, -52);
      const bpt = p.horiz ? { x: bp.x, y: p.y + 2.5 * T + 10 } : { x: bp.x, y: bp.y + 10 };
      if (K(Math.floor(bpt.x / T), Math.floor(bpt.y / T)) === 1) addObj(BENCH, bpt.x, bpt.y, [-14, -7, 28, 7]);
    }
    // monuments
    let bigN = 0, smallN = 0;
    const bigW = (st.landmarks || []).filter((n) => BIG.has(n)).map((n) => lm(n)).filter(Boolean).map((sp) => sp.c.width);
    const GAP = 6, totW = bigW.reduce((a, b) => a + b, 0) + GAP * Math.max(0, bigW.length - 1);
    let cursor = -totW / 2;
    (st.landmarks || []).forEach((name) => {
      if (name === 'sailboat') {
        const sp2 = sailboat; if (!sp2) return;
        const q = p.horiz ? { x: p.x - dirx * 30, y: p.y + 5.4 * T } : { x: p.x - side * 5.4 * T, y: p.y - 30 * diry };
        addObj(sp2, q.x, q.y, null, { boat: true });
        return;
      }
      const spr = name === 'teddy' ? lm('teddy') : name === 'heartBalloon' ? lm('heartBalloon') : name === 'towel' ? lm('towel')
        : name === 'palm' ? palms[0] : name === 'parasol' ? parasols[1] : name === 'snowman' ? lm('snowman')
        : name === 'flowerPot' ? flowerPots[1] : lm(name);
      if (!spr) return;
      if (BIG.has(name)) {
        const w = spr.c.width, along = cursor + w / 2; cursor += w + GAP; bigN++;
        const qq = p.horiz ? offOpp(3.1, along) : { x: p.x - side * 3.1 * T, y: p.y + diry * along };
        addObj(spr, qq.x, qq.y, [-Math.floor(spr.c.width / 4), -4, Math.floor(spr.c.width / 2), 4]);
      } else {
        const q = offOpp(2.8, 40 + smallN * 30); smallN++;
        const qq = p.horiz ? q : { x: p.x - side * 2.8 * T, y: p.y + diry * (40 + (smallN - 1) * 30) };
        addObj(spr, qq.x, qq.y + (p.horiz ? 8 : 6), [-5, -4, 10, 4]);
      }
    });
  });
  // doudou à l'entrée
  addObj(lm('teddy'), START.x + 34, START.y - 4, [-6, -5, 12, 5]);
  const arch = { x: HER.x, y: HER.y + 8 };

  // chips à ramasser (une par chapitre, sur le bord du chemin)
  const chips = chapters.map((ch, ci) => {
    const first = stops.findIndex((s) => s.ch === ci);
    const s = ci === 0 ? stops[0].s * 0.45 : (stops[first - 1].s + stops[first].s) / 2;
    const p = pointAt(s);
    const side = ci % 2 ? 1 : -1;
    return { x: p.x + (p.horiz ? 0 : side * 17), y: p.y + 8 + (p.horiz ? -side * 17 : 0), got: false, ph: ci };
  });
  const CHIPS = lm('chips');

  // ------------------------------------------------------------
  //  AMBIANCE
  // ------------------------------------------------------------
  const lawnTiles = [];
  for (let ty = 0; ty < MH; ty++) for (let tx = 0; tx < MW; tx++) if (kind[ty * MW + tx] <= 1) lawnTiles.push([tx, ty]);
  const flies = [], butterflies = [], petals = [];
  for (let i = 0; i < 160; i++) { const [tx, ty] = lawnTiles[Math.floor(rnd() * lawnTiles.length)]; flies.push({ x: tx * T + rnd() * T, y: ty * T + rnd() * T, ph: rnd() * 10 }); }
  for (let i = 0; i < 50; i++) { const [tx, ty] = lawnTiles[Math.floor(rnd() * lawnTiles.length)]; butterflies.push({ hx: tx * T + 8, hy: ty * T + 8, ph: rnd() * 10, col: ['#ffb3c7', '#ffd24a', '#b59bff', '#7ad0ff'][i % 4] }); }
  for (let i = 0; i < 26; i++) petals.push({ x: rnd() * VW, y: rnd() * VH, v: 8 + rnd() * 10, w: rnd() * 6, ph: rnd() * 6, c: ['#ffc0d3', '#ffd6e2', '#fff'][i % 3] });
  let confetti = [], floatHearts = [], smoke = [];
  let cake = null, cakeDone = false;
  const CAKE_X = HER.x - 30;

  // ------------------------------------------------------------
  //  ÉTAT
  // ------------------------------------------------------------
  const player = { x: START.x, y: START.y, dir: 'right', walkT: 0, moving: false, s: 0 };
  const cam = { x: 0, y: 0 };
  let state = 'gate';       // gate | title | play | modal | approach | hug | end
  let maxChapter = 0, time = 0, prog = 0, hugT = 0, finaleShown = false, heartTimer = 0, movedOnce = false, curChapter = -1, chipN = 0, secretShown = false;
  const keys = { up: false, down: false, left: false, right: false };

  function overlapsRect(x0, y0, x1, y1) {
    for (const c of colliders) if (x1 > c[0] && x0 < c[0] + c[2] && y1 > c[1] && y0 < c[1] + c[3]) return true;
    return false;
  }
  function blocked(x, y) {
    const x0 = x - 4, x1 = x + 4, y0 = y - 3, y1 = y;
    for (let ty = Math.floor(y0 / T); ty <= Math.floor((y1 - 0.01) / T); ty++)
      for (let tx = Math.floor(x0 / T); tx <= Math.floor((x1 - 0.01) / T); tx++)
        if (tileSolid(tx, ty)) return true;
    return overlapsRect(x0, y0, x1, y1);
  }
  function tryMove(dx, dy) {
    if (!blocked(player.x + dx, player.y)) player.x += dx;
    if (!blocked(player.x, player.y + dy)) player.y += dy;
  }

  // ------------------------------------------------------------
  //  AUDIO
  // ------------------------------------------------------------
  let actx = null, muted = false, musicOn = false, loopTimer = null;
  function audioInit() {
    if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { actx = null; } }
    if (actx && actx.state === 'suspended') actx.resume();
  }
  function tone(f, t, d, type, v) {
    if (!actx || muted) return;
    const o = actx.createOscillator(), gn = actx.createGain();
    o.type = type || 'triangle'; o.frequency.value = f;
    gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(v || 0.06, t + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(gn); gn.connect(actx.destination); o.start(t); o.stop(t + d + 0.05);
  }
  const N = { A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, F4: 349.2, F5: 698.5, G4: 392, G5: 784, A5: 880, C6: 1046.5 };
  const BAR_NOTES = [
    ['E5', 'G5', 'C6', 'G5', 'E5', 'G5', 'E5', 'D5'], ['A4', 'C5', 'E5', 'A5', 'E5', 'C5', 'E5', 'D5'],
    ['F4', 'A4', 'C5', 'F5', 'C5', 'A4', 'C5', 'D5'], ['G4', 'B4', 'D5', 'G5', 'D5', 'B4', 'D5', 'B4'],
  ];
  const BASS = [130.8, 110, 87.3, 98];
  function musicLoop() {
    if (!musicOn || !actx) return;
    const t0 = actx.currentTime + 0.05, step = 0.32;
    BAR_NOTES.forEach((bar, b) => {
      tone(BASS[b], t0 + b * 8 * step, 8 * step, 'sine', 0.07);
      bar.forEach((n, i) => tone(N[n], t0 + (b * 8 + i) * step, 0.5, 'triangle', 0.045));
    });
    loopTimer = setTimeout(musicLoop, 32 * step * 1000);
  }
  function startMusic() { if (musicOn) return; musicOn = true; musicLoop(); }
  function stopMusic() { musicOn = false; clearTimeout(loopTimer); }
  function blip() { if (actx) tone(900 + Math.random() * 200, actx.currentTime, 0.04, 'square', 0.015); }
  function chime() { if (!actx) return; const t = actx.currentTime; [N.C5, N.E5, N.G5, N.C6].forEach((f, i) => tone(f, t + i * 0.09, 0.4, 'triangle', 0.08)); }
  function pickup() { if (!actx) return; const t = actx.currentTime; [N.G5, N.C6, 1318].forEach((f, i) => tone(f, t + i * 0.06, 0.2, 'square', 0.04)); }
  function happyBirthday() {
    if (!actx) return;
    const b = 0.42; let t = actx.currentTime + 0.2;
    [[392, .75], [392, .25], [440, 1], [392, 1], [523, 1], [494, 2], [392, .75], [392, .25], [440, 1], [392, 1], [587, 1], [523, 2],
      [392, .75], [392, .25], [784, 1], [659, 1], [523, 1], [494, 1], [440, 2], [698, .75], [698, .25], [659, 1], [523, 1], [587, 1], [523, 2]]
      .forEach(([f, d]) => { tone(f, t, d * b * 1.1, 'triangle', 0.09); tone(f / 2, t, d * b * 1.1, 'sine', 0.04); t += d * b; });
  }

  // ------------------------------------------------------------
  //  INTERFACE
  // ------------------------------------------------------------
  $('title-text').textContent = C.title; $('title-sub').textContent = C.subtitle;
  $('fin-title').textContent = C.finale.title; $('fin-text').textContent = C.finale.text; $('fin-sign').textContent = C.finale.signature;
  document.title = C.title;
  function updateHud() {
    const seen = stops.filter((s) => s.seen).length;
    $('mugfill').style.width = (100 * seen / NS) + '%';
    $('mugtxt').textContent = seen + '/' + NS;
    $('chiptxt').textContent = chipN + '/' + chips.length;
  }
  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.remove('hidden'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = ''; clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.add('hidden'), 2300); }
  function banner(ci) {
    const ch = chapters[ci];
    $('banner-num').textContent = 'Chapitre ' + (ci + 1) + ' / ' + chapters.length;
    $('banner-title').textContent = ch.title; $('banner-date').textContent = ch.date;
    const el = $('banner'); el.classList.remove('hidden'); el.style.animation = 'none'; void el.offsetWidth; el.style.animation = '';
    clearTimeout(banner.t); banner.t = setTimeout(() => el.classList.add('hidden'), 4300);
    $('chapterbox').textContent = ch.title + ' · ' + ch.date; $('chapterbox').style.display = '';
  }

  // ---- boîte de message (machine à écrire) ----
  const msg = { lines: [], full: '', n: 0, t: 0, done: false, cb: null };
  function say(lines, who, cb) {
    msg.lines = Array.isArray(lines) ? lines.slice() : [lines]; msg.cb = cb; msg.who = who || '';
    state = 'modal'; $('msg').classList.remove('hidden'); nextLine();
  }
  function nextLine() {
    if (!msg.lines.length) { $('msg').classList.add('hidden'); const cb = msg.cb; msg.cb = null; state = 'play'; if (cb) cb(); return; }
    msg.full = msg.lines.shift(); msg.n = 0; msg.t = 0; msg.done = false;
    $('msg-who').textContent = msg.who; $('msg-text').textContent = ''; $('msg-next').classList.remove('show');
  }
  function msgAdvance() {
    if (!msg.done) { msg.n = msg.full.length; msg.done = true; $('msg-text').textContent = msg.full; $('msg-next').classList.add('show'); return; }
    nextLine();
  }
  $('msg').addEventListener('pointerdown', (e) => { e.preventDefault(); msgAdvance(); });

  // ---- visionneuse d'un souvenir ----
  const vs = { stop: null, i: 0 };
  function openStop(st) {
    state = 'modal'; vs.stop = st; vs.i = 0; st.seen = true; vs.viewer = true;
    $('stop-ch').textContent = 'Chapitre ' + (st.ch + 1) + ' · ' + chapters[st.ch].title;
    $('stop-title').textContent = st.title; $('stop-text').textContent = st.text || '';
    $('stop').classList.remove('hidden');
    renderStop(); chime(); updateHud();
  }
  function renderStop() {
    const ph = vs.stop.photos, textOnly = ph.length === 0;
    $('stop').classList.toggle('textonly', textOnly);
    if (textOnly) {
      $('stop-card').textContent = vs.stop.icon || '❤';
      $('stop-count').textContent = ''; $('stop-dots').innerHTML = ''; $('stop-go').textContent = 'Continuer ▶';
      return;
    }
    const p = ph[vs.i], img = $('stop-img');
    img.style.opacity = '.35'; img.onload = () => { img.style.opacity = '1'; };
    img.src = p.src; img.alt = p.cap || '';
    $('stop-cap').textContent = p.cap || ''; $('stop-sub').textContent = p.sub || '';
    $('stop-count').textContent = (vs.i + 1) + ' / ' + ph.length;
    $('stop-dots').innerHTML = ph.map((_, k) => '<i class="' + (k === vs.i ? 'on' : '') + '"></i>').join('');
    $('stop-prev').disabled = vs.i === 0; $('stop-next').disabled = vs.i === ph.length - 1;
    $('stop-go').textContent = vs.i === ph.length - 1 ? 'Continuer ▶' : 'Passer ▶▶';
    [vs.i + 1, vs.i - 1].forEach((k) => { if (ph[k]) { const im = new Image(); im.src = ph[k].src; } });
  }
  function stopNav(d) { const n = vs.i + d; if (n >= 0 && n < vs.stop.photos.length) { vs.i = n; renderStop(); blip(); } }
  function closeStop() {
    $('stop').classList.add('hidden'); vs.viewer = false; state = 'play';
    const st = vs.stop; if (st) st.bloom = Math.max(st.bloom, 0.01);
    updateHud();
  }
  $('stop-prev').addEventListener('click', () => stopNav(-1));
  $('stop-next').addEventListener('click', () => stopNav(1));
  $('stop-go').addEventListener('click', closeStop);
  (function swipe(el, onL, onR) {
    let x0 = null;
    el.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    el.addEventListener('pointerup', (e) => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (dx < -40) onL(); else if (dx > 40) onR(); });
  })($('stop').querySelector('.stop-photo'), () => stopNav(1), () => stopNav(-1));

  // ---- album / collections ----
  const album = ST.album;
  let albumFilter = 'all', albumList = [], lb = { i: 0 };
  function buildAlbum() {
    const tabs = $('album-tabs'); tabs.innerHTML = '';
    const add = (id, label, count, cls) => {
      const b = document.createElement('button'); b.textContent = label + (count !== undefined ? ' · ' + count : '');
      b.dataset.id = id; if (id === albumFilter) b.className = 'on'; if (cls) b.classList.add(cls);
      b.onclick = () => { albumFilter = id; buildAlbum(); }; tabs.appendChild(b);
    };
    add('all', 'Tout', album.length);
    ST.collections.forEach((c) => add(c.id, c.icon + ' ' + c.label, album.filter((m) => m.t.includes(c.id)).length));
    const sep = document.createElement('div'); sep.className = 'sep'; tabs.appendChild(sep);
    ST.voyages.forEach((v) => add('v:' + v, '✈ ' + v, album.filter((m) => m.t.includes('v:' + v)).length));
    albumList = albumFilter === 'all' ? album : album.filter((m) => m.t.includes(albumFilter));
    $('album-count').textContent = albumList.length + ' photos';
    const grid = $('album-grid'); grid.innerHTML = '';
    albumList.forEach((m, i) => {
      const im = document.createElement('img'); im.loading = 'lazy'; im.decoding = 'async'; im.src = m.thumb; im.alt = m.cap || '';
      im.onclick = () => openLb(i); grid.appendChild(im);
    });
    grid.scrollTop = 0;
  }
  function openAlbum() { $('album').classList.remove('hidden'); buildAlbum(); }
  function openLb(i) { lb.i = i; $('lightbox').classList.remove('hidden'); renderLb(); }
  function renderLb() {
    const m = albumList[lb.i]; $('lb-img').src = m.src; $('lb-cap').textContent = m.cap || ''; $('lb-sub').textContent = m.sub || '';
    $('lb-prev').disabled = lb.i === 0; $('lb-next').disabled = lb.i === albumList.length - 1;
    [lb.i + 1, lb.i - 1].forEach((k) => { if (albumList[k]) { const im = new Image(); im.src = albumList[k].src; } });
  }
  const lbNav = (d) => { const n = lb.i + d; if (n >= 0 && n < albumList.length) { lb.i = n; renderLb(); } };
  $('lb-prev').onclick = () => lbNav(-1); $('lb-next').onclick = () => lbNav(1);
  $('lb-close').onclick = () => $('lightbox').classList.add('hidden');
  $('album-close').onclick = () => $('album').classList.add('hidden');
  $('open-album').onclick = openAlbum;
  $('replay').onclick = () => location.reload();
  (function swipe(el) {
    let x0 = null;
    el.addEventListener('pointerdown', (e) => { x0 = e.clientX; });
    el.addEventListener('pointerup', (e) => { if (x0 === null) return; const dx = e.clientX - x0; x0 = null; if (dx < -40) lbNav(1); else if (dx > 40) lbNav(-1); });
  })($('lightbox'));

  // ---- la chanson (fichier audio/chanson.mp3 si présent, sinon lien) ----
  const SONG = C.song || {};
  const songEl = new Audio(); let songOK = null;
  if (SONG.file) { songEl.src = SONG.file; songEl.preload = 'auto'; songEl.addEventListener('canplay', () => { songOK = true; }); songEl.addEventListener('error', () => { songOK = false; }); }
  songEl.loop = true; songEl.volume = 0.85;
  function playSong() { if (songOK !== false && SONG.file) { const pr = songEl.play(); if (pr && pr.catch) pr.catch(() => {}); } }
  function toggleSong() {
    if (songOK) { if (songEl.paused) songEl.play(); else songEl.pause(); }
    else if (SONG.link) window.open(SONG.link, '_blank', 'noopener');
  }
  $('song').addEventListener('click', toggleSong);
  $('song').textContent = '🎶 ' + (SONG.title || 'Notre chanson') + (SONG.artist ? ' — ' + SONG.artist : '');
  if (!SONG.title) $('song').classList.add('hidden');

  // ---- accès & démarrage ----
  function openTitle() { $('gate').classList.add('hidden'); $('title').classList.remove('hidden'); state = 'title'; }
  function tryGate() {
    const v = $('gate-input').value.replace(/\D/g, '');
    if (v === String(C.password).replace(/\D/g, '')) openTitle();
    else { $('gate-err').textContent = 'Hmm… ce n\'est pas la bonne date 😉'; const c = $('gate-input'); c.classList.remove('shake'); void c.offsetWidth; c.classList.add('shake'); }
  }
  $('gate-hint').textContent = C.passwordHint || '';
  $('gate-input').addEventListener('input', (e) => {
    let d = e.target.value.replace(/\D/g, '').slice(0, 8), o = d;
    if (d.length > 4) o = d.slice(0, 2) + '/' + d.slice(2, 4) + '/' + d.slice(4); else if (d.length > 2) o = d.slice(0, 2) + '/' + d.slice(2);
    e.target.value = o; $('gate-err').textContent = '';
  });
  $('gate-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') tryGate(); e.stopPropagation(); });
  $('gate-btn').addEventListener('click', tryGate);
  if (!C.password) openTitle();

  function startGame() {
    audioInit(); playSong();
    setTimeout(() => { if (!songEl || songEl.paused || songOK === false) startMusic(); }, 1800);
    $('title').classList.add('hidden');
    $('hud').classList.remove('hidden'); $('mute').classList.remove('hidden');
    if (matchMedia('(pointer: coarse)').matches) $('pad').classList.remove('hidden');
    updateHud();
    state = 'play';
    say(C.intro, C.names.narrator || 'Le narrateur', () => { banner(0); curChapter = 0; if (chapters[0].intro) say(chapters[0].intro, C.names.narrator || 'Le narrateur'); });
  }
  $('start').addEventListener('click', startGame);
  $('mute').addEventListener('click', () => { muted = !muted; songEl.muted = muted; $('mute').classList.toggle('off', muted); if (!muted) audioInit(); });

  // ---- clavier ----
  const KEYMAP = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  addEventListener('keydown', (e) => {
    if (!$('lightbox').classList.contains('hidden')) {
      if (e.code === 'ArrowRight') lbNav(1); else if (e.code === 'ArrowLeft') lbNav(-1); else if (e.code === 'Escape') $('lightbox').classList.add('hidden');
      e.preventDefault(); return;
    }
    if (!$('album').classList.contains('hidden')) { if (e.code === 'Escape') $('album').classList.add('hidden'); return; }
    if (state === 'cake' && ['Enter', 'Space', 'KeyE'].includes(e.code)) { e.preventDefault(); blow(); return; }
    if (state === 'title' && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); startGame(); return; }
    if (state === 'modal') {
      if (vs.viewer) {
        if (e.code === 'ArrowRight') stopNav(1);
        else if (e.code === 'ArrowLeft') stopNav(-1);
        else if (['Enter', 'Space', 'KeyE'].includes(e.code)) { if (vs.i < vs.stop.photos.length - 1) stopNav(1); else closeStop(); }
        else if (e.code === 'Escape') closeStop();
        e.preventDefault(); return;
      }
      if (['Enter', 'Space', 'KeyE', 'Escape'].includes(e.code)) { e.preventDefault(); msgAdvance(); }
      return;
    }
    const d = KEYMAP[e.code];
    if (d) { keys[d] = true; e.preventDefault(); }
  });
  addEventListener('keyup', (e) => { const d = KEYMAP[e.code]; if (d) keys[d] = false; });
  addEventListener('blur', () => { for (const k in keys) keys[k] = false; });
  document.querySelectorAll('#pad button').forEach((b) => {
    const d = b.dataset.dir;
    const on = (e) => { e.preventDefault(); keys[d] = true; b.classList.add('held'); try { b.setPointerCapture(e.pointerId); } catch (_) {} };
    const off = (e) => { e.preventDefault(); keys[d] = false; b.classList.remove('held'); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('lostpointercapture', off);
  });
  function resize() {
    const s = Math.min(innerWidth / VW, innerHeight / VH);
    const k = s >= 2 ? Math.floor(s) : s;
    canvas.style.width = VW * k + 'px'; canvas.style.height = VH * k + 'px';
  }
  addEventListener('resize', resize); resize();

  // ------------------------------------------------------------
  //  MISE À JOUR
  // ------------------------------------------------------------
  function blow() {
    if (state !== 'cake' || !cake || cake.lit <= 0) return;
    cake.lit--;
    const base = HER.y - 60;
    const xs = candleX(cake.lit);
    for (let i = 0; i < 7; i++) smoke.push({ x: xs, y: base, vx: (Math.random() - 0.5) * 10, vy: -(8 + Math.random() * 10), life: 1.6, a: 0.7 });
    if (actx && !muted) { tone(260, actx.currentTime, 0.18, 'sawtooth', 0.025); tone(180, actx.currentTime + 0.05, 0.2, 'sine', 0.03); }
    if (cake.lit === 0) { cake.endT = time; chime(); for (let i = 0; i < 70; i++) spawnConfetti(); }
  }
  function candleX(i) { const n = cake.n; return CAKE_X + (n > 1 ? (-5 + Math.round(i * 10 / (n - 1))) * 2 : 0); }
  $('blow').addEventListener('pointerdown', (e) => { e.preventDefault(); blow(); });
  function spawnConfetti() {
    const cols = ['#ff3d6a', '#ffd24a', '#7ad0ff', '#b59bff', '#ffffff', '#ff8fab', '#7ae08a'];
    confetti.push({ x: cam.x + Math.random() * VW, y: cam.y - 6 - Math.random() * 20, vx: (Math.random() - 0.5) * 30, vy: 15 + Math.random() * 30, c: cols[Math.floor(Math.random() * cols.length)], life: 6 });
  }
  let BOT = false, botT = 0, botLast = 0, botLastT = 0;
  function botStep(dt) {
    if (state !== 'end' && !/STUCK/.test(document.title)) document.title = 'BOT ' + state + ' s=' + Math.round(player.s) + '/' + Math.round(PATH_LEN) + ' seen=' + stops.filter((q) => q.seen).length + ' t=' + Math.round(time);
    if (state === 'modal') {
      botT += dt; if (botT < 0.05) return; botT = 0;
      if (vs.viewer) { if (vs.i < vs.stop.photos.length - 1) stopNav(1); else closeStop(); } else msgAdvance();
      return;
    }
    if (state === 'play') {
      const p = pointAt(player.s + 28), dx = p.x - player.x, dy = p.y + 4 - player.y;
      keys.right = dx > 1.5; keys.left = dx < -1.5; keys.down = dy > 1.5; keys.up = dy < -1.5;
      if (player.s > botLast + 5) { botLast = player.s; botLastT = time; }
      if (time - botLastT > 4) { const why = (x, y) => { const x0 = x - 4, x1 = x + 4, y0 = y - 3; for (let ty = Math.floor(y0 / T); ty <= Math.floor((y - 0.01) / T); ty++) for (let tx = Math.floor(x0 / T); tx <= Math.floor((x1 - 0.01) / T); tx++) if (tileSolid(tx, ty)) return 'tile ' + tx + ',' + ty + ' k=' + K(tx, ty); const c = colliders.find((c) => x1 > c[0] && x0 < c[0] + c[2] && y > c[1] && y0 < c[1] + c[3]); return c ? 'rect ' + c.join(',') : 'none'; }; document.title = 'BOT_STUCK ' + why(player.x, player.y - 2) + ' / ' + why(player.x - 2, player.y) + ' s=' + Math.round(player.s) + ' x=' + Math.round(player.x) + ' y=' + Math.round(player.y) + ' seen=' + stops.filter((q) => q.seen).length; }
    } else if (state === 'cake') { if (botT === 0) blow(); }
    else for (const k in keys) keys[k] = false;
    if (state === 'end') document.title = 'BOT_OK seen=' + stops.filter((q) => q.seen).length + ' chips=' + chipN + ' t=' + Math.round(time);
  }
  function update(dt) {
    time += dt;
    if (BOT) botStep(dt);
    if (state === 'play') {
      const ix0 = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), iy0 = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      const m = Math.hypot(ix0, iy0), ix = ix0 / (m || 1), iy = iy0 / (m || 1);
      player.moving = m > 0;
      if (player.moving) {
        movedOnce = true;
        tryMove(ix * SPEED * dt, iy * SPEED * dt);
        player.dir = ix !== 0 ? (ix > 0 ? 'right' : 'left') : (iy > 0 ? 'down' : 'up');
        player.walkT += dt;
      } else player.walkT = 0;
      player.s = nearest(player.x, player.y).s;
      // chapitre en cours
      let ch = 0; for (let c = 0; c < chapters.length; c++) if (player.s >= chapterStart[c]) ch = c;
      if (ch !== curChapter) {
        const first = ch > maxChapter; curChapter = ch; maxChapter = Math.max(maxChapter, ch); banner(ch);
        if (first && ch > 0 && chapters[ch].intro) { player.moving = false; player.walkT = 0; say(chapters[ch].intro, C.names.narrator || 'Le narrateur'); }
      }
      // chips
      chips.forEach((c) => {
        if (!c.got && Math.hypot(player.x - c.x, player.y - c.y) < 15) {
          c.got = true; chipN++; pickup(); updateHud();
          toast('+1 🍟 ' + (C.names.chips || 'chips'));
          if (chipN === chips.length && !secretShown && C.secret) {
            secretShown = true; player.moving = false;
            setTimeout(() => say(C.secret.text, C.secret.title), 900);
          }
        }
      });
      // souvenirs dans l'ordre
      const next = stops.find((s) => !s.seen);
      if (next && player.s >= next.s - 10) { player.moving = false; player.walkT = 0; openStop(next); }
      else if (!next && Math.hypot(player.x - HER.x, player.y - HER.y) < 110) state = 'approach';
    } else if (state === 'modal') {
      if (!vs.viewer && !msg.done && msg.full) {
        msg.t += dt * 42;
        const n = Math.min(msg.full.length, Math.floor(msg.t));
        if (n !== msg.n) {
          if (n % 3 === 0) blip();
          msg.n = n; $('msg-text').textContent = msg.full.slice(0, n);
          if (n >= msg.full.length) { msg.done = true; $('msg-next').classList.add('show'); }
        }
      }
    } else if (state === 'approach') {
      const tx = cakeDone ? HER.x - hug.gap : HER.x - 62, ty = HER.y;
      const dx = tx - player.x, dy = ty - player.y, d = Math.hypot(dx, dy);
      player.moving = true; player.walkT += dt;
      if (d < 1.2) {
        player.x = tx; player.y = ty; player.moving = false; player.walkT = 0; player.dir = 'right';
        if (!cakeDone) {
          stopMusic(); happyBirthday(); songEl.volume = 0.1;
          cake = { lit: C.cakeCandles || 5, n: C.cakeCandles || 5, endT: null };
          say(["Joyeux anniversaire mon doudou ! 🎂", "Fais un vœu… puis souffle les bougies ✨"], C.names.her, () => { state = 'cake'; $('blow').classList.remove('hidden'); });
        } else {
          state = 'hug'; hugT = 0; songEl.volume = 0.9; if (songEl.paused) playSong();
          for (let i = 0; i < 90; i++) spawnConfetti();
        }
      } else {
        const k = Math.min(1, 50 * dt / d);
        player.x += dx * k; player.y += dy * k;
        player.dir = Math.abs(dx) > Math.abs(dy) * 1.2 ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up');
      }
    } else if (state === 'cake') {
      player.moving = false;
      if (cake.lit === 0) {
        if (cake.endT === null) cake.endT = time;
        if (time - cake.endT > 1.8) { cakeDone = true; cake = null; $('blow').classList.add('hidden'); state = 'approach'; }
      }
    } else if (state === 'hug') {
      hugT += dt; heartTimer += dt;
      if (heartTimer > 0.28) {
        heartTimer = 0;
        floatHearts.push({ x: HER.x - hug.gap / 2 + (Math.random() * 14 - 7), y: HER.y - 26, v: 14 + Math.random() * 10, ph: Math.random() * 6, c: Math.random() < 0.5 ? '#ff3d6a' : '#ff8fab' });
      }
      if (hugT > 0.5 && Math.random() < dt * 5) spawnConfetti();
      if (hugT > 6.5 && !finaleShown) {
        finaleShown = true; state = 'end';
        $('fin-promise').textContent = C.secret && C.secret.text ? '💌 Ma promesse : ' + C.secret.text : '';
        $('fin-chips').textContent = '🍟 Chips trouvées : ' + chipN + ' / ' + chips.length + (chipN === chips.length ? ' — toutes !' : '');
        $('finale').classList.remove('hidden');
        $('hud').classList.add('hidden'); $('pad').classList.add('hidden');
      }
    } else if (state === 'end') {
      heartTimer += dt;
      if (heartTimer > 0.4) { heartTimer = 0; spawnConfetti(); }
    }
    prog = lerp(prog, clamp(player.s / PATH_LEN, 0, 1), Math.min(1, dt * 1.5));
    if (state === 'hug' || state === 'end') prog = lerp(prog, 1, Math.min(1, dt));
    stops.forEach((st) => { if (st.seen && st.bloom < 1) st.bloom = Math.min(1, st.bloom + dt * 1.2); });

    let tx = player.x, ty = player.y - 26 + (state === 'modal' ? 52 : 0);
    if (state === 'hug' || state === 'end') { tx = HER.x - hug.gap / 2; ty = HER.y - 10; }
    else if (state === 'cake' || (cake && state === 'modal')) { tx = CAKE_X; ty = HER.y - 14; }
    const camTx = clamp(tx - VW / 2, 0, MW * T - VW), camTy = clamp(ty - VH / 2, 0, MH * T - VH);
    const k = (state === 'title' || state === 'gate') ? 1 : Math.min(1, dt * 6);
    cam.x = lerp(cam.x, camTx, k); cam.y = lerp(cam.y, camTy, k);

    smoke = smoke.filter((p) => (p.x += p.vx * dt, p.y += p.vy * dt, p.life -= dt, p.a = Math.max(0, p.life / 1.6) * 0.7, p.life > 0));
    confetti = confetti.filter((p) => (p.y += p.vy * dt, p.x += p.vx * dt, p.vy += 40 * dt, p.life -= dt, p.life > 0));
    floatHearts = floatHearts.filter((h) => (h.y -= h.v * dt, h.y > HER.y - 90));
    petals.forEach((p) => { p.y += p.v * dt; p.x += (6 + Math.sin(time + p.ph) * 8) * dt; if (p.y > VH + 4) { p.y = -4; p.x = Math.random() * VW; } if (p.x > VW + 4) p.x = -4; });
  }

  // ------------------------------------------------------------
  //  DESSIN
  // ------------------------------------------------------------
  function sprite(spr, x, y) { ctx.drawImage(spr.c, Math.round(x - cam.x) - (spr.ax + 1), Math.round(y - cam.y) - (spr.ay + 1)); }
  function shadow(x, y, w) {
    const sx = Math.round(x - cam.x), sy = Math.round(y - cam.y);
    ctx.fillStyle = 'rgba(30,20,40,.28)';
    ctx.fillRect(sx - w, sy - 2, w * 2, 3); ctx.fillRect(sx - w + 2, sy - 3, w * 2 - 4, 1); ctx.fillRect(sx - w + 2, sy + 1, w * 2 - 4, 1);
  }
  const HEART = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];
  function heart(x, y, col, hl) {
    for (let r = 0; r < HEART.length; r++) for (let c = 0; c < 7; c++) if (HEART[r][c] === '#') R(x + c, y + r, 1, 1, col);
    if (hl) R(x + 1, y + 1, 1, 1, '#fff');
  }
  function bubble(x, y) {
    const sx = Math.round(x - cam.x), sy = Math.round(y - cam.y + Math.sin(time * 3) * 1.5);
    R(sx - 7, sy - 11, 14, 11, '#2a1820'); R(sx - 6, sy - 12, 12, 1, '#2a1820'); R(sx - 6, sy, 12, 1, '#2a1820');
    R(sx - 6, sy - 10, 12, 9, '#fffaf0'); R(sx - 2, sy + 1, 4, 2, '#2a1820'); R(sx - 1, sy + 1, 2, 1, '#fffaf0');
    heart(sx - 3, sy - 8, '#e8344f', true);
  }
  function sparkle(x, y, a) { ctx.globalAlpha = a; R(x, y - 1, 1, 3, '#fff6b0'); R(x - 1, y, 3, 1, '#fff6b0'); ctx.globalAlpha = 1; }
  function drawChar(spr, x, y, dir, f) { shadow(x, y, 6); sprite({ c: spr.frames[dir][f], ax: spr.ax, ay: spr.ay }, x, y); }
  function drawCake() {
    const wx = CAKE_X, K2 = 2;
    shadow(wx, HER.y, 18);
    ctx.save();
    ctx.translate(Math.round(wx - cam.x), Math.round(HER.y - cam.y));
    ctx.scale(K2, K2);
    const sx = 0, sy = 0;
    R(sx - 10, sy - 8, 20, 2, '#8b5a2b'); R(sx - 10, sy - 8, 20, 1, '#a8723f');
    R(sx - 9, sy - 6, 2, 6, '#6b4226'); R(sx + 7, sy - 6, 2, 6, '#6b4226');
    R(sx - 9, sy - 14, 18, 6, '#f4d9a8'); R(sx - 9, sy - 9, 18, 1, '#dcb985');
    R(sx - 9, sy - 16, 18, 2, '#ff9ec0'); R(sx - 8, sy - 14, 1, 2, '#ff9ec0'); R(sx - 3, sy - 14, 1, 3, '#ff9ec0'); R(sx + 3, sy - 14, 1, 2, '#ff9ec0'); R(sx + 7, sy - 14, 1, 3, '#ff9ec0');
    R(sx - 2, sy - 12, 4, 1, '#e8344f'); R(sx - 1, sy - 11, 2, 1, '#e8344f');
    R(sx - 6, sy - 20, 12, 4, '#fff0f5'); R(sx - 6, sy - 21, 12, 1, '#ff7aa8');
    R(sx - 5, sy - 17, 1, 2, '#ff7aa8'); R(sx + 2, sy - 17, 1, 2, '#ff7aa8');
    R(sx - 8, sy - 17, 2, 2, '#e8344f'); R(sx + 6, sy - 17, 2, 2, '#e8344f');
    for (let i = 0; i < cake.n; i++) {
      const x = Math.round(candleX(i) - wx);
      R(x, sy - 26, 1, 5, ['#7ad0ff', '#ffd24a', '#b59bff', '#7ae08a', '#ff8fab'][i % 5]);
      if (i < cake.lit) {
        const fl = Math.floor(time * 10 + i) % 2;
        R(x, sy - 29 - fl, 1, 2 + fl, '#ffd24a'); R(x, sy - 28, 1, 1, '#ff8a2a');
        ctx.globalAlpha = 0.3; R(x - 2, sy - 31, 5, 6, '#ffe066'); ctx.globalAlpha = 1;
      }
    }
    ctx.restore();
    smoke.forEach((p) => { ctx.globalAlpha = p.a; R(Math.round(p.x - cam.x), Math.round(p.y - cam.y), 2, 2, '#d8d8e0'); ctx.globalAlpha = 1; });
  }
  function drawChips(c, cx, cy) {
    const sx = Math.round(c.x - cx), sy = Math.round(c.y - cy);
    const bob = Math.round(Math.sin(time * 3 + c.ph) * 1.5);
    shadow(c.x, c.y, 5);
    if (CHIPS) sprite(CHIPS, c.x, c.y + bob);
    else { R(sx - 4, sy - 12 + bob, 9, 11, '#f2c14e'); R(sx - 3, sy - 8 + bob, 7, 4, '#fff3c4'); }
    sparkle(sx + 6, sy - 14 + bob, 0.5 + 0.5 * Math.sin(time * 6 + c.ph));
  }

  function render() {
    const cx = Math.round(cam.x), cy = Math.round(cam.y);
    cam.x = cx; cam.y = cy;
    ctx.drawImage(ground, cx, cy, VW, VH, 0, 0, VW, VH);

    // eau qui scintille
    const tx0 = Math.floor(cx / T), ty0 = Math.floor(cy / T);
    for (let ty = ty0; ty <= ty0 + 12; ty++) for (let tx = tx0; tx <= tx0 + 21; tx++) {
      if (K(tx, ty) !== 3) continue;
      const ph = tx * 7 + ty * 13;
      ctx.globalAlpha = Math.max(0, 0.35 + 0.35 * Math.sin(time * 2 + ph));
      R(tx * T - cx + 3 + Math.round(Math.sin(time + ph) * 2), ty * T - cy + 5, 4, 1, '#e8f8ff');
      R(tx * T - cx + 9 + Math.round(Math.cos(time * 0.8 + ph) * 2), ty * T - cy + 11, 3, 1, '#e8f8ff');
      ctx.globalAlpha = 1;
    }

    // anneaux lumineux / fleurs épanouies
    stops.forEach((st) => {
      if (!st.seen) {
        const px = st.cx - cx, py = st.cy - cy;
        if (px < -40 || px > VW + 40 || py < -30 || py > VH + 30) return;
        const pulse = 0.5 + 0.5 * Math.sin(time * 3 + st.idx);
        ctx.globalAlpha = 0.25 + 0.25 * pulse; R(px - 12, py - 3, 24, 6, '#fff6b0'); R(px - 9, py - 5, 18, 10, '#fff6b0');
        ctx.globalAlpha = 0.5 + 0.4 * pulse; R(px - 12, py - 1, 24, 1, '#ffffff'); ctx.globalAlpha = 1;
      } else {
        const sxs = st.sx - cx, sys = st.sy - cy;
        if (sxs < -40 || sxs > VW + 40 || sys < -40 || sys > VH + 40) return;
        const rr = S.rngMaker(st.idx * 31 + 7), n = Math.floor(16 * st.bloom);
        for (let i = 0; i < 16; i++) {
          const ang = rr() * 6.28, r = 6 + rr() * 22, col = FLOWER_COLS[Math.floor(rr() * FLOWER_COLS.length)];
          if (i >= n) continue;
          const fx = Math.round(st.sx + Math.cos(ang) * r - cx), fy = Math.round(st.sy + Math.sin(ang) * r * 0.55 - cy);
          R(fx, fy - 1, 1, 3, col); R(fx - 1, fy, 3, 1, col); R(fx, fy, 1, 1, '#ffe066');
        }
      }
    });

    // objets triés par profondeur
    const list = [];
    for (const o of objs) {
      if (o.x < cx - 70 || o.x > cx + VW + 70 || o.y < cy - 8 || o.y > cy + VH + 110) continue;
      list.push({ y: o.y, f: () => sprite(o.spr, o.x, o.y + (o.boat ? Math.round(Math.sin(time * 1.5 + o.x) * 1.2) : 0)) });
    }
    list.push({ y: arch.y, f: () => sprite(ARCH, arch.x, arch.y) });
    chips.forEach((c) => { if (!c.got && c.x > cx - 20 && c.x < cx + VW + 20 && c.y > cy - 20 && c.y < cy + VH + 20) list.push({ y: c.y, f: () => drawChips(c, cx, cy) }); });
    if (state !== 'hug' && state !== 'end') {
      list.push({ y: HER.y, f: () => { drawChar(her, HER.x, HER.y, 'left', Math.floor(time * 1.6) % 2 === 0 ? 0 : 2); bubble(HER.x, HER.y - 26); } });
      const fr = player.moving ? Math.floor(player.walkT / 0.11) % 4 : 0;
      list.push({ y: player.y, f: () => drawChar(him, player.x, player.y, player.dir, fr) });
    } else {
      const bob = Math.sin(hugT * 5) > 0.4 ? -1 : 0;
      list.push({ y: HER.y, f: () => { shadow(HER.x - hug.gap / 2, HER.y, 9); sprite({ c: hug.c, ax: hug.ax, ay: hug.ay }, player.x, HER.y + bob); } });
    }
    if (cake) list.push({ y: HER.y + 14, f: () => drawCake() });
    stops.forEach((st) => {
      if (st.seen) return;
      if (st.sx < cx - 30 || st.sx > cx + VW + 30 || st.sy < cy - 20 || st.sy > cy + VH + 70) return;
      list.push({ y: st.sy + 30, f: () => {
        const sx = Math.round(st.sx - cx), sy = Math.round(st.sy - cy), bobY = Math.round(Math.sin(time * 3 + st.idx) * 2);
        heart(sx - 3, sy - 52 + bobY, '#e8344f', true);
        for (let k = 0; k < 3; k++) { const a = time * 1.5 + k * 2.1 + st.idx; sparkle(Math.round(sx + Math.cos(a) * 15), Math.round(sy - 22 + Math.sin(a) * 10), 0.5 + 0.5 * Math.sin(time * 6 + k)); }
      } });
    });
    list.sort((a, b) => a.y - b.y);
    for (const it of list) it.f();

    // papillons (de jour)
    const day = 1 - smooth((prog - 0.35) / 0.4);
    if (day > 0.05) butterflies.forEach((b) => {
      const x = b.hx + Math.sin(time * 0.9 + b.ph) * 18, y = b.hy + Math.cos(time * 1.3 + b.ph) * 10 - 6 + Math.sin(time * 6 + b.ph) * 1.5;
      const sx = Math.round(x - cx), sy = Math.round(y - cy);
      if (sx < -4 || sx > VW + 4 || sy < -4 || sy > VH + 4) return;
      ctx.globalAlpha = day; const open = Math.sin(time * 14 + b.ph) > 0;
      R(sx - (open ? 2 : 1), sy, open ? 2 : 1, 2, b.col); R(sx + 1, sy, open ? 2 : 1, 2, b.col); R(sx, sy, 1, 2, '#3a2a22'); ctx.globalAlpha = 1;
    });

    // lumière : fin de journée dorée
    const tt = smooth((prog - 0.2) / 0.75);
    if (tt > 0.01) {
      ctx.fillStyle = `rgba(255,140,60,${0.2 * tt})`; ctx.fillRect(0, 0, VW, VH);
      ctx.fillStyle = `rgba(90,40,120,${0.16 * tt})`; ctx.fillRect(0, 0, VW, VH);
    }
    if (tt > 0.05) {
      ctx.globalCompositeOperation = 'lighter';
      for (const l of lamps) {
        if (!l) continue;
        const sx = l.x - cx, sy = l.y - cy - l.lampH;
        if (sx < -50 || sx > VW + 50 || sy < -50 || sy > VH + 50) continue;
        const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, 34);
        gr.addColorStop(0, `rgba(255,210,120,${0.55 * tt})`); gr.addColorStop(1, 'rgba(255,210,120,0)');
        ctx.fillStyle = gr; ctx.fillRect(sx - 36, sy - 36, 72, 72);
      }
      flies.forEach((f) => {
        const x = f.x + Math.sin(time * 0.7 + f.ph) * 7 - cx, y = f.y + Math.cos(time * 0.9 + f.ph) * 5 - cy;
        if (x < -4 || x > VW + 4 || y < -4 || y > VH + 4) return;
        const a = tt * (0.35 + 0.65 * Math.max(0, Math.sin(time * 2.2 + f.ph * 3)));
        ctx.fillStyle = `rgba(255,240,150,${a})`; ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
        ctx.fillStyle = `rgba(255,240,150,${a * 0.22})`; ctx.fillRect(Math.round(x) - 2, Math.round(y) - 2, 6, 6);
      });
      ctx.globalCompositeOperation = 'source-over';
    }
    petals.forEach((p) => { ctx.fillStyle = p.c; ctx.globalAlpha = 0.85; ctx.fillRect(Math.round(p.x), Math.round(p.y), 2, 1); ctx.globalAlpha = 1; });
    floatHearts.forEach((h) => heart(Math.round(h.x - cx + Math.sin(time * 3 + h.ph) * 4), Math.round(h.y - cy), h.c, true));
    confetti.forEach((p) => { ctx.fillStyle = p.c; ctx.fillRect(Math.round(p.x - cx), Math.round(p.y - cy), 2, 2); });
    const vg = ctx.createRadialGradient(VW / 2, VH / 2, 70, VW / 2, VH / 2, 200);
    vg.addColorStop(0, 'rgba(10,5,25,0)'); vg.addColorStop(1, `rgba(10,5,25,${0.28 + 0.2 * tt})`);
    ctx.fillStyle = vg; ctx.fillRect(0, 0, VW, VH);
  }

  let last = performance.now();
  function frame(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; update(dt); render(); requestAnimationFrame(frame); }

  // ---- paramètres de test : ?go=1&at=0.5&seen=12 / ?open=3 / ?hug=1 / ?hugt=6.6 / ?album=1 ----
  (function debug() {
    const q = new URLSearchParams(location.search);
    const skip = () => { $('gate').classList.add('hidden'); $('title').classList.add('hidden'); $('hud').classList.remove('hidden'); state = 'play'; };
    if (q.has('at')) { const p = pointAt(PATH_LEN * parseFloat(q.get('at'))); player.x = p.x; player.y = p.y + 4; }
    if (q.has('seen')) { const n = parseInt(q.get('seen'), 10); stops.forEach((s, i) => { if (i < n) { s.seen = true; s.bloom = 1; } }); }
    if (q.has('chips')) { const n = parseInt(q.get('chips'), 10); chips.forEach((c, i) => { if (i < n) c.got = true; }); chipN = n; }
    if (q.has('go')) { skip(); curChapter = chapters.length - 1; }
    if (q.has('cake')) { stops.forEach((st) => { st.seen = true; st.bloom = 1; }); player.x = HER.x - 90; player.y = HER.y; skip(); state = 'approach';
      if (q.get('cake') === '2') { player.x = HER.x - 62; cake = { lit: 3, n: C.cakeCandles || 5, endT: null }; state = 'cake'; $('blow').classList.remove('hidden'); } }
    if (q.has('hug')) { stops.forEach((s) => { s.seen = true; s.bloom = 1; }); player.x = HER.x - hug.gap; player.y = HER.y; skip(); state = 'approach'; }
    if (q.has('hugt')) { hugT = parseFloat(q.get('hugt')); player.x = HER.x - hug.gap; player.y = HER.y; skip(); state = 'hug'; }
    if (q.has('open')) {
      const i = parseInt(q.get('open'), 10); stops.forEach((s, j) => { if (j < i) s.seen = true; });
      const p = pointAt(stops[i].s); player.x = p.x; player.y = p.y + 4; skip();
    }
    if (q.has('view')) {
      const i = parseInt(q.get('view'), 10); stops.forEach((st, j) => { if (j <= i) { st.seen = true; st.bloom = 1; } });
      const p = pointAt(stops[i].s + 20); player.x = p.x; player.y = p.y + 4; skip(); curChapter = stops[i].ch;
    }
    if (q.has('songtest')) { skip(); const t = () => { document.title = 'SONG ok=' + songOK + ' dur=' + Math.round(songEl.duration || 0) + ' ready=' + songEl.readyState; }; songEl.addEventListener('loadedmetadata', t); songEl.addEventListener('canplay', t); setInterval(t, 500); }
    if (q.has('album')) { skip(); openAlbum(); }
    if (q.has('start')) { $('gate').classList.add('hidden'); startGame(); }
    if (q.has('bot')) {
      skip(); BOT = true;
      for (let i = 0; i < 200000 && state !== 'end'; i++) { update(0.033); if (/STUCK/.test(document.title)) break; }
      document.title += ' | final state=' + state + ' frames=' + 0;
    }
    updateHud();
    prog = clamp(nearest(player.x, player.y).s / PATH_LEN, 0, 1);
    cam.x = clamp(player.x - VW / 2, 0, MW * T - VW); cam.y = clamp(player.y - VH / 2, 0, MH * T - VH);
  })();

  requestAnimationFrame(frame);
})();
