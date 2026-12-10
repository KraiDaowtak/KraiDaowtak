import { line, oval, poly, rect, seeded } from './draw.js';

export const quotaKey = 'quota';
export const roundKey = 'caseNo';
export const winKey = 'winReason';
export const lossKey = 'lossReason';

const fields = [0, 1, 2, 3];
const marks = ['A', 'B', 'C'];
// Wright–Giemsa stain colours, softened to sit on the ink-and-paper ground.
const STAIN = {
  plasma: '#f7efe3', rbc: '#d9826f', rbcDark: '#c4644f', pallor: '#f2d3c4', rim: '#a9503d',
  nucleus: '#4f3a86', nucleusLight: '#7a62b0', neutroCyto: '#ecd2da', lymphCyto: '#a9c0e2',
  blastCyto: '#8fa7d8', auer: '#b3203f', platelet: '#6e4c9f', granule: '#3b2b63', smudge: '#8c79bd',
  lymphRim: '#5f7fb8', thick: '#7a2e2433', clear: '#00000000', shade: '#2e353288',
  film: ['#b45a48', '#d9907d', '#f0cfc2'],
};

function geometry({ w, h, phone }) {
  const compact = phone && h < 700;
  const width = Math.min(w - (phone ? 20 : 96), 1140);
  const left = (w - width) / 2;
  const col = width / (phone ? 2 : 4);
  const cx = (i) => left + col * ((phone ? i % 2 : i) + .5);
  const short = !phone && h < 560;
  const radius = phone ? Math.min(col * .4, h * (compact ? .06 : .075)) : Math.min(col * .4, h * (short ? .115 : .14));
  const cy = (i) => phone ? h * (compact ? .32 : .3) + Math.floor(i / 2) * h * (compact ? .24 : .245) : h * (short ? .37 : .44);
  const caption = (i) => cy(i) + radius + (phone || short ? 13 : 20);
  const tagY = (i) => caption(i) + (phone || short ? 32 : 56);
  const tray = phone ? h * (compact ? .8 : .77) : h * (short ? .875 : .855);
  const footer = h - Math.max(h * .06, 25);
  const spare = short ? 96 : 0;
  return { w, h, width, left, col, cx, cy, radius, caption, tagY, tray, footer, phone, compact, spare, short };
}

const place = (x, y, w) => ({ x, y, w });
const chars = (node, text, cls) => {
  const child = document.createElement('span');
  child.className = cls;
  child.textContent = text;
  node.append(child);
  return child;
};

export const opening = () => '';

function lastUse(button, t) {
  chars(button, t('lastUse'), 'last-use').dataset.gaLimit = '1/1';
}

function delta(note, key, min, max, unit) {
  const signed = (n) => n < 0 ? `−${-n}` : n > 0 ? `+${n}` : '0';
  const range = min === max ? signed(min) : `${signed(min)}…${signed(max)}`;
  const chip = chars(note, `${range} ${unit}`, 'preview-delta');
  chip.dataset.gaDelta = key;
  chip.dataset.gaValue = min === max ? min : `${min}..${max}`;
}

