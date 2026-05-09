// ── データ定義 ────────────────────────────────────────────────

const SC = {
  major:    [0,2,4,5,7,9,11,12],
  minor:    [0,2,3,5,7,8,10,12],
  penta:    [0,3,5,7,10,12],
  harmonic: [0,2,3,5,7,8,11,12],
  ryukyu:   [0,4,5,7,11,12],
  chrom:    Array.from({length:13}, (_, i) => i),
};

const CO = {
  none:    [0],
  triad:   [0, 4, 7],
  seventh: [0, 4, 7, 11],
  octave:  [0, 12],
};

const TRACK_COLORS = ['#378ADD', '#1D9E75', '#D85A30', '#7F77DD'];

const PRESETS = [
  { cat: '三角関数', items: [
    { n: 'サイン波（基本）',       f: ['sin(2*PI*t)'],                              tags: ['sin','周期'],      bpm: 100, sc: 'major',    chord: 'none',  rev: 15 },
    { n: 'サイン＋余弦（位相差）', f: ['sin(2*PI*t)', 'cos(2*PI*t)'],              tags: ['sin','cos','位相'], bpm: 110, sc: 'major',    chord: 'none',  rev: 20 },
    { n: '周波数変調（FM）',       f: ['sin(2*PI*t*(1+A*3))'],                      tags: ['FM','変調'],       bpm: 120, sc: 'penta',    chord: 'none',  rev: 20 },
    { n: 'リサジュー（3:2）',      f: ['sin(2*PI*t*3)*cos(2*PI*x*2)'],             tags: ['リサジュー'],      bpm: 100, sc: 'chrom',    chord: 'none',  rev: 30 },
  ]},
  { cat: 'べき乗・多項式', items: [
    { n: '二次関数（放物線）',     f: ['x^2-0.5'],                                 tags: ['x²','放物線'],     bpm: 90,  sc: 'major',    chord: 'none',  rev: 10 },
    { n: '三次関数',              f: ['x^3-x'],                                    tags: ['x³','S字'],        bpm: 90,  sc: 'minor',    chord: 'none',  rev: 15 },
    { n: '絶対値（V字）',         f: ['abs(t-0.5)*2-0.5'],                         tags: ['abs','折れ線'],    bpm: 100, sc: 'major',    chord: 'none',  rev: 10 },
    { n: '符号関数（階段）',       f: ['sign(sin(2*PI*t*A))'],                      tags: ['sign','量子化'],   bpm: 130, sc: 'major',    chord: 'none',  rev: 5  },
  ]},
  { cat: '指数・対数', items: [
    { n: '指数減衰',              f: ['exp(-3*x)*sin(2*PI*t*A)'],                  tags: ['exp','減衰'],      bpm: 90,  sc: 'minor',    chord: 'none',  rev: 35 },
    { n: '常用対数（log₁₀）',    f: ['log(x+0.01,10)/2'],                         tags: ['log₁₀'],          bpm: 100, sc: 'penta',    chord: 'none',  rev: 20 },
    { n: 'ln vs 線形',           f: ['log(x+0.01)/3', 'x-0.5'],                  tags: ['ln','比較'],       bpm: 100, sc: 'major',    chord: 'none',  rev: 15 },
    { n: '二進対数（log₂）',     f: ['log(x+0.01,2)/5'],                          tags: ['log₂','オクターブ'], bpm: 100, sc: 'chrom',   chord: 'none',  rev: 20 },
  ]},
  { cat: '倍音・フーリエ', items: [
    { n: '倍音列（1・2・3倍）',   f: ['sin(2*PI*t)+0.5*sin(4*PI*t)+0.25*sin(6*PI*t)'], tags: ['倍音','フーリエ'], bpm: 100, sc: 'major', chord: 'none', rev: 25 },
    { n: '鋸歯波',               f: ['x-floor(x+0.5)'],                           tags: ['鋸歯波','倍音'],   bpm: 120, sc: 'minor',    chord: 'none',  rev: 10 },
    { n: '振幅変調（AM）',        f: ['(1+0.8*cos(2*PI*t*A))*sin(2*PI*t*4)'],     tags: ['AM','変調'],       bpm: 120, sc: 'penta',    chord: 'none',  rev: 20 },
    { n: 'うなり（Beat）',        f: ['sin(2*PI*t*4)', 'sin(2*PI*t*(4+A*0.5))'], tags: ['うなり','干渉'],   bpm: 140, sc: 'chrom',    chord: 'none',  rev: 15 },
  ]},
  { cat: '複数声部', items: [
    { n: 'カノン風（時間差）',    f: ['sin(2*PI*t*(1+x))', 'sin(2*PI*(t+0.25)*(1+x))'], tags: ['カノン','2声部'], bpm: 100, sc: 'major', chord: 'none',  rev: 30 },
    { n: '対位法（上昇×下降）',  f: ['x-0.5', '0.5-x'],                          tags: ['対位法','反行'],   bpm: 100, sc: 'major',    chord: 'triad', rev: 20 },
    { n: 'フーリエ合成 3声部',   f: ['sin(2*PI*t)', 'sin(4*PI*t)*0.5', 'sin(6*PI*t)*0.25'], tags: ['フーリエ','3声部'], bpm: 90, sc: 'major', chord: 'none', rev: 20 },
    { n: 'ポリリズム（3:2）',    f: ['sin(2*PI*t*3)', 'sin(2*PI*t*2)'],          tags: ['リズム','多声部'], bpm: 120, sc: 'penta',    chord: 'none',  rev: 15 },
  ]},
];

