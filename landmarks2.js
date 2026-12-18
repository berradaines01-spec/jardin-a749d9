// ============================================================
//  Landmarks2 : monuments des villes de l'histoire (suite de landmarks.js)
//  Même style : palette chaude, ombrage 2-3 tons, contour sombre 1px.
//  Chaque fonction renvoie { c, ax, ay } (cache : calculé une fois).
//  (ax, ay) = ancre BRUTE du pied ; le jeu dessine à (x-(ax+1), y-(ay+1)).
//  Dépend de window.Sprites et window.Landmarks (déjà chargé).
// ============================================================
(function () {
  'use strict';
  const S = window.Sprites;
  const { mk, R, circ, shade, outline } = S;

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
  // bloc vertical : clair à gauche, sombre à droite
  function blk(g, x, y, w, h, m, l, d, lw, dw) {
    lw = lw === undefined ? 2 : lw; dw = dw === undefined ? 2 : dw;
    R(g, x, y, w, h, m); R(g, x, y, lw, h, l); R(g, x + w - dw, y, dw, h, d);
  }
  function hrow(g, x, y, w, col) { R(g, x, y, w, 1, col); }
  // arche en plein cintre (x,y = coin haut-gauche, w large, h haut)
  function rarch(g, x, y, w, h, col) {
    const r = w / 2;
    g.fillStyle = col;
    for (let i = 0; i < h; i++) {
      let ww = w;
      if (i < r) { const dy = r - i - 0.5; ww = Math.max(1, Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)) * 2)); }
      g.fillRect(x + Math.floor((w - ww) / 2), y + i, ww, 1);
    }
  }
  // arche brisée (gothique)
  function parch(g, x, y, w, h, col) {
    g.fillStyle = col;
    for (let i = 0; i < h; i++) {
      const t = Math.min(1, i / Math.max(1, w * 1.1));
      const ww = Math.max(1, Math.round(w * Math.pow(t, 0.6)));
      g.fillRect(x + Math.floor((w - ww) / 2), y + i, ww, 1);
    }
  }
  // arche en fer à cheval
  function harch(g, x, y, w, h, col) {
    const r = w / 2;
    g.fillStyle = col;
    for (let i = 0; i < h; i++) {
      let ww;
      if (i < r) { const dy = r - i - 0.5; ww = Math.max(1, Math.round(Math.sqrt(Math.max(0, r * r - dy * dy)) * 2)); }
      else if (i < r + 2) ww = w;
      else ww = w - 2;
      g.fillRect(x + Math.floor((w - ww) / 2), y + i, ww, 1);
    }
  }
  // petit palmier générique (tronc courbe + couronne de palmes)
  function palmAt(g, bx, base, cx, cy, k, lean, trunkW) {
    const pts = bezPts([bx, base], [bx + lean, (base + cy) / 2], [cx, cy], 40);
    const xAt = {};
    pts.forEach(([x, y]) => { xAt[Math.round(y)] = x; });
    let last = bx;
    for (let y = base; y >= cy; y--) {
      if (xAt[y] !== undefined) last = xAt[y];
      const t = (base - y) / Math.max(1, base - cy);
      const w = (t < 0.5 ? trunkW : Math.max(1, trunkW - 1));
      const x = Math.round(last);
      R(g, x - Math.floor(w / 2), y, w, 1, '#a0703c');
      px(g, x - Math.floor(w / 2), y, '#c8945a');
      if (w > 1) px(g, x - Math.floor(w / 2) + w - 1, y, '#6a4426');
      if (y % 3 === 0) R(g, x - Math.floor(w / 2), y, w, 1, '#7e5430');
    }
    const dark = '#38944a', mid = '#4fb04e', lite = '#7ad060';
    const set = [[-6, -12, -15, 2], [6, -12, 15, 2], [-3, -14, -9, -8], [3, -14, 9, -8], [-10, -5, -14, 10], [10, -5, 14, 10], [0, -15, 0, -9]];
    set.forEach(([a, b, c2, d], i) => {
      const p = bezPts([cx, cy], [cx + a * k, cy + b * k], [cx + c2 * k, cy + d * k], 16);
      const side = c2 >= 0 ? 1 : -1;
      const col = i % 2 ? mid : lite;
      for (let j = 0; j < p.length; j++) {
        const x = Math.round(p[j][0]), y = Math.round(p[j][1]);
        if (j >= 3 && j % 2 === 1) line(g, x, y, x + side, y + Math.max(1, Math.round((4 - j / 5) * k + 0.5)), dark);
        px(g, x, y, col); px(g, x, y - 1, '#a0e070');
        if (j < 10) px(g, x, y + 1, col);
        px(g, x, y + 2 > y + 1 ? y + 2 : y + 1, dark);
      }
    });
    circ(g, cx, cy, 1, '#3f9b48'); px(g, cx - 1, cy + 2, '#6a3a1a'); px(g, cx + 1, cy + 2, '#6a3a1a');
  }

  // ============================================================
  //  NOTRE-DAME-DE-LA-GARDE (Marseille)  (48 x 78)
  // ============================================================
  function notreDameGarde() {
    return cached('notreDameGarde', () => {
      const W = 48, H = 78, cx = 24;
      const [c, g] = mk(W, H);
      const WH = '#f3eedd', WHL = '#fffcee', GR = '#9db4a2', GRD = '#7a9484', GRL = '#bccfbd', DK = '#3c3836';
      const RK = '#a89a82', RKL = '#c8baa0', RKD = '#7e705c', RKDD = '#5e5242';
      const GOLD = '#f2c744', GOLDL = '#fff0a0', GOLDD = '#c8962a';
      const stripe = (x, y, w, h, side) => {
        for (let yy = y; yy < y + h; yy++) {
          const a = (yy >> 1) % 2 === 0;
          const base = a ? WH : GR;
          R(g, x, yy, w, 1, base);
          if (side !== 0) {
            R(g, x, yy, 2, 1, a ? WHL : GRL);
            R(g, x + w - 3, yy, 3, 1, a ? '#d4cdb6' : GRD);
          }
        }
      };
      // rocher
      poly(g, [[0, 78], [1, 70], [6, 62], [12, 58], [36, 58], [42, 62], [47, 70], [48, 78]], RK);
      poly(g, [[0, 78], [1, 70], [6, 62], [12, 58], [18, 58], [11, 66], [8, 78]], RKL);
      poly(g, [[36, 58], [42, 62], [47, 70], [48, 78], [38, 78], [40, 68]], RKD);
      for (let i = 0; i < 14; i++) { const x = 4 + (i * 13) % 40, y = 64 + (i * 7) % 13; R(g, x, y, 3, 1, i % 3 ? RKD : RKL); }
      R(g, 0, 77, 48, 1, RKDD);
      // garrigue sur le rocher
      [[5, 69], [13, 73], [35, 72], [42, 68], [24, 75]].forEach(([x, y]) => { circ(g, x, y, 2, '#5a8a3e'); px(g, x - 1, y - 1, '#86b45a'); });
      // bastion / fort (base)
      R(g, 4, 54, 40, 9, '#d8cba8'); R(g, 4, 54, 40, 1, '#efe6c8'); R(g, 4, 54, 3, 9, '#efe6c8'); R(g, 39, 54, 5, 9, '#b6a780');
      R(g, 4, 62, 40, 1, '#8c7e5c');
      for (let x = 4; x < 44; x += 4) R(g, x, 52, 2, 2, '#d8cba8');
      for (let i = 0; i < 4; i++) rarch(g, 9 + i * 8, 56, 4, 7, '#4a3e34');
      // chemin de ronde: rampe
      poly(g, [[20, 63], [28, 63], [34, 70], [14, 70]], '#e6d4a0');
      // corps de l'église (rayé)
      stripe(8, 40, 32, 14, 1);
      // fenêtres cintrées
      [11, 18, 31, 36].forEach(x => { rarch(g, x, 44, 3, 6, DK); px(g, x + 1, 45, '#8a8a90'); });
      // toit/dôme vert-gris derrière la tour
      dome(g, cx, 41, 14, 9, '#8aa592', '#aec4b4', '#668272');
      for (let i = 0; i < 5; i++) px(g, 13 + i * 5, 36 + (i % 2), '#a8bcae');
      R(g, 8, 39, 32, 2, '#d8d0b8'); R(g, 8, 39, 32, 1, WHL);
      // tourelles latérales
      [[6, 0], [36, 1]].forEach(([x, s]) => {
        stripe(x, 38, 6, 16, 1);
        R(g, x - 1, 36, 8, 2, '#d8d0b8'); R(g, x - 1, 36, 8, 1, WHL);
        dome(g, x + 3, 36, 3, 4, '#7a9484', '#a8bcae', '#5a7464');
        px(g, x + 3, 31, GOLDD);
        rarch(g, x + 2, 44, 2, 5, DK);
      });
      // === clocher carré ===
      stripe(17, 30, 14, 24, 1);
      // fenêtres du fût
      R(g, 23, 40, 2, 5, DK); px(g, 23, 39, DK); R(g, 23, 48, 2, 4, DK);
      R(g, 20, 34, 1, 1, '#7a7a86'); R(g, 27, 34, 1, 1, '#7a7a86');
      // corniche + belvédère à arcades
      R(g, 15, 28, 18, 2, WHL); R(g, 15, 29, 18, 1, '#9a9480');
      stripe(17, 21, 14, 7, 1);
      for (let i = 0; i < 3; i++) rarch(g, 19 + i * 4, 22, 3, 6, DK);
      px(g, 20, 23, '#7a7a86'); px(g, 24, 23, '#7a7a86');
      R(g, 16, 19, 16, 2, WHL); R(g, 16, 20, 16, 1, '#b8b09a');
      // étage supérieur + dôme
      stripe(19, 14, 10, 5, 1); rarch(g, 22, 15, 4, 4, DK);
      R(g, 18, 13, 12, 1, WHL);
      dome(g, cx, 13, 6, 4, '#7a9484', '#a8bcae', '#5a7464');
      // piédestal + Vierge dorée
      R(g, cx - 2, 8, 5, 1, '#e0d8c0'); R(g, cx - 1, 9, 3, 1, '#b8b09a');
      // statue (robe, voile, couronne, enfant)
      poly(g, [[cx - 1, 2], [cx + 2, 2], [cx + 4, 9], [cx - 3, 9]], GOLD);
      poly(g, [[cx - 1, 2], [cx, 2], [cx - 1, 9], [cx - 3, 9]], GOLDL);
      R(g, cx + 1, 4, 2, 5, GOLDD);
      circ(g, cx, 1, 1, GOLD); px(g, cx - 1, 0, GOLDL);
      px(g, cx - 1, -1, GOLD);
      px(g, cx - 2, 0, GOLD); px(g, cx + 2, 0, GOLD); px(g, cx, 0, GOLDL);    // couronne
      px(g, cx - 3, 4, GOLD); px(g, cx - 4, 5, GOLDD); px(g, cx + 4, 4, GOLD); px(g, cx + 5, 5, GOLDD);  // bras ouverts
      px(g, cx - 1, 5, '#fff6c0');
      return fin(c, cx, 78);
    });
  }

  // ============================================================
  //  TOUR HASSAN (Rabat)  (34 x 76)
  // ============================================================
  function tourHassan() {
    return cached('tourHassan', () => {
      const W = 34, H = 76, cx = 17;
      const [c, g] = mk(W, H);
      const SD = '#e0a27a', SDL = '#f2c09a', SDD = '#bc7e5a', SDK = '#8c5a42', DK = '#4a2e28';
      // socle / esplanade
      R(g, 0, 67, 34, 9, '#d9bf96'); R(g, 0, 67, 34, 1, '#efdcb6'); R(g, 0, 75, 34, 1, '#a88a62');
      R(g, 5, 65, 24, 2, '#efdcb6'); R(g, 5, 66, 24, 1, '#bca07a');
      // fût principal
      blk(g, 7, 7, 20, 60, SD, SDL, SDD, 3, 4);
      // couronnement inachevé (pierres irrégulières)
      R(g, 6, 5, 22, 3, SDL); R(g, 6, 7, 22, 1, SDD);
      R(g, 8, 2, 5, 3, SD); R(g, 8, 2, 5, 1, SDL); R(g, 20, 3, 6, 2, SDD); R(g, 15, 4, 3, 1, SD);
      px(g, 9, 1, SDL); px(g, 22, 2, SD);
      // bandeaux horizontaux
      const band = y => { R(g, 6, y, 22, 1, SDL); R(g, 6, y + 1, 22, 1, SDD); R(g, 6, y + 2, 22, 1, SDK); };
      [20, 33, 46, 59].forEach(band);
      // niveau 1 : trois arches brisées jumelées
      for (let i = 0; i < 3; i++) {
        const x = 10 + i * 5;
        parch(g, x, 9, 4, 10, SDK); parch(g, x + 1, 11, 2, 8, DK);
        px(g, x, 9, SDL);
      }
      // niveau 2 : treillis en losanges (sebka)
      R(g, 9, 24, 16, 8, SDD);
      for (let y = 24; y < 32; y++) for (let x = 9; x < 25; x++) {
        if (((x + y) & 3) === 0) px(g, x, y, SDL);
        else if (((x - y) & 3) === 0) px(g, x, y, SDK);
      }
      R(g, 9, 24, 16, 1, SDK); R(g, 9, 31, 16, 1, SDK);
      // niveau 3 : grande arche centrale + arcatures aveugles
      parch(g, 9, 36, 5, 9, SDK); parch(g, 20, 36, 5, 9, SDK);
      parch(g, 10, 38, 3, 7, SDD); parch(g, 21, 38, 3, 7, SDD);
      parch(g, 14, 35, 6, 10, SDK); parch(g, 15, 37, 4, 8, DK);
      px(g, 16, 41, '#8a6a58'); px(g, 17, 41, '#8a6a58');
      // niveau 4 : lattice plus fin + frise de petites arches
      R(g, 9, 49, 16, 9, SDD);
      for (let y = 49; y < 58; y++) for (let x = 9; x < 25; x++) {
        if (((x + y) % 6) === 0) px(g, x, y, SDL); else if (((x - y + 60) % 6) === 0) px(g, x, y, SDK);
      }
      for (let i = 0; i < 4; i++) parch(g, 10 + i * 4, 51, 2, 5, DK);
      R(g, 9, 49, 16, 1, SDK);
      // niveau bas : porte
      parch(g, 14, 62, 6, 5, DK);
      R(g, 6, 66, 22, 1, SDD);
      // colonnes tronquées de la mosquée inachevée
      const cols = [[0, 13], [5, 9], [10, 12], [21, 11], [26, 15], [31, 8]];
      cols.forEach(([x, h]) => {
        const top = 75 - h;
        R(g, x, top, 3, h, '#e8cca4'); R(g, x, top, 1, h, '#f8e8c8'); R(g, x + 2, top, 1, h, '#b8946a');
        for (let y = top + 3; y < 74; y += 4) R(g, x, y, 3, 1, '#c8a47a');   // tambours
        R(g, x - 1, top - 1, 5, 2, '#f8e8c8'); R(g, x - 1, top, 5, 1, '#c0a07a');
        R(g, x - 1, 73, 5, 2, '#c0a07a'); R(g, x - 1, 73, 5, 1, '#e0c49c');
        if (h % 2) { px(g, x + 3, top, '#e8cca4'); px(g, x - 1, top - 1, '#e0a27a'); }
      });
      return fin(c, cx, 76);
    });
  }

  // ============================================================
  //  « NICE » + palmier + chaises bleues  (64 x 44)
  // ============================================================
  function niceSign() {
    return cached('niceSign', () => {
      const W = 64, H = 44;
      const [c, g] = mk(W, H);
      const BL = '#2f93e6', BLL = '#8ad8ff', BLD = '#1c5fb0', BLDD = '#143f80';
      // masque des lettres
      const [m, mg] = mk(W, H);
      const L0 = 17, T0 = 6, LH = 21;
      const glyphN = (x, y) => { R(mg, x, y, 4, LH, '#000'); R(mg, x + 8, y, 4, LH, '#000'); poly(mg, [[x + 2, y], [x + 6, y], [x + 10, y + LH], [x + 6, y + LH]], '#000'); };
      const glyphI = (x, y) => { R(mg, x, y, 4, LH, '#000'); };
      const glyphC = (x, y) => {
        R(mg, x, y, 9, 4, '#000'); R(mg, x, y, 4, LH, '#000'); R(mg, x, y + LH - 4, 9, 4, '#000');
        R(mg, x + 6, y + 3, 3, 3, '#000'); R(mg, x + 6, y + LH - 6, 3, 3, '#000');
        mg.clearRect(x, y, 1, 1); mg.clearRect(x, y + LH - 1, 1, 1); mg.clearRect(x + 8, y, 1, 1); mg.clearRect(x + 8, y + LH - 1, 1, 1);
      };
      const glyphE = (x, y) => { R(mg, x, y, 4, LH, '#000'); R(mg, x, y, 8, 4, '#000'); R(mg, x, y + 8, 6, 4, '#000'); R(mg, x, y + LH - 4, 8, 4, '#000'); };
      let x = L0;
      glyphN(x, T0); x += 14; glyphI(x, T0); x += 6; glyphC(x, T0); x += 11; glyphE(x, T0);
      const md = mg.getImageData(0, 0, W, H).data;
      const on = (xx, yy) => xx >= 0 && yy >= 0 && xx < W && yy < H && md[(yy * W + xx) * 4 + 3] > 0;
      // socle (derrière et sous les lettres)
      R(g, 15, 28, 48, 6, '#f4efe2'); R(g, 15, 28, 48, 1, '#ffffff'); R(g, 15, 33, 48, 1, '#c8c0aa'); R(g, 59, 28, 4, 6, '#d8d0ba');
      for (let xx = 18; xx < 60; xx += 6) R(g, xx, 31, 3, 2, '#9ac8ee');
      R(g, 14, 34, 52, 2, '#b8b09a'); R(g, 14, 34, 52, 1, '#d8d0ba');
      // épaisseur + lettres
      for (let d = 2; d >= 1; d--) for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) if (on(xx, yy)) px(g, xx + d, yy + d, d === 2 ? BLDD : BLD);
      for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
        if (!on(xx, yy)) continue;
        let col = BL;
        if (!on(xx, yy - 1) || !on(xx - 1, yy)) col = BLL;
        else if (!on(xx + 1, yy) || !on(xx, yy + 1)) col = '#2478cc';
        px(g, xx, yy, col);
      }
      // reflets blancs
      [[L0 + 1, T0 + 2], [L0 + 8, T0 + 4], [L0 + 14, T0 + 2], [L0 + 21, T0 + 2], [L0 + 32, T0 + 2]].forEach(([a, b]) => { px(g, a, b + 1, '#ffffff'); px(g, a + 1, b + 1, '#d8f0ff'); });
      // chaises bleues de la Promenade
      const chair = (cx0, cy0, flip) => {
        const CB = '#2f7fd8', CBL = '#7cc0f4', CBD = '#1d5aa5';
        R(g, cx0 - 4, cy0 + 8, 9, 1, 'rgba(40,60,90,0.28)');
        R(g, cx0 - 3, cy0 + 4, 1, 4, CBD); R(g, cx0 + 3, cy0 + 4, 1, 4, CBD);
        R(g, cx0 - 3, cy0 + 3, 7, 2, CB); R(g, cx0 - 3, cy0 + 3, 7, 1, CBL);   // assise
        R(g, cx0 - 3, cy0 - 3, 7, 6, CB); R(g, cx0 - 2, cy0 - 2, 5, 4, CBL);   // dossier
        R(g, cx0 - 3, cy0 - 3, 7, 1, CBL); R(g, cx0 + 3, cy0 - 3, 1, 6, CBD);
        R(g, cx0 - 2, cy0, 5, 1, CBD);
        if (flip) px(g, cx0, cy0 - 1, '#fff');
      };
      chair(24, 35, false); chair(37, 35, true);
      // palmier
      palmAt(g, 8, 43, 10, 10, 0.55, -2, 3);
      ell(g, 8, 43, 5, 1, '#e8c888'); R(g, 4, 43, 9, 1, '#c8a468');
      return fin(c, 32, 44);
    });
  }

  // ============================================================
  //  CATHÉDRALE DE STRASBOURG  (58 x 96)
  // ============================================================
  function strasbourgCathedral() {
    return cached('strasbourgCathedral', () => {
      const W = 58, H = 96;
      const [c, g] = mk(W, H);
      const SS = '#dc8a74', SSL = '#f0ab92', SSD = '#b5665c', SSDD = '#8a4a4c', DK = '#3e2430', SSLL = '#fbc9b0';
      // === flèche (tour nord, à droite) ===
      const sx = 44;
      // lanterne octogonale (y 30..50)
      blk(g, sx - 6, 30, 13, 20, SS, SSL, SSD, 3, 3);
      for (let yy = 32; yy < 50; yy += 6) { R(g, sx - 7, yy, 15, 1, SSL); R(g, sx - 7, yy + 1, 15, 1, SSD); }
      for (let i = 0; i < 2; i++) { parch(g, sx - 4 + i * 5, 35, 3, 10, DK); }
      // flèche
      for (let y = 0; y < 31; y++) {
        const hw = Math.round(0.5 + 5.2 * (y / 30));
        R(g, sx - hw, y, hw * 2 + 1, 1, SS);
        px(g, sx - hw, y, SSL); if (hw > 1) px(g, sx - hw + 1, y, SSL);
        px(g, sx + hw, y, SSD); if (hw > 1) px(g, sx + hw - 1, y, SSD);
        // ajour (dentelle)
        if (y > 6 && hw > 1) for (let x = sx - hw + 2; x < sx + hw - 1; x++) if (((x + y) & 1) === 0 && ((y >> 1) & 1) === 0) px(g, x, y, SSD);
        if (y > 4 && y % 4 === 0) { px(g, sx - hw - 1, y + 1, SSL); px(g, sx + hw + 1, y + 1, SSD); }   // crochets
        if (y > 8 && y % 8 === 0) { R(g, sx - hw, y, hw * 2 + 1, 1, SSDD); }
      }
      px(g, sx, 0, SSLL); px(g, sx, 1, SSL);
      // tourelles d'escalier à la base de la flèche
      [sx - 9, sx + 9].forEach((x, i) => {
        blk(g, x - 2, 24, 5, 24, SS, SSL, SSD, 1, 2);
        poly(g, [[x - 3, 24], [x, 16], [x + 4, 24]], SSL); poly(g, [[x, 16], [x + 4, 24], [x, 24]], SSD);
        px(g, x, 30, DK); px(g, x, 38, DK);
        px(g, x, 15, SSLL);
      });
      // === façade ===
      // tour gauche (inachevée, plate-forme)
      blk(g, 5, 48, 17, 48, SS, SSL, SSD, 3, 3);
      // plateforme crénelée
      R(g, 4, 46, 19, 3, SSL); R(g, 4, 48, 19, 1, SSD);
      for (let x = 5; x < 22; x += 3) R(g, x, 43, 2, 3, SS);
      for (let x = 5; x < 22; x += 3) px(g, x, 43, SSL);
      // tour droite (base de la flèche)
      blk(g, 36, 48, 17, 48, SS, SSL, SSD, 3, 3);
      R(g, 35, 46, 19, 3, SSL); R(g, 35, 48, 19, 1, SSD);
      // partie centrale
      R(g, 22, 52, 14, 44, SS); R(g, 22, 52, 14, 1, SSL);
      R(g, 22, 50, 14, 2, SSL); R(g, 22, 52, 14, 1, SSD);
      // pignon central
      poly(g, [[22, 50], [29, 36], [36, 50]], SS); poly(g, [[22, 50], [29, 36], [29, 50]], SSL);
      line(g, 29, 37, 29, 50, SSD);
      px(g, 29, 35, SSLL); px(g, 29, 34, SSL);
      // lancettes des tours
      [[8, 0], [13, 0], [39, 0], [44, 1]].forEach(([x]) => {
        parch(g, x, 52, 4, 14, SSD); parch(g, x + 1, 54, 2, 12, DK);
      });
      [[8], [13], [39], [44]].forEach(([x]) => { parch(g, x, 70, 4, 8, SSD); parch(g, x + 1, 72, 2, 6, DK); });
      // rosace
      circ(g, 29, 58, 7, SSD); circ(g, 29, 58, 6, SSL); circ(g, 29, 58, 5, DK);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + Math.PI / 8; line(g, 29, 58, 29 + Math.cos(a) * 5, 58 + Math.sin(a) * 5, '#b0a0c8'); }
      circ(g, 29, 58, 1, SSL);
      for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; px(g, Math.round(29 + Math.cos(a) * 4), Math.round(58 + Math.sin(a) * 4), '#e8c880'); }
      // galerie d'arcatures
      R(g, 22, 68, 14, 1, SSL); R(g, 22, 69, 14, 1, SSD);
      for (let x = 23; x < 36; x += 2) { R(g, x, 70, 1, 5, DK); }
      R(g, 22, 75, 14, 1, SSD);
      // portails
      const portal = (x, w, h, y0) => {
        parch(g, x - 1, y0 - 1, w + 2, h + 1, SSL);
        parch(g, x, y0, w, h, DK);
        R(g, x + Math.floor(w / 2), y0 + 5, 1, h - 5, SSD);
      };
      portal(24, 10, 17, 79);   // central
      // gâbles des portails latéraux
      portal(8, 6, 11, 85); portal(44, 6, 11, 85);
      // gable central du portail
      poly(g, [[22, 79], [29, 66], [36, 79]], 'rgba(0,0,0,0)');
      line(g, 24, 78, 29, 74, SSL); line(g, 34, 78, 29, 74, SSL);
      px(g, 29, 73, SSLL);
      // statues
      for (let x = 7; x < 52; x += 4) { if (x > 21 && x < 37) continue; px(g, x, 82, SSL); }
      // contreforts
      R(g, 22, 52, 1, 44, SSD); R(g, 35, 52, 1, 44, SSD);
      R(g, 5, 94, 48, 2, SSD); R(g, 5, 94, 48, 1, SSL);
      // lisere de hauteur (pierre appareillée)
      for (let y = 56; y < 94; y += 6) { px(g, 6, y, SSL); px(g, 20, y + 2, SSD); px(g, 52, y + 3, SSD); px(g, 37, y, SSL); }
      return fin(c, 29, 96);
    });
  }

  // ============================================================
  //  FERNSEHTURM (Stuttgart)  (26 x 96)
  // ============================================================
  function fernsehturm() {
    return cached('fernsehturm', () => {
      const W = 26, H = 96, cx = 13;
      const [c, g] = mk(W, H);
      const CN = '#cdc6b8', CNL = '#ece6d6', CND = '#9a9384', CNDD = '#746e60';
      const GL = '#3c5878', GLL = '#7aa4c8';
      // antenne rouge/blanche
      for (let y = 0; y < 40; y++) {
        const col = (Math.floor(y / 4) % 2 === 0) ? '#e03a2c' : '#f6f2e8';
        const w = y < 14 ? 1 : (y < 28 ? 2 : 3);
        R(g, cx - Math.floor(w / 2), y, w, 1, col);
        if (w > 1) px(g, cx - Math.floor(w / 2) + w - 1, y, shade(col, -0.25));
      }
      px(g, cx, 0, '#ff6a50');
      // plate-forme technique
      R(g, cx - 3, 34, 7, 2, CND); R(g, cx - 3, 34, 7, 1, CNL);
      // cabine : toit
      poly(g, [[cx - 2, 38], [cx + 3, 38], [cx + 8, 44], [cx - 7, 44]], CN);
      poly(g, [[cx - 2, 38], [cx, 38], [cx - 7, 44], [cx - 7, 44]], CNL);
      R(g, cx - 8, 43, 17, 1, CNL);
      // étage panoramique 1
      R(g, cx - 10, 44, 21, 4, GL); R(g, cx - 10, 44, 21, 1, GLL);
      for (let x = cx - 10; x <= cx + 10; x += 3) R(g, x, 44, 1, 4, CND);
      R(g, cx - 9, 47, 19, 1, '#243a54');
      R(g, cx - 11, 48, 23, 2, CN); R(g, cx - 11, 48, 23, 1, CNL); R(g, cx - 11, 49, 23, 1, CND);
      // étage 2
      R(g, cx - 10, 50, 21, 3, GL); R(g, cx - 10, 50, 21, 1, GLL);
      for (let x = cx - 10; x <= cx + 10; x += 3) R(g, x, 50, 1, 3, CND);
      R(g, cx - 11, 53, 23, 2, CN); R(g, cx - 11, 53, 23, 1, CNL); R(g, cx - 11, 54, 23, 1, CND);
      // dessous en cône
      for (let y = 55; y < 63; y++) {
        const hw = Math.round(10 - (y - 55) * 1.0);
        R(g, cx - hw, y, hw * 2 + 1, 1, CN);
        R(g, cx - hw, y, 2, 1, CNL); R(g, cx + hw - 2, y, 3, 1, CND);
        if (y % 3 === 0) R(g, cx - hw, y, hw * 2 + 1, 1, CND);
      }
      // fût de béton
      for (let y = 62; y < 96; y++) {
        const t = (y - 62) / 34;
        const hw = Math.round(2 + 1 * t + (t > 0.75 ? (t - 0.75) * 14 : 0));
        R(g, cx - hw, y, hw * 2 + 1, 1, CN);
        R(g, cx - hw, y, 1, 1, CNL); R(g, cx + hw - 1, y, 2, 1, CND);
        if (hw > 2) px(g, cx - hw + 1, y, CNL);
        if (y % 9 === 0) R(g, cx - hw, y, hw * 2 + 1, 1, CND);
      }
      // petit anneau intermédiaire
      R(g, cx - 4, 70, 9, 1, CNL); R(g, cx - 4, 71, 9, 1, CND);
      // bâtiment de pied
      ell(g, cx, 94, 9, 2, '#a8a090');
      R(g, cx - 9, 91, 19, 4, '#b8b0a0'); R(g, cx - 9, 91, 19, 1, CNL); R(g, cx + 5, 91, 5, 4, CND);
      R(g, cx - 3, 92, 4, 3, '#4a3a30'); R(g, cx - 7, 92, 2, 2, GL);
      R(g, cx - 9, 95, 19, 1, CNDD);
      return fin(c, cx, 96);
    });
  }

  // ============================================================
  //  VÉSUVE (Naples)  (92 x 64)
  // ============================================================
  function vesuvius() {
    return cached('vesuvius', () => {
      const W = 92, H = 64;
      const [c, g] = mk(W, H);
      // profil : [x, y du sommet de la pente]
      const prof = [[0, 58], [6, 54], [14, 46], [22, 36], [30, 27], [36, 22], [40, 20], [44, 22], [48, 26], [53, 31], [57, 29], [62, 24], [67, 20], [71, 18], [74, 20], [78, 26], [84, 38], [91, 52]];
      const hAt = x => {
        for (let i = 0; i < prof.length - 1; i++) {
          const a = prof[i], b = prof[i + 1];
          if (x >= a[0] && x <= b[0]) return a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]);
        }
        return 58;
      };
      const BRD = '#8a4c3a', BRM = '#a8644a', BRL = '#c98a62', BRDD = '#5e342c';
      // pente
      for (let x = 0; x < W; x++) {
        const y0 = Math.round(hAt(x));
        const slope = hAt(x + 1) - hAt(x - 1);   // <0 : face éclairée (monte vers la droite)
        for (let y = y0; y < 62; y++) {
          const d = y - y0;
          let col = slope < -0.4 ? BRM : (slope > 0.4 ? BRD : BRM);
          if (slope > 0.4) col = BRD;
          if (slope < -0.4 && d < 2) col = BRL;
          // sillons d'érosion
          const hsh = (x * 73 + y * 151 + (x ^ y) * 7) % 23;
          if (hsh === 0) col = slope > 0.4 ? BRDD : BRD;
          else if (hsh === 1 && slope < -0.4) col = BRL;
          if (d === 0) col = slope > 0.4 ? BRD : BRL;
          px(g, x, y, col);
        }
      }
      // rayons de ravines depuis les sommets
      [[40, 20], [71, 18]].forEach(([px0, py0]) => {
        for (let k = -6; k <= 6; k++) {
          if (k === 0) continue;
          const x0 = px0 + k * 2, y0 = Math.round(hAt(x0)) + 2;
          const ex = x0 + k * 2.2, ey = 50;
          line(g, x0, y0, ex, ey, k < 0 ? BRD : BRDD);
          if (k < 0) line(g, x0 + 1, y0 + 1, ex + 1, ey, BRL);
        }
      });
      // zone calcinée / cendres vers le sommet
      for (let x = 34; x < 48; x++) { const y0 = Math.round(hAt(x)); for (let y = y0; y < y0 + 3; y++) if ((x + y) % 3) px(g, x, y, '#6a4a44'); }
      // cratère du cône (dépression sombre + lueur)
      R(g, 37, 20, 7, 2, '#3a2024'); px(g, 38, 20, '#ff7a30'); px(g, 41, 20, '#ff9a40'); px(g, 40, 21, '#ff5a28');
      // somma : arête dentelée claire
      [[58, 29], [60, 26], [64, 22], [67, 20], [70, 18], [72, 19], [75, 21]].forEach(([x, y]) => { px(g, x, y, '#dca078'); px(g, x + 1, y, '#dca078'); });
      // végétation du bas
      for (let x = 0; x < W; x++) {
        const gy = 47 + Math.round(2 * Math.sin(x * 0.35) + 2 * Math.sin(x * 0.12 + 1)) + (x < 14 ? 6 : 0) + (x > 80 ? 5 : 0);
        for (let y = gy; y < 62; y++) px(g, x, y, (y - gy) < 2 ? '#7fb050' : ((x + y) % 7 === 0 ? '#4d8a3a' : '#5f9a43'));
      }
      // vignes (rangées)
      for (let y = 54; y < 62; y += 2) for (let x = 14; x < 78; x++) if ((x + (y >> 1)) % 6 < 4) px(g, x, y, y % 4 === 0 ? '#3f7d33' : '#7fb050');
      // champs en bande
      R(g, 0, 62, 92, 2, '#4d8a3a'); R(g, 0, 62, 92, 1, '#6fa848');
      // maisons au pied
      [[20, 55], [26, 57], [58, 56], [66, 58], [72, 55]].forEach(([x, y]) => {
        R(g, x, y, 4, 3, '#f6ecd8'); R(g, x + 3, y, 1, 3, '#d8c8a8'); R(g, x - 1, y - 1, 6, 1, '#c8553a'); px(g, x, y - 2, '#c8553a'); px(g, x + 1, y - 2, '#c8553a'); R(g, x + 2, y - 2, 2, 1, '#c8553a');
      });
      // pins parasols
      const pine = (x, y, h, sc) => {
        R(g, x, y - h, 1, h, '#6a4426'); px(g, x + 1, y - h + 2, '#6a4426');
        const rw = 4 + sc;
        ell(g, x, y - h - 1, rw, 2, '#2f7a3a'); ell(g, x - 1, y - h - 2, rw - 2, 1, '#4fa04a');
        R(g, x - rw + 2, y - h, rw * 2 - 3, 1, '#245f30'); px(g, x - 2, y - h - 3, '#7ac05a'); px(g, x + 1, y - h - 3, '#7ac05a');
      };
      pine(8, 63, 10, 2); pine(87, 61, 9, 1); pine(76, 62, 7, 1); pine(32, 63, 6, 0); pine(52, 62, 8, 1);
      // panache de fumée
      const puff = (x, y, r) => {
        circ(g, x + 1, y + 1, r, '#7f7c88'); circ(g, x, y, r, '#a8a5b0'); circ(g, x - 1, y - 1, Math.max(1, r - 2), '#cfccd6');
        px(g, x - 2, y - 2, '#e8e6ee');
      };
      [[40, 17, 3], [41, 13, 4], [43, 9, 5], [47, 5, 5], [53, 3, 5], [59, 4, 4], [64, 6, 3]].forEach(([x, y, r]) => puff(x, y, r));
      puff(37, 14, 2); puff(66, 4, 2);
      return fin(c, 46, 64);
    });
  }

  // ============================================================
  //  LA SEU (cathédrale de Palma)  (84 x 62)
  // ============================================================
  function palmaCathedral() {
    return cached('palmaCathedral', () => {
      const W = 84, H = 62, cx = 42;
      const [c, g] = mk(W, H);
      const HN = '#e4ba74', HL = '#f6d99a', HD = '#c08f4c', HDD = '#946a30', DK = '#3e2c30', RF = '#a89a8c', RFL = '#c4b8aa';
      // eau (parc de la Mar) + reflet
      R(g, 0, 52, 84, 10, '#3b8bd0'); R(g, 0, 52, 84, 1, '#6bb6ee');
      for (let i = 0; i < 12; i++) { const x = (i * 29 + 3) % 80, y = 55 + (i * 5) % 6; R(g, x, y, 4, 1, '#7cc4f2'); }
      for (let x = 6; x < 78; x += 3) { R(g, x, 54, 1, 3, 'rgba(180,130,60,0.45)'); }
      R(g, 0, 60, 84, 2, '#2c6cae');
      // terrasse
      R(g, 0, 46, 84, 6, '#d2aa66'); R(g, 0, 46, 84, 1, '#f0d494'); R(g, 0, 51, 84, 1, '#946a30');
      for (let x = 3; x < 84; x += 6) R(g, x, 48, 1, 3, '#b48c4c');
      // === nefs latérales (étagées) ===
      [[3, 1], [63, -1]].forEach(([x0]) => {
        blk(g, x0, 28, 18, 19, HN, HL, HD, 2, 3);
        R(g, x0 - 1, 26, 20, 2, HL); R(g, x0 - 1, 27, 20, 1, HD);
        for (let x = x0; x < x0 + 18; x += 2) px(g, x, 25, HD);
        for (let i = 0; i < 3; i++) { parch(g, x0 + 2 + i * 5, 31, 3, 10, DK); px(g, x0 + 3 + i * 5, 33, '#6a7ab0'); }
        R(g, x0, 43, 18, 1, HD);
      });
      // === nef centrale ===
      blk(g, 27, 12, 30, 35, HN, HL, HD, 3, 3);
      // toiture / pignon
      poly(g, [[26, 14], [42, 3], [58, 14]], RF);
      poly(g, [[26, 14], [42, 3], [42, 14]], RFL);
      line(g, 26, 14, 42, 3, HL); line(g, 58, 14, 42, 3, HD);
      R(g, 26, 13, 32, 2, HL); R(g, 26, 14, 32, 1, HD);
      for (let x = 28; x < 57; x += 2) px(g, x, 12, HD);
      // rosace (l'œil gothique)
      circ(g, cx, 25, 9, HD); circ(g, cx, 25, 8, HL); circ(g, cx, 25, 7, '#3a3a68');
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; line(g, cx, 25, cx + Math.cos(a) * 7, 25 + Math.sin(a) * 7, HN); }
      circ(g, cx, 25, 3, '#4a4a8a'); circ(g, cx, 25, 1, '#f2c744');
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + Math.PI / 12; px(g, Math.round(cx + Math.cos(a) * 5), Math.round(25 + Math.sin(a) * 5), '#8a9ad0'); }
      px(g, cx - 3, 22, '#c0b8f0'); px(g, cx - 2, 21, '#c0b8f0');
      // fenêtres basses de la nef
      for (let i = 0; i < 4; i++) { parch(g, 32 + i * 6, 37, 3, 10, DK); px(g, 33 + i * 6, 39, '#6a7ab0'); }
      R(g, 28, 35, 28, 1, HD);
      // portail (porte du Mirador)
      parch(g, 39, 38, 6, 9, DK); parch(g, 38, 37, 8, 3, 'rgba(0,0,0,0)');
      // === tours octogonales de chevet ===
      [[19, 0], [55, 0]].forEach(([x0]) => {
        blk(g, x0, 8, 10, 39, HN, HL, HD, 3, 3);
        R(g, x0 + 4, 8, 2, 39, HN);
        for (let yy = 16; yy < 44; yy += 8) { R(g, x0 - 1, yy, 12, 1, HL); R(g, x0 - 1, yy + 1, 12, 1, HD); }
        parch(g, x0 + 3, 12, 4, 10, DK); parch(g, x0 + 3, 25, 4, 9, DK); px(g, x0 + 4, 27, '#6a7ab0');
        // couronnement
        R(g, x0 - 1, 6, 12, 2, HL); R(g, x0 - 1, 7, 12, 1, HD);
        for (let x = x0; x < x0 + 10; x += 2) R(g, x, 4, 1, 2, HN);
        // pinacles d'angle
        [x0 - 1, x0 + 9].forEach((xx, i) => { poly(g, [[xx - 1, 5], [xx + 0.5, -0.5], [xx + 2, 5]], i ? HD : HL); R(g, xx, 4, 1, 3, HN); });
        poly(g, [[x0 + 1, 4], [x0 + 5, -1], [x0 + 9, 4]], RF); poly(g, [[x0 + 1, 4], [x0 + 5, -1], [x0 + 5, 4]], RFL);
      });
      // === arcs-boutants ===
      const fly = (xa, ya, xb, yb) => {
        const pts = bezPts([xa, ya], [(xa + xb) / 2, Math.min(ya, yb) - 5], [xb, yb], 18);
        pts.forEach(([x, y]) => { R(g, Math.round(x), Math.round(y), 1, 2, HL); px(g, Math.round(x), Math.round(y) + 2, HD); });
        // jour sous l'arc
      };
      fly(9, 21, 19, 17); fly(17, 21, 19, 25);
      fly(75, 21, 65, 17); fly(67, 21, 65, 25);
      // piles + pinacles des arcs-boutants
      [[8, 0], [3, 0], [76, 0], [80, 0], [17, 0], [67, 0]].forEach(([x]) => {
        R(g, x, 22, 2, 5, HN); R(g, x, 22, 1, 5, HL);
        poly(g, [[x - 1, 22], [x + 1, 13], [x + 3, 22]], HN); poly(g, [[x - 1, 22], [x + 1, 13], [x + 1, 22]], HL);
        px(g, x + 1, 12, HL);
      });
      // contreforts verticaux
      [[27, 0], [55, 0]].forEach(([x]) => R(g, x, 14, 2, 33, HD));
      return fin(c, cx, 62);
    });
  }

  // ============================================================
  //  ALCAZABA (Málaga)  (84 x 58)
  // ============================================================
  function alcazaba() {
    return cached('alcazaba', () => {
      const W = 84, H = 58, cx = 42;
      const [c, g] = mk(W, H);
      const OC = '#dba462', OCL = '#f0c888', OCD = '#b07a3e', OCDD = '#80522a', DK = '#3c2a28';
      // colline
      poly(g, [[0, 58], [0, 48], [10, 43], [74, 43], [84, 48], [84, 58]], '#9cb55a');
      poly(g, [[0, 58], [0, 48], [10, 43], [30, 43], [20, 58]], '#b3cb6a');
      poly(g, [[60, 43], [74, 43], [84, 48], [84, 58], [70, 58]], '#7f9a46');
      for (let i = 0; i < 16; i++) { const x = (i * 17 + 4) % 82, y = 49 + (i * 5) % 8; R(g, x, y, 3, 1, i % 2 ? '#c8a468' : '#7f9a46'); }
      // chemin vers la porte
      poly(g, [[38, 44], [46, 44], [54, 58], [30, 58]], '#d9bb82'); poly(g, [[38, 44], [41, 44], [37, 58], [30, 58]], '#ecd49c');
      // remparts : mur principal
      blk(g, 3, 27, 78, 18, OC, OCL, OCD, 3, 4);
      for (let x = 3; x < 81; x += 4) { R(g, x, 24, 2, 3, OC); px(g, x, 24, OCL); R(g, x + 1, 24, 1, 3, OCD); }
      R(g, 3, 27, 78, 1, OCL);
      R(g, 3, 44, 78, 2, OCD);     // talus
      R(g, 3, 45, 78, 1, OCDD);
      for (let x = 8; x < 80; x += 9) { R(g, x, 33, 2, 4, DK); px(g, x, 32, DK); }   // meurtrières
      // tour carrée gauche
      blk(g, 6, 14, 17, 31, OC, OCL, OCD, 3, 4);
      for (let x = 6; x < 23; x += 4) { R(g, x, 11, 2, 3, OC); px(g, x, 11, OCL); R(g, x + 1, 11, 1, 3, OCD); }
      R(g, 5, 13, 19, 2, OCL); R(g, 5, 14, 19, 1, OCD);
      harch(g, 12, 18, 6, 9, DK); R(g, 12, 25, 6, 1, OCD); px(g, 13, 19, '#8a6a58');
      // donjon (tour de l'Hommage), à droite, plus haut
      blk(g, 54, 6, 20, 39, OC, OCL, OCD, 3, 5);
      for (let x = 54; x < 74; x += 4) { R(g, x, 3, 2, 3, OC); px(g, x, 3, OCL); R(g, x + 1, 3, 1, 3, OCD); }
      R(g, 53, 5, 22, 2, OCL); R(g, 53, 6, 22, 1, OCD);
      harch(g, 60, 10, 8, 12, DK); harch(g, 61, 11, 6, 6, '#5a3a30'); px(g, 62, 12, '#a8785a');
      R(g, 59, 22, 10, 1, OCD);
      harch(g, 60, 28, 8, 10, DK); R(g, 62, 38, 4, 1, OCD);
      for (let x = 56; x < 72; x += 4) px(g, x, 24, OCD);
      // drapeau
      R(g, 63, -1, 1, 4, '#5a4a3a'); R(g, 64, -1, 4, 2, '#d8322a');
      // porte (Puerta de los Cuartos) en fer à cheval
      blk(g, 29, 22, 24, 23, OCL, '#f8dcA8', OC, 2, 3);
      for (let x = 29; x < 53; x += 4) { R(g, x, 19, 2, 3, OCL); R(g, x + 1, 19, 1, 3, OC); }
      harch(g, 36, 29, 10, 16, '#a8483a');       // voussoirs rouges
      harch(g, 37, 31, 8, 14, '#f4e0b0');        // voussoirs clairs
      harch(g, 38, 32, 6, 13, DK);
      for (let i = 0; i < 7; i++) { const a = Math.PI + i * Math.PI / 6; px(g, Math.round(41 + Math.cos(a) * 5), Math.round(35 + Math.sin(a) * 6), i % 2 ? '#a8483a' : '#f4e0b0'); }
      for (let i = 0; i < 3; i++) harch(g, 33 + i * 6, 23, 4, 5, DK);
      R(g, 36, 44, 10, 1, '#5a3a30'); px(g, 41, 40, '#c8a050');
      // créneaux du mur droit/gauche + petite tourelle centrale
      // oranger / palmiers devant
      const orange = (x, y) => {
        R(g, x, y - 3, 1, 5, '#6a4426');
        circ(g, x, y - 6, 5, '#2f7d3b'); circ(g, x - 1, y - 7, 3, '#4fa04a'); R(g, x + 1, y - 4, 3, 1, '#245f30');
        px(g, x - 3, y - 6, '#ff9a2a'); px(g, x + 2, y - 8, '#ff9a2a'); px(g, x + 1, y - 4, '#ff9a2a'); px(g, x - 1, y - 9, '#ffc040'); px(g, x + 3, y - 5, '#ff9a2a');
      };
      orange(24, 57); orange(60, 57);
      palmAt(g, 5, 57, 6, 36, 0.5, -1, 3);
      palmAt(g, 78, 57, 77, 38, 0.5, 1, 3);
      return fin(c, cx, 58);
    });
  }

  // ============================================================
  //  SATHER TOWER / CAMPANILE (Berkeley)  (26 x 90)
  // ============================================================
  function satherTower() {
    return cached('satherTower', () => {
      const W = 26, H = 90, cx = 13;
      const [c, g] = mk(W, H);
      const GR = '#dedcd4', GRL = '#f6f4ee', GRD = '#b4b2aa', GRDD = '#8a8880', DK = '#383c46';
      const VD = '#62b89c', VDL = '#98e0c4', VDD = '#3c8a74';
      // plinthe / portail
      blk(g, 2, 78, 22, 12, GR, GRL, GRD, 3, 4);
      R(g, 1, 77, 24, 2, GRL); R(g, 1, 78, 24, 1, GRD);
      R(g, 1, 88, 24, 2, GRD); R(g, 1, 88, 24, 1, GR);
      parch(g, 9, 80, 8, 10, GRDD); parch(g, 10, 82, 6, 8, DK); px(g, 11, 83, '#5a6070');
      for (let y = 79; y < 88; y += 3) { px(g, 4, y, GRD); px(g, 20, y, GRDD); }
      // fût
      blk(g, 6, 38, 14, 40, GR, GRL, GRD, 3, 4);
      R(g, 9, 38, 1, 40, GRD); R(g, 16, 38, 1, 40, GRD);
      for (let y = 44; y < 76; y += 9) { R(g, 5, y, 16, 1, GRL); R(g, 5, y + 1, 16, 1, GRD); }
      [[46, 6], [58, 6], [68, 5]].forEach(([y, h]) => { parch(g, cx - 1, y, 3, h, DK); });
      // étage de l'horloge
      blk(g, 5, 26, 16, 12, GR, GRL, GRD, 3, 4);
      R(g, 4, 37, 18, 2, GRL); R(g, 4, 38, 18, 1, GRD);
      circ(g, cx, 32, 5, GRDD); circ(g, cx, 32, 4, '#fffaf0');
      R(g, cx, 29, 1, 4, DK); R(g, cx, 32, 3, 1, DK);
      px(g, cx - 3, 32, '#9a9488'); px(g, cx + 3, 32, '#9a9488'); px(g, cx, 35, '#9a9488'); px(g, cx, 29, '#c8392a');
      // pinacles d'angle
      [3, 22].forEach((x, i) => {
        R(g, x, 24, 2, 14, i ? GRD : GR); R(g, x, 24, 1, 14, i ? GR : GRL);
        poly(g, [[x - 1, 24], [x + 1, 17], [x + 3, 24]], i ? GRD : GR);
        px(g, x + 1, 16, GRL);
      });
      // belvédère ajouré
      blk(g, 6, 14, 14, 12, GR, GRL, GRD, 2, 3);
      R(g, 4, 25, 18, 2, GRL); R(g, 4, 26, 18, 1, GRD);
      parch(g, 8, 16, 4, 10, DK); parch(g, 14, 16, 4, 10, DK);
      px(g, 9, 18, '#6a7080'); px(g, 15, 18, '#6a7080');
      R(g, 12, 16, 2, 10, GRL); R(g, 13, 16, 1, 10, GRD);
      R(g, 5, 13, 16, 2, GRL); R(g, 5, 14, 16, 1, GRD);
      for (let x = 6; x < 21; x += 3) { px(g, x, 12, GRD); R(g, x, 11, 1, 1, GR); }
      // lanterne verte-de-gris + flèche
      blk(g, 8, 6, 10, 6, VD, VDL, VDD, 2, 2);
      parch(g, 11, 7, 4, 5, '#2a4a46'); px(g, 12, 8, '#8ad0b8');
      R(g, 7, 5, 12, 2, VDL); R(g, 7, 6, 12, 1, VDD);
      poly(g, [[8, 5], [cx + 0.5, -1], [18, 5]], VD); poly(g, [[8, 5], [cx + 0.5, -1], [cx + 0.5, 5]], VDL);
      R(g, cx, -2, 1, 3, '#f2c744');
      px(g, 9, 4, VDD); px(g, 16, 4, VDD);
      return fin(c, cx, 90);
    });
  }

  // ============================================================
  //  FLAMANT ROSE (Moulay Bousselham)  (16 x 28)
  // ============================================================
  function flamingo() {
    return cached('flamingo', () => {
      const W = 16, H = 28;
      const [c, g] = mk(W, H);
      const PK = '#f5809f', PKL = '#ffb8cc', PKD = '#d85478', PKDD = '#aa3a5c', LG = '#e86a8a';
      // eau
      ell(g, 8, 26, 7, 1, '#7cc4f2'); R(g, 3, 26, 10, 1, '#b4e4fa'); px(g, 2, 27, '#e9f6ff'); px(g, 13, 27, '#e9f6ff'); R(g, 5, 27, 6, 1, '#4aa0e0');
      // patte d'appui (genou plié vers l'arrière)
      R(g, 7, 18, 1, 5, LG); R(g, 8, 22, 1, 4, LG); px(g, 8, 22, PKDD);
      R(g, 7, 25, 4, 1, LG); px(g, 11, 26, LG);
      // patte repliée
      line(g, 9, 18, 12, 20, LG); line(g, 12, 20, 9, 21, LG); px(g, 12, 20, PKDD);
      // corps ovoïde
      ell(g, 7, 15, 5, 3, PK);
      R(g, 4, 12, 6, 1, PKL); R(g, 3, 13, 5, 1, PKL); px(g, 9, 13, PKL);
      R(g, 4, 18, 7, 1, PKD); R(g, 9, 17, 3, 1, PKD); px(g, 12, 16, PKD);
      // queue pointue
      poly(g, [[0, 13], [3, 12], [4, 17], [1, 16]], PKD); px(g, 0, 13, PKDD); px(g, 1, 14, PK); px(g, 2, 13, PK);
      // aile
      ell(g, 6, 15, 3, 2, PKD); R(g, 4, 14, 4, 1, PK); px(g, 5, 16, PKDD); px(g, 7, 16, PKDD);
      px(g, 2, 16, '#3a2030'); px(g, 3, 17, '#3a2030'); px(g, 4, 17, '#3a2030'); px(g, 5, 17, '#3a2030');
      // cou en S (2 px)
      [[11, 13], [11, 12], [11, 11], [10, 10], [9, 9], [9, 8], [9, 7], [9, 6], [10, 5], [10, 4]].forEach(([x, y], i) => { px(g, x, y, PK); px(g, x + 1, y, PKD); });
      px(g, 10, 13, PK); px(g, 12, 13, PKD); px(g, 10, 12, PKL); px(g, 9, 8, PKL); px(g, 9, 7, PKL);
      // tête
      circ(g, 11, 3, 2, PK); px(g, 10, 1, PKL); px(g, 11, 1, PKL); px(g, 9, 3, PKL);
      px(g, 13, 4, PKD); px(g, 12, 5, PKD);
      // bec courbé : base claire, pointe noire
      R(g, 13, 2, 2, 1, '#fde8d8'); R(g, 14, 3, 2, 1, '#fde8d8'); px(g, 15, 4, '#2a1820'); px(g, 15, 5, '#2a1820'); px(g, 14, 4, '#2a1820');
      // œil
      px(g, 12, 2, '#2a1820'); px(g, 11, 2, '#2a1820'); px(g, 11, 2, '#2a1820'); px(g, 10, 2, '#fff');
      return fin(c, 8, 28);
    });
  }

  // ============================================================
  //  HUÎTRE + CITRON (Oualidia)  (18 x 14)
  // ============================================================
  function oyster() {
    return cached('oyster', () => {
      const W = 18, H = 14;
      const [c, g] = mk(W, H);
      // tas de glace / gros sel
      poly(g, [[0, 14], [1, 10], [4, 8], [13, 8], [17, 10], [18, 14]], '#e2f2fa');
      poly(g, [[0, 14], [1, 10], [3, 9], [2, 14]], '#f6fcff');
      R(g, 0, 13, 18, 1, '#a8cce0'); R(g, 2, 12, 5, 1, '#c4dff0'); R(g, 11, 11, 4, 1, '#c4dff0');
      px(g, 4, 9, '#fff'); px(g, 9, 9, '#fff'); px(g, 14, 10, '#fff'); px(g, 7, 12, '#fff'); px(g, 12, 12, '#fff'); px(g, 16, 12, '#d4eaf6');
      // couvercle relevé en arrière : intérieur nacré en ellipse plate
      ell(g, 6, 4, 6, 3, '#6a5e50'); R(g, 0, 4, 1, 1, '#9a8e7c'); px(g, 12, 4, '#9a8e7c');
      ell(g, 6, 4, 5, 2, '#d8c8e8'); R(g, 3, 3, 4, 1, '#fbf4ff'); R(g, 8, 5, 3, 1, '#b8a4d0');
      R(g, 2, 1, 2, 1, '#9a8e7c'); R(g, 8, 1, 3, 1, '#9a8e7c');
      // coquille inférieure (bord rugueux), nacre, chair
      poly(g, [[0, 9], [1, 7], [4, 6], [9, 6], [12, 8], [12, 10], [9, 12], [3, 12]], '#6a5e50');
      R(g, 1, 10, 2, 1, '#9a8e7c'); R(g, 9, 11, 2, 1, '#9a8e7c'); px(g, 5, 12, '#9a8e7c'); R(g, 4, 6, 3, 1, '#9a8e7c');
      poly(g, [[2, 9], [3, 7], [9, 7], [11, 9], [9, 11], [4, 11]], '#f3eaf6');
      ell(g, 6, 9, 3, 1, '#c9bfae'); R(g, 4, 9, 4, 1, '#e8e0d0'); px(g, 3, 9, '#b8ae9a'); px(g, 9, 9, '#b8ae9a');
      // perle
      R(g, 9, 8, 2, 2, '#ffffff'); px(g, 10, 9, '#ffc8dc'); px(g, 8, 9, '#e8d0f0');
      // citron (demi, vu de côté)
      circ(g, 14, 7, 3, '#f2b01c'); circ(g, 14, 7, 2, '#fff3b0'); circ(g, 14, 7, 1, '#ffd83a');
      px(g, 14, 5, '#f2b01c'); px(g, 14, 9, '#f2b01c'); px(g, 12, 7, '#f2b01c'); px(g, 16, 7, '#f2b01c');
      px(g, 13, 6, '#fff'); px(g, 17, 5, '#6fb040');
      return fin(c, 9, 14);
    });
  }

  // ============================================================
  //  CHÂTEAU / CAMPUS HEC (Jouy-en-Josas)  (64 x 50)
  // ============================================================
  function hecChateau() {
    return cached('hecChateau', () => {
      const W = 64, H = 50, cx = 32;
      const [c, g] = mk(W, H);
      const ST = '#efe4c8', STL = '#fbf5e2', STD = '#cfc09a', STDD = '#a89870', DK = '#3e3040';
      const SL = '#6d7e98', SLL = '#9aaac4', SLD = '#4c5a74';
      const GLS = '#5a7aa8', GLSL = '#a8d0ec';
      // pelouse
      R(g, 0, 42, 64, 8, '#78c25a');
      for (let x = 0; x < 64; x += 8) R(g, x, 44, 4, 6, '#6eb552');
      R(g, 0, 42, 64, 1, '#8fd46a');
      // allée gravillonnée
      poly(g, [[26, 42], [38, 42], [48, 50], [16, 50]], '#e6d2a0'); poly(g, [[26, 42], [30, 42], [26, 50], [16, 50]], '#f4e4b8');
      // ailes
      [[1, 0], [43, 1]].forEach(([x0]) => {
        blk(g, x0, 24, 20, 19, ST, STL, STD, 2, 3);
        R(g, x0 - 1, 22, 22, 2, STL); R(g, x0 - 1, 23, 22, 1, STD);
        R(g, x0, 42, 20, 1, STDD);
        for (let k = 0; k < 3; k++) {
          const wx = x0 + 3 + k * 6;
          R(g, wx - 1, 26, 5, 9, STL); R(g, wx, 27, 3, 8, GLS); R(g, wx, 27, 3, 2, GLSL); R(g, wx + 1, 27, 1, 8, STL); R(g, wx, 30, 3, 1, STL);
          R(g, wx - 1, 35, 5, 1, STD);
          R(g, wx - 1, 37, 5, 5, STL); R(g, wx, 38, 3, 4, GLS); R(g, wx, 38, 3, 1, GLSL); R(g, wx + 1, 38, 1, 4, STL);
        }
        R(g, x0, 36, 20, 1, STD);
        // toit à croupes
        poly(g, [[x0 - 2, 22], [x0 + 3, 11], [x0 + 17, 11], [x0 + 22, 22]], SL);
        poly(g, [[x0 - 2, 22], [x0 + 3, 11], [x0 + 8, 11], [x0 + 5, 22]], SLL);
        poly(g, [[x0 + 17, 11], [x0 + 22, 22], [x0 + 18, 22], [x0 + 15, 11]], SLD);
        for (let y = 13; y < 22; y += 2) R(g, x0 - 1 + Math.round((22 - y) / 4), y, 20 - Math.round((22 - y) / 2), 1, SLD);
        R(g, x0 + 3, 10, 14, 1, SLL);
        R(g, x0 - 2, 21, 24, 1, SLD);
        // lucarne
        R(g, x0 + 8, 14, 5, 7, STL); R(g, x0 + 9, 15, 3, 5, GLS); R(g, x0 + 10, 15, 1, 5, STL);
        poly(g, [[x0 + 7, 14], [x0 + 10.5, 10], [x0 + 14, 14]], SLL); poly(g, [[x0 + 10.5, 10], [x0 + 14, 14], [x0 + 10.5, 14]], SL);
      });
      // cheminées d'aile
      [[8, 7], [54, 7]].forEach(([x, y]) => { R(g, x, y + 1, 3, 5, '#c0705a'); R(g, x, y + 1, 1, 5, '#d98a72'); R(g, x - 1, y, 5, 1, STD); });
      // pavillon central
      blk(g, 20, 17, 24, 26, ST, STL, STD, 3, 3);
      R(g, 19, 15, 26, 2, STL); R(g, 19, 16, 26, 1, STD);
      // mansarde
      poly(g, [[18, 16], [23, 5], [41, 5], [46, 16]], SL);
      poly(g, [[18, 16], [23, 5], [29, 5], [24, 16]], SLL);
      poly(g, [[41, 5], [46, 16], [41, 16], [38, 5]], SLD);
      poly(g, [[23, 5], [41, 5], [38, 1], [26, 1]], SLL); poly(g, [[32, 1], [38, 1], [41, 5], [32, 5]], SL);
      R(g, 26, 0, 12, 1, '#c0b090');
      for (let y = 7; y < 16; y += 2) R(g, 22 + Math.round((y - 5) / 2.5), y, 20 - Math.round((y - 5) / 1.2), 1, SLD);
      R(g, 18, 15, 28, 1, SLD);
      // lucarnes du pavillon
      [24, 36].forEach(x => {
        R(g, x, 9, 4, 6, STL); R(g, x + 1, 10, 2, 4, GLS); px(g, x + 1, 10, GLSL);
        poly(g, [[x - 1, 9], [x + 2, 5], [x + 5, 9]], SLL); poly(g, [[x + 2, 5], [x + 5, 9], [x + 2, 9]], SL);
      });
      // fronton central
      poly(g, [[27, 17], [32, 11], [37, 17]], STL); poly(g, [[27, 17], [32, 11], [32, 17]], '#ffffff'); line(g, 28, 17, 32, 12, STD); line(g, 36, 17, 32, 12, STD);
      circ(g, 32, 15, 1, '#c8a050');
      // fenêtres étage (balcon)
      [23, 29, 35].forEach(x => { R(g, x - 1, 19, 5, 10, STL); R(g, x, 20, 3, 9, GLS); R(g, x, 20, 3, 2, GLSL); R(g, x + 1, 20, 1, 9, STL); R(g, x, 24, 3, 1, STL); });
      R(g, 22, 29, 20, 1, DK); for (let x = 22; x < 42; x += 2) R(g, x, 30, 1, 2, DK); R(g, 22, 32, 20, 1, STD);
      // rez-de-chaussée : porte + fenêtres
      [22, 38].forEach(x => { R(g, x, 33, 4, 8, STL); R(g, x + 1, 34, 2, 7, GLS); R(g, x + 1, 34, 2, 1, GLSL); });
      R(g, 28, 33, 8, 10, STL); rarch(g, 29, 33, 6, 10, '#4a3a42'); R(g, 31, 34, 2, 9, '#6a5260'); px(g, 30, 39, '#f2c744'); px(g, 33, 39, '#f2c744');
      R(g, 31, 33, 1, 10, '#2a2028');
      // perron
      R(g, 26, 42, 12, 1, STL); R(g, 25, 43, 14, 1, STD); R(g, 24, 44, 16, 1, STDD);
      // buis taillés + topiaires
      const box = (x, y) => { R(g, x, y + 1, 7, 4, '#2f7d3b'); R(g, x, y, 7, 1, '#4fa04a'); R(g, x, y + 4, 7, 1, '#245f30'); px(g, x + 1, y + 1, '#7ac05a'); };
      box(9, 43); box(48, 43);
      const topi = (x, y) => {
        R(g, x, y + 5, 3, 2, '#b86a4a'); R(g, x - 1, y + 4, 5, 1, '#d98a62');
        circ(g, x + 1, y + 2, 2, '#2f7d3b'); px(g, x, y + 1, '#7ac05a'); px(g, x + 2, y + 3, '#245f30');
      };
      topi(22, 43); topi(40, 43);
      px(g, 3, 47, '#fff3b0'); px(g, 58, 48, '#ff9aa8'); px(g, 12, 48, '#ff9aa8'); px(g, 54, 47, '#fff3b0');
      return fin(c, cx, 50);
    });
  }

  Object.assign(window.Landmarks, {
    notreDameGarde, tourHassan, niceSign, strasbourgCathedral, fernsehturm, vesuvius, palmaCathedral, alcazaba,
    satherTower, flamingo, oyster, hecChateau,
  });
})();