export function view({ S, config, layout, status, t, locale, tutorial, button, label, stat, legal }) {
  const g = geometry(layout);
  const { w, h, phone, cx, cy, radius, tray, footer } = g;
  if (document.documentElement.dataset.gaState === 'ready') return;
  if (status !== 'playing') return;
  document.querySelector('#stats .round').id = 'file-count';
  document.querySelector('#stats .score').setAttribute('aria-describedby', 'file-count');
  if (S.review) {
    const solved = S.verdict !== -1;
    const cond = S.record.cond;
    const focus = reviewFocus(g);
    label(t('readingZone'), place(focus.x, phone ? focus.y - focus.r - 16 : focus.y + focus.r + 20), { style: 'zone-caption zone-0' });
    const plaque = label('', place(w / 2, phone ? h * .66 : h * .745, Math.min(w - 28, 560)), { style: 'ruling' });
    chars(plaque, t(solved ? 'caseSolved' : 'unsolved'), 'ruling-head');
    chars(plaque, locale.callNames[cond], 'ruling-call');
    chars(plaque, locale.teach[cond], 'ruling-text');
    const next = button('next', t(S.round === config.rounds - 1 ? 'finalFile' : 'nextFile'),
      place(w / 2, phone ? h * .87 : h * .9), { style: 'next-file', hot: true });
    chars(next, `${Math.min(S.round + 2, config.rounds)}/${config.rounds}`, 'file-tab').dataset.gaPreview = '';
    return;
  }

  stat(t('movesLeft', S), { style: 'move-meter', meter: { max: S.budget, threshold: 3, now: S.time,
    key: 'time', title: t('movesLeft', { time: '' }), warn: S.time <= 3 && '!' } });
  const request = locale.requests[S.record.cond];
  const objection = ['thickRejected', 'edgeRejected', 'callRejected'].includes(S.notice);
  // On phones the clinical line sits just under the header, which can wrap in either language.
  const band = phone ? document.querySelector('#mast').getBoundingClientRect().bottom + 22 : h * (g.short ? .2 : .19);
  phoneBand = phone ? band : 0;
  const roomy = !phone || band + 18 < cy(0) - radius - 8;
  const topLine = (text, style, attrs) => label(text, place(phone ? w * .4 : w * .56, band, phone ? undefined : Math.min(w * .42, 520)),
    { style, attrs });
  if (S.turn < 3 && !phone && !g.short) {
    label(t('subtitle'), place(w * .56, h * .115, 420), { style: 'incident subtitle', attrs: { 'data-ga-copy': 'subtitle' } });
  }
  if (objection && roomy) topLine(t(S.notice, { cost: config.wrongCost }), 'objection');
  else if (phone && S.turn < 3 && roomy) topLine(t('subtitle'), 'incident subtitle', { 'data-ga-copy': 'subtitle' });
  else if (roomy) topLine(t('request', { text: request }), 'incident request');

  for (const i of fields) {
    const id = 'inspect-' + i;
    const name = t('fieldName', { n: i + 1 });
    if (legal.has(id)) {
      const hot = tutorial && S.turn === i && i < 2;
      const card = button(id, name, place(cx(i), cy(i), Math.min(radius * 1.5, 170)), { hot, style: 'evidence lens',
        label: t('inspectLabel', { name }), sub: t('viewField') });
      const fee = chars(card, '', 'lens-fee');
      fee.dataset.gaPreview = '';
      delta(fee, 'time', -1, -1, t('moveUnit'));
      if (fields.filter((k) => legal.has('inspect-' + k)).length === 1) lastUse(card, t);
      continue;
    }
    if (!S.seen[i]) {
      const locked = label(name, place(cx(i), cy(i), Math.min(radius * 1.5, 170)), { style: 'evidence lens locked' });
      chars(locked, t('fieldLocked'), 'action-sub');
      continue;
    }
    const zone = S.record.zones[i];
    label(`${name} · ${t('zone' + zone)}`, place(cx(i), g.caption(i), g.col - (phone ? 8 : 20)),
      { style: `zone-caption zone-${zone}` + (S.rejected.includes(i) ? ' discarded' : '') });
    const tagId = 'link-' + i;
    const where = place(cx(i), g.tagY(i), Math.min(g.col - (phone ? 10 : 30), 210));
    if (legal.has(tagId)) {
      const tag = button(tagId, t('markReading'), where, { style: 'pin-control', label: t('markLabel', { name }) });
      const fee = chars(tag, '', 'tag-fee');
      fee.dataset.gaPreview = '';
      delta(fee, 'time', -Math.min(config.wrongCost, S.time), -1, t('movesUnit'));
      lastUse(tag, t);
    } else if (S.tagged === i) label(t('marked'), where, { style: 'pinned' });
    else if (S.rejected.includes(i)) label(t('setAside'), where, { style: 'pinned discarded' });
  }

  const heading = label(t(S.tagged === -1 ? 'callsLocked' : 'callsOpen'), place(w / 2, tray - (phone ? 30 : g.short ? 40 : 46)),
    { style: 'cost-row tray-heading', attrs: { id: 'verdict-fee' } });
  if (S.tagged !== -1) {
    heading.dataset.gaPreview = '';
    delta(heading, 'time', -Math.min(config.wrongCost, S.time), -1, t('movesUnit'));
    delta(heading, 'good', 0, 1, t('solvedUnit'));
  }
  for (const [j, cond] of S.record.options.entries()) {
    const id = 'accuse-' + j;
    const name = locale.callNames[cond];
    const where = phone ? place(w / 2, tray + j * (g.compact ? 50 : 54))
      : place(g.left + (g.width - g.spare) * (j + .5) / 3, tray, (g.width - g.spare) / 3 - 22);
    if (legal.has(id)) {
      const card = button(id, name, where, { style: 'suspect call', label: t('chargeLabel', { name }) });
      chars(card, marks[j], 'mark');
      card.setAttribute('aria-describedby', 'verdict-fee');
    } else {
      const card = label(name, where, { style: 'suspect call suspect-locked' + (S.blamed.includes(j) ? ' crossed' : '') });
      chars(card, marks[j], 'mark');
    }
  }
  if (legal.has('wait') && S.turn >= 2) button('wait', t('passTime'), place(phone ? w - 38 : g.spare ? g.left + g.width - 40 : w - 40, phone ? h - 26 : g.spare ? tray : footer),
    { object: false, style: 'idle' });
}