// ── 状態 ────────────────────────────────────────────────────

let tracks = [{ f: 'sin(2*PI*t*(1+A*3))', label: 'トラック 1', muted: false }];
let params  = { A: 1, B: 1, C: 1, D: 1 };
let allNotes = [], actx = null, revNode = null;
let isPlaying = false, playTimer = null, curStep = -1, activeIdx = 0;

// ── オーディオ ───────────────────────────────────────────────

function getACtx() {
  if (!actx) {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    buildReverb();
  }
  return actx;
}

function buildReverb() {
  revNode = actx.createConvolver();
  const len = actx.sampleRate * 2;
  const buf = actx.createBuffer(2, len, actx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5);
  }
  revNode.buffer = buf;
  revNode.connect(actx.destination);
}

function evalF(expr, t, x) {
  try {
    return math.evaluate(expr, {
      t, x,
      A: params.A, B: params.B, C: params.C, D: params.D,
      PI: Math.PI, E: Math.E,
      sin: Math.sin, cos: Math.cos, tan: Math.tan,
      exp: Math.exp, log: Math.log, pow: Math.pow, sqrt: Math.sqrt,
      abs: Math.abs, floor: Math.floor, ceil: Math.ceil, round: Math.round,
      min: Math.min, max: Math.max, sign: Math.sign,
      sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
    });
  } catch (e) { return NaN; }
}

function synthNote(freq, t, dur) {
  const ctx = getACtx();
  const atk = +document.getElementById('sl-atk').value / 1000;
  const rel = +document.getElementById('sl-rel').value / 1000;
  const rev = +document.getElementById('sl-rev').value / 100;
  const offs = CO[document.getElementById('sel-chord').value] || [0];

  offs.forEach(semi => {
    const f = freq * Math.pow(2, semi / 12);
    const master = ctx.createGain();
    const pk = 0.18 / offs.length;
    master.gain.setValueAtTime(0, t);
    master.gain.linearRampToValueAtTime(pk, t + atk);
    master.gain.exponentialRampToValueAtTime(0.001, t + Math.min(dur * .95, rel));

    const dg = ctx.createGain(), wg = ctx.createGain();
    dg.gain.value = Math.max(0, 1 - rev);
    wg.gain.value = rev;
    master.connect(dg); dg.connect(ctx.destination);
    if (rev > 0) { master.connect(wg); wg.connect(revNode); }

    [1, 2, 3, 4, 5].forEach((h, hi) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f * h * (1 + h * .00008);
      const a  = [1, .5, .25, .12, .06][hi];
      const dc = Math.min(dur * .9, rel * [1, .6, .4, .25, .15][hi]);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(a, t + atk);
      g.gain.exponentialRampToValueAtTime(.0001, t + Math.max(dc, atk + .01));
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + dc + .1);
    });
  });
}

// ── 再生制御 ─────────────────────────────────────────────────

