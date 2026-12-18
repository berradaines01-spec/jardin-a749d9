// ============================================================
//  Sprites pixel-art générés par code (style Stardew Valley / RPG)
//  - personnages 4 directions x 4 frames de marche
//  - décors : arbres, buissons, lampadaires, bancs, arche, panneaux…
// ============================================================
(function () {
  'use strict';
  const OUT = '#2a1820';

  function mk(w, h) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    return [c, g];
  }
  function R(g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(x, y, w, h); }
  function circ(g, cx, cy, r, col) {
    g.fillStyle = col;
    for (let dy = -r; dy <= r; dy++) {
      const w = Math.floor(Math.sqrt(r * r - dy * dy) + 0.5);
      g.fillRect(cx - w, cy + dy, w * 2 + 1, 1);
    }
  }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
    const t = f < 0 ? 0 : 255, p = Math.abs(f);
    r = Math.round((t - r) * p + r);
    gg = Math.round((t - gg) * p + gg);
    b = Math.round((t - b) * p + b);
    return '#' + ((1 << 24) + (r << 16) + (gg << 8) + b).toString(16).slice(1);
  }
  // Ajoute un contour sombre de 1px autour d'un sprite (look Stardew)
  function outline(src, color) {
    color = color || OUT;
    const [c, g] = mk(src.width + 2, src.height + 2);
    const [t, tg] = mk(src.width, src.height);
    tg.drawImage(src, 0, 0);
    tg.globalCompositeOperation = 'source-in';
    tg.fillStyle = color;
    tg.fillRect(0, 0, src.width, src.height);
    [[0, 1], [2, 1], [1, 0], [1, 2]].forEach(([dx, dy]) => g.drawImage(t, dx, dy));
    g.drawImage(src, 1, 1);
    return c;
  }

  // ------------------------------------------------------------
  //  PERSONNAGES
  // ------------------------------------------------------------
  const CW = 25, CH = 38, AX = 12, AY = 33; // AX/AY = point d'ancrage (pieds) dans le sprite brut

  function palette(a) {
    return {
      skin: a.skin, skinD: shade(a.skin, -0.16),
      hair: a.hair, hairD: shade(a.hair, -0.28), hairL: shade(a.hair, 0.22),
      shirt: a.shirt, shirtD: shade(a.shirt, -0.2), shirtL: shade(a.shirt, 0.18),
      pants: a.pants, pantsD: shade(a.pants, -0.22),
      shoes: a.shoes || '#3a2a22',
      eye: a.eyes || '#3a2a1c',
      dark: '#1c1420',
      mouth: '#b3544f',
      frame: '#3b2f2f',
      cap: typeof a.hat === 'string' ? a.hat : '#c0392b',
    };
  }

  function drawDown(g, a, f) {
    const P = palette(a), x = AX, y = AY;
    const l1 = f === 1 ? 1 : 0, l2 = f === 3 ? 1 : 0;
    const up = (f === 1 || f === 3) ? 1 : 0;
    const by = y - up;
    // jambes
    if (a.dress) {
      R(g, x - 3, by - 3, 2, 3 + up - l1, P.skin);
      R(g, x + 1, by - 3, 2, 3 + up - l2, P.skin);
      R(g, x - 3, y - l1 - 1, 2, 1, P.shoes);
      R(g, x + 1, y - l2 - 1, 2, 1, P.shoes);
    } else {
      R(g, x - 4, by - 5, 3, 5 + up - l1, P.pants);
      R(g, x + 1, by - 5, 3, 5 + up - l2, P.pants);
      R(g, x - 4, y - l1 - 2, 3, 2, P.shoes);
      R(g, x + 1, y - l2 - 2, 3, 2, P.shoes);
    }
    // torse
    R(g, x - 4, by - 12, 8, 7, P.shirt);
    R(g, x - 4, by - 6, 8, 1, P.shirtD);
    R(g, x - 3, by - 11, 2, 1, P.shirtL);
    R(g, x - 1, by - 12, 2, 1, P.skin);
    if (a.dress) {
      R(g, x - 5, by - 8, 10, 5, P.shirt);
      R(g, x - 5, by - 4, 10, 1, P.shirtD);
      R(g, x - 5, by - 3, 10, 0, P.shirt);
      R(g, x - 2, by - 7, 1, 3, P.shirtL);
    }
    // bras
    const oa = f === 1 ? 1 : (f === 3 ? -1 : 0);
    R(g, x - 6, by - 11 + oa, 2, 4, P.shirt);
    R(g, x - 6, by - 7 + oa, 2, 2, P.skin);
    R(g, x + 4, by - 11 - oa, 2, 4, P.shirt);
    R(g, x + 4, by - 7 - oa, 2, 2, P.skin);
    // tête
    R(g, x - 5, by - 22, 10, 10, P.skin);
    R(g, x - 4, by - 13, 8, 1, P.skinD);
    R(g, x - 6, by - 18, 1, 2, P.skin);
    R(g, x + 5, by - 18, 1, 2, P.skin);
    // cheveux (derrière : long)
    if (a.hairStyle === 'long') {
      R(g, x - 6, by - 21, 2, 12, P.hair);
      R(g, x + 4, by - 21, 2, 12, P.hair);
      R(g, x - 6, by - 10, 2, 1, P.hairD);
      R(g, x + 4, by - 10, 2, 1, P.hairD);
    }
    // yeux / bouche
    if (a.glasses) {
      R(g, x - 3, by - 17, 1, 1, P.dark);
      R(g, x + 2, by - 17, 1, 1, P.dark);
    } else {
      R(g, x - 3, by - 17, 1, 1, P.dark); R(g, x - 3, by - 16, 1, 1, P.eye);
      R(g, x + 2, by - 17, 1, 1, P.dark); R(g, x + 2, by - 16, 1, 1, P.eye);
    }
    if (a.blush) { R(g, x - 4, by - 15, 1, 1, '#f2a0a0'); R(g, x + 3, by - 15, 1, 1, '#f2a0a0'); }
    if (a.freckles) { R(g, x - 3, by - 15, 1, 1, P.skinD); R(g, x + 2, by - 15, 1, 1, P.skinD); }
    R(g, x - 1, by - 14, 2, 1, P.mouth);
    // barbe
    if (a.beard) {
      R(g, x - 5, by - 18, 1, 5, P.hair); R(g, x + 4, by - 18, 1, 5, P.hair);
      R(g, x - 4, by - 15, 8, 4, P.hair);
      R(g, x - 4, by - 15, 2, 1, P.skin); R(g, x + 2, by - 15, 2, 1, P.skin);
      R(g, x - 1, by - 14, 2, 1, P.mouth);
      R(g, x - 3, by - 12, 6, 1, P.hairD);
    }
    // lunettes
    if (a.glasses) {
      R(g, x - 4, by - 18, 3, 1, P.frame); R(g, x - 4, by - 16, 3, 1, P.frame);
      R(g, x - 4, by - 17, 1, 1, P.frame); R(g, x - 2, by - 17, 1, 1, P.frame);
      R(g, x + 1, by - 18, 3, 1, P.frame); R(g, x + 1, by - 16, 3, 1, P.frame);
      R(g, x + 1, by - 17, 1, 1, P.frame); R(g, x + 3, by - 17, 1, 1, P.frame);
      R(g, x - 1, by - 17, 2, 1, P.frame);
    }
    // cheveux (devant)
    hairFront(g, a, P, x, by);
    if (a.hat) cap(g, P, x, by, 'down');
    // cheveux longs : mèches devant les épaules
    if (a.hairStyle === 'long') {
      R(g, x - 6, by - 12, 2, 3, P.hair);
      R(g, x + 4, by - 12, 2, 3, P.hair);
    }
  }

  function hairFront(g, a, P, x, by) {
    const s = a.hairStyle || 'short';
    if (s === 'buzz') {
      R(g, x - 5, by - 23, 10, 2, P.hair);
      R(g, x - 5, by - 21, 1, 3, P.hair); R(g, x + 4, by - 21, 1, 3, P.hair);
    } else if (s === 'curly') {
      R(g, x - 6, by - 25, 12, 5, P.hair);
      R(g, x - 7, by - 22, 2, 5, P.hair); R(g, x + 5, by - 22, 2, 5, P.hair);
      R(g, x - 5, by - 20, 10, 1, P.hair);
      R(g, x - 5, by - 19, 2, 1, P.hair); R(g, x + 3, by - 19, 2, 1, P.hair);
      R(g, x - 4, by - 24, 3, 1, P.hairL); R(g, x + 1, by - 23, 2, 1, P.hairL);
      R(g, x - 7, by - 21, 1, 1, P.hairD); R(g, x + 6, by - 21, 1, 1, P.hairD);
    } else {
      R(g, x - 5, by - 24, 10, 4, P.hair);
      R(g, x - 5, by - 20, 7, 1, P.hair);
      R(g, x - 5, by - 19, 1, 3, P.hair); R(g, x + 4, by - 19, 1, 3, P.hair);
      R(g, x + 2, by - 20, 3, 1, P.hair);
      R(g, x - 3, by - 24, 4, 1, P.hairL);
      R(g, x - 5, by - 21, 10, 1, P.hairD);
      if (s === 'bun') circ(g, x, by - 26, 3, P.hair), R(g, x - 1, by - 28, 2, 1, P.hairL);
    }
  }

  function cap(g, P, x, by, dir) {
    const c = P.cap, cd = shade(c, -0.25), cl = shade(c, 0.2);
    if (dir === 'down') {
      R(g, x - 5, by - 25, 10, 5, c); R(g, x - 4, by - 26, 8, 1, c);
      R(g, x - 3, by - 25, 3, 1, cl);
      R(g, x - 6, by - 20, 12, 2, cd);
    } else if (dir === 'up') {
      R(g, x - 5, by - 25, 10, 6, c); R(g, x - 4, by - 26, 8, 1, c);
      R(g, x - 5, by - 20, 10, 1, cd);
      R(g, x - 3, by - 25, 3, 1, cl);
    } else {
      R(g, x - 5, by - 25, 10, 5, c); R(g, x - 4, by - 26, 8, 1, c);
      R(g, x - 3, by - 25, 3, 1, cl);
      R(g, x - 5, by - 20, 10, 1, cd);
      R(g, x + 3, by - 21, 5, 2, cd);
    }
  }

  function drawUp(g, a, f) {
    const P = palette(a), x = AX, y = AY;
    const l1 = f === 1 ? 1 : 0, l2 = f === 3 ? 1 : 0;
    const up = (f === 1 || f === 3) ? 1 : 0;
    const by = y - up;
    if (a.dress) {
      R(g, x - 3, by - 3, 2, 3 + up - l1, P.skin);
      R(g, x + 1, by - 3, 2, 3 + up - l2, P.skin);
      R(g, x - 3, y - l1 - 1, 2, 1, P.shoes);
      R(g, x + 1, y - l2 - 1, 2, 1, P.shoes);
    } else {
      R(g, x - 4, by - 5, 3, 5 + up - l1, P.pants);
      R(g, x + 1, by - 5, 3, 5 + up - l2, P.pants);
      R(g, x - 4, y - l1 - 2, 3, 2, P.shoes);
      R(g, x + 1, y - l2 - 2, 3, 2, P.shoes);
    }
    R(g, x - 4, by - 12, 8, 7, P.shirt);
    R(g, x - 4, by - 6, 8, 1, P.shirtD);
    if (a.dress) {
      R(g, x - 5, by - 8, 10, 5, P.shirt);
      R(g, x - 5, by - 4, 10, 1, P.shirtD);
      R(g, x, by - 7, 1, 3, P.shirtD);
      // noeud dans le dos
      R(g, x - 1, by - 9, 3, 1, P.shirtL);
    }
    const oa = f === 1 ? -1 : (f === 3 ? 1 : 0);
    // cheveux longs dans le dos (avant les bras)
    // tête
    R(g, x - 5, by - 22, 10, 10, P.skin);
    R(g, x - 6, by - 18, 1, 2, P.skin);
    R(g, x + 5, by - 18, 1, 2, P.skin);
    const s = a.hairStyle || 'short';
    if (s === 'long') {
      R(g, x - 5, by - 24, 10, 18, P.hair);
      R(g, x - 6, by - 21, 1, 14, P.hair); R(g, x + 5, by - 21, 1, 14, P.hair);
      R(g, x - 4, by - 7, 8, 1, P.hairD);
      R(g, x, by - 21, 1, 14, P.hairD);
      R(g, x - 3, by - 23, 3, 1, P.hairL);
    } else if (s === 'curly') {
      R(g, x - 6, by - 25, 12, 12, P.hair);
      R(g, x - 7, by - 22, 14, 7, P.hair);
      R(g, x - 4, by - 24, 3, 1, P.hairL); R(g, x + 1, by - 22, 2, 1, P.hairL);
      R(g, x - 5, by - 14, 10, 1, P.hairD);
    } else if (s === 'buzz') {
      R(g, x - 5, by - 23, 10, 8, P.hair);
      R(g, x - 3, by - 23, 3, 1, P.hairL);
    } else {
      R(g, x - 5, by - 24, 10, 11, P.hair);
      R(g, x - 3, by - 24, 4, 1, P.hairL);
      R(g, x - 4, by - 14, 8, 1, P.hairD);
      R(g, x - 3, by - 13, 6, 1, P.skinD);
      if (s === 'bun') circ(g, x, by - 26, 3, P.hair), R(g, x - 1, by - 28, 2, 1, P.hairL);
    }
    if (a.hat) cap(g, P, x, by, 'up');
    // bras (par-dessus les cheveux longs)
    R(g, x - 6, by - 11 + oa, 2, 4, P.shirt);
    R(g, x - 6, by - 7 + oa, 2, 2, P.skin);
    R(g, x + 4, by - 11 - oa, 2, 4, P.shirt);
    R(g, x + 4, by - 7 - oa, 2, 2, P.skin);
  }

  function drawRight(g, a, f) {
    const P = palette(a), x = AX, y = AY;
    const up = (f === 1 || f === 3) ? 1 : 0;
    const by = y - up;
    const s = a.hairStyle || 'short';
    const sw = f === 1 ? -2 : (f === 3 ? 2 : 0); // bras : opposé aux jambes
    // cheveux longs derrière
    if (s === 'long') {
      R(g, x - 7, by - 21, 6, 17, P.hair);
      R(g, x - 7, by - 5, 6, 1, P.hairD);
      R(g, x - 7, by - 21, 1, 17, P.hairD);
    }
    // bras du fond
    R(g, x - 1 - sw, by - 11, 2, 4, P.shirtD);
    R(g, x - 1 - sw, by - 7, 2, 2, P.skinD);
    // jambes
    const backX = f === 1 ? x - 4 : (f === 3 ? x + 1 : x - 2);
    const frontX = f === 1 ? x + 1 : (f === 3 ? x - 4 : x - 1);
    const backLift = (f === 1 || f === 3) ? 1 : 0;
    if (a.dress) {
      R(g, backX + 1, by - 3, 2, 3 + up - backLift, P.skinD);
      R(g, frontX + 1, by - 3, 2, 3 + up, P.skin);
      R(g, backX + 1, y - backLift - 1, 3, 1, P.shoes);
      R(g, frontX + 1, y - 1, 3, 1, P.shoes);
    } else {
      R(g, backX, by - 5, 3, 5 + up - backLift, P.pantsD);
      R(g, frontX, by - 5, 3, 5 + up, P.pants);
      R(g, backX, y - backLift - 2, 4, 2, shade(P.shoes, -0.2));
      R(g, frontX, y - 2, 4, 2, P.shoes);
    }
    // torse
    R(g, x - 3, by - 12, 6, 7, P.shirt);
    R(g, x - 3, by - 6, 6, 1, P.shirtD);
    R(g, x - 3, by - 11, 2, 1, P.shirtL);
    if (a.dress) {
      R(g, x - 4, by - 8, 8, 5, P.shirt);
      R(g, x - 4, by - 4, 8, 1, P.shirtD);
      R(g, x - 3, by - 7, 1, 3, P.shirtL);
    }
    // bras avant
    R(g, x - 1 + sw, by - 11, 2, 4, P.shirt);
    R(g, x - 1 + sw, by - 7, 2, 2, P.skin);
    // tête
    R(g, x - 5, by - 22, 10, 10, P.skin);
    R(g, x + 5, by - 17, 1, 2, P.skin); // nez
    R(g, x - 4, by - 13, 8, 1, P.skinD);
    // cheveux
    if (s === 'buzz') {
      R(g, x - 5, by - 23, 10, 2, P.hair);
      R(g, x - 5, by - 21, 4, 5, P.hair);
    } else if (s === 'curly') {
      R(g, x - 6, by - 25, 12, 5, P.hair);
      R(g, x - 7, by - 22, 5, 9, P.hair);
      R(g, x + 3, by - 21, 3, 2, P.hair);
      R(g, x - 4, by - 24, 3, 1, P.hairL);
    } else {
      R(g, x - 5, by - 24, 10, 4, P.hair);
      R(g, x - 5, by - 20, 5, 8, P.hair);
      R(g, x + 1, by - 20, 4, 1, P.hair);
      R(g, x - 3, by - 24, 4, 1, P.hairL);
      R(g, x - 5, by - 21, 10, 1, P.hairD);
      if (s === 'bun') circ(g, x - 3, by - 26, 3, P.hair), R(g, x - 4, by - 28, 2, 1, P.hairL);
    }
    // oreille
    R(g, x - 1, by - 17, 1, 2, P.skinD);
    // visage
    R(g, x + 2, by - 17, 1, 1, P.dark);
    if (!a.glasses) R(g, x + 2, by - 16, 1, 1, P.eye);
    R(g, x + 3, by - 14, 1, 1, P.mouth);
    if (a.blush) R(g, x + 1, by - 15, 1, 1, '#f2a0a0');
    if (a.beard) {
      R(g, x, by - 16, 5, 4, P.hair);
      R(g, x + 1, by - 15, 1, 1, P.hair);
      R(g, x + 3, by - 14, 1, 1, P.mouth);
      R(g, x - 1, by - 17, 2, 3, P.hair);
    }
    if (a.glasses) {
      R(g, x + 1, by - 18, 4, 1, P.frame); R(g, x + 1, by - 16, 4, 1, P.frame);
      R(g, x + 1, by - 17, 1, 1, P.frame); R(g, x + 4, by - 17, 1, 1, P.frame);
      R(g, x - 3, by - 17, 4, 1, P.frame);
    }
    if (a.hat) cap(g, P, x, by, 'right');
  }

  function finalize(raw) {
    return outline(raw);
  }

  function flip(src) {
    const [c, g] = mk(src.width, src.height);
    g.translate(src.width, 0); g.scale(-1, 1);
    g.drawImage(src, 0, 0);
    return c;
  }

  // Construit toutes les frames d'un personnage
  function buildCharacter(a) {
    const frames = { down: [], up: [], right: [], left: [] };
    const raws = { down: [], up: [], right: [] };
    for (let f = 0; f < 4; f++) {
      let [c, g] = mk(CW, CH); drawDown(g, a, f); raws.down.push(c);
      [c, g] = mk(CW, CH); drawUp(g, a, f); raws.up.push(c);
      [c, g] = mk(CW, CH); drawRight(g, a, f); raws.right.push(c);
    }
    for (let f = 0; f < 4; f++) {
      frames.down.push(finalize(raws.down[f]));
      frames.up.push(finalize(raws.up[f]));
      frames.right.push(finalize(raws.right[f]));
      frames.left.push(finalize(flip(raws.right[f])));
    }
    return { frames, ax: AX, ay: AY, raws };
  }

  // Sprite du câlin : lui à gauche (regarde à droite), elle à droite (regarde à gauche)
  function buildHug(him, her) {
    const GAP = 10;
    const W = CW + GAP + 2;
    const [c, g] = mk(W, CH);
    const [h1, g1] = mk(CW, CH); drawRight(g1, him, 0);
    const [h2, g2] = mk(CW, CH); drawRight(g2, her, 0);
    const herL = flip(h2);
    g.drawImage(herL, GAP, 0);
    g.drawImage(h1, 0, 0);
    const Ph = palette(him), Pr = palette(her);
    const x1 = AX, x2 = AX + GAP, by = AY;
    // leurs bras s'enlacent
    R(g, x2 - 3, by - 11, 7, 2, Ph.shirt);
    R(g, x2 + 3, by - 11, 2, 3, Ph.skin);
    R(g, x1 - 3, by - 10, 7, 2, Pr.shirt);
    R(g, x1 - 4, by - 10, 2, 3, Pr.skin);
    // joues collées + petit sourire
    R(g, x2 - 3, by - 15, 1, 1, '#f2a0a0');
    return { c: outline(c), ax: AX, ay: AY, gap: GAP };
  }

  // ------------------------------------------------------------
  //  DÉCORS
  // ------------------------------------------------------------
  const TREE_PAL = {
    green: ['#2c7a3a', '#3f9b48', '#74c76e'],
    dark: ['#1f5d33', '#2c7a3a', '#55a857'],
    pink: ['#d4688c', '#f19ab5', '#ffd6e2'],
    autumn: ['#b85a1c', '#e8882e', '#ffc860'],
  };

  function rngMaker(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function tree(kind, seed) {
    const rnd = rngMaker(seed || 1);
    const W = 46, H = 62;
    const [c, g] = mk(W, H);
    const cx = 23, base = 58;
    const pal = TREE_PAL[kind] || TREE_PAL.green;
    // tronc
    R(g, cx - 4, base - 22, 8, 22, '#6b4226');
    R(g, cx - 4, base - 22, 3, 22, '#82552f');
    R(g, cx + 3, base - 22, 1, 22, '#4a2d18');
    R(g, cx - 6, base - 3, 12, 3, '#6b4226');
    R(g, cx - 6, base - 3, 3, 3, '#82552f');
    R(g, cx - 1, base - 14, 2, 3, '#4a2d18');
    // feuillage
    circ(g, cx - 10, base - 28, 9, pal[0]);
    circ(g, cx + 10, base - 28, 9, pal[0]);
    circ(g, cx, base - 33, 15, pal[0]);
    circ(g, cx - 3, base - 37, 11, pal[1]);
    circ(g, cx + 8, base - 32, 8, pal[1]);
    circ(g, cx - 12, base - 29, 6, pal[1]);
    circ(g, cx - 6, base - 41, 6, pal[2]);
    circ(g, cx + 5, base - 38, 3, pal[2]);
    for (let i = 0; i < 14; i++) {
      const px = cx - 14 + Math.floor(rnd() * 28), py = base - 46 + Math.floor(rnd() * 28);
      R(g, px, py, 2, 1, pal[2]);
    }
    for (let i = 0; i < 10; i++) {
      const px = cx - 15 + Math.floor(rnd() * 30), py = base - 34 + Math.floor(rnd() * 16);
      R(g, px, py, 2, 1, shade(pal[0], -0.2));
    }
    if (kind === 'pink') {
      for (let i = 0; i < 8; i++) {
        R(g, cx - 14 + Math.floor(rnd() * 28), base - 46 + Math.floor(rnd() * 26), 1, 1, '#fff');
      }
    }
    return { c: outline(c), ax: cx, ay: base };
  }

  function bush(seed) {
    const rnd = rngMaker(seed || 5);
    const [c, g] = mk(26, 18);
    circ(g, 7, 11, 6, '#2c7a3a'); circ(g, 18, 11, 6, '#2c7a3a'); circ(g, 13, 8, 7, '#3f9b48');
    circ(g, 11, 6, 3, '#74c76e');
    R(g, 3, 15, 20, 2, '#2c7a3a');
    for (let i = 0; i < 5; i++) R(g, 5 + Math.floor(rnd() * 16), 5 + Math.floor(rnd() * 8), 1, 1, i % 2 ? '#ff7a9a' : '#fff3b0');
    return { c: outline(c), ax: 13, ay: 17 };
  }

  function lamp() {
    const [c, g] = mk(12, 36);
    R(g, 5, 10, 2, 24, '#3b3b4f');
    R(g, 3, 32, 6, 2, '#2c2c3c');
    R(g, 2, 3, 8, 8, '#3b3b4f');
    R(g, 3, 4, 6, 6, '#ffe58a');
    R(g, 4, 5, 2, 2, '#fffbe0');
    R(g, 1, 2, 10, 2, '#2c2c3c');
    return { c: outline(c), ax: 6, ay: 34 };
  }

  function bench() {
    const [c, g] = mk(30, 20);
    R(g, 2, 6, 26, 4, '#a8693a'); R(g, 2, 6, 26, 1, '#c98a55');
    R(g, 2, 11, 26, 4, '#8b5530'); R(g, 2, 11, 26, 1, '#a8693a');
    R(g, 3, 4, 2, 14, '#5b3a22'); R(g, 25, 4, 2, 14, '#5b3a22');
    R(g, 3, 15, 24, 2, '#6f4527');
    return { c: outline(c), ax: 15, ay: 18 };
  }

  function rock(seed) {
    const [c, g] = mk(16, 12);
    circ(g, 8, 7, 4, '#8d8d99'); R(g, 3, 7, 10, 4, '#8d8d99');
    R(g, 5, 4, 4, 2, '#b9b9c6'); R(g, 3, 10, 10, 1, '#6c6c78');
    return { c: outline(c), ax: 8, ay: 11 };
  }

  function reed() {
    const [c, g] = mk(10, 18);
    R(g, 2, 4, 1, 12, '#4a8a3c'); R(g, 5, 2, 1, 14, '#3f7a34'); R(g, 7, 6, 1, 10, '#4a8a3c');
    R(g, 1, 2, 3, 4, '#7a4a28'); R(g, 4, 0, 3, 4, '#7a4a28');
    return { c: outline(c), ax: 5, ay: 16 };
  }

  function lily() {
    const [c, g] = mk(12, 8);
    circ(g, 6, 4, 3, '#4fa354'); R(g, 6, 3, 6, 1, '#3f7a34');
    R(g, 6, 2, 2, 2, '#ffb3d0');
    return { c, ax: 6, ay: 4 };
  }

  // Panneau-souvenir (polaroid sur un poteau)
  function sign() {
    const [c, g] = mk(26, 40);
    R(g, 12, 18, 3, 20, '#6b4226'); R(g, 12, 18, 1, 20, '#82552f');
    R(g, 8, 36, 11, 2, '#4a2d18');
    // cadre bois
    R(g, 2, 2, 22, 20, '#8a5a30'); R(g, 2, 2, 22, 2, '#a8723f');
    // polaroid
    R(g, 4, 4, 18, 16, '#fff8ea');
    R(g, 6, 6, 14, 10, '#f2b6c8');
    R(g, 6, 12, 14, 4, '#9ad3a0');
    // petit coeur
    R(g, 10, 8, 2, 1, '#e8445a'); R(g, 14, 8, 2, 1, '#e8445a');
    R(g, 9, 9, 8, 2, '#e8445a'); R(g, 10, 11, 6, 1, '#e8445a'); R(g, 11, 12, 4, 1, '#e8445a'); R(g, 12, 13, 2, 1, '#e8445a');
    return { c: outline(c), ax: 14, ay: 38 };
  }

  // Arche fleurie de fin de jardin
  function arch() {
    const rnd = rngMaker(77);
    const W = 56, H = 64;
    const [c, g] = mk(W, H);
    const cx = 28;
    // poteaux blancs
    R(g, 5, 22, 4, 40, '#f4efe6'); R(g, 5, 22, 1, 40, '#fff'); R(g, 8, 22, 1, 40, '#cfc6b8');
    R(g, 47, 22, 4, 40, '#f4efe6'); R(g, 47, 22, 1, 40, '#fff'); R(g, 50, 22, 1, 40, '#cfc6b8');
    // demi-cercle de feuillage
    const cy = 24, r = 21;
    for (let a = 0; a <= 180; a += 3) {
      const rad = a * Math.PI / 180;
      const px = Math.round(cx - Math.cos(rad) * r), py = Math.round(cy - Math.sin(rad) * r);
      circ(g, px, py, 3, a % 2 ? '#2c7a3a' : '#3f9b48');
    }
    for (let a = 0; a <= 180; a += 9) {
      const rad = a * Math.PI / 180;
      const px = Math.round(cx - Math.cos(rad) * r) + Math.floor(rnd() * 3) - 1;
      const py = Math.round(cy - Math.sin(rad) * r) + Math.floor(rnd() * 3) - 1;
      const col = ['#ff6f91', '#ffb3c7', '#ffffff', '#ff4d6d'][Math.floor(rnd() * 4)];
      R(g, px - 1, py - 1, 3, 3, col); R(g, px, py, 1, 1, '#ffd24a');
    }
    // lierre sur les poteaux
    for (let y = 26; y < 60; y += 4) {
      R(g, 4, y, 2, 2, '#3f9b48'); R(g, 50, y + 2, 2, 2, '#3f9b48');
      if ((y / 4) % 2) { R(g, 7, y, 2, 2, '#ff8fab'); R(g, 47, y + 2, 2, 2, '#ff8fab'); }
    }
    // coeur au sommet
    const hx = cx - 3, hy = 1;
    R(g, hx, hy, 2, 1, '#ff3d6a'); R(g, hx + 4, hy, 2, 1, '#ff3d6a');
    R(g, hx - 1, hy + 1, 8, 2, '#ff3d6a'); R(g, hx, hy + 3, 6, 1, '#ff3d6a'); R(g, hx + 1, hy + 4, 4, 1, '#ff3d6a'); R(g, hx + 2, hy + 5, 2, 1, '#ff3d6a');
    return { c: outline(c), ax: cx, ay: 62 };
  }

  window.Sprites = { outline, buildCharacter, buildHug, tree, bush, lamp, bench, rock, reed, lily, sign, arch, shade, rngMaker, mk, R, circ };
})();