function reviewFocus(g) {
  const r = g.phone ? Math.min(g.w * .3, g.h * .14) : Math.min(g.h * .15, 150);
  return { x: g.w / 2, y: g.phone ? g.h * .36 : g.h * .43, r };
}

// ---------- Cell drawing ----------

function disc(c, x, y, r, opts = {}) {
  const { fill = STAIN.rbc, pallor = .42, pale = STAIN.pallor, sx = 1, sy = 1, rot = 0 } = opts;
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.scale(sx, sy);
  oval(c, 0, 0, r, r, fill);
  c.lineWidth = .9;
  c.strokeStyle = STAIN.rim + '88';
  c.stroke();
  if (pallor > 0) {
    const grad = c.createRadialGradient(0, 0, 0, 0, 0, r * pallor);
    grad.addColorStop(0, pale);
    grad.addColorStop(1, fill);
    c.beginPath();
    c.ellipse(0, 0, r * pallor, r * pallor, 0, 0, Math.PI * 2);
    c.fillStyle = grad;
    c.fill();
  }
  c.restore();
}

const CELL = {
  normal: (c, x, y, r, k) => disc(c, x, y, r, { rot: k * 6 }),
  spherocyte: (c, x, y, r) => disc(c, x, y, r * .74, { fill: STAIN.rbcDark, pallor: 0 }),
  target(c, x, y, r) {
    oval(c, x, y, r, r, STAIN.rbcDark);
    oval(c, x, y, r * .7, r * .7, '#f7e4da');
    oval(c, x, y, r * .34, r * .34, STAIN.rbcDark);
  },
  schistocyte(c, x, y, r, k) {
    c.save();
    c.translate(x, y);
    c.rotate(k * 6.28);
    const shapes = [
      [[-r, -.2 * r], [r * .9, -.5 * r], [r * .5, r * .5], [-r * .6, r * .55]], // helmet
      [[-r * .7, -r * .6], [r * .8, 0], [-r * .6, r * .6]], // triangle
      [[-r * .9, -r * .3], [r * .2, -r * .7], [r * .9, r * .1], [r * .1, -r * .05], [-r * .4, r * .5]], // irregular fragment
    ];
    poly(c, shapes[Math.floor(seeded(k * 97) * 3)], STAIN.rbcDark, STAIN.rim + 'aa', 1);
    c.restore();
  },
  sickle(c, x, y, r, k) {
    c.save();
    c.translate(x, y);
    c.rotate(k * 6.28);
    c.beginPath();
    c.moveTo(-r * 1.35, 0);
    c.quadraticCurveTo(0, -r * 1.15, r * 1.35, 0);
    c.quadraticCurveTo(0, -r * .35, -r * 1.35, 0);
    c.fillStyle = STAIN.rbcDark;
    c.fill();
    c.strokeStyle = STAIN.rim;
    c.lineWidth = 1;
    c.stroke();
    c.restore();
  },
  teardrop(c, x, y, r, k) {
    c.save();
    c.translate(x, y);
    c.rotate(k * 6.28);
    c.beginPath();
    c.moveTo(r * 1.6, 0);
    c.quadraticCurveTo(r * .5, -r * .45, 0, -r * .8);
    c.arc(-r * .1, 0, r * .8, -Math.PI / 2, Math.PI / 2, true);
    c.quadraticCurveTo(r * .5, r * .45, r * 1.6, 0);
    c.fillStyle = STAIN.rbc;
    c.fill();
    c.strokeStyle = STAIN.rim + '99';
    c.stroke();
    oval(c, -r * .15, 0, r * .3, r * .3, STAIN.pallor);
    c.restore();
  },
  microcytic(c, x, y, r, k) {
    if (seeded(k * 31) < .25) disc(c, x, y, r * .55, { sx: 2, sy: .7, rot: k * 6, pallor: .3 }); // pencil cell
    else disc(c, x, y, r * .72, { pallor: .7, pale: '#f8e8e0', fill: '#e0a090' });
  },
  stippling(c, x, y, r, k) {
    disc(c, x, y, r, { pallor: .3 });
    for (let d = 0; d < 16; d++) {
      const a = seeded(k * 13 + d) * 6.28, s = Math.sqrt(seeded(k * 17 + d)) * r * .8;
      oval(c, x + Math.cos(a) * s, y + Math.sin(a) * s, 1.1, 1.1, STAIN.granule);
    }
  },
  howellJolly(c, x, y, r, k) {
    disc(c, x, y, r);
    const a = seeded(k * 19) * 6.28;
    oval(c, x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5, r * .2, r * .2, STAIN.nucleus);
  },
  bite(c, x, y, r, k) {
    c.save();
    disc(c, x, y, r, { pallor: .35 });
    const a = seeded(k * 23) * 6.28;
    c.globalCompositeOperation = 'destination-out';
    oval(c, x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05, r * .55, r * .55, '#000');
    c.restore();
  },
  macro: (c, x, y, r, k) => disc(c, x, y, r * 1.22, { sx: 1.18, sy: .9, rot: k * 6, pallor: .2 }),
};