function playStep(step) {
  if (!isPlaying) return;
  const n = +document.getElementById('sl-n').value;
  if (step >= n) {
    isPlaying = false; curStep = -1;
    document.getElementById('play-btn').textContent = '▶ 再生';
    drawWave(); drawRoll(); return;
  }
  curStep = step;
  const dur = 60 / (+document.getElementById('sl-bpm').value);
  const t = actx.currentTime;
  allNotes.forEach((_, ti) => {
    if (tracks[ti].muted) return;
    const note = allNotes[ti][step];
    if (note && note.freq > 0) synthNote(note.freq, t, dur);
  });
  drawWave(); drawRoll();
  playTimer = setTimeout(() => playStep(step + 1), dur * 1000);
}

function togglePlay() {
  const btn = document.getElementById('play-btn');
  if (isPlaying) {
    isPlaying = false; clearTimeout(playTimer); curStep = -1;
    btn.textContent = '▶ 再生'; drawWave(); drawRoll(); return;
  }
  recompute();
  getACtx();
  if (actx.state === 'suspended') actx.resume();
  isPlaying = true;
  btn.textContent = '■ 停止';
  playStep(0);
}

// ── 計算 ─────────────────────────────────────────────────────

function recompute() {
  const n     = +document.getElementById('sl-n').value;
  const root  = +document.getElementById('sl-root').value;
  const oct   = +document.getElementById('sl-oct').value;
  const scale = SC[document.getElementById('sel-sc').value];

  document.getElementById('st-notes').textContent  = n;
  document.getElementById('st-tracks').textContent = tracks.length;

  allNotes = tracks.map((tr, ti) => {
    const notes = []; let err = false;
    for (let i = 0; i < n; i++) {
      const x = i / (n - 1 || 1);
      const raw = evalF(tr.f, x, x);
      if (isNaN(raw) || !isFinite(raw)) { err = true; break; }
      const cl = Math.max(0, Math.min(1, (raw + 1) / 2));
      const si  = Math.round(cl * (scale.length - 1));
      const freq = root * Math.pow(2, (scale[Math.min(si, scale.length - 1)] + Math.floor(cl * (oct - 1)) * 12) / 12);
      notes.push({ freq, raw, cl, x });
    }
    const e = document.getElementById('err-' + ti);
    if (e) e.textContent = err ? '数式エラー：変数は t, x, A, B, C, D のみ使えます' : '';
    return notes;
  });

  drawWave(); drawRoll();
}

// ── 描画 ─────────────────────────────────────────────────────

function drawWave() {
  const cv = document.getElementById('wave-cv');
  const W = cv.clientWidth || 600; cv.width = W; cv.height = 72;
  const c = cv.getContext('2d');
  const dk = matchMedia('(prefers-color-scheme:dark)').matches;

  c.fillStyle = dk ? '#1e1e1c' : '#f5f4f0';
  c.fillRect(0, 0, W, 72);
  c.strokeStyle = dk ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.07)';
  c.lineWidth = .5;
  c.beginPath(); c.moveTo(0, 36); c.lineTo(W, 36); c.stroke();

  tracks.forEach((tr, ti) => {
    if (tr.muted) return;
    c.strokeStyle = TRACK_COLORS[ti % TRACK_COLORS.length] + 'bb';
    c.lineWidth = 1.5; c.beginPath();
    for (let i = 0; i <= W; i++) {
      const t = i / W;
      const v = evalF(tr.f, t, t);
      const y = isNaN(v) || !isFinite(v) ? 36 : 36 - Math.max(-1, Math.min(1, v)) * 30;
      i === 0 ? c.moveTo(i, y) : c.lineTo(i, y);
    }
    c.stroke();
  });

  const n = +document.getElementById('sl-n').value;
  if (curStep >= 0) {
    const px = (curStep / (n - 1 || 1)) * W;
    c.strokeStyle = '#E24B4A'; c.lineWidth = 1.5;
    c.setLineDash([3, 3]);
    c.beginPath(); c.moveTo(px, 0); c.lineTo(px, 72); c.stroke();
    c.setLineDash([]);
  }
}

