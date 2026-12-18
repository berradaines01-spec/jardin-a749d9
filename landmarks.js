// ============================================================
//  Landmarks : monuments, grands décors et petits objets pixel-art
//  générés par code (même style que sprites.js : palette chaude,
//  ombrage 2-3 tons, contour sombre 1px via Sprites.outline).
//  Chaque fonction renvoie { c, ax, ay } (cache : calculé une fois).
//  (ax, ay) = ancre BRUTE du pied ; le jeu dessine à (x-(ax+1), y-(ay+1)).
// ============================================================
(function () {
  'use strict';
  const S = window.Sprites;
  const { mk, R, circ, shade, outline, rngMaker } = S;

  const memo = {};
  function cached(key, fn) { return memo[key] || (memo[key] = fn()); }
  function fin(c, ax, ay) { return { c: outline(c), ax, ay }; }

  // ---------- primitives ----------
  function px(g, x, y, col) { g.fillStyle = col; g.fillRect(x, y, 1, 1); }
  function line(g, x0, y0, x1, y1, col) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    g.fillStyle = col;
    for (;;) {
      g.fillRect(x0, y0, 1, 1);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  function poly(g, pts, col) {
    let minY = Infinity, maxY = -Infinity;
    pts.forEach(p => { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); });
    g.fillStyle = col;
    for (let y = Math.floor(minY); y < Math.ceil(maxY); y++) {
      const sy = y + 0.5, xs = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= sy && b[1] > sy) || (b[1] <= sy && a[1] > sy)) xs.push(a[0] + (sy - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
      }
      xs.sort((p, q) => p - q);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const x0 = Math.round(xs[i]), x1 = Math.round(xs[i + 1]);
        if (x1 > x0) g.fillRect(x0, y, x1 - x0, 1);
      }
    }
  }
  function ell(g, cx, cy, rx, ry, col) {
    g.fillStyle = col;
    for (let dy = -ry; dy <= ry; dy++) {
      const w = ry === 0 ? rx : Math.floor(rx * Math.sqrt(1 - (dy * dy) / (ry * ry)) + 0.5);
      g.fillRect(cx - w, cy + dy, w * 2 + 1, 1);
    }
  }
  // dôme : base en by (ligne du bas exclue), largeur rx, hauteur h
  function dome(g, cx, by, rx, h, mid, lite, dark) {
    for (let i = 0; i < h; i++) {
      const t = i / h;
      const w = Math.max(0, Math.round(rx * Math.sqrt(1 - t * t)));
      const y = by - 1 - i;
      g.fillStyle = mid; g.fillRect(cx - w, y, w * 2 + 1, 1);
      if (w >= 1) {
        g.fillStyle = lite; g.fillRect(cx - w, y, Math.max(1, Math.round(w * 0.55)), 1);
        g.fillStyle = dark; g.fillRect(cx + Math.max(0, w - Math.max(1, Math.round(w * 0.35))), y, Math.max(1, Math.round(w * 0.35)) + 1, 1);
      }
    }
  }
  function bezPts(p0, p1, p2, n) {
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const t = i / n, u = 1 - t;
      pts.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]);
    }
    return pts;
  }

  // ---------- police 3x5 maison ----------
  const FONT = {
    A: ['.X.', 'X.X', 'XXX', 'X.X', 'X.X'], B: ['XX.', 'X.X', 'XX.', 'X.X', 'XX.'],
    C: ['XXX', 'X..', 'X..', 'X..', 'XXX'], D: ['XX.', 'X.X', 'X.X', 'X.X', 'XX.'],
    E: ['XXX', 'X..', 'XX.', 'X..', 'XXX'], F: ['XXX', 'X..', 'XX.', 'X..', 'X..'],
    G: ['XXX', 'X..', 'X.X', 'X.X', 'XXX'], H: ['X.X', 'X.X', 'XXX', 'X.X', 'X.X'],
    I: ['XXX', '.X.', '.X.', '.X.', 'XXX'], L: ['X..', 'X..', 'X..', 'X..', 'XXX'],
    M: ['X.X', 'XXX', 'XXX', 'X.X', 'X.X'], N: ['XXX', 'X.X', 'X.X', 'X.X', 'X.X'],
    O: ['XXX', 'X.X', 'X.X', 'X.X', 'XXX'], P: ['XXX', 'X.X', 'XXX', 'X..', 'X..'],
    R: ['XX.', 'X.X', 'XX.', 'X.X', 'X.X'], S: ['XXX', 'X..', 'XXX', '..X', 'XXX'],
    T: ['XXX', '.X.', '.X.', '.X.', '.X.'], U: ['X.X', 'X.X', 'X.X', 'X.X', 'XXX'],
    V: ['X.X', 'X.X', 'X.X', 'X.X', '.X.'], W: ['X.X', 'X.X', 'XXX', 'XXX', 'X.X'],
    Y: ['X.X', 'X.X', '.X.', '.X.', '.X.'], ' ': ['.', '.', '.', '.', '.'],
    '!': ['X', 'X', 'X', '.', 'X'],
  };
  function textW(str) { let w = 0; for (const ch of str) { if (ch === 'É') w += 4; else w += (FONT[ch] || FONT[' '])[0].length + 1; } return w - 1; }
  function text(g, str, x, y, col) {
    g.fillStyle = col;
    for (const ch of str) {
      const gl = FONT[ch === 'É' ? 'E' : ch] || FONT[' '];
      if (ch === 'É') { g.fillRect(x + 2, y - 2, 1, 1); g.fillRect(x + 1, y - 1, 1, 1); }
      for (let r = 0; r < 5; r++) for (let k = 0; k < gl[r].length; k++) if (gl[r][k] === 'X') g.fillRect(x + k, y + r, 1, 1);
      x += gl[0].length + 1;
    }
  }

  // ============================================================
  //  TOUR EIFFEL  (44 x 92)
  // ============================================================
  function eiffel() {
    return cached('eiffel', () => {
      const W = 44, H = 92, cx = 22;
      const [c, g] = mk(W, H);
      const M = '#8a6240', L = '#c49a5c', D = '#5a3e26', HL = '#e8cc8e';
      const hw = y => 1 + 19 * Math.pow(y / 92, 2.1);
      const W_ = y => Math.round(hw(y));
      // antenne + flèche
      R(g, cx, 0, 1, 7, L);
      for (let y = 7; y < 18; y++) {
        const w = Math.max(1, W_(y) - 1);
        R(g, cx - w, y, w * 2 + 1, 1, M);
        R(g, cx - w, y, 1, 1, L); R(g, cx + w, y, 1, 1, D);
        if ((y % 3) === 0) px(g, cx, y, D);
      }
      // plateforme du sommet
      R(g, cx - 5, 17, 11, 1, HL); R(g, cx - 5, 18, 11, 1, M); R(g, cx - 4, 19, 9, 1, D);
      // fût haut (platform 3 -> 2)
      for (let y = 20; y < 36; y++) {
        const w = W_(y);
        R(g, cx - w, y, w * 2 + 1, 1, M);
        R(g, cx - w, y, 1, 1, L); R(g, cx + w, y, 1, 1, D);
        if (((y >> 1) & 1) === 0) { px(g, cx, y, D); }
      }
      // 2e plateforme
      const w2 = W_(37) + 4;
      R(g, cx - w2, 36, w2 * 2 + 1, 1, HL);
      R(g, cx - w2, 37, w2 * 2 + 1, 1, M);
      R(g, cx - w2 + 1, 38, w2 * 2 - 1, 1, D);
      // fût médian : treillis en X
      const cell = 8;
      for (let y0 = 39; y0 < 62; y0 += cell) {
        const y1 = Math.min(y0 + cell, 62);
        for (let y = y0; y < y1; y++) {
          const w = W_(y);
          R(g, cx - w, y, 2, 1, M); R(g, cx + w - 1, y, 2, 1, M);
          px(g, cx - w, y, L); px(g, cx + w, y, D);
        }
        const wa = W_(y0), wb = W_(y1 - 1);
        line(g, cx - wa + 1, y0, cx + wb - 1, y1 - 1, M);
        line(g, cx + wa - 1, y0, cx - wb + 1, y1 - 1, M);
        R(g, cx - wa, y0, wa * 2 + 1, 1, D);
      }
      // 1re plateforme
      const w1 = W_(63) + 4;
      R(g, cx - w1, 62, w1 * 2 + 1, 1, HL);
      R(g, cx - w1, 63, w1 * 2 + 1, 2, M);
      R(g, cx - w1 + 1, 65, w1 * 2 - 1, 1, D);
      for (let x = cx - w1 + 2; x < cx + w1 - 1; x += 3) px(g, x, 63, D);
      // pieds + arche
      for (let y = 66; y < 92; y++) {
        const w = W_(y), th = Math.round(4 + (y - 66) / 26 * 2.5);
        R(g, cx - w, y, w * 2 + 1, 1, M);                  // plein, on creuse ensuite
        R(g, cx - w, y, 1, 1, L); R(g, cx + w, y, 1, 1, D);
      }
      // creux entre les pieds (arche)
      for (let y = 66; y < 92; y++) {
        const w = W_(y), th = Math.round(4 + (y - 66) / 26 * 2.5);
        const inner = w - th;
        let hole = 0;
        if (y >= 72) {
          const dy = Math.min(0, y - 84);
          const eh = 12;
          hole = y >= 84 ? 99 : Math.round(11 * Math.sqrt(Math.max(0, 1 - (dy * dy) / (eh * eh))));
        }
        const h = Math.min(hole, inner);
        if (h > 0) {
          g.clearRect(cx - h, y, h * 2 + 1, 1);
          // bord éclairé de l'arche
          px(g, cx - h - 1, y, shade(M, 0.15)); px(g, cx + h + 1, y, D);
        }
      }
      // treillis du bandeau d'arche et des pieds
      for (let y = 66; y < 92; y++) {
        for (let x = 0; x < W; x++) {
          const d = g.getImageData(x, y, 1, 1).data;
          if (d[3] && ((x + y) % 4 === 0) && y < 80) px(g, x, y, D);
        }
        const w = W_(y), th = Math.round(4 + (y - 66) / 26 * 2.5);
        if ((y % 6) === 0) { R(g, cx - w, y, th, 1, D); R(g, cx + w - th + 1, y, th, 1, D); }
      }
      // semelles
      const wb = W_(91), thb = 6;
      R(g, cx - wb - 1, 90, thb + 2, 2, D); R(g, cx + wb - thb, 90, thb + 2, 2, D);
      R(g, cx - wb - 1, 90, thb + 2, 1, M); R(g, cx + wb - thb, 90, thb + 2, 1, M);
      return fin(c, cx, 92);
    });
  }

  // ============================================================
  //  BASILIQUE DE FOURVIÈRE  (60 x 56)
  // ============================================================
  function fourviere() {
    return cached('fourviere', () => {
      const W = 60, H = 56, cx = 30;
      const [c, g] = mk(W, H);
      const ST = '#eadfc2', STL = '#f8f1dc', STD = '#cdbf9c', STDD = '#a89878';
      const DM = '#7a8ca4', DML = '#a6b9ce', DMD = '#566880', GOLD = '#f2c744';
      // colline
      ell(g, cx, 56, 30, 14, '#4f9a45');
      ell(g, cx - 4, 56, 24, 11, '#66b457');
      ell(g, cx - 8, 52, 12, 4, '#7fcb6a');
      R(g, 0, 55, 60, 1, '#3d7f3a');
      // chemin
      poly(g, [[28, 44], [33, 44], [40, 56], [20, 56]], '#d9bb82');
      poly(g, [[28, 44], [30, 44], [28, 56], [20, 56]], '#e8d09a');
      // buissons
      circ(g, 6, 51, 3, '#2f7d3b'); circ(g, 8, 50, 2, '#3f9b48'); circ(g, 53, 50, 3, '#2f7d3b'); circ(g, 51, 49, 2, '#3f9b48');
      px(g, 9, 53, '#fff3b0'); px(g, 47, 52, '#ff9aa8');
      // soubassement
      R(g, 6, 41, 48, 4, STD); R(g, 6, 41, 48, 1, ST); R(g, 6, 44, 48, 1, STDD);
      // corps central (nef)
      R(g, 14, 22, 32, 20, ST); R(g, 14, 22, 3, 20, STL); R(g, 42, 22, 4, 20, STD);
      // portique à 3 arches
      R(g, 21, 31, 18, 11, STL);
      R(g, 20, 30, 20, 1, STD); R(g, 20, 29, 20, 1, STL);
      for (let i = 0; i < 3; i++) {
        const ax_ = 23 + i * 6;
        R(g, ax_, 34, 4, 8, '#5a4a52'); R(g, ax_ + 1, 33, 2, 1, '#5a4a52');
        px(g, ax_ + 1, 35, '#8a6a6a');
      }
      for (let i = 0; i < 4; i++) R(g, 21 + i * 6, 33, 2, 9, STD);
      // balustrade + fronton
      R(g, 19, 28, 22, 1, STD);
      for (let x = 20; x < 41; x += 2) px(g, x, 27, STDD);
      R(g, 19, 26, 22, 1, STL);
      poly(g, [[22, 26], [30, 19], [38, 26]], ST);
      poly(g, [[25, 26], [30, 21], [35, 26]], STD);
      poly(g, [[22, 26], [30, 19], [30, 26]], STL);
      px(g, 30, 23, '#8a7a6a'); px(g, 30, 24, '#8a7a6a');
      // rosace
      circ(g, 30, 24, 1, '#d6b23c');
      // statue dorée au sommet
      R(g, 29, 14, 3, 5, GOLD); px(g, 30, 13, GOLD); R(g, 28, 16, 1, 2, GOLD); R(g, 32, 16, 1, 2, GOLD);
      px(g, 29, 15, '#fff0a0');
      // petits dômes intérieurs (derrière)
      [18, 42].forEach(x => {
        R(g, x - 3, 20, 7, 12, ST); R(g, x - 3, 20, 2, 12, STL); R(g, x + 2, 20, 2, 12, STD);
        R(g, x - 1, 22, 3, 6, '#5a4a52');
        R(g, x - 4, 19, 9, 1, STD);
        dome(g, x, 19, 5, 8, DM, DML, DMD);
        R(g, x, 8, 1, 3, GOLD); R(g, x - 1, 9, 3, 1, GOLD);
      });
      // grandes tours de façade
      [9, 51].forEach(x => {
        R(g, x - 5, 18, 11, 24, ST); R(g, x - 5, 18, 3, 24, STL); R(g, x + 2, 18, 4, 24, STD);
        R(g, x - 5, 28, 11, 1, STD);
        R(g, x - 2, 30, 2, 8, '#5a4a52'); R(g, x + 1, 30, 2, 8, '#5a4a52');
        px(g, x - 2, 30, '#8a6a6a'); px(g, x + 1, 30, '#8a6a6a');
        R(g, x - 2, 21, 5, 5, '#5a4a52'); R(g, x - 1, 20, 3, 1, '#5a4a52');
        px(g, x - 1, 22, '#8a6a6a');
        R(g, x - 6, 16, 13, 2, STL); R(g, x - 6, 17, 13, 1, STD);
        for (let k = -5; k <= 5; k += 2) px(g, x + k, 15, STDD);
        R(g, x - 5, 14, 11, 1, STL);
        R(g, x - 4, 11, 9, 3, ST); R(g, x - 4, 11, 2, 3, STL); R(g, x + 2, 11, 3, 3, STD);
        px(g, x - 1, 12, '#5a4a52'); px(g, x + 1, 12, '#5a4a52');
        dome(g, x, 11, 5, 9, DM, DML, DMD);
        R(g, x, 0, 1, 4, GOLD); R(g, x - 1, 1, 3, 1, GOLD);
      });
      return fin(c, cx, 56);
    });
  }

  // ============================================================
  //  CHÂTEAU ARAGONAIS D'ISCHIA  (80 x 56)
  // ============================================================
  function castle() {
    return cached('castle', () => {
      const W = 80, H = 56;
      const [c, g] = mk(W, H);
      const ST = '#dcb26c', STL = '#efce91', STD = '#b88a4a', STDD = '#8d6431';
      const RK = '#8d7a68', RKL = '#ab9680', RKD = '#6a5848';
      // eau
      R(g, 0, 46, 80, 10, '#3b8bd0');
      R(g, 0, 46, 80, 1, '#6bb6ee');
      for (let i = 0; i < 14; i++) { const x = (i * 23 + 5) % 78, y = 48 + (i * 7) % 7; R(g, x, y, 3, 1, '#7cc4f2'); }
      R(g, 0, 54, 80, 2, '#2c6cae');
      // îlot rocheux
      poly(g, [[18, 52], [22, 42], [27, 33], [38, 29], [60, 29], [68, 35], [72, 44], [75, 52]], RK);
      poly(g, [[18, 52], [22, 42], [27, 33], [34, 31], [30, 40], [28, 52]], RKL);
      poly(g, [[62, 33], [68, 35], [72, 44], [75, 52], [66, 52], [64, 42]], RKD);
      for (let i = 0; i < 12; i++) { const x = 26 + (i * 17) % 44, y = 38 + (i * 5) % 12; R(g, x, y, 2, 1, i % 2 ? RKL : RKD); }
      // écume
      for (let x = 18; x < 76; x += 4) R(g, x + ((x >> 2) & 1), 51, 2, 1, '#e9f6ff');
      // corps principal des remparts (ocre)
      R(g, 26, 22, 22, 13, ST); R(g, 26, 22, 3, 13, STL); R(g, 44, 22, 4, 13, STD);
      for (let x = 26; x < 48; x += 4) R(g, x, 20, 2, 2, ST);
      R(g, 26, 22, 22, 1, STL);
      // fenêtres du corps principal
      [30, 37, 43].forEach(x => { R(g, x, 26, 2, 3, STDD); });
      // grand mur côté droit
      R(g, 46, 19, 12, 16, STD); R(g, 46, 19, 12, 2, ST);
      for (let x = 46; x < 58; x += 4) R(g, x, 17, 2, 2, STD);
      R(g, 50, 26, 2, 4, STDD); R(g, 54, 26, 2, 4, STDD);
      // base des murs (talus)
      poly(g, [[24, 35], [66, 35], [68, 38], [22, 38]], STD);
      R(g, 24, 35, 42, 1, ST);
      // tour ronde
      R(g, 56, 9, 12, 26, ST); R(g, 56, 9, 3, 26, STL); R(g, 65, 9, 3, 26, STD); R(g, 63, 9, 2, 26, shade(ST, -0.08));
      R(g, 55, 7, 14, 3, STL); R(g, 55, 9, 14, 1, STD);
      for (let x = 55; x < 69; x += 4) R(g, x, 4, 2, 3, ST);
      R(g, 55, 6, 14, 1, STL);
      R(g, 60, 14, 2, 4, STDD); R(g, 60, 24, 2, 4, STDD);
      R(g, 56, 31, 12, 1, STDD);
      // campanile
      R(g, 31, 6, 7, 15, ST); R(g, 31, 6, 2, 15, STL); R(g, 36, 6, 2, 15, STD);
      R(g, 33, 9, 3, 5, '#5a3a22'); R(g, 33, 8, 3, 1, '#5a3a22'); px(g, 34, 11, '#d9a040');
      poly(g, [[30, 6], [34.5, 0], [39, 6]], '#c25a3a'); poly(g, [[30, 6], [34.5, 0], [34.5, 6]], '#dd7a50');
      // église à coupole
      dome(g, 45, 20, 5, 7, '#c8553a', '#e2775a', '#9c3a28');
      R(g, 45, 10, 1, 3, STDD); R(g, 44, 11, 3, 1, STDD);
      // digue
      R(g, 0, 43, 24, 1, STL); R(g, 0, 44, 24, 3, ST); R(g, 0, 47, 24, 1, STD);
      for (let x = 3; x < 24; x += 5) R(g, x, 45, 1, 2, STD);
      for (let x = 0; x < 24; x += 3) px(g, x, 42, STDD);
      R(g, 0, 41, 24, 1, STD);
      // rochers dans l'eau
      circ(g, 8, 51, 2, RK); R(g, 6, 50, 3, 1, RKL); circ(g, 76, 52, 2, RK); R(g, 74, 51, 2, 1, RKL);
      circ(g, 14, 53, 2, RKD); R(g, 13, 52, 2, 1, RK);
      return fin(c, 40, 56);
    });
  }

  // ============================================================
  //  MAISON À COLOMBAGES  (44 x 48)
  // ============================================================
  function tudor() {
    return cached('tudor', () => {
      const W = 44, H = 48;
      const [c, g] = mk(W, H);
      const PL = '#f6efe0', PLD = '#e0d4bc', BM = '#4a2e22', BML = '#6a4636';
      const RF = '#c0392b', RFL = '#dd5a46', RFD = '#8f2a20';
      // soubassement pierre
      R(g, 4, 43, 36, 5, '#9a9aa5'); R(g, 4, 43, 36, 1, '#bcbcc8');
      for (let x = 5; x < 40; x += 5) R(g, x, 45, 1, 3, '#7a7a88');
      R(g, 4, 47, 36, 1, '#6c6c78');
      // rez-de-chaussée
      R(g, 4, 30, 36, 13, PL); R(g, 36, 30, 4, 13, PLD);
      // étage (encorbellement)
      R(g, 2, 17, 40, 13, PL); R(g, 38, 17, 4, 13, PLD);
      R(g, 2, 30, 40, 2, BM); R(g, 2, 30, 40, 1, BML); R(g, 4, 32, 36, 1, PLD);
      // poutres verticales
      [2, 12, 21, 30, 40].forEach(x => R(g, x, 17, 2, 13, BM));
      [4, 14, 22, 31, 38].forEach(x => R(g, x, 32, 2, 11, BM));
      R(g, 2, 17, 40, 1, BM); R(g, 4, 42, 36, 1, BM);
      // croix de Saint-André
      line(g, 4, 19, 11, 28, BM); line(g, 11, 19, 4, 28, BM);
      line(g, 32, 19, 39, 28, BM); line(g, 39, 19, 32, 28, BM);
      line(g, 16, 34, 20, 41, BM); line(g, 33, 34, 37, 41, BM);
      // fenêtres étage (volets)
      const win = (x, y) => {
        R(g, x - 2, y, 2, 7, '#3f7a52'); R(g, x + 7, y, 2, 7, '#3f7a52');
        R(g, x - 2, y, 1, 7, '#56a06c');
        R(g, x, y, 7, 7, '#ffe9a8'); R(g, x, y, 7, 7, '#9ed3ee');
        R(g, x, y, 7, 2, '#c8e8f8'); R(g, x + 3, y, 1, 7, BM); R(g, x, y + 3, 7, 1, BM);
        R(g, x - 1, y + 7, 9, 1, BM);
      };
      win(15, 20); win(24, 20);
      // fenêtre rez
      R(g, 7, 34, 5, 6, '#9ed3ee'); R(g, 7, 34, 5, 2, '#c8e8f8'); R(g, 9, 34, 1, 6, BM);
      R(g, 6, 40, 7, 2, '#8a5a30'); px(g, 7, 39, '#e8445a'); px(g, 9, 39, '#ffd24a'); px(g, 11, 39, '#e8445a'); R(g, 7, 40, 5, 1, '#3f9b48');
      // porte
      R(g, 23, 33, 8, 10, '#6b3f22'); R(g, 23, 33, 8, 1, '#8a5a30'); R(g, 24, 34, 3, 4, '#8a5a30'); R(g, 28, 34, 2, 4, '#8a5a30');
      R(g, 27, 33, 1, 10, BM); px(g, 29, 39, '#f2c744');
      R(g, 22, 43, 10, 1, '#c8c8d4');
      // toit en croupe
      poly(g, [[0, 19], [7, 5], [37, 5], [44, 19]], RF);
      poly(g, [[0, 19], [7, 5], [14, 5], [8, 19]], RFL);
      poly(g, [[37, 5], [44, 19], [37, 19], [34, 5]], RFD);
      for (let y = 8; y < 19; y += 3) {
        const ex = Math.round(7 * (19 - y) / 14);
        R(g, ex, y, 44 - ex * 2, 1, RFD);
        const off = ((y / 3) | 0) % 2 ? 0 : 2;
        for (let x = off; x < 44; x += 4) if (x + 2 > ex && x + 2 < 44 - ex) px(g, x + 2, y + 1, RFL);
      }
      R(g, 0, 18, 44, 2, RFD); R(g, 0, 17, 44, 1, '#e8705a');
      R(g, 7, 4, 30, 1, '#7a2118');
      // lucarne
      R(g, 17, 6, 10, 10, PL); R(g, 17, 6, 1, 10, BM); R(g, 26, 6, 1, 10, BM);
      R(g, 19, 9, 6, 6, '#9ed3ee'); R(g, 21, 9, 1, 6, BM); R(g, 19, 11, 6, 1, BM); R(g, 19, 14, 6, 1, BM);
      poly(g, [[15, 7], [22, 0], [29, 7]], RF); poly(g, [[15, 7], [22, 0], [22, 7]], RFL);
      R(g, 15, 6, 14, 1, RFD);
      // cheminée
      R(g, 31, 0, 4, 7, '#a3503a'); R(g, 31, 0, 1, 7, '#c26a4e'); R(g, 30, 0, 6, 1, '#6a3a2a');
      return fin(c, 22, 48);
    });
  }

  // ============================================================
  //  PHARE RAYÉ  (24 x 64)
  // ============================================================
  function lighthouse() {
    return cached('lighthouse', () => {
      const W = 24, H = 64, cx = 12;
      const [c, g] = mk(W, H);
      const RED = '#d8412f', WH = '#f6f1e6';
      // rochers
      poly(g, [[0, 64], [2, 57], [7, 51], [17, 51], [22, 57], [24, 64]], '#8a8a98');
      poly(g, [[0, 64], [2, 57], [7, 51], [10, 51], [6, 58], [5, 64]], '#aaaabc');
      poly(g, [[17, 51], [22, 57], [24, 64], [18, 64], [17, 57]], '#666676');
      R(g, 9, 58, 3, 1, '#c8c8d8'); R(g, 14, 61, 4, 1, '#555566'); R(g, 3, 61, 3, 1, '#c8c8d8');
      // fût
      for (let y = 14; y < 53; y++) {
        const t = (y - 14) / 38;
        const w = Math.round(4 + t * 2.2);
        const band = Math.floor((y - 14) / 8) % 2 === 0 ? RED : WH;
        R(g, cx - w, y, w * 2 + 1, 1, band);
        R(g, cx - w, y, 2, 1, shade(band, 0.14));
        R(g, cx + w - 1, y, 2, 1, shade(band, -0.22));
      }
      // porte et fenêtre
      R(g, cx - 1, 47, 3, 6, '#5a3a22'); px(g, cx, 46, '#5a3a22');
      R(g, cx, 28, 1, 3, '#2a3a5a'); R(g, cx, 38, 1, 3, '#2a3a5a');
      // galerie
      R(g, cx - 8, 13, 17, 2, '#4a4a5a'); R(g, cx - 8, 13, 17, 1, '#6a6a7a');
      for (let x = cx - 8; x <= cx + 8; x += 2) R(g, x, 10, 1, 3, '#4a4a5a');
      R(g, cx - 8, 9, 17, 1, '#4a4a5a');
      // lanterne
      R(g, cx - 4, 4, 9, 6, '#ffd84a'); R(g, cx - 2, 5, 5, 4, '#fff6b0'); R(g, cx, 5, 1, 4, '#fffbe0');
      R(g, cx - 4, 4, 1, 6, '#e0a82a'); R(g, cx + 4, 4, 1, 6, '#e0a82a');
      R(g, cx - 5, 3, 11, 1, '#3a3a4a'); R(g, cx - 5, 10, 11, 1, '#3a3a4a');
      // toit
      dome(g, cx, 3, 5, 3, RED, shade(RED, 0.15), shade(RED, -0.25));
      px(g, cx, 0, '#3a3a4a');
      return fin(c, cx, 64);
    });
  }

  // ============================================================
  //  GOLDEN GATE  (110 x 72)
  // ============================================================
  function goldenGate() {
    return cached('goldenGate', () => {
      const W = 110, H = 72;
      const [c, g] = mk(W, H);
      const O = '#d8472a', OL = '#f0734a', OD = '#9c2c1c', OH = '#ff9a6a';
      const tx = [24, 86], deckY = 46;
      // piles + remous
      tx.forEach(t => {
        R(g, t - 9, 62, 19, 4, '#b9ab94'); R(g, t - 9, 62, 19, 1, '#dcd0ba'); R(g, t - 9, 65, 19, 1, '#8c806c');
        for (let i = 0; i < 4; i++) { R(g, t - 11 + i * 6, 67 + (i & 1) * 2, 4, 1, '#7cc4f2'); R(g, t - 8 + i * 6, 70 + (i & 1), 3, 1, '#e9f6ff'); }
      });
      // tours
      const cableY = x => {
        if (x <= tx[0]) return 41 - 36 * (x / tx[0]) + 3 * Math.sin(Math.PI * x / tx[0]);
        if (x >= tx[1]) return 41 - 36 * ((109 - x) / (109 - tx[1])) + 3 * Math.sin(Math.PI * (109 - x) / (109 - tx[1]));
        const m = (tx[0] + tx[1]) / 2, h = (tx[1] - tx[0]) / 2;
        return 40 + (5 - 40) * Math.pow((x - m) / h, 2);
      };
      tx.forEach(t => {
        // jambes
        R(g, t - 5, 4, 3, 58, O); R(g, t - 5, 4, 1, 58, OL); R(g, t - 3, 4, 1, 58, OD);
        R(g, t + 3, 4, 3, 58, O); R(g, t + 3, 4, 1, 58, OL); R(g, t + 5, 4, 1, 58, OD);
        // évasement du pied
        R(g, t - 6, 56, 4, 6, O); R(g, t - 6, 56, 1, 6, OL); R(g, t + 3, 56, 4, 6, O); R(g, t + 6, 56, 1, 6, OD);
        // entretoises et croix
        [6, 16, 26, 36, 54].forEach(y => {
          R(g, t - 5, y, 11, 3, O); R(g, t - 5, y, 11, 1, OL); R(g, t - 5, y + 2, 11, 1, OD);
        });
        [[9, 16], [19, 26], [29, 36]].forEach(([a, b]) => {
          line(g, t - 2, a, t + 2, b - 1, OD); line(g, t + 2, a, t - 2, b - 1, OD);
        });
        // fenêtres sombres sous le tablier
        line(g, t - 2, 57, t + 2, 61, OD); line(g, t + 2, 57, t - 2, 61, OD);
        // sommet art déco
        R(g, t - 6, 2, 13, 2, OL); R(g, t - 4, 0, 9, 2, O); R(g, t - 4, 0, 9, 1, OH);
        R(g, t - 6, 3, 13, 1, OD);
      });
      // câbles principaux (deux rangs : un clair, un foncé)
      const cable = (x0, x1) => {
        let prev = null;
        for (let x = x0; x <= x1; x++) {
          const y = Math.round(cableY(x));
          if (prev) { line(g, x - 1, prev, x, y, O); line(g, x - 1, prev - 1, x, y - 1, OL); line(g, x - 1, prev + 1, x, y + 1, OD); }
          prev = y;
        }
      };
      cable(0, 109);
      // suspentes
      for (let x = 5; x < 110; x += 6) {
        if (Math.abs(x - tx[0]) < 4 || Math.abs(x - tx[1]) < 4) continue;
        const y = Math.round(cableY(x)) + 2;
        if (y < deckY - 1) R(g, x, y, 1, deckY - y, '#b8391f');
      }
      // tablier
      R(g, 0, 44, 110, 1, OD);
      R(g, 0, 45, 110, 1, OL);
      R(g, 0, 46, 110, 2, '#5a5a6c'); R(g, 0, 46, 110, 1, '#7a7a8c');
      for (let x = 3; x < 110; x += 8) R(g, x, 47, 3, 1, '#f2e6a0');
      R(g, 0, 48, 110, 1, O);
      R(g, 0, 49, 110, 1, OL);
      for (let x = 0; x < 110; x += 4) { line(g, x, 49, x + 2, 52, OD); line(g, x + 2, 52, x + 4, 49, OD); }
      R(g, 0, 53, 110, 1, O); R(g, 0, 54, 110, 1, OD);
      return fin(c, 55, 72);
    });
  }

  // ============================================================
  //  PANNEAU « WELCOME TO FABULOUS LAS VEGAS »  (40 x 56)
  // ============================================================
  function vegasSign() {
    return cached('vegasSign', () => {
      const W = 40, H = 56, cx = 20;
      const [c, g] = mk(W, H);
      const RD = '#d8322a', YL = '#ffd84a';
      // mât + socle
      R(g, 18, 40, 4, 14, '#c8c8d4'); R(g, 18, 40, 1, 14, '#f0f0f8'); R(g, 21, 40, 1, 14, '#8a8a9c');
      R(g, 12, 52, 16, 4, '#8a8a9c'); R(g, 12, 52, 16, 1, '#b4b4c4'); R(g, 12, 55, 16, 1, '#6a6a7c');
      R(g, 14, 44, 12, 2, '#8a8a9c');
      // bandeau WELCOME
      R(g, 3, 0, 34, 8, '#2a2a5a'); R(g, 3, 0, 34, 1, '#4a4a8a');
      R(g, 4, 1, 32, 6, '#f8f0dc');
      text(g, 'WELCOME', 6, 2, RD);
      for (let x = 3; x < 37; x += 4) px(g, x, 8, YL);
      // losange
      poly(g, [[20, 8], [40, 25], [20, 42], [0, 25]], RD);
      poly(g, [[20, 8], [40, 25], [20, 25]], '#ee5a48');
      poly(g, [[20, 11], [36, 25], [20, 39], [4, 25]], '#fff8e8');
      poly(g, [[20, 14], [33, 25], [20, 36], [7, 25]], '#fff0c8');
      // ampoules
      const bulbs = [[20, 9.5], [38, 25], [20, 40.5], [2, 25], [20, 9.5]];
      let n = 0;
      for (let k = 0; k < 4; k++) {
        const [x0, y0] = bulbs[k], [x1, y1] = bulbs[k + 1];
        const steps = 6;
        for (let i = 0; i < steps; i++) {
          const x = Math.round(x0 + (x1 - x0) * i / steps), y = Math.round(y0 + (y1 - y0) * i / steps);
          px(g, x, y, (n++ % 2) ? YL : '#fff');
          px(g, x, y + 1, '#b8821a');
        }
      }
      // texte
      text(g, 'LAS', cx - 5, 17, RD);
      text(g, 'VEGAS', cx - 9, 24, RD);
      R(g, cx - 9, 30, 19, 1, '#2a4aa0');
      R(g, cx - 5, 32, 11, 1, YL);
      // étoile au centre bas
      px(g, cx, 34, YL);
      return fin(c, cx, 56);
    });
  }

  // ============================================================
  //  CINÉMA  (56 x 52)
  // ============================================================
  function cinema() {
    return cached('cinema', () => {
      const W = 56, H = 52;
      const [c, g] = mk(W, H);
      const WALL = '#e9d9b4', WALLD = '#c9b78e', RD = '#b8322a';
      // façade
      R(g, 2, 10, 52, 40, WALL); R(g, 2, 10, 3, 40, '#f6ead0'); R(g, 50, 10, 4, 40, WALLD);
      R(g, 2, 10, 52, 2, '#f6ead0');
      // enseigne
      R(g, 3, 0, 50, 14, '#2a2040'); R(g, 3, 0, 50, 1, '#4a3a70');
      for (let x = 4; x < 52; x += 4) { px(g, x, 1, '#ffd84a'); px(g, x + 2, 12, '#ffd84a'); }
      for (let x = 5; x < 52; x += 4) { px(g, x, 12, '#ff6f91'); px(g, x - 1, 1, '#ff6f91'); }
      const tw = textW('CINÉMA');
      const tx0 = Math.round((56 - tw) / 2);
      text(g, 'CINÉMA', tx0 + 1, 5, '#ff4d8a');
      text(g, 'CINÉMA', tx0, 5, '#ffe06a');
      // corniche
      R(g, 1, 14, 54, 2, '#f6ead0'); R(g, 1, 16, 54, 1, WALLD);
      // frise pellicule
      R(g, 4, 18, 48, 5, '#2a2430');
      for (let x = 5; x < 51; x += 4) { R(g, x, 19, 2, 1, '#f0e8d8'); R(g, x, 21, 2, 1, '#f0e8d8'); }
      for (let i = 0; i < 6; i++) R(g, 5 + i * 8, 19, 5, 3, i % 2 ? '#e8445a' : '#4a9ad8');
      // marquise
      poly(g, [[5, 25], [51, 25], [56, 30], [0, 30]], '#f2c030');
      poly(g, [[5, 25], [51, 25], [53, 27], [3, 27]], '#ffe27a');
      R(g, 0, 30, 56, 5, RD); R(g, 0, 30, 56, 1, '#e8584a');
      for (let x = 2; x < 56; x += 4) { px(g, x, 32, '#ffe27a'); px(g, x + 1, 32, '#fff'); }
      R(g, 0, 35, 56, 1, '#7a1e18');
      for (let x = 1; x < 56; x += 4) { px(g, x, 36, '#ffe27a'); px(g, x + 2, 36, '#ff6f91'); }
      // ombre sous la marquise
      R(g, 4, 36, 48, 2, WALLD);
      // affiches
      const poster = (x, c1, c2, kind) => {
        R(g, x - 1, 37, 12, 12, '#3a2a30'); R(g, x, 38, 10, 10, c1);
        R(g, x, 43, 10, 5, c2);
        if (kind === 0) { circ(g, x + 5, 41, 2, '#ffe27a'); R(g, x + 4, 45, 2, 3, '#2a2040'); }
        else { px(g, x + 5, 40, '#fff'); R(g, x + 4, 41, 3, 1, '#fff'); R(g, x + 5, 42, 1, 1, '#fff'); R(g, x + 3, 45, 5, 1, '#ffe27a'); }
        R(g, x + 2, 47, 6, 1, '#f8f0dc');
      };
      poster(6, '#8a5ac8', '#ff8a4a', 0);
      poster(40, '#3a82d8', '#2a5a9a', 1);
      // portes
      R(g, 20, 37, 16, 13, '#6a3a22'); R(g, 20, 37, 16, 1, '#8a5a30');
      R(g, 22, 39, 5, 11, '#ffe9a0'); R(g, 29, 39, 5, 11, '#ffe9a0');
      R(g, 22, 39, 5, 3, '#fff6cc'); R(g, 29, 39, 5, 3, '#fff6cc');
      R(g, 27, 38, 2, 12, '#6a3a22');
      px(g, 26, 45, '#f2c744'); px(g, 29, 45, '#f2c744');
      // marches
      R(g, 17, 50, 22, 2, '#a8a8b8'); R(g, 17, 50, 22, 1, '#d0d0dc');
      R(g, 2, 49, 15, 3, '#9a9aa8'); R(g, 39, 49, 15, 3, '#9a9aa8');
      R(g, 2, 49, 15, 1, '#c0c0cc'); R(g, 39, 49, 15, 1, '#c0c0cc');
      return fin(c, 28, 52);
    });
  }

  // ============================================================
  //  MAISON MAROCAINE (MÉDINA)  (36 x 40)
  // ============================================================
  function medina() {
    return cached('medina', () => {
      const W = 36, H = 40;
      const [c, g] = mk(W, H);
      const WH = '#f8f4ea', WHD = '#e0d9c6', WHDD = '#c8bfa8', BL = '#2f6fc0', BLL = '#5a96e0', BLD = '#1f4f90';
      // petite pièce sur la terrasse
      R(g, 19, 0, 13, 13, WH); R(g, 28, 0, 4, 13, WHD); R(g, 19, 0, 13, 1, '#fff');
      R(g, 22, 4, 5, 8, BL); R(g, 23, 3, 3, 1, BL); R(g, 23, 5, 3, 7, BLD); px(g, 24, 8, '#f2c744');
      // corps
      R(g, 2, 11, 32, 28, WH); R(g, 2, 11, 3, 28, '#fff'); R(g, 28, 11, 6, 28, WHD); R(g, 31, 11, 3, 28, WHDD);
      // parapet de la terrasse
      R(g, 1, 9, 34, 3, WH); R(g, 1, 9, 34, 1, '#fff'); R(g, 1, 11, 34, 1, WHDD);
      for (let x = 1; x < 35; x += 3) px(g, x, 10, WHD);
      R(g, 1, 8, 34, 1, BL);
      // terrasse : plante + linge
      circ(g, 6, 6, 2, '#3f9b48'); px(g, 5, 5, '#74c76e'); R(g, 4, 8, 5, 1, '#c8693a');
      px(g, 5, 4, '#ff6fa8'); px(g, 7, 6, '#ff6fa8');
      // bande bleue basse
      R(g, 2, 33, 32, 6, BL); R(g, 2, 33, 32, 1, BLL); R(g, 31, 33, 3, 6, BLD);
      // porte voûtée
      R(g, 12, 24, 11, 15, BLD);
      circ(g, 17, 25, 5, BLD);
      R(g, 13, 25, 9, 14, BL); circ(g, 17, 25, 4, BL);
      R(g, 13, 25, 2, 14, BLL);
      R(g, 17, 22, 1, 17, BLD);
      for (let y = 26; y < 38; y += 3) { px(g, 14, y, '#ffd84a'); px(g, 20, y, '#ffd84a'); }
      px(g, 16, 32, '#f2c744'); px(g, 19, 32, '#f2c744');
      R(g, 11, 38, 13, 1, WHDD);
      // moucharabieh (étage)
      R(g, 5, 16, 8, 9, BLD); R(g, 6, 17, 6, 7, '#3a2a30');
      for (let y = 17; y < 24; y++) for (let x = 6; x < 12; x++) if (((x + y) & 1) === 0) px(g, x, y, BLL);
      R(g, 4, 25, 10, 1, BL); R(g, 4, 15, 10, 1, BL);
      // petite fenêtre
      R(g, 25, 20, 4, 5, BLD); R(g, 26, 21, 2, 3, '#3a2a30'); px(g, 26, 21, '#ffe9a0');
      // pot de fleurs devant
      R(g, 26, 34, 5, 4, '#c8693a'); R(g, 26, 34, 5, 1, '#e08a56'); circ(g, 28, 32, 3, '#3f9b48'); px(g, 27, 31, '#ff6fa8'); px(g, 29, 32, '#ff6fa8'); px(g, 28, 30, '#ff6fa8');
      return fin(c, 18, 39);
    });
  }

  // ============================================================
  //  MUR À FRESQUE (ASILAH)  (44 x 40)
  // ============================================================
  function muralWall() {
    return cached('muralWall', () => {
      const W = 44, H = 40;
      const [c, g] = mk(W, H);
      const WH = '#f8f4ea', WHD = '#e0d9c6';
      R(g, 0, 6, 44, 32, WH); R(g, 40, 6, 4, 32, WHD);
      R(g, 0, 4, 44, 3, '#ece4d0'); R(g, 0, 4, 44, 1, '#fff'); R(g, 0, 7, 44, 1, '#c8bfa8');
      R(g, 0, 36, 44, 3, '#8a8a98'); R(g, 0, 36, 44, 1, '#aaaab8'); R(g, 0, 38, 44, 1, '#6a6a78');
      // buisson qui dépasse
      circ(g, 8, 3, 3, '#2f7d3b'); circ(g, 11, 2, 2, '#3f9b48'); circ(g, 36, 3, 3, '#2f7d3b'); px(g, 36, 1, '#ff6fa8'); px(g, 9, 2, '#ff6fa8');
      // cadre bleu de la fresque
      R(g, 2, 9, 38, 25, '#2f6fc0');
      // panneau A : bleu + spirale jaune
      R(g, 3, 10, 12, 23, '#3a74c8');
      // panneau B : rose + visage
      R(g, 15, 10, 13, 23, '#f4a0bc');
      // panneau C : jaune + profil
      R(g, 28, 10, 11, 23, '#f8d04c');
      // spirale jaune
      let lastx = -1, lasty = -1;
      for (let t = 0; t < 4.2 * Math.PI; t += 0.12) {
        const r = 0.8 + t * 0.78;
        const x = Math.round(9 + Math.cos(t) * r), y = Math.round(19 + Math.sin(t) * r);
        if (x > 3 && x < 15 && y > 10 && y < 33 && (x !== lastx || y !== lasty)) px(g, x, y, '#ffe36a');
        lastx = x; lasty = y;
      }
      circ(g, 9, 19, 1, '#ff8a4a');
      // petites vagues blanches en bas du panneau A
      for (let x = 4; x < 14; x += 3) { px(g, x, 30, '#fff'); px(g, x + 1, 29, '#fff'); }
      px(g, 5, 13, '#ff6f91'); px(g, 12, 13, '#fff'); px(g, 12, 24, '#fff');
      // visage central abstrait
      ell(g, 21, 21, 5, 8, '#fbd3b6');
      R(g, 16, 16, 11, 2, '#6a3a8a'); // cheveux/front
      ell(g, 21, 15, 5, 3, '#6a3a8a');
      R(g, 18, 20, 3, 2, '#fff'); px(g, 19, 20, '#2a4aa0'); px(g, 19, 21, '#2a4aa0');
      R(g, 22, 20, 3, 2, '#fff'); px(g, 23, 20, '#2a4aa0'); px(g, 23, 21, '#2a4aa0');
      R(g, 21, 22, 1, 3, '#e08a76');
      R(g, 19, 27, 5, 2, '#e8445a'); px(g, 21, 27, '#ff8aa0');
      R(g, 16, 29, 11, 4, '#4aa8c8');
      px(g, 16, 22, '#ffd84a'); px(g, 26, 22, '#ffd84a');
      // profil bleu + soleil sur C
      circ(g, 34, 15, 3, '#ff8a4a'); circ(g, 34, 15, 1, '#ffe36a');
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; px(g, Math.round(34 + Math.cos(a) * 5), Math.round(15 + Math.sin(a) * 5), '#ff8a4a'); }
      poly(g, [[31, 33], [31, 22], [35, 20], [37, 23], [36, 25], [38, 26], [36, 28], [37, 33]], '#4a9ad8');
      px(g, 35, 23, '#fff'); px(g, 36, 23, '#2a2a5a'); R(g, 35, 27, 2, 1, '#e8445a');
      R(g, 29, 31, 9, 2, '#4aa860');
      line(g, 29, 28, 31, 30, '#4aa860');
      // contour intérieur du cadre
      R(g, 2, 9, 38, 1, '#5a96e0');
      return fin(c, 22, 39);
    });
  }

  // ============================================================
  //  IMMEUBLE HAUSSMANNIEN  (48 x 84)  variant 0..2
  // ============================================================
  function haussmann(variant) {
    const v = (((variant | 0) % 3) + 3) % 3;
    return cached('haussmann' + v, () => {
      const W = 48, H = 84;
      const [c, g] = mk(W, H);
      const rnd = rngMaker(100 + v * 13);
      const [ST, STL, STD, STDD] = [
        ['#ece0c0', '#f8f0d8', '#cdbf98', '#aa9a74'],
        ['#ecd6bc', '#f8e8d4', '#ceb394', '#aa8f6e'],
        ['#e0dccf', '#f0ece2', '#bfbba9', '#9a9684'],
      ][v];
      const awnA = [['#2f8a5a', '#c0392b'], ['#c0392b', '#2f64b0'], ['#2f64b0', '#2f8a5a']][v];
      const ZN = '#7a8296', ZNL = '#9ca4b8', ZND = '#5a6278', IRON = '#2a2a34';
      // façade
      R(g, 1, 17, 46, 67, ST); R(g, 1, 17, 3, 67, STL); R(g, 43, 17, 4, 67, STD);
      for (let y = 22; y < 68; y += 4) { R(g, 1, y, 4, 1, STD); R(g, 43, y, 4, 1, STDD); }
      // corniche à consoles
      R(g, 0, 16, 48, 2, STL); R(g, 0, 18, 48, 1, STD);
      for (let x = 2; x < 47; x += 4) { R(g, x, 19, 2, 2, STD); px(g, x, 19, STL); }
      // fenêtres
      const cols = [4, 15, 26, 37];
      const fy = [21, 33, 45, 57];
      fy.forEach((y0, fi) => {
        const bal = (fi === 0 || fi === 2);
        cols.forEach(x => {
          const lit = rnd() < 0.34;
          const top = y0 + 1, hgt = bal ? 10 : 8;
          R(g, x - 1, top - 1, 8, hgt + 2, STL); R(g, x - 1, top - 1, 8, 1, STD); R(g, x + 6, top, 1, hgt + 1, STD);
          const gc = lit ? '#ffd36a' : '#4a5a7c';
          R(g, x, top, 6, hgt, gc);
          if (lit) { R(g, x, top, 6, 2, '#fff0a8'); R(g, x + 4, top + 2, 2, hgt - 2, '#e8a850'); }
          else { R(g, x, top, 2, 1, '#8a9acc'); px(g, x + 1, top + 1, '#6a7aa8'); }
          R(g, x + 2, top, 1, hgt, STL); R(g, x + 3, top, 1, hgt, STD);
          R(g, x, top + 3, 6, 1, STL);
        });
        if (bal) {
          const by = y0 + 7;
          R(g, 1, by, 46, 1, IRON);
          for (let x = 2; x < 47; x += 2) R(g, x, by + 1, 1, 3, IRON);
          R(g, 1, by + 4, 46, 2, STD); R(g, 1, by + 4, 46, 1, STL);
          R(g, 1, by + 6, 46, 1, STDD);
        } else {
          R(g, 1, y0 + 10, 46, 1, STD);
        }
      });
      // étage de soubassement (entresol)
      R(g, 0, 67, 48, 2, STL); R(g, 0, 69, 48, 1, STDD);
      R(g, 1, 70, 46, 14, STD);
      for (let y = 72; y < 84; y += 4) R(g, 1, y, 46, 1, STDD);
      for (let x = 1; x < 46; x += 11) R(g, x, 70, 1, 14, shade(STD, -0.1));
      // vitrines + auvents
      const shop = (x0, col, col2) => {
        R(g, x0, 75, 14, 9, '#3a2a30'); R(g, x0 + 1, 76, 12, 8, '#ffe9a0'); R(g, x0 + 1, 76, 12, 2, '#fff6cc');
        R(g, x0 + 6, 76, 1, 8, '#3a2a30');
        R(g, x0 + 2, 80, 3, 4, shade(col, 0.1)); R(g, x0 + 8, 79, 3, 5, col2);
        R(g, x0 - 1, 70, 16, 5, '#fff');
        for (let k = 0; k < 8; k++) R(g, x0 - 1 + k * 2, 70, 1, 5, k % 2 ? '#fff' : col);
        for (let k = 0; k < 16; k += 2) R(g, x0 - 1 + k, 70, 2, 5, (k / 2) % 2 ? '#fff' : col);
        for (let k = 0; k < 16; k += 2) px(g, x0 - 1 + k + 1, 75, (k / 2) % 2 ? '#fff' : col);
        R(g, x0 - 1, 70, 16, 1, shade(col, 0.2));
        R(g, x0 - 1, 74, 16, 1, shade(col, -0.2));
      };
      shop(2, awnA[0], '#e8445a'); shop(32, awnA[1], '#f2c744');
      // porte cochère
      R(g, 17, 70, 14, 14, STL); R(g, 17, 70, 14, 1, STDD);
      circ(g, 24, 76, 6, STL);
      R(g, 19, 76, 10, 8, '#4a3a32'); circ(g, 24, 76, 5, '#4a3a32');
      R(g, 24, 71, 1, 13, '#2a2028');
      R(g, 20, 77, 3, 3, '#ffd36a'); R(g, 26, 77, 3, 3, '#ffd36a');
      px(g, 23, 81, '#f2c744'); px(g, 25, 81, '#f2c744');
      R(g, 17, 83, 14, 1, STDD);
      // toit mansarde
      poly(g, [[0, 17], [48, 17], [45, 7], [3, 7]], ZN);
      poly(g, [[0, 17], [3, 7], [10, 7], [6, 17]], ZNL);
      poly(g, [[48, 17], [45, 7], [41, 7], [43, 17]], ZND);
      poly(g, [[3, 7], [45, 7], [42, 3], [6, 3]], ZNL);
      R(g, 6, 3, 36, 1, '#c4cbdc');
      for (let y = 9; y < 17; y += 3) R(g, 1 + ((17 - y) >> 2), y, 46 - ((17 - y) >> 1), 1, ZND);
      R(g, 0, 16, 48, 1, ZND);
      R(g, 3, 7, 42, 1, '#4a5268');
      // lucarnes
      cols.forEach((x, i) => {
        const lit = (rnd() < 0.4) || (v === 1 && i === 1);
        R(g, x, 9, 7, 8, STL); R(g, x + 5, 9, 2, 8, STD);
        R(g, x + 1, 10, 5, 6, lit ? '#ffd36a' : '#4a5a7c');
        if (lit) R(g, x + 1, 10, 5, 2, '#fff0a8'); else px(g, x + 1, 10, '#8a9acc');
        R(g, x + 3, 10, 1, 6, STL);
        poly(g, [[x - 1, 9], [x + 3.5, 4], [x + 8, 9]], ZNL);
        poly(g, [[x + 3.5, 4], [x + 8, 9], [x + 4, 9]], ZN);
        px(g, x + 3, 3, '#f2c744');
        R(g, x - 1, 9, 9, 1, ZND);
      });
      // cheminées (devant la pente haute)
      const chim = [[[11, 0], [33, 0]], [[11, 0], [22, 1], [33, 0]], [[22, 0], [33, 1]]][v];
      chim.forEach(([x, y]) => {
        R(g, x, y + 2, 5, 8, '#a85a42'); R(g, x, y + 2, 1, 8, '#c8765a'); R(g, x + 4, y + 2, 1, 8, '#7e4030');
        R(g, x - 1, y + 1, 7, 2, '#c8a890'); px(g, x + 1, y, '#c87a52'); px(g, x + 3, y, '#c87a52');
        for (let k = y + 5; k < y + 10; k += 2) { px(g, x + 2, k, '#8a4a38'); px(g, x + 3, k + 1, '#8a4a38'); }
      });
      return fin(c, 24, 84);
    });
  }

  // ============================================================
  //  ARBRES ENNEIGÉS  (40 x 62)  variant 0..2  +  BUISSON  (26 x 16)
  // ============================================================
  function snowTree(variant) {
    const v = (((variant | 0) % 3) + 3) % 3;
    return cached('snowTree' + v, () => {
      const W = 40, H = 62, cx = 20;
      const [c, g] = mk(W, H);
      const SN = '#f6faff', SNS = '#c4d6ee', SND = '#a0b8d8';
      // monticule de neige au pied
      ell(g, cx, 59, 11, 2, SN); R(g, cx - 10, 60, 21, 1, SNS); R(g, cx - 8, 61, 17, 1, SND);
      if (v === 2) {
        // arbre nu : tronc + branches enneigées
        const BK = '#6a4a38', BKL = '#8a6a52', BKD = '#4a3024';
        R(g, cx - 2, 36, 5, 23, BK); R(g, cx - 2, 36, 1, 23, BKL); R(g, cx + 2, 36, 1, 23, BKD);
        R(g, cx - 3, 56, 7, 3, BK); R(g, cx - 3, 56, 1, 3, BKL);
        const br = [
          [cx - 1, 38, cx - 11, 26, 2], [cx + 1, 36, cx + 11, 24, 2], [cx, 34, cx, 12, 3],
          [cx - 11, 26, cx - 15, 14, 1], [cx - 11, 26, cx - 6, 16, 1], [cx + 11, 24, cx + 15, 12, 1], [cx + 11, 24, cx + 7, 14, 1],
          [cx, 24, cx - 6, 10, 1], [cx, 20, cx + 6, 6, 1], [cx - 1, 40, cx - 9, 40, 1], [cx + 1, 42, cx + 9, 36, 1],
        ];
        br.forEach(([a, b, c2, d]) => { line(g, a, b, c2, d, BK); line(g, a + 1, b, c2 + 1, d, BKD); });
        br.forEach(([a, b, c2, d]) => {
          const n = Math.max(Math.abs(c2 - a), Math.abs(d - b));
          for (let i = 0; i <= n; i++) {
            const x = Math.round(a + (c2 - a) * i / n), y = Math.round(b + (d - b) * i / n);
            px(g, x, y - 1, SN);
            if (i % 3 === 0) px(g, x, y - 2, SN);
          }
        });
        [[cx, 12], [cx - 15, 14], [cx + 15, 12], [cx - 6, 10], [cx + 6, 6]].forEach(([x, y]) => { R(g, x - 1, y - 2, 3, 2, SN); px(g, x, y - 3, SN); });
        return fin(c, cx, 62);
      }
      // conifère : étages
      const tiers = v === 0
        ? [[2, 17, 7], [11, 28, 10], [21, 41, 13], [32, 53, 16]]
        : [[1, 13, 6], [8, 22, 9], [16, 32, 12], [25, 43, 14], [35, 55, 16]];
      const G = v === 0 ? ['#2f6a4a', '#3f8a5c', '#1f4a36'] : ['#2a5e5a', '#3a7c72', '#1c423e'];
      R(g, cx - 2, 50, 5, 9, '#5a3a22'); R(g, cx - 2, 50, 1, 9, '#7a5232'); R(g, cx + 2, 50, 1, 9, '#3a2416');
      tiers.forEach(([y0, y1, hw], ti) => {
        for (let y = y0; y < y1; y++) {
          const t = (y - y0) / (y1 - y0);
          const w = Math.max(0, Math.round(hw * t));
          for (let x = cx - w; x <= cx + w; x++) {
            const rel = (x - cx) / Math.max(1, w);
            let col = rel < -0.45 ? G[1] : (rel > 0.35 ? G[2] : G[0]);
            const cap = 0.55 + 0.1 * Math.sin((x + ti * 3) * 1.1);
            if (t < cap) col = rel > 0.55 ? SNS : (t > cap - 0.12 && rel > 0.15 ? SNS : SN);
            px(g, x, y, col);
          }
        }
        // bord inférieur sombre de l'étage
        const w = hw;
        R(g, cx - w, y1 - 1, w * 2 + 1, 1, G[2]);
        for (let x = cx - w; x <= cx + w; x += 3) px(g, x, y1 - 1, SN);
      });
      // quelques décorations discrètes
      if (v === 1) { px(g, cx - 5, 30, '#e8445a'); px(g, cx + 6, 40, '#ffd84a'); px(g, cx - 9, 48, '#4aa8e8'); }
      return fin(c, cx, 62);
    });
  }

  function snowBush() {
    return cached('snowBush', () => {
      const [c, g] = mk(26, 16);
      const SN = '#f6faff', SNS = '#c4d6ee';
      circ(g, 7, 10, 5, '#2a6a48'); circ(g, 18, 10, 5, '#2a6a48'); circ(g, 13, 7, 6, '#3a8a5c');
      R(g, 3, 13, 20, 2, '#1f4a36');
      circ(g, 13, 4, 5, SN); circ(g, 7, 7, 3, SN); circ(g, 19, 7, 3, SN);
      R(g, 9, 6, 9, 1, SNS); px(g, 5, 9, SNS); px(g, 20, 9, SNS);
      R(g, 4, 11, 1, 1, '#3a8a5c'); R(g, 21, 11, 1, 1, '#3a8a5c');
      px(g, 8, 11, '#e8445a'); px(g, 12, 10, '#e8445a'); px(g, 17, 11, '#e8445a');
      R(g, 4, 15, 18, 1, SNS);
      return fin(c, 13, 16);
    });
  }

  // ============================================================
  //  PALMIER  (34 x 70)  variant 0..2
  // ============================================================
  function palm(variant) {
    const v = (((variant | 0) % 3) + 3) % 3;
    return cached('palm' + v, () => {
      const W = 34, H = 70;
      const [c, g] = mk(W, H);
      const cfg = [
        { bx: 12, cx: 19, cy: 22, bend: -2 },
        { bx: 23, cx: 15, cy: 21, bend: 2 },
        { bx: 17, cx: 17, cy: 24, bend: 4 },
      ][v];
      // pied de sable
      ell(g, cfg.bx, 68, 5, 1, '#e8c888'); R(g, cfg.bx - 4, 69, 9, 1, '#c8a468');
      // tronc
      const pts = bezPts([cfg.bx, 68], [cfg.bx + cfg.bend, 45], [cfg.cx, cfg.cy], 60);
      const xAt = {};
      pts.forEach(([x, y]) => { xAt[Math.round(y)] = x; });
      let last = cfg.bx;
      for (let y = 68; y >= cfg.cy; y--) {
        if (xAt[y] !== undefined) last = xAt[y];
        const t = (68 - y) / (68 - cfg.cy);
        const w = t < 0.12 ? 3 : (t > 0.7 ? 1 : 2);
        const x = Math.round(last);
        R(g, x - w, y, w * 2 + 1, 1, '#a0703c');
        px(g, x - w, y, '#c8945a'); if (w > 1) px(g, x - w + 1, y, '#b8844c');
        px(g, x + w, y, '#6a4426');
        if (y % 3 === 0) { R(g, x - w, y, w * 2 + 1, 1, '#7e5430'); px(g, x - w, y, '#a0703c'); }
      }
      // palmes
      const frond = (dx, dy, ex, ey, col, col2) => {
        const p = bezPts([cfg.cx, cfg.cy], [cfg.cx + dx, cfg.cy + dy], [cfg.cx + ex, cfg.cy + ey], 22);
        const side = ex >= 0 ? 1 : -1;
        for (let i = 0; i < p.length; i++) {
          const x = Math.round(p[i][0]), y = Math.round(p[i][1]);
          const thick = i < 13;
          // pennes qui retombent sous la nervure
          if (i >= 3 && i % 2 === 1) {
            const L = Math.max(2, Math.round(5 - i / 6));
            line(g, x, y, x + side, y + L, col2);
          }
          if (thick) { px(g, x, y, col); px(g, x, y + 1, col); px(g, x, y - 1, '#a0e070'); }
          else { px(g, x, y, col); px(g, x, y - 1, '#a0e070'); }
          px(g, x, y + 2, col2);
        }
      };
      const dark = '#38944a', mid = '#4fb04e', lite = '#7ad060';
      const set = [
        [-6, -12, -15, 2], [6, -12, 15, 2], [-3, -14, -9, -8], [3, -14, 9, -8],
        [-10, -5, -14, 12], [10, -5, 14, 12], [0, -15, 0, -9],
      ];
      if (v === 1) { set[6] = [-1, -12, -4, -4]; set.push([-12, 2, -11, 14]); }
      if (v === 2) { set.push([-10, 0, -13, 13], [10, 0, 13, 13]); }
      set.forEach(([a, b, c2, d], i) => frond(a, b, c2, d, i % 2 ? mid : lite, dark));
      // cœur de la couronne + noix de coco
      circ(g, cfg.cx, cfg.cy, 2, '#3f9b48'); px(g, cfg.cx - 1, cfg.cy - 1, '#74c76e');
      circ(g, cfg.cx - 2, cfg.cy + 3, 1, '#6a3a1a'); circ(g, cfg.cx + 2, cfg.cy + 3, 1, '#6a3a1a');
      px(g, cfg.cx - 2, cfg.cy + 2, '#9a6a3a'); px(g, cfg.cx + 2, cfg.cy + 2, '#9a6a3a');
      if (v !== 1) { circ(g, cfg.cx, cfg.cy + 4, 1, '#7a4a22'); }
      return fin(c, cfg.bx, 70);
    });
  }

  // ============================================================
  //  PARASOL + CHAISE LONGUE  (28 x 30)  idx 0..3
  // ============================================================
  function parasol(idx) {
    const k = (((idx | 0) % 4) + 4) % 4;
    return cached('parasol' + k, () => {
      const W = 28, H = 30, cx = 12;
      const [c, g] = mk(W, H);
      const col = ['#e04a3a', '#3a78d0', '#f2c030', '#f08ab0'][k];
      const WH = '#fff8ec';
      // mât
      R(g, cx, 10, 1, 19, '#e8e0d0'); R(g, cx + 1, 10, 1, 19, '#a89e8c');
      R(g, cx - 2, 28, 5, 1, '#8a7a6a');
      // chaise longue (derrière la toile)
      const fab = (x, y, w, h, i) => R(g, x, y, w, h, i % 2 ? WH : col);
      line(g, 15, 25, 21, 28, '#7a5232');
      R(g, 15, 25, 1, 4, '#7a5232'); R(g, 22, 27, 1, 3, '#7a5232');
      // dossier incliné
      for (let i = 0; i < 7; i++) { const x = 13 + Math.floor(i * 0.5), y = 18 + i; fab(x, y, 3, 2, i >> 1); }
      // assise
      for (let i = 0; i < 9; i++) fab(15 + i, 25, 1, 2, i >> 1);
      // repose-jambes
      for (let i = 0; i < 4; i++) fab(24 + (i >> 1), 25 + i * 1, 2, 1, i);
      R(g, 15, 24, 10, 1, shade(col, 0.15));
      // dôme de la toile
      const rx = 12, ry = 8, cy = 12;
      for (let dx = -rx; dx <= rx; dx++) {
        const h = Math.round(ry * Math.sqrt(1 - (dx * dx) / (rx * rx)));
        const seg = Math.floor((dx + rx + 0.01) * 7 / (2 * rx + 1));
        let cc = seg % 2 ? WH : col;
        const x = cx + dx;
        for (let y = cy - h; y <= cy; y++) {
          let c2 = cc;
          if (dx > 4) c2 = shade(cc, -0.16); else if (dx < -6) c2 = shade(cc, 0.1);
          if (y === cy - h) c2 = shade(cc, 0.22);
          px(g, x, y, c2);
        }
        // bord festonné
        const bot = cy + ((dx + rx) % 3 === 1 ? 1 : 0);
        if (bot > cy) px(g, x, bot, shade(cc, -0.24));
      }
      R(g, cx, 3, 1, 1, '#e8e0d0'); px(g, cx, 2, '#8a7a6a');
      return fin(c, 14, 30);
    });
  }

  // ============================================================
  //  VOILIER  (36 x 40)
  // ============================================================
  function sailboat() {
    return cached('sailboat', () => {
      const W = 36, H = 40;
      const [c, g] = mk(W, H);
      // remous
      ell(g, 18, 36, 15, 2, '#3b8bd0'); R(g, 6, 36, 24, 1, '#7cc4f2');
      for (let i = 0; i < 5; i++) { R(g, 4 + i * 6, 37 + (i & 1), 3, 1, '#e9f6ff'); R(g, 8 + i * 5, 36, 2, 1, '#e9f6ff'); }
      // mât
      R(g, 17, 3, 2, 28, '#a8723f'); R(g, 17, 3, 1, 28, '#c98a55');
      // grand-voile
      poly(g, [[19, 5], [19, 29], [32, 29]], '#fbf4e4');
      poly(g, [[19, 5], [19, 29], [23, 29]], '#ffffff');
      poly(g, [[27, 21], [32, 29], [25, 29]], '#e2d6bc');
      line(g, 19, 9, 24, 28, '#e2d6bc');
      R(g, 19, 29, 14, 1, '#a8723f');
      // foc
      poly(g, [[16, 8], [16, 28], [4, 28]], '#f4e8d0');
      poly(g, [[16, 8], [16, 28], [10, 28]], '#fffaf0');
      line(g, 16, 14, 8, 27, '#dccdb0');
      R(g, 3, 28, 14, 1, '#a8723f');
      // fanion
      poly(g, [[19, 1], [26, 3], [19, 5]], '#d8412f'); px(g, 20, 2, '#ff8a6a');
      // coque
      poly(g, [[2, 30], [34, 30], [30, 36], [8, 36]], '#f6f1e6');
      poly(g, [[2, 30], [34, 30], [33, 32], [3, 32]], '#d8412f');
      R(g, 3, 32, 30, 1, '#a8301f');
      R(g, 5, 34, 26, 1, '#2f5fa8'); R(g, 7, 35, 22, 1, '#2f5fa8');
      R(g, 2, 30, 32, 1, '#c98a55');
      for (let x = 10; x < 28; x += 5) { px(g, x, 31, '#7ac0e8'); }
      px(g, 31, 33, '#d0c8b8'); R(g, 6, 33, 2, 1, '#d0c8b8');
      // ombre côté droit
      R(g, 28, 33, 3, 3, '#d8cdb8');
      return fin(c, 18, 38);
    });
  }

  // ============================================================
  //  CACTUS SAGUARO  (20 x 36)
  // ============================================================
  function adobeCactus() {
    return cached('adobeCactus', () => {
      const W = 20, H = 36;
      const [c, g] = mk(W, H);
      const GR = '#3f9b48', GL = '#74c76e', GD = '#2c7a3a';
      ell(g, 10, 35, 8, 1, '#e6c890'); R(g, 4, 35, 13, 1, '#c8a468'); R(g, 6, 34, 4, 1, '#f2dca8');
      const limb = (x, y0, y1, w) => {
        R(g, x, y0, w, y1 - y0, GR);
        // sommet arrondi
        R(g, x + 1, y0 - 1, w - 2, 1, GR);
        R(g, x, y0, 1, y1 - y0, GL); R(g, x + w - 1, y0, 1, y1 - y0, GD);
        R(g, x + 1, y0 - 1, 1, 1, GL);
        for (let y = y0 + 1; y < y1; y += 3) px(g, x + Math.floor(w / 2), y, GD);
      };
      // tronc
      limb(7, 3, 35, 7);
      px(g, 8, 6, GL);
      // bras gauche
      R(g, 2, 20, 6, 4, GR); R(g, 2, 20, 6, 1, GL); R(g, 2, 23, 6, 1, GD);
      limb(2, 10, 22, 4);
      // bras droit
      R(g, 13, 16, 5, 4, GR); R(g, 13, 16, 5, 1, GL); R(g, 13, 19, 5, 1, GD);
      limb(14, 7, 18, 4);
      // épines
      [[9, 10], [11, 15], [8, 24], [12, 29], [3, 14], [15, 11], [10, 20], [9, 31]].forEach(([x, y]) => px(g, x, y, '#f4f0c8'));
      // fleurs
      circ(g, 10, 3, 1, '#ff7aa8'); px(g, 10, 2, '#ffe36a'); px(g, 3, 9, '#ff7aa8'); px(g, 15, 6, '#ff7aa8');
      return fin(c, 10, 36);
    });
  }

  // ============================================================
  //  GRATTE-CIEL / HÔTEL CASINO NÉON  (40 x 80)  variant 0..2
  // ============================================================
  function skyscraper(variant) {
    const v = (((variant | 0) % 3) + 3) % 3;
    return cached('skyscraper' + v, () => {
      const W = 40, H = 80;
      const [c, g] = mk(W, H);
      const rnd = rngMaker(500 + v * 31);
      const PK = '#ff4da6', CY = '#4af0ff', YL = '#ffe27a';
      const wins = (x0, y0, x1, y1, base) => {
        for (let y = y0; y < y1; y += 4) for (let x = x0; x < x1; x += 4) {
          const r = rnd();
          let col = '#26306a';
          if (r < 0.45) col = YL; else if (r < 0.58) col = '#ff8ac0'; else if (r < 0.68) col = '#8af0ff';
          R(g, x, y, 2, 2, col);
          if (col === YL) px(g, x, y, '#fff6c0');
        }
      };
      const board = (x, y, w, txt, col, border) => {
        R(g, x, y, w, 9, '#1a1030'); R(g, x, y, w, 1, border); R(g, x, y + 8, w, 1, border); R(g, x, y, 1, 9, border); R(g, x + w - 1, y, 1, 9, border);
        const tw = textW(txt);
        text(g, txt, x + Math.round((w - tw) / 2) + 1, y + 2, shade(col, -0.35));
        text(g, txt, x + Math.round((w - tw) / 2), y + 2, col);
        for (let i = x + 2; i < x + w - 1; i += 4) { px(g, i, y, '#fff'); px(g, i + 2, y + 8, '#fff'); }
      };
      if (v === 0) {
        // tour rectangulaire + flèche
        R(g, 12, 8, 17, 62, '#2c2f5e'); R(g, 25, 8, 4, 62, '#1e2044'); R(g, 12, 8, 1, 62, '#4a4f90');
        R(g, 14, 4, 13, 5, '#2c2f5e'); R(g, 23, 4, 4, 5, '#1e2044');
        R(g, 20, 0, 1, 5, '#8a8ac0'); px(g, 20, 0, '#ff4040');
        wins(14, 11, 28, 68);
        // néon vertical rose/cyan
        R(g, 12, 8, 1, 62, PK); R(g, 28, 8, 1, 62, CY); R(g, 13, 8, 1, 62, shade(PK, 0.3));
        R(g, 14, 3, 13, 1, CY);
        // podium
        R(g, 3, 62, 34, 18, '#3a3a7a'); R(g, 3, 62, 34, 1, '#5a5aaa'); R(g, 3, 62, 34, 2, '#4a4a90');
        for (let x = 5; x < 36; x += 4) R(g, x, 66, 2, 2, YL);
        board(7, 68, 26, 'CASINO', PK, CY);
        R(g, 17, 77, 6, 3, '#ffe9a0'); R(g, 20, 77, 1, 3, '#7a5a30');
        R(g, 3, 79, 34, 1, '#2a2a5a');
      } else if (v === 1) {
        // pyramide à gradins (style or) + étoile
        const tiers = [[14, 6, 26, 17], [12, 17, 28, 29], [8, 29, 32, 43], [3, 43, 37, 62]];
        const tcol = '#6a5a9a';
        tiers.forEach(([x0, y0, x1, y1], i) => {
          const hw = Math.round((x1 - x0) / 2);
          const cx_ = 20;
          R(g, cx_ - hw, y0, hw * 2, y1 - y0, tcol); R(g, cx_ + hw - 4, y0, 4, y1 - y0, '#4a3a7a'); R(g, cx_ - hw, y0, 1, y1 - y0, '#8a7aba');
          R(g, cx_ - hw - 1, y0, hw * 2 + 2, 1, YL);
          wins(cx_ - hw + 2, y0 + 3, cx_ + hw - 2, y1 - 2);
        });
        R(g, 3, 62, 34, 18, '#4a3a7a'); R(g, 3, 62, 34, 1, '#8a7aba');
        R(g, 3, 62, 34, 2, '#5a4a8a');
        for (let x = 5; x < 36; x += 4) R(g, x, 65, 2, 2, YL);
        board(8, 68, 24, 'HOTEL', CY, PK);
        R(g, 17, 77, 6, 3, '#ffe9a0');
        R(g, 3, 79, 34, 1, '#2a1a4a');
        // étoile
        px(g, 20, 0, YL); R(g, 19, 1, 3, 1, YL); R(g, 18, 2, 5, 1, YL); R(g, 19, 3, 3, 1, YL); px(g, 20, 4, YL);
        px(g, 20, 1, '#fff6c0');
      } else {
        // deux tours reliées par une passerelle
        [[4, 15], [22, 15]].forEach(([x, w]) => {
          R(g, x, 6, w, 64, '#303060'); R(g, x + w - 4, 6, 4, 64, '#202048'); R(g, x, 6, 1, 64, '#5a5aa8');
          R(g, x + 1, 3, w - 2, 3, '#303060'); R(g, x + 6, 0, 1, 3, '#8a8ac0'); px(g, x + 6, 0, '#ff4040');
          wins(x + 2, 9, x + w - 2, 66);
          R(g, x + w - 1, 6, 1, 64, CY); R(g, x, 6, 1, 64, PK);
        });
        R(g, 19, 26, 3, 6, '#3a3a80'); R(g, 19, 26, 3, 1, YL); R(g, 19, 31, 3, 1, '#202048');
        R(g, 2, 60, 36, 20, '#3a2a60'); R(g, 2, 60, 36, 2, '#6a4a9a');
        for (let x = 4; x < 36; x += 4) R(g, x, 64, 2, 2, YL);
        board(6, 67, 28, 'VEGAS', PK, YL);
        R(g, 17, 77, 6, 3, '#ffe9a0');
        R(g, 2, 79, 36, 1, '#2a1a4a');
      }
      return fin(c, 20, 80);
    });
  }

  // ============================================================
  //  PETITS OBJETS
  // ============================================================
  // blob ombré en 3 tons (sombre bas-droite, clair haut-gauche)
  function blob(g, cx, cy, rx, ry, base, lf, df) {
    ell(g, cx + 1, cy + 1, rx, ry, shade(base, df === undefined ? -0.22 : df));
    ell(g, cx, cy, rx, ry, base);
    ell(g, cx - Math.round(rx / 3), cy - Math.round(ry / 3), Math.max(1, Math.round(rx / 2)), Math.max(1, Math.round(ry / 2)), shade(base, lf === undefined ? 0.18 : lf));
  }

  // ------------------------------------------------------------
  //  NOUNOURS (26 x 30)
  // ------------------------------------------------------------
  function teddy() {
    return cached('teddy', () => {
      const [c, g] = mk(26, 30);
      const CA = '#c68a52', CL = '#f0d2a4', DK = '#4a2a20', PK = '#f4a8a8';
      // oreilles
      blob(g, 6, 4, 3, 3, CA); blob(g, 20, 4, 3, 3, CA);
      circ(g, 6, 5, 1, PK); circ(g, 20, 5, 1, PK);
      // corps
      blob(g, 13, 22, 7, 7, CA);
      // pieds avec plantes (jambes écartées vers l'avant)
      blob(g, 6, 26, 4, 3, CA); blob(g, 20, 26, 4, 3, CA);
      ell(g, 6, 27, 2, 1, CL); ell(g, 20, 27, 2, 1, CL);
      px(g, 5, 26, shade(CL, -0.2)); px(g, 19, 26, shade(CL, -0.2));
      // bras (collés au corps, petite patte claire)
      blob(g, 5, 21, 2, 4, CA); blob(g, 21, 21, 2, 4, CA);
      px(g, 5, 24, CL); px(g, 21, 24, CL);
      // ventre
      ell(g, 13, 24, 4, 4, CL); ell(g, 12, 23, 2, 2, '#fbe6c0');
      // tête
      blob(g, 13, 10, 8, 7, CA, 0.16, -0.2);
      // museau
      ell(g, 13, 13, 4, 3, CL); ell(g, 12, 12, 2, 1, '#fbe6c0');
      R(g, 12, 11, 3, 1, DK); R(g, 13, 12, 1, 1, DK); px(g, 12, 11, '#8a5a48');
      px(g, 13, 13, DK); px(g, 12, 14, DK); px(g, 14, 14, DK);
      // yeux
      R(g, 8, 8, 2, 3, DK); R(g, 17, 8, 2, 3, DK);
      px(g, 8, 8, '#fff'); px(g, 17, 8, '#fff');
      // joues
      px(g, 7, 12, PK); px(g, 8, 12, PK); px(g, 18, 12, PK); px(g, 19, 12, PK);
      // nœud rouge
      poly(g, [[12, 18], [7, 15.5], [7, 21]], '#e8445a');
      poly(g, [[15, 18], [20, 15.5], [20, 21]], '#e8445a');
      poly(g, [[12, 18], [7, 21], [7, 19.5]], '#b82a40');
      poly(g, [[15, 18], [20, 21], [20, 19.5]], '#b82a40');
      R(g, 12, 16, 3, 4, '#ff6a80'); R(g, 14, 17, 1, 3, '#c0304a'); px(g, 12, 16, '#ffa0b0');
      return fin(c, 13, 30);
    });
  }

  // ------------------------------------------------------------
  //  PAQUET DE CHIPS champignon / crème fraîche (14 x 16)
  // ------------------------------------------------------------
  function chips() {
    return cached('chips', () => {
      const [c, g] = mk(14, 16);
      const Y = '#f6c630', YL = '#ffe068', YD = '#d8901c';
      // paquet
      R(g, 0, 2, 11, 13, Y); R(g, 0, 2, 3, 13, YL); R(g, 8, 2, 3, 13, YD);
      for (let x = 0; x < 11; x++) { R(g, x, 0, 1, 2, x % 2 ? YD : Y); R(g, x, 14, 1, 2, x % 2 ? YD : Y); }
      R(g, 0, 2, 11, 1, YD);
      // étiquette crème
      ell(g, 5, 8, 4, 4, '#fff3cf');
      ell(g, 5, 8, 4, 4, '#fff3cf');
      // champignon
      R(g, 4, 5, 3, 1, '#9a5424'); R(g, 3, 6, 5, 1, '#a8602a'); R(g, 3, 7, 5, 1, '#a8602a'); px(g, 4, 6, '#d08a4a'); px(g, 6, 7, '#7e4018');
      R(g, 4, 8, 3, 3, '#e8d4a8'); R(g, 4, 8, 1, 3, '#f8ecd0'); R(g, 6, 8, 1, 3, '#c8b088');
      R(g, 1, 12, 9, 1, '#e8445a');
      // pot de crème fraîche
      R(g, 9, 10, 5, 6, '#fafafa'); R(g, 13, 10, 1, 6, '#c8d0e0'); R(g, 9, 10, 1, 6, '#ffffff');
      R(g, 9, 9, 5, 2, '#3a78d0'); R(g, 9, 9, 5, 1, '#6aa0ee'); R(g, 13, 9, 1, 2, '#2a5aa0');
      R(g, 10, 12, 3, 2, '#9ad0f0'); px(g, 11, 12, '#fff'); R(g, 9, 15, 5, 1, '#dce2f0');
      return fin(c, 7, 16);
    });
  }

  // ------------------------------------------------------------
  //  BALLON CŒUR (18 x 38)
  // ------------------------------------------------------------
  function heartBalloon() {
    return cached('heartBalloon', () => {
      const [c, g] = mk(18, 38);
      const inside = (ix, iy) => {
        const x = (ix + 0.5 - 9) * 0.1333, y = 1.28 - (iy + 0.5) * 0.146;
        const a = x * x + y * y - 1;
        return a * a * a - x * x * y * y * y <= 0;
      };
      // ficelle
      // cœur
      for (let iy = 0; iy < 18; iy++) for (let ix = 0; ix < 18; ix++) {
        if (!inside(ix, iy)) continue;
        let col = '#e0223c';
        if (!inside(ix + 1, iy + 1) || !inside(ix + 2, iy + 2)) col = '#b01430';
        else if (!inside(ix - 1, iy - 1) && !inside(ix - 2, iy)) col = '#ff6a80';
        px(g, ix, iy, col);
      }
      R(g, 3, 3, 3, 1, '#fff'); R(g, 2, 4, 2, 2, '#fff'); px(g, 3, 6, '#ffc0c8');
      // nœud
      poly(g, [[9, 16.5], [7, 19.5], [11, 19.5]], '#b01430');
      R(g, 8, 18, 2, 1, '#e0223c');
      const o = outline(c);
      const og = o.getContext('2d');
      // ficelle fine dessinée après le contour (1px, sans liseré)
      for (let y = 20; y < 38; y++) px(og, 1 + (y < 25 ? 9 : (y < 31 ? 10 : 9)), y + 1, '#f4eeee');
      return { c: o, ax: 9, ay: 38 };
    });
  }

  // ------------------------------------------------------------
  //  BARRIÈRE BLANCHE  (len x 14) : répétable, tuile sans bord latéral
  // ------------------------------------------------------------
  function picketFence(len) {
    len = Math.max(4, ((len | 0) || 16));
    return cached('fence' + len, () => {
      const [t, tg] = mk(len, 14);
      const WH = '#f8f4ea', WL = '#ffffff', WD = '#d4cab6';
      // lisses
      R(tg, 0, 4, len, 2, '#ece4d0'); R(tg, 0, 6, len, 1, WD);
      R(tg, 0, 10, len, 2, '#ece4d0'); R(tg, 0, 12, len, 1, WD);
      for (let x = 0; x + 3 <= len; x += 4) {
        R(tg, x, 1, 3, 13, WH); R(tg, x, 1, 1, 13, WL); R(tg, x + 2, 1, 1, 13, WD);
        px(tg, x + 1, 0, WH);
        px(tg, x, 1, '#ece4d0'); px(tg, x + 2, 1, WD);
      }
      // pied : herbe
      for (let x = 0; x < len; x += 3) px(tg, x, 13, '#4a9a42');
      const [big, bg] = mk(len * 3, 14);
      for (let i = 0; i < 3; i++) bg.drawImage(t, i * len, 0);
      const o = outline(big);
      const [res, rg] = mk(len, 16);
      rg.drawImage(o, -(len + 1), 0);
      return { c: res, ax: Math.floor(len / 2) - 1, ay: 14, tile: true };
    });
  }

  // ------------------------------------------------------------
  //  POT DE FLEURS  (14 x 14)  variant 0..2
  // ------------------------------------------------------------
  function flowerPot(variant) {
    const v = (((variant | 0) % 3) + 3) % 3;
    return cached('flowerPot' + v, () => {
      const [c, g] = mk(14, 14);
      const TC = '#c8693a', TL = '#e08a56', TD = '#9a4a2a';
      // plante
      if (v === 0) {
        circ(g, 4, 6, 2, '#2f8a3f'); circ(g, 10, 6, 2, '#2f8a3f'); circ(g, 7, 5, 3, '#3f9b48'); px(g, 6, 4, '#74c76e');
        [[4, 3], [9, 2], [7, 5], [11, 5], [3, 6]].forEach(([x, y]) => { R(g, x, y, 2, 2, '#e8334a'); px(g, x, y, '#ff7a8a'); });
      } else if (v === 1) {
        [[4, 3], [7, 1], [10, 4]].forEach(([x, y]) => {
          line(g, x, y + 2, x > 6 ? x - 1 : x + 1, 8, '#3f9b48');
          px(g, x - 1, y + 1, '#fff'); px(g, x + 1, y + 1, '#fff'); px(g, x, y, '#fff'); px(g, x, y + 2, '#fff'); px(g, x, y + 1, '#ffd24a');
        });
        R(g, 3, 6, 3, 2, '#3f9b48'); R(g, 8, 6, 3, 2, '#3f9b48');
      } else {
        circ(g, 7, 6, 3, '#3f9b48'); R(g, 3, 5, 3, 3, '#2f8a3f'); R(g, 9, 5, 3, 3, '#2f8a3f');
        [[4, 2], [7, 0], [10, 2], [6, 3], [9, 4]].forEach(([x, y]) => { R(g, x, y, 2, 3, '#9a5ad8'); px(g, x, y, '#c89af0'); px(g, x + 1, y + 2, '#6a3aa8'); });
      }
      // pot
      R(g, 2, 8, 10, 2, TC); R(g, 2, 8, 10, 1, TL); R(g, 11, 8, 1, 2, TD);
      R(g, 3, 10, 8, 3, TC); R(g, 3, 10, 2, 3, TL); R(g, 10, 10, 1, 3, TD);
      R(g, 4, 13, 6, 1, TD);
      R(g, 3, 9, 8, 1, '#4a3020');
      if (v === 2) R(g, 5, 11, 4, 1, '#f2c744');
      return fin(c, 7, 14);
    });
  }

  // ------------------------------------------------------------
  //  BOÎTE AUX LETTRES (12 x 22)
  // ------------------------------------------------------------
  function mailbox() {
    return cached('mailbox', () => {
      const [c, g] = mk(12, 22);
      R(g, 5, 10, 2, 12, '#8a5a30'); R(g, 5, 10, 1, 12, '#a8723f'); R(g, 3, 20, 6, 2, '#6a4426'); R(g, 3, 20, 6, 1, '#8a5a30');
      R(g, 1, 3, 9, 8, '#3a78d0'); ell(g, 5, 4, 4, 2, '#3a78d0');
      R(g, 1, 3, 2, 8, '#6aa0ee'); R(g, 8, 3, 2, 8, '#2a5aa0'); R(g, 1, 10, 9, 1, '#1f4a90');
      R(g, 3, 1, 4, 1, '#6aa0ee');
      R(g, 3, 6, 5, 1, '#1f3a70'); R(g, 4, 8, 3, 1, '#ffe9a0');
      // drapeau rouge
      R(g, 10, 1, 1, 7, '#e8445a'); R(g, 10, 0, 2, 3, '#e8445a'); px(g, 10, 0, '#ff7a8a');
      return fin(c, 6, 22);
    });
  }

  // ------------------------------------------------------------
  //  LAMPADAIRE PARISIEN, style Wallace (12 x 40)
  // ------------------------------------------------------------
  function streetLampParis() {
    return cached('streetLampParis', () => {
      const [c, g] = mk(12, 40);
      const G = '#1f4a3a', GL = '#3a7a5c', GD = '#0f2a22', GOLD = '#c8a040';
      // socle
      R(g, 2, 37, 8, 3, G); R(g, 2, 37, 8, 1, GL); R(g, 3, 34, 6, 3, G); R(g, 3, 34, 6, 1, GL); R(g, 8, 34, 1, 6, GD);
      R(g, 4, 31, 4, 3, G);
      // fût cannelé
      R(g, 5, 13, 3, 21, G); R(g, 5, 13, 1, 21, GL); R(g, 7, 13, 1, 21, GD);
      R(g, 4, 28, 5, 2, G); R(g, 4, 28, 5, 1, GL);
      R(g, 4, 19, 5, 2, G); R(g, 4, 19, 5, 1, GL);
      px(g, 4, 29, GOLD); px(g, 8, 29, GOLD);
      // lanterne
      R(g, 3, 14, 7, 2, G); R(g, 3, 14, 7, 1, GL);
      R(g, 2, 6, 9, 8, '#ffe9a0'); R(g, 4, 7, 4, 6, '#fff8d0'); R(g, 2, 6, 9, 1, '#ffd06a');
      R(g, 2, 6, 1, 8, G); R(g, 10, 6, 1, 8, GD); R(g, 6, 6, 1, 8, G);
      R(g, 2, 5, 9, 1, G);
      R(g, 3, 4, 7, 1, G); R(g, 4, 3, 5, 1, G); R(g, 5, 2, 3, 1, G); R(g, 4, 3, 1, 1, GL);
      R(g, 6, 0, 1, 2, G); px(g, 6, 0, GOLD);
      return fin(c, 6, 40);
    });
  }

  // ------------------------------------------------------------
  //  BONHOMME DE NEIGE (20 x 26)
  // ------------------------------------------------------------
  function snowman() {
    return cached('snowman', () => {
      const [c, g] = mk(20, 26);
      const SN = '#f6faff';
      // bras brindilles
      line(g, 5, 12, 0, 8, '#6a4a30'); line(g, 0, 8, 0, 6, '#6a4a30'); px(g, 1, 9, '#6a4a30'); line(g, 0, 8, 2, 7, '#6a4a30');
      line(g, 15, 12, 19, 9, '#6a4a30'); line(g, 19, 9, 19, 7, '#6a4a30'); line(g, 19, 9, 17, 8, '#6a4a30');
      blob(g, 10, 19, 6, 6, SN, 0.0, -0.18);
      blob(g, 10, 12, 5, 4, SN, 0.0, -0.18);
      blob(g, 10, 5, 4, 4, SN, 0.0, -0.18);
      // visage
      px(g, 8, 4, '#2a2028'); px(g, 12, 4, '#2a2028');
      R(g, 10, 5, 4, 1, '#ff8a1a'); px(g, 14, 6, '#e06a10');
      px(g, 7, 7, '#2a2028'); px(g, 9, 8, '#2a2028'); px(g, 11, 8, '#2a2028'); px(g, 13, 7, '#2a2028');
      px(g, 7, 5, '#f4a8b8'); px(g, 13, 5, '#f4a8b8');
      // écharpe rouge
      R(g, 5, 8, 11, 2, '#e8445a'); R(g, 5, 8, 11, 1, '#ff6a80'); R(g, 5, 9, 11, 1, '#b82a40');
      R(g, 13, 10, 3, 5, '#e8445a'); R(g, 13, 11, 3, 1, '#fff'); R(g, 13, 13, 3, 1, '#fff'); R(g, 15, 10, 1, 5, '#b82a40');
      // boutons
      px(g, 10, 14, '#2a2028'); px(g, 10, 18, '#2a2028'); px(g, 10, 21, '#2a2028');
      // petite neige au sol
      R(g, 4, 25, 12, 1, '#c4d6ee');
      return fin(c, 10, 26);
    });
  }

  // ------------------------------------------------------------
  //  BALLON DE PLAGE (10 x 10)
  // ------------------------------------------------------------
  function beachBall() {
    return cached('beachBall', () => {
      const [c, g] = mk(10, 10);
      const cols = ['#e8334a', '#fff8ec', '#3a78d0', '#fff8ec', '#f2c030', '#fff8ec'];
      for (let y = 0; y < 10; y++) for (let x = 0; x < 10; x++) {
        const dx = x - 4.5, dy = y - 4.5;
        if (dx * dx + dy * dy > 20.25) continue;
        const ang = Math.atan2(dy, dx) + Math.PI;
        let col = cols[Math.floor(ang / (2 * Math.PI) * 6) % 6];
        if (dx * dx + dy * dy < 2) col = '#f2c030';
        if (dx + dy > 3.5) col = shade(col, -0.2);
        else if (dx + dy < -4.5) col = shade(col, 0.1);
        px(g, x, y, col);
      }
      px(g, 2, 2, '#fff'); px(g, 3, 2, '#fff');
      return fin(c, 5, 10);
    });
  }

  // ------------------------------------------------------------
  //  MOUETTE (12 x 10)
  // ------------------------------------------------------------
  function seagull() {
    return cached('seagull', () => {
      const [c, g] = mk(12, 10);
      const WH = '#fdfdfd', GR = '#a8b0c4';
      R(g, 5, 8, 1, 2, '#f08a30'); R(g, 7, 8, 1, 2, '#f08a30'); R(g, 4, 9, 2, 1, '#f08a30'); R(g, 6, 9, 2, 1, '#f08a30');
      ell(g, 5, 5, 4, 2, WH); R(g, 1, 4, 2, 2, WH); R(g, 0, 5, 2, 1, '#3a3a4a');
      R(g, 3, 6, 5, 1, '#dde4f0');
      // aile
      R(g, 2, 3, 6, 2, GR); R(g, 1, 4, 3, 1, GR); R(g, 0, 5, 3, 1, '#3a3a4a'); px(g, 2, 3, '#c8d0e0');
      // tête
      circ(g, 9, 3, 2, WH); px(g, 9, 2, '#2a2028'); R(g, 11, 3, 1, 1, '#f2a020'); px(g, 10, 4, '#f2a020');
      px(g, 9, 5, WH); px(g, 8, 4, WH);
      return fin(c, 6, 10);
    });
  }

  // ------------------------------------------------------------
  //  SERVIETTE RAYÉE (24 x 12) : orange / jaune / bleu / vert
  // ------------------------------------------------------------
  function towel() {
    return cached('towel', () => {
      const [c, g] = mk(24, 12);
      const cols = ['#f08a24', '#f5cf3a', '#3a82d8', '#4ca85a'];
      // franges
      for (let y = 1; y < 10; y += 2) { px(g, 0, y, '#fff3d8'); px(g, 23, y, '#fff3d8'); }
      for (let x = 1; x < 23; x++) {
        const col = cols[Math.floor((x - 1) / 3) % 4];
        R(g, x, 0, 1, 10, col);
        R(g, x, 0, 1, 1, shade(col, 0.2));
        R(g, x, 9, 1, 1, shade(col, -0.15));
        R(g, x, 10, 1, 1, shade(col, -0.3));
        R(g, x, 11, 1, 1, shade(col, -0.45));
      }
      // plis légers
      px(g, 5, 4, '#fff6dc'); px(g, 6, 4, '#fff6dc'); px(g, 12, 6, '#fff6dc'); px(g, 13, 6, '#fff6dc'); px(g, 18, 3, '#fff6dc');
      px(g, 9, 5, '#8a6a4a'); px(g, 15, 7, '#8a6a4a'); px(g, 3, 7, '#8a6a4a');
      return fin(c, 12, 12);
    });
  }

  //@@SPRITES


  // Lycée (bâtiment scolaire avec drapeau) ~ 62x56
  function school() {
    return cached('school', () => {
      const [c, g] = mk(64, 58);
      const wall = '#f0dcb4', wallD = '#d3b987', roof = '#b8472e', roofD = '#8f3220', win = '#7fb6dc', winD = '#4c83ad';
      // bâtiment central + ailes
      R(g, 4, 24, 56, 30, wall); R(g, 4, 50, 56, 4, wallD);
      R(g, 22, 14, 20, 40, wall); R(g, 22, 50, 20, 4, wallD);
      // toits
      R(g, 2, 20, 60, 5, roof); R(g, 2, 24, 60, 1, roofD);
      R(g, 20, 8, 24, 6, roof); R(g, 20, 13, 24, 1, roofD); R(g, 26, 4, 12, 5, roof);
      // horloge
      circ(g, 32, 22, 4, '#fffaf0'); R(g, 32, 19, 1, 4, '#3a2a22'); R(g, 32, 22, 3, 1, '#3a2a22');
      // fenêtres
      for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) {
        const wx = k < 2 ? 8 + k * 7 : 40 + (k - 2) * 7, wy = 29 + r * 11;
        R(g, wx, wy, 5, 7, win); R(g, wx, wy, 5, 1, winD); R(g, wx + 2, wy, 1, 7, winD);
      }
      // porte
      R(g, 28, 40, 8, 14, '#6b4226'); R(g, 28, 40, 8, 1, '#4a2d18'); R(g, 32, 40, 1, 14, '#4a2d18'); R(g, 34, 47, 1, 2, '#ffd24a');
      R(g, 26, 38, 12, 2, wallD);
      // perron
      R(g, 24, 54, 16, 2, '#c9b78c');
      // drapeau
      R(g, 31, 0, 1, 5, '#6b6b6b'); R(g, 32, 0, 5, 3, '#c1272d'); R(g, 34, 1, 1, 1, '#1f7a3a');
      return fin(c, 32, 56);
    });
  }

  window.Landmarks = {
    eiffel, fourviere, castle, tudor, school, lighthouse, goldenGate, vegasSign, cinema, medina, muralWall,
    haussmann, snowTree, snowBush, palm, parasol, sailboat, adobeCactus, skyscraper,
    teddy, chips, heartBalloon, picketFence, flowerPot, mailbox, streetLampParis, snowman, beachBall, seagull, towel,
  };
})();