function neutrophil(c, x, y, r, lobes) {
  oval(c, x, y, r * 1.6, r * 1.6, STAIN.neutroCyto);
  for (let d = 0; d < 24; d++) {
    const a = seeded(x + d) * 6.28, s = seeded(y + d) * r * 1.4;
    oval(c, x + Math.cos(a) * s, y + Math.sin(a) * s, .8, .8, '#c49aae');
  }
  const pts = [];
  for (let l = 0; l < lobes; l++) {
    const a = Math.PI * (.15 + 1.7 * l / Math.max(1, lobes - 1)) + seeded(l + x) * .3;
    pts.push([x + Math.cos(a) * r * .75, y + Math.sin(a) * r * .55]);
  }
  line(c, pts, STAIN.nucleus, 1.6);
  for (const [px, py] of pts) oval(c, px, py, r * .36, r * .3, STAIN.nucleus);
}

function lymph(c, x, y, r, opts = {}) {
  const { big = false } = opts;
  if (big) {
    c.save();
    c.beginPath();
    for (let a = 0; a <= 32; a++) {
      const th = a / 32 * 6.28;
      const rr = r * (2.3 + .35 * Math.sin(th * 5 + x));
      a ? c.lineTo(x + Math.cos(th) * rr, y + Math.sin(th) * rr) : c.moveTo(x + Math.cos(th) * rr, y + Math.sin(th) * rr);
    }
    c.closePath();
    c.fillStyle = STAIN.lymphCyto;
    c.fill();
    c.strokeStyle = STAIN.lymphRim;
    c.lineWidth = 2;
    c.stroke();
    c.restore();
    oval(c, x - r * .3, y, r * 1.05, r * .95, STAIN.nucleusLight);
  } else {
    oval(c, x, y, r * 1.08, r * 1.08, STAIN.lymphCyto);
    oval(c, x - r * .08, y, r * .92, r * .92, STAIN.nucleus);
  }
}

function blast(c, x, y, r, auer) {
  oval(c, x, y, r * 1.75, r * 1.7, STAIN.blastCyto);
  oval(c, x - r * .1, y, r * 1.35, r * 1.3, STAIN.nucleusLight);
  for (let d = 0; d < 30; d++) {
    const a = seeded(x * 3 + d) * 6.28, s = seeded(y * 3 + d) * r * 1.2;
    oval(c, x - r * .1 + Math.cos(a) * s, y + Math.sin(a) * s, .9, .9, STAIN.nucleus + 'aa');
  }
  oval(c, x - r * .45, y - r * .3, r * .22, r * .2, '#b9a9dc');
  oval(c, x + r * .25, y + r * .35, r * .2, r * .18, '#b9a9dc');
  if (auer) line(c, [[x + r * .95, y - r * .9], [x + r * 1.3, y + r * .2]], STAIN.auer, 2.4);
}

function smudge(c, x, y, r) {
  c.save();
  c.globalAlpha = .75;
  for (let d = 0; d < 7; d++) {
    const a = seeded(x + d * 5) * 6.28;
    oval(c, x + Math.cos(a) * r * .5, y + Math.sin(a) * r * .5, r * (1 + seeded(y + d) * .6), r * .8, STAIN.smudge);
  }
  c.restore();
}

function platelets(c, x, y, R, n, salt) {
  for (let i = 0; i < n; i++) {
    const a = seeded(salt + i * 3) * 6.28, s = Math.sqrt(seeded(salt + i * 7)) * R * .9;
    oval(c, x + Math.cos(a) * s, y + Math.sin(a) * s, 1.8, 1.5, STAIN.platelet);
  }
}

// Spots on a jittered grid inside the field circle; spacing sets how crowded the zone looks.
function spots(R, spacing, salt) {
  const out = [];
  let k = 0;
  for (let gy = -R; gy <= R; gy += spacing * .87) {
    const row = Math.round(gy / spacing);
    for (let gx = -R + (row % 2 ? spacing / 2 : 0); gx <= R; gx += spacing) {
      k++;
      const jx = (seeded(salt + k) - .5) * spacing * .22, jy = (seeded(salt + k * 2) - .5) * spacing * .22;
      const px = gx + jx, py = gy + jy;
      if (Math.hypot(px, py) < R - spacing * .25) out.push([px, py, k]);
    }
  }
  return out;
}

const RBC_SIGNS = { 0: 'schistocyte', 1: 'spherocyte', 2: 'target', 3: 'sickle', 4: 'teardrop', 5: 'microcytic',
  6: 'stippling', 7: 'howellJolly', 8: 'bite' };