function drawRoll() {
  const cv = document.getElementById('roll-cv');
  const W = cv.clientWidth || 600; cv.width = W; cv.height = 110;
  const c = cv.getContext('2d');
  const dk = matchMedia('(prefers-color-scheme:dark)').matches;

  c.fillStyle = dk ? '#1e1e1c' : '#f5f4f0';
  c.fillRect(0, 0, W, 110);

  const n   = +document.getElementById('sl-n').value;
  const act = allNotes.filter((_, ti) => !tracks[ti].muted);
  if (!act.length) return;

  const allF = act.flat().map(n => n.freq).filter(f => f > 0);
  if (!allF.length) return;

  const lMin = Math.log2(Math.min(...allF) + 1);
  const lMax = Math.log2(Math.max(...allF) + 1);
  const bw   = Math.max(2, W / n - 1.5);

  allNotes.forEach((notes, ti) => {
    if (tracks[ti].muted) return;
    const col = TRACK_COLORS[ti % TRACK_COLORS.length];
    notes.forEach((note, i) => {
      const isCur = i === curStep;
      const t2    = lMax > lMin ? (Math.log2(note.freq + 1) - lMin) / (lMax - lMin) : 0.5;
      const h2    = Math.max(5, t2 * 100);
      const x     = i * (W / n) + .5;
      c.fillStyle = isCur ? '#E24B4A' : col + (tracks.length > 1 ? '88' : 'cc');
      c.beginPath(); c.roundRect(x, 105 - h2, bw, h2, 2); c.fill();
    });
  });

  if (curStep >= 0) {
    const px = (curStep / (n - 1 || 1)) * W;
    c.strokeStyle = '#E24B4A55'; c.lineWidth = 1.5;
    c.setLineDash([3, 3]);
    c.beginPath(); c.moveTo(px, 0); c.lineTo(px, 110); c.stroke();
    c.setLineDash([]);
  }

  document.getElementById('roll-info').textContent =
    n + '音 × ' + tracks.filter(t => !t.muted).length + '声部';
}

// ── 数学表記変換 ─────────────────────────────────────────────

function sub(s) {
  return s
    .replace(/\bPI\b/g, 'π')
    .replace(/\bE\b(?![xX])/g, 'e')
    .replace(/([a-zA-Z0-9_.]+)\^([a-zA-Z0-9_.]+)/g, (m, b, e) => b + '<sup>' + e + '</sup>')
    .replace(/\*(?!\*)/g, '·');
}

function toMath(s) {
  if (!s.trim()) return '';
  try {
    s = s.replace(/pow\(([^,]+),([^)]+)\)/g, (m, b, e) => sub(b) + '<sup>' + sub(e) + '</sup>');
    s = s.replace(/\(([^)]+)\)\/\(([^)]+)\)/g, (m, n, d) =>
      '<span class="frac"><span class="num">' + sub(n) + '</span><span class="den">' + sub(d) + '</span></span>');
    s = s.replace(/\b(\d+)\/(\d+)\b/g, (m, n, d) =>
      '<span class="frac"><span class="num">' + n + '</span><span class="den">' + d + '</span></span>');
    s = s.replace(/([a-zA-Z0-9_.]+)\^([a-zA-Z0-9_.]+)/g, (m, b, e) => b + '<sup>' + e + '</sup>');
    s = s.replace(/\bPI\b/g, 'π').replace(/\bE\b(?![xX])/g, 'e');
    s = s.replace(/sqrt\(([^)]+)\)/g, (m, i) =>
      '√<span style="border-top:1px solid currentColor;padding:0 1px;">' + sub(i) + '</span>');
    s = s.replace(/\blog\(([^,)]+),\s*(\d+)\)/g, (m, a, b) =>
      '<span class="fn">log</span><sub>' + b + '</sub>(' + sub(a) + ')');
    s = s.replace(/\blog\(([^)]+)\)/g,  (m, a) => '<span class="fn">ln</span>(' + sub(a) + ')');
    s = s.replace(/\bexp\(([^)]+)\)/g,  (m, i) => 'e<sup>' + sub(i) + '</sup>');
    ['sin','cos','tan','sinh','cosh','tanh','asin','acos','atan'].forEach(fn => {
      s = s.replace(new RegExp('\\b' + fn + '\\b', 'g'), '<span class="fn">' + fn + '</span>');
    });
    s = s.replace(/\babs\(([^)]+)\)/g,   (m, i) => '|' + sub(i) + '|');
    s = s.replace(/\bfloor\(([^)]+)\)/g, (m, i) => '⌊' + sub(i) + '⌋');
    s = s.replace(/\bsign\(([^)]+)\)/g,  (m, i) => 'sgn(' + sub(i) + ')');
    s = s.replace(/\*(?!\*)/g, '·');
    return s;
  } catch (e) { return s; }
}