function readingZone(c, R, cond, salt) {
  const r = R * .085;
  const spacing = r * 2.12;
  const list = spots(R, spacing, salt);
  const keep = (px, py) => !(Math.hypot(px, py) < R * .34 && cond >= 10);
  if (cond === 9) {
    // True rouleaux: short coin stacks lying in the thin area.
    let k = 0;
    for (const [px, py] of spots(R, r * 3.6, salt)) {
      k++;
      if (seeded(salt + k * 5) < .3) { disc(c, px, py, r); continue; }
      const a = seeded(salt + k * 11) * 3.14, n = 3 + Math.floor(seeded(salt + k) * 3);
      for (let s = 0; s < n; s++) disc(c, px + Math.cos(a) * (s - n / 2) * r * .75, py + Math.sin(a) * (s - n / 2) * r * .75, r, { pallor: .25 });
    }
  } else {
    for (const [px, py, k] of list) {
      if (!keep(px, py)) continue;
      const sign = RBC_SIGNS[cond];
      const share = cond === 7 || cond === 8 ? .22 : cond === 5 ? .95 : cond === 0 ? .24 : .38;
      if (sign && seeded(salt + k * 3) < share) CELL[sign](c, px, py, r, seeded(salt + k));
      else if (cond === 11 && seeded(salt + k * 3) < .4) CELL.macro(c, px, py, r, seeded(salt + k));
      else if (cond === 13 && seeded(salt + k * 3) < .12) smudge(c, px, py, r * .9);
      else CELL.normal(c, px, py, r, seeded(salt + k));
    }
  }
  if (cond === 10) {
    blast(c, -R * .15, -R * .05, r * 1.15, true);
    blast(c, R * .2, R * .17, r * 1.05, seeded(salt) < .6);
  } else if (cond === 11) neutrophil(c, 0, 0, r * 1.05, 6);
  else if (cond === 12) lymph(c, 0, 0, r * 1.05, { big: true });
  else if (cond === 13) {
    lymph(c, -R * .12, -R * .08, r);
    lymph(c, R * .16, R * .12, r * .95);
    smudge(c, R * .02, R * .25, r * 1.1);
  }
  platelets(c, 0, 0, R, cond === 4 ? 4 : 9, salt + 300);
}

function thickArea(c, R, salt) {
  const r = R * .085;
  let k = 0;
  for (const [px, py] of spots(R, r * 1.35, salt)) {
    k++;
    const a = seeded(salt + k * 11) * 3.14;
    for (let s = 0; s < 3; s++) {
      disc(c, px + Math.cos(a) * s * r * .5, py + Math.sin(a) * s * r * .5, r, { fill: s % 2 ? STAIN.rbcDark : STAIN.rbc, pallor: .18 });
    }
  }
  c.fillStyle = STAIN.thick;
  c.fillRect(-R, -R, R * 2, R * 2);
}

function featheredEdge(c, R, salt) {
  const r = R * .085;
  for (const [px, py, k] of spots(R, r * 2.5, salt)) {
    if (seeded(salt + k * 7) < .25) continue;
    disc(c, px, py, r * .78, { fill: STAIN.rbcDark, pallor: 0 });
  }
  smudge(c, R * .3, -R * .3, r * 1.2);
  platelets(c, 0, 0, R, 6, salt + 400);
}

const fieldCache = new Map();
function fieldImage(record, i, R, dpr, zone) {
  const key = `${record.cond}/${record.layout}/${i}/${zone}/${Math.round(R)}/${dpr}`;
  let img = fieldCache.get(key);
  if (img) return img;
  if (fieldCache.size > 60) fieldCache.clear();
  img = document.createElement('canvas');
  img.width = img.height = Math.ceil(R * 2 * dpr);
  const c = img.getContext('2d');
  c.scale(dpr, dpr);
  c.translate(R, R);
  c.beginPath();
  c.arc(0, 0, R, 0, Math.PI * 2);
  c.clip();
  c.fillStyle = STAIN.plasma;
  c.fillRect(-R, -R, R * 2, R * 2);
  const salt = record.layout * 7 + i * 131;
  if (zone === 0) readingZone(c, R, record.cond, salt);
  else if (zone === 1) thickArea(c, R, salt);
  else featheredEdge(c, R, salt);
  const vignette = c.createRadialGradient(0, 0, R * .72, 0, 0, R);
  vignette.addColorStop(0, STAIN.clear);
  vignette.addColorStop(1, STAIN.shade);
  c.fillStyle = vignette;
  c.fillRect(-R, -R, R * 2, R * 2);
  fieldCache.set(key, img);
  return img;
}

function lens(c, x, y, R, p) {
  oval(c, x + 4, y + 6, R + 7, R + 7, p.ink);
  oval(c, x, y, R + 7, R + 7, p.ink);
  oval(c, x, y, R + 3, R + 3, p.mid);
}

let clockNow = 0;
function drawField(c, g, p, S, i, x, y, R, dpr, open = 1) {
  lens(c, x, y, R, p);
  const img = fieldImage(S.record, i, R, dpr, S.record.zones[i]);
  if (open >= 1) {
    // Live stage: the field drifts slightly as the fine focus breathes.
    const dx = Math.sin(clockNow * .9 + i) * R * .05, dy = Math.cos(clockNow * .7 + i * 2) * R * .04;
    c.save();
    c.beginPath();
    c.arc(x, y, R, 0, Math.PI * 2);
    c.clip();
    c.fillStyle = STAIN.plasma;
    c.fillRect(x - R, y - R, R * 2, R * 2);
    c.drawImage(img, x - R * 1.08 + dx, y - R * 1.08 + dy, R * 2.16, R * 2.16);
    c.restore();
  } else {
    c.save();
    c.beginPath();
    c.arc(x, y, Math.max(1, R * open), 0, Math.PI * 2);
    c.clip();
    c.drawImage(img, x - R, y - R, R * 2, R * 2);
    c.restore();
  }
  if (S.tagged === i) {
    c.beginPath();
    c.arc(x, y, R + 5, 0, Math.PI * 2);
    c.strokeStyle = p.success;
    c.lineWidth = 6;
    c.stroke();
  } else if (S.rejected.includes(i)) {
    line(c, [[x - R * .6, y - R * .6], [x + R * .6, y + R * .6]], p.danger + 'cc', 6);
    line(c, [[x + R * .6, y - R * .6], [x - R * .6, y + R * .6]], p.danger + 'cc', 6);
  }
}

// ---------- Static backdrop: bench, microscope and the glass slide ----------
const cache = document.createElement('canvas');
let cachedKey;

function microscope(c, x, base, s, p) {
  rect(c, x - s * .55, base - s * .12, s * 1.1, s * .12, p.ink, 4);
  poly(c, [[x + s * .1, base - s * .12], [x + s * .35, base - s * .12], [x + s * .35, base - s * .9], [x + s * .18, base - s * 1.05],
    [x + s * .05, base - s * .95], [x + s * .2, base - s * .82], [x + s * .2, base - s * .3]], p.ink);
  rect(c, x - s * .4, base - s * .42, s * .62, s * .06, p.ink, 2);
  poly(c, [[x - s * .18, base - s * .5], [x - s * .05, base - s * .5], [x + s * .1, base - s * 1.15], [x - s * .02, base - s * 1.2]], p.ink);
  rect(c, x - s * .05, base - s * 1.34, s * .14, s * .2, p.ink, 3);
  rect(c, x - s * .32, base - s * .41, s * .4, s * .025, '#cfe3ef');
  oval(c, x - s * .12, base - s * .405, s * .07, s * .012, STAIN.rbcDark);
}

function slide(c, x, y, w, hh, p) {
  rect(c, x + 3, y + 4, w, hh, p.ink + '55', 3);
  rect(c, x, y, w, hh, '#e8f0f2', 3);
  rect(c, x, y, w * .22, hh, p.ground, 3);
  const sx = x + w * .26, sw = w * .66;
  c.save();
  c.beginPath();
  c.moveTo(sx, y + hh * .2);
  c.lineTo(sx + sw * .85, y + hh * .15);
  c.quadraticCurveTo(sx + sw * 1.02, y + hh * .5, sx + sw * .85, y + hh * .85);
  c.lineTo(sx, y + hh * .8);
  c.closePath();
  const grad = c.createLinearGradient(sx, 0, sx + sw, 0);
  grad.addColorStop(0, STAIN.film[0]);
  grad.addColorStop(.55, STAIN.film[1]);
  grad.addColorStop(1, STAIN.film[2]);
  c.fillStyle = grad;
  c.fill();
  c.restore();
}

function paintBase(c, g, p) {
  const { w, h, phone } = g;
  rect(c, 0, 0, w, h, p.surface);
  for (let i = 0; i < 60; i++) {
    oval(c, seeded(i) * w, seeded(i + 99) * h, 30 + seeded(i + 7) * 90, 4 + seeded(i + 3) * 10, p.ground + '22');
  }
  if (!phone) {
    const base = h * .27;
    microscope(c, w * .855, base, h * .13, p);
    slide(c, w * .36, h * .245, w * .44, h * .035, p);
    line(c, [[0, base + 4], [w, base + 4]], p.ink, 2);
  } else {
    line(c, [[0, h * .21], [w, h * .21]], p.ink + '66', 1);
  }
}