function updateMathPreview(ti) {
  const el  = document.getElementById('mp-' + ti);
  const inp = document.getElementById('fi-' + ti);
  if (!el || !inp) return;
  const v = inp.value.trim();
  el.innerHTML = v
    ? toMath(v)
    : '<span style="color:#888780;font-size:12px;">数学表記プレビュー</span>';
}

// ── ガイド ───────────────────────────────────────────────────

function toggleGuide() {
  const b    = document.getElementById('gbody');
  const open = b.style.display === 'none';
  b.style.display = open ? 'block' : 'none';
  document.getElementById('gbtn').querySelector('span').textContent =
    open ? '入力ガイドを隠す' : '入力ガイドを表示';
  document.getElementById('gchev').className =
    open ? 'ti ti-chevron-up' : 'ti ti-chevron-down';
}

function insertSnippet(s) {
  const inp = document.getElementById('fi-' + activeIdx);
  if (!inp) return;
  inp.value = s;
  tracks[activeIdx].f = s;
  updateMathPreview(activeIdx);
  recompute();
}

// ── プリセット ───────────────────────────────────────────────

function applyPreset(p) {
  if (isPlaying) togglePlay();
  tracks = p.f.map((f, i) => ({ f, label: 'トラック ' + (i + 1), muted: false }));
  if (p.bpm   != null) { document.getElementById('sl-bpm').value  = p.bpm;   document.getElementById('bpmOut').textContent  = p.bpm;   document.getElementById('st-bpm').textContent  = p.bpm; }
  if (p.sc)             document.getElementById('sel-sc').value    = p.sc;
  if (p.chord != null) {
    document.getElementById('sel-chord').value = p.chord;
    const labels = { none: 'OFF', triad: '三和音', seventh: '七の和音', octave: 'オクターブ' };
    document.getElementById('st-chord').textContent = labels[p.chord] || 'OFF';
  }
  if (p.rev   != null) { document.getElementById('sl-rev').value   = p.rev;   document.getElementById('revOut').textContent  = p.rev + '%'; }
  renderTracks(); renderParams(); recompute();
  document.querySelectorAll('.preset-card').forEach(c => {
    c.classList.toggle('active', c.dataset.name === p.n);
  });
}

function renderPresets() {
  const area = document.getElementById('preset-area');
  area.innerHTML = '';
  PRESETS.forEach(cat => {
    const catDiv  = document.createElement('div');
    const catLbl  = document.createElement('div');
    catLbl.className   = 'cat-label';
    catLbl.textContent = cat.cat;
    catDiv.appendChild(catLbl);

    const grid = document.createElement('div');
    grid.className = 'preset-grid';

    cat.items.forEach(p => {
      const card = document.createElement('button');
      card.className    = 'preset-card';
      card.dataset.name = p.n;
      card.innerHTML = `
        <div class="p-name">${p.n}</div>
        <div class="p-formula">${p.f[0]}${p.f.length > 1 ? ' +' + (p.f.length - 1) + '声部' : ''}</div>
        <div class="p-tags">${p.tags.map(t => '<span class="p-tag">' + t + '</span>').join('')}</div>
      `;
      card.addEventListener('click', () => applyPreset(p));
      grid.appendChild(card);
    });

    catDiv.appendChild(grid);
    area.appendChild(catDiv);
  });
}

// ── トラック ─────────────────────────────────────────────────

function addTrack() {
  if (tracks.length >= 4) return;
  const defs = ['cos(2*PI*t*C)', 'x^2-0.5', 'exp(-x)*sin(2*PI*t*D)'];
  tracks.push({
    f:     defs[tracks.length - 1] || 'sin(2*PI*t)',
    label: 'トラック ' + (tracks.length + 1),
    muted: false,
  });
  renderTracks(); recompute();
}

function removeTrack(i) {
  if (tracks.length <= 1) return;
  tracks.splice(i, 1);
  renderTracks(); recompute();
}