function pulse(c, x, y, R, p, effect, age) {
  if (!effect || age < 0 || age > 800) return;
  const u = age / 800;
  c.save();
  c.globalAlpha = 1 - u;
  c.beginPath();
  c.arc(x, y, R + 8 + 26 * u, 0, Math.PI * 2);
  c.strokeStyle = effect.good ? p.success : p.danger;
  c.lineWidth = 5;
  c.stroke();
  c.restore();
}

let stageFrame = [];
let phoneBand = 0;
let techFrame;
const world = document.querySelector('#stage > canvas');

// The night-shift technologist stands at the bench and reacts to each move.
function tech(c, g, p, time, effect, age, revision) {
  techFrame = null;
  // Compact phones have no free band above the fields, so the tech stands between the lower pair.
  const x = g.compact ? g.w / 2 : g.phone ? g.w * .89 : g.w * .31;
  const h = g.compact ? Math.min(g.radius * 1.2, 44) : g.phone ? Math.min(g.h * .06, 48) : Math.min(g.h * .12, 96);
  const feet = g.compact ? g.cy(2) + g.radius * .45
    : g.phone ? Math.min((phoneBand || g.h * .17) + h * .55, g.cy(0) - g.radius - 6) : g.h * .27;
  const k = h / 100;
  const responding = effect && age >= 0 && age < 760;
  const state = !responding ? 'idle' : !effect.good ? 'fail' : effect.id.startsWith('accuse-') ? 'celebrate'
    : effect.id === 'next' ? 'react' : 'work';
  const lift = responding ? Math.sin(Math.PI * Math.min((age + 100) / 860, 1)) : 0;
  const breathe = Math.sin(time * 2.2) * 2.2;
  const lean = state === 'work' ? 8 * lift : state === 'fail' ? -5 * lift : 0;
  const handX = 26 + (state === 'work' ? 14 * lift : state === 'react' ? 18 * lift : 0);
  const handY = -52 + (state === 'fail' ? 16 : state === 'celebrate' ? -58 : state === 'work' ? -8 : -26) * lift + breathe;
  c.save();
  c.translate(x, feet);
  c.scale(k, k);
  oval(c, 0, -1, 22, 3, p.ink);
  line(c, [[-8, -36], [-10, -18], [-12, -3]], p.ink, 9);
  line(c, [[8, -36], [10, -18], [12, -3]], p.ink, 9);
  c.translate(lean, breathe * .5);
  rect(c, -20, -80, 40, 50, p.ink, 8);
  rect(c, -16, -76, 32, 44, p.surface, 6);
  line(c, [[0, -76], [0, -34]], p.ink + '66', 1.5);
  rect(c, 6, -66, 7, 9, p.accent, 1);
  line(c, [[12, -68], [22, -56], [handX, handY]], p.ink, 8);
  oval(c, handX, handY, 5, 5, p.surface);
  if (state === 'fail') {
    line(c, [[26, -104], [36, -96]], p.danger, 3);
    line(c, [[26, -96], [36, -104]], p.danger, 3);
  } else if (state === 'celebrate') line(c, [[26, -100], [31, -95], [40, -106]], p.success, 3);
  oval(c, 1, -90, 14, 13, p.ink);
  oval(c, 3, -89, 12, 10, p.surface);
  line(c, [[-13, -96], [-6, -103], [10, -103], [16, -95]], p.ink, 6);
  rect(c, 4, -92, 11, 5, p.ink + 'cc', 2);
  c.restore();
  const top = feet - 108 * k + Math.min(0, handY) * 0;
  techFrame = {
    subject: { id: 'tech', kind: 'actor', layer: world, root: { x: 0, y: 0 }, height: 1,
      bounds: { x: x - 24 * k, y: top, width: (handX + 40) * k, height: 108 * k },
      face: { x: x - 12 * k, y: feet - 103 * k, width: 27 * k, height: 26 * k },
      contact: { point: { x: x - 12 * k, y: feet }, surface: { x: x - 12 * k, y: feet } } },
    pose: { id: 'tech', role: 'npc', x, y: feet - h, height: h, revision, state, action: responding ? effect.id : null },
  };
}

function lamp(c, g, p, time) {
  if (g.phone) return;
  const x = g.w * .855 - g.h * .13 * .12, y = g.h * .27 - g.h * .13 * .405;
  const glow = .35 + .25 * Math.sin(time * 3.1);
  c.save();
  c.globalAlpha = glow;
  oval(c, x, y - 6, 26, 10, p.surface);
  c.restore();
}