function toggleMute(i) {
  tracks[i].muted = !tracks[i].muted;
  renderTracks(); drawWave(); drawRoll();
}

function renderTracks() {
  const el = document.getElementById('track-list');
  el.innerHTML = '';

  tracks.forEach((tr, i) => {
    const col = TRACK_COLORS[i % TRACK_COLORS.length];
    const div = document.createElement('div');
    div.className = 'track';

    const header = document.createElement('div');
    header.className = 'track-header';

    const dot = document.createElement('div');
    dot.className = 'track-dot';
    dot.style.background = col;

    const name = document.createElement('span');
    name.className   = 'track-name';
    name.textContent = tr.label;

    const muteBtn = document.createElement('button');
    muteBtn.className   = 'track-mute' + (tr.muted ? ' muted' : '');
    muteBtn.textContent = tr.muted ? 'ミュート中' : 'ミュート';
    muteBtn.addEventListener('click', () => toggleMute(i));

    header.appendChild(dot);
    header.appendChild(name);
    header.appendChild(muteBtn);

    if (tracks.length > 1) {
      const rmBtn = document.createElement('button');
      rmBtn.className   = 'track-remove';
      rmBtn.innerHTML   = '<i class="ti ti-trash" aria-hidden="true"></i>';
      rmBtn.addEventListener('click', () => removeTrack(i));
      header.appendChild(rmBtn);
    }

    const input = document.createElement('input');
    input.type        = 'text';
    input.id          = 'fi-' + i;
    input.value       = tr.f;
    input.placeholder = '例: sin(2*PI*t*A)';
    input.addEventListener('input', () => { tracks[i].f = input.value; updateMathPreview(i); recompute(); });
    input.addEventListener('focus', () => { activeIdx = i; });

    const errDiv = document.createElement('div');
    errDiv.className = 'err';
    errDiv.id        = 'err-' + i;

    const mpLbl = document.createElement('div');
    mpLbl.className   = 'lbl';
    mpLbl.style.marginTop    = '5px';
    mpLbl.style.marginBottom = '2px';
    mpLbl.textContent = '数学表記プレビュー';

    const mpDiv = document.createElement('div');
    mpDiv.className = 'math-preview';
    mpDiv.id        = 'mp-' + i;

    div.appendChild(header);
    div.appendChild(input);
    div.appendChild(errDiv);
    div.appendChild(mpLbl);
    div.appendChild(mpDiv);
    el.appendChild(div);
  });

  document.getElementById('st-tracks').textContent = tracks.length;
  tracks.forEach((_, i) => updateMathPreview(i));
}

// ── パラメータスライダー ─────────────────────────────────────

function renderParams() {
  const el = document.getElementById('param-sliders');
  el.innerHTML = '';
  ['A', 'B', 'C', 'D'].forEach(p => {
    const row = document.createElement('div');
    row.className = 'param-slider';

    const nameSpan = document.createElement('span');
    nameSpan.className   = 'p-name';
    nameSpan.textContent = p;

    const slider = document.createElement('input');
    slider.type  = 'range';
    slider.min   = '0.1';
    slider.max   = '8';
    slider.step  = '0.1';
    slider.value = params[p];
    slider.style.flex = '1';
    slider.addEventListener('input', () => {
      params[p] = +slider.value;
      document.getElementById('pv-' + p).textContent = (+slider.value).toFixed(1);
      recompute();
    });

    const valSpan = document.createElement('span');
    valSpan.className   = 'p-val';
    valSpan.id          = 'pv-' + p;
    valSpan.textContent = params[p].toFixed(1);

    row.appendChild(nameSpan);
    row.appendChild(slider);
    row.appendChild(valSpan);
    el.appendChild(row);
  });
}

// ── ヘルパー ─────────────────────────────────────────────────

function getTracks() {
  return tracks.filter(t => !t.muted).map(t => t.f).join(' | ');
}

// ── 初期化 ───────────────────────────────────────────────────

function init() {
  renderPresets();
  renderTracks();
  renderParams();
  recompute();
  window.addEventListener('resize', () => recompute());
}

if (typeof math !== 'undefined') {
  init();
} else {
  let c = 0;
  const iv = setInterval(() => {
    if (typeof math !== 'undefined') { clearInterval(iv); init(); }
    if (++c > 50) clearInterval(iv);
  }, 100);
}