function resultSheet(c, g, p, won) {
  const width = Math.min(476, g.w - 28), height = 70;
  const x = (g.w - width) / 2, y = g.h * (g.phone ? .19 : .2);
  rect(c, x + 4, y + 6, width, height, p.ink);
  rect(c, x, y, width, height, p.surface);
  if (won) {
    rect(c, x + 12, y + 12, width - 24, height - 24, p.success);
    line(c, [[g.w / 2 - 22, y + 35], [g.w / 2 - 6, y + 50], [g.w / 2 + 24, y + 20]], p.surface, 7);
  } else {
    const seg = (width - 24) / 8;
    for (let i = 0; i < 8; i++) rect(c, x + 12 + i * seg, y + 12, seg - 6, height - 24, p.danger);
    line(c, [[g.w / 2 - 18, y + 20], [g.w / 2 + 18, y + 50]], p.surface, 7);
    line(c, [[g.w / 2 + 18, y + 20], [g.w / 2 - 18, y + 50]], p.surface, 7);
  }
}
window.__GA_ART_STAGE__ = () => {
  const subjects = [...(techFrame ? [techFrame.subject] : []), ...stageFrame];
  return { scene: 'smear-bench', subjects };
};
window.__GA_LIFE__ = () => ({ actors: techFrame ? [techFrame.pose] : [] });

export function paint(c, { S, layout, p, motion, effect, age, status, time }) {
  const g = geometry(layout);
  const key = g.w + '/' + g.h + '/' + p.pack;
  if (key !== cachedKey) {
    cachedKey = key;
    cache.width = g.w;
    cache.height = g.h;
    paintBase(cache.getContext('2d'), g, p);
  }
  c.drawImage(cache, 0, 0);
  stageFrame = [];
  clockNow = time;
  lamp(c, g, p, time);
  tech(c, g, p, time, effect, age, S.turn);
  if (status !== 'playing') {
    for (let i = 0; i < 14; i++) {
      const u = (time * .05 + seeded(i + 500)) % 1;
      disc(c, g.w * seeded(i + 600), g.h * (1.05 - u * 1.1), g.phone ? 9 : 13, { rot: time + i });
    }
    resultSheet(c, g, p, status === 'won');
    return;
  }
  if (document.documentElement.dataset.gaState === 'ready') return;
  if (!S.review) rect(c, g.left - 6, g.tray - (g.phone ? 52 : 70), g.width + 12, g.phone ? g.h - g.tray + 40 : 116, p.mid + '55', 6);
  const dpr = layout.dpr || 1;
  const moving = motion && effect && age >= 0;
  if (S.review) {
    const f = reviewFocus(g);
    const i = S.record.zones.indexOf(0);
    drawField(c, g, p, { ...S, tagged: i, rejected: [] }, i, f.x, f.y, f.r, dpr);
    if (moving && effect.id.startsWith('accuse-')) pulse(c, f.x, f.y, f.r, p, effect, age);
    stageFrame.push({ id: 'reading-field', kind: 'target', layer: world, bounds: { x: f.x - f.r, y: f.y - f.r, width: f.r * 2, height: f.r * 2 } });
    return;
  }
  for (const i of fields) {
    if (!S.seen[i]) {
      lens(c, g.cx(i), g.cy(i), g.radius, p);
      oval(c, g.cx(i), g.cy(i), g.radius, g.radius, p.surface);
      line(c, [[g.cx(i) - g.radius * .9, g.cy(i)], [g.cx(i) + g.radius * .9, g.cy(i)]], p.ink + '22', 1);
      line(c, [[g.cx(i), g.cy(i) - g.radius * .9], [g.cx(i), g.cy(i) + g.radius * .9]], p.ink + '22', 1);
      // The lamp's light sweeps slowly over the empty stage.
      c.save();
      c.beginPath();
      c.arc(g.cx(i), g.cy(i), g.radius, 0, Math.PI * 2);
      c.clip();
      const sweep = g.cx(i) + Math.sin(time * 1.3 + i) * g.radius;
      const glow = c.createRadialGradient(sweep, g.cy(i), 0, sweep, g.cy(i), g.radius * .9);
      glow.addColorStop(0, p.ground + 'aa');
      glow.addColorStop(1, p.ground + '00');
      c.fillStyle = glow;
      c.fillRect(g.cx(i) - g.radius, g.cy(i) - g.radius, g.radius * 2, g.radius * 2);
      c.restore();
      continue;
    }
    const opening = moving && effect.id === 'inspect-' + i ? Math.min(1, age / 420) : 1;
    drawField(c, g, p, S, i, g.cx(i), g.cy(i), g.radius, dpr, opening);
    stageFrame.push({ id: 'field-' + i, kind: 'target', layer: world, bounds: { x: g.cx(i) - g.radius, y: g.cy(i) - g.radius, width: g.radius * 2, height: g.radius * 2 } });
    if (moving && effect.id === 'link-' + i) pulse(c, g.cx(i), g.cy(i), g.radius, p, effect, age);
  }
}
