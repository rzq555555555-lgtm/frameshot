/* FrameShot — all rendering happens here, client-side. */
'use strict';

const $ = s => document.querySelector(s);
const stage = $('#stage'), sctx = stage.getContext('2d');

const state = {
  images: [],       // {img, name, url}
  idx: 0,
  frame: 'iphone',
  bg: 0,            // index into BGS, or 'custom'
  customBg: '#6c8cff',
  pad: 64,
  radius: 24,
  zoom: 100,
  shadow: 55,
  shotRound: true,
  scale: 2,
  pro: localStorage.getItem('fs_pro') === '1',
};

const BGS = [
  { name: 'Dusk',  css: 'linear-gradient(135deg,#667eea,#764ba2)', stops: ['#667eea', '#764ba2'] },
  { name: 'Ocean', css: 'linear-gradient(135deg,#00c6ff,#0072ff)', stops: ['#00c6ff', '#0072ff'] },
  { name: 'Peach', css: 'linear-gradient(135deg,#ff9a9e,#fecfef)', stops: ['#ff9a9e', '#fecfef'] },
  { name: 'Night', css: 'linear-gradient(135deg,#0f2027,#2c5364)', stops: ['#0f2027', '#203a43', '#2c5364'] },
  { name: 'Grape', css: 'linear-gradient(135deg,#41295a,#2f0743)', stops: ['#41295a', '#2f0743'] },
  { name: 'Candy', css: 'linear-gradient(135deg,#fc466b,#3f5efb)', stops: ['#fc466b', '#3f5efb'] },
  { name: 'Mono',  css: '#16181d', stops: ['#16181d'] },
  { name: 'Paper', css: '#f2f0eb', stops: ['#f2f0eb'] },
];

/* ---------- background swatches ---------- */
const bgOpts = $('#bgOpts');
BGS.forEach((b, i) => {
  const d = document.createElement('div');
  d.className = 'bg-opt' + (i === 0 ? ' on' : '');
  d.style.background = b.css;
  d.title = b.name;
  d.onclick = () => {
    state.bg = i;
    document.querySelectorAll('.bg-opt').forEach(e => e.classList.remove('on'));
    d.classList.add('on');
    render();
  };
  bgOpts.appendChild(d);
});
$('#bgColor').addEventListener('input', e => {
  state.bg = 'custom';
  state.customBg = e.target.value;
  document.querySelectorAll('.bg-opt').forEach(el => el.classList.remove('on'));
  render();
});

/* ---------- frames ---------- */
document.querySelectorAll('#frameOpts .frame-opt').forEach(el => {
  el.onclick = () => {
    document.querySelectorAll('.frame-opt').forEach(e => e.classList.remove('on'));
    el.classList.add('on');
    state.frame = el.dataset.frame;
    render();
  };
});

/* ---------- sliders ---------- */
function bindRange(id, key, fmt, vfmt) {
  const el = $('#' + id), val = $('#' + id + 'Val');
  el.oninput = () => {
    state[key] = +el.value;
    val.textContent = vfmt ? vfmt(el.value) : el.value;
    render();
  };
}
bindRange('pad', 'pad');
bindRange('radius', 'radius');
bindRange('zoom', 'zoom', null, v => v + '%');
bindRange('shadow', 'shadow');
$('#shotRound').onchange = e => { state.shotRound = e.target.checked; render(); };

/* ---------- scale ---------- */
document.querySelectorAll('#scaleOpts button').forEach(b => {
  b.onclick = () => {
    const s = +b.dataset.scale;
    if (s === 4 && !state.pro) { toast('4× export is Pro — $19 one-time'); return; }
    state.scale = s;
    document.querySelectorAll('#scaleOpts button').forEach(x => x.classList.remove('on'));
    b.classList.add('on');
    render();
  };
});

/* ---------- file input ---------- */
$('#file').onchange = e => { addFiles(e.target.files); e.target.value = ''; };
$('#btnOpen').onclick = () => $('#file').click();
$('#dropzone').onclick = e => { if (e.target.tagName !== 'BUTTON') $('#file').click(); };

const main = $('#main');
let dragDepth = 0;
main.addEventListener('dragenter', e => { e.preventDefault(); dragDepth++; $('#dragover').classList.add('on'); });
main.addEventListener('dragleave', e => { e.preventDefault(); if (--dragDepth <= 0) { dragDepth = 0; $('#dragover').classList.remove('on'); } });
main.addEventListener('dragover', e => e.preventDefault());
main.addEventListener('drop', e => {
  e.preventDefault(); dragDepth = 0; $('#dragover').classList.remove('on');
  addFiles(e.dataTransfer.files);
});

window.addEventListener('paste', e => {
  const items = [...(e.clipboardData?.items || [])].filter(i => i.type.startsWith('image/'));
  if (!items.length) return;
  addFiles(items.map(i => i.getAsFile()).filter(Boolean));
});
$('#btnPaste').onclick = async () => {
  try {
    const cls = await navigator.clipboard.read();
    const files = [];
    for (const item of cls) for (const t of item.types) if (t.startsWith('image/')) {
      const blob = await item.getType(t);
      files.push(new File([blob], 'pasted.png', { type: t }));
    }
    if (files.length) addFiles(files); else toast('No image in clipboard');
  } catch { toast('Use Ctrl+V to paste (browser permission needed)'); }
};

function addFiles(fileList) {
  let added = 0;
  for (const f of fileList) {
    if (!f.type.startsWith('image/')) continue;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => { added++; refreshStrip(); if (added === 1) { state.idx = state.images.length - 1; } render(); updateBatchInfo(); };
    img.onerror = () => toast('Could not read ' + f.name);
    img.src = url;
    state.images.push({ img, name: f.name.replace(/\.[^.]+$/, ''), url });
  }
  if (state.images.length === 1) $('#dropzone').classList.add('hide');
}

/* ---------- filmstrip ---------- */
function refreshStrip() {
  const strip = $('#filmstrip');
  strip.innerHTML = '';
  strip.classList.toggle('hide', state.images.length < 2);
  state.images.forEach((it, i) => {
    const wrap = document.createElement('div');
    wrap.style.position = 'relative';
    const t = document.createElement('img');
    t.className = 'thumb' + (i === state.idx ? ' on' : '');
    t.src = it.url;
    t.onclick = () => { state.idx = i; refreshStrip(); render(); };
    wrap.appendChild(t);
    strip.appendChild(wrap);
  });
}
function updateBatchInfo() {
  $('#batchInfo').textContent = state.images.length
    ? `${state.images.length} image${state.images.length > 1 ? 's' : ''} loaded. Export renders the selected one; ZIP renders all with current settings.`
    : '0 images loaded. Every export uses the current frame/background/geometry settings.';
  $('#btnExport').disabled = $('#btnZip').disabled = !state.images.length;
}

/* ---------- rendering ---------- */
function bgPaint(ctx, x, y, w, h) {
  if (state.bg === 'custom') { ctx.fillStyle = state.customBg; ctx.fillRect(x, y, w, h); return; }
  const b = BGS[state.bg];
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  b.stops.forEach((c, i) => g.addColorStop(b.stops.length === 1 ? 0 : i / (b.stops.length - 1), c));
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawShot(ctx, img, x, y, w, h, r) {
  // zoom: >100 crops center, <100 letterboxes inside frame box
  ctx.save();
  roundRect(ctx, x, y, w, h, r);
  ctx.clip();
  const z = state.zoom / 100;
  const dw = w * z, dh = h * z;
  const dx = x + (w - dw) / 2, dy = y + (h - dh) / 2;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
}

function render() {
  const cur = state.images[state.idx];
  if (!cur) return;
  const img = cur.img;
  const S = state.scale;
  const W = img.naturalWidth, H = img.naturalHeight;
  const pad = state.pad * S;

  // frame geometry in output px
  let fw = W * S, fh = H * S;          // shot size
  let fx = pad, fy = pad;              // shot origin
  let frameRect = null, frameRadius = state.radius * S;
  let extraBottom = 0;

  if (state.frame === 'iphone') {
    const b = Math.max(8 * S, W * S * 0.028);
    frameRect = { x: fx - b, y: fy - b, w: fw + 2 * b, h: fh + 2 * b };
    frameRadius = Math.max(18 * S, fw * 0.11);
    fw = frameRect.w; fh = frameRect.h; fx = frameRect.x; fy = frameRect.y;
  } else if (state.frame === 'macbook') {
    const barH = Math.max(14 * S, fw * 0.035);
    const baseW = fw * 1.16;
    frameRect = { x: fx, y: fy, w: fw, h: fh + barH, barH, baseW };
    frameRadius = 10 * S;
    fh = frameRect.h;
  } else if (state.frame === 'browser') {
    const barH = Math.max(34 * S, fw * 0.062);
    frameRect = { x: fx, y: fy, w: fw, h: fh + barH, barH };
    frameRadius = 12 * S;
    fy = frameRect.y; fh = frameRect.h;
  }

  const outW = Math.round(fw + pad * 2);
  const outH = Math.round(fh + pad * 2);
  stage.width = outW; stage.height = outH;

  bgPaint(sctx, 0, 0, outW, outH);

  // shadow under frame/shot
  const sh = state.shadow / 100;
  if (sh > 0) {
    sctx.save();
    sctx.shadowColor = `rgba(0,0,0,${0.28 + sh * 0.3})`;
    sctx.blur = 0;
    sctx.shadowBlur = sh * fw * 0.18;
    sctx.shadowOffsetY = sh * fw * 0.06;
    sctx.fillStyle = 'rgba(0,0,0,1)';
    roundRect(sctx, fx, fy, fw, fh, frameRadius);
    sctx.fill();
    sctx.restore();
  }

  const shotR = state.shotRound ? Math.min(state.radius * S * 0.6, fw * 0.08) : 0;

  if (state.frame === 'iphone') {
    // bezel
    sctx.fillStyle = '#15171d';
    roundRect(sctx, fx, fy, fw, fh, frameRadius);
    sctx.fill();
    sctx.strokeStyle = 'rgba(255,255,255,0.09)';
    sctx.lineWidth = Math.max(1, 1.2 * S);
    roundRect(sctx, fx + 1, fy + 1, fw - 2, fh - 2, frameRadius - 1);
    sctx.stroke();
    const b = (fw - W * S) / 2;
    drawShot(sctx, img, fx + b, fy + b, W * S, H * S, Math.max(0, frameRadius - b));
  } else if (state.frame === 'macbook') {
    const { barH, baseW } = frameRect;
    // screen body
    sctx.fillStyle = '#0c0d11';
    roundRect(sctx, fx, fy, fw, fh, frameRadius);
    sctx.fill();
    drawShot(sctx, img, fx, fy, fw, fh - barH, shotR);
    // aluminum base
    const bx = fx + (fw - baseW) / 2, by = fy + fh - barH;
    const g = sctx.createLinearGradient(0, by, 0, by + barH);
    g.addColorStop(0, '#d6dae2'); g.addColorStop(0.5, '#b9bec9'); g.addColorStop(1, '#8f95a1');
    sctx.fillStyle = g;
    sctx.beginPath();
    const br = Math.min(8 * S, barH / 2);
    sctx.moveTo(bx, by);
    sctx.lineTo(bx + baseW, by);
    sctx.lineTo(bx + baseW - br, by + barH);
    sctx.quadraticCurveTo(bx + baseW - br - 6 * S, by + barH, bx + baseW - baseW * 0.18, by + barH);
    sctx.lineTo(bx + baseW * 0.18, by + barH);
    sctx.quadraticCurveTo(bx + br + 6 * S, by + barH, bx + br, by + barH);
    sctx.closePath();
    sctx.fill();
    // notch groove
    sctx.fillStyle = '#7d838f';
    const nw = fw * 0.14;
    roundRect(sctx, fx + fw / 2 - nw / 2, by, nw, 4.5 * S, 2 * S);
    sctx.fill();
  } else if (state.frame === 'browser') {
    const { barH } = frameRect;
    sctx.fillStyle = '#262b38';
    roundRect(sctx, fx, fy, fw, fh, frameRadius);
    sctx.fill();
    // traffic lights
    const r = Math.max(4 * S, barH * 0.16), cy = fy + barH / 2, cx0 = fx + barH * 0.42;
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => {
      sctx.beginPath();
      sctx.arc(cx0 + i * r * 2.8, cy, r, 0, Math.PI * 2);
      sctx.fillStyle = c; sctx.fill();
    });
    // url pill
    const pw = fw * 0.44, ph = barH * 0.52;
    sctx.fillStyle = '#1a1e29';
    roundRect(sctx, fx + fw / 2 - pw / 2, cy - ph / 2, pw, ph, ph / 2);
    sctx.fill();
    sctx.fillStyle = '#5a6275';
    sctx.font = `${Math.max(9, barH * 0.26)}px -apple-system,Segoe UI,Arial`;
    sctx.textAlign = 'center'; sctx.textBaseline = 'middle';
    sctx.fillText('your-app.com', fx + fw / 2, cy + 1);
    sctx.textAlign = 'start';
    drawShot(sctx, img, fx, fy + barH, fw, fh - barH, shotR);
  } else {
    drawShot(sctx, img, fx, fy, fw, fh, frameRadius);
    if (frameRadius > 0) {
      sctx.strokeStyle = 'rgba(0,0,0,0.18)';
      sctx.lineWidth = Math.max(1, S);
      roundRect(sctx, fx, fy, fw, fh, frameRadius);
      sctx.stroke();
    }
  }

  // watermark (free)
  if (!state.pro) {
    const fs = Math.max(13, 15 * S * 0.8);
    sctx.font = `600 ${fs}px -apple-system,Segoe UI,Arial`;
    sctx.textAlign = 'center'; sctx.textBaseline = 'bottom';
    const light = ['#f2f0eb', '#fecfef', '#Paper'].includes(BGS[state.bg]?.name) || state.bg === 'custom' && isLight(state.customBg);
    sctx.fillStyle = light ? 'rgba(0,0,0,0.45)' : 'rgba(255,255,255,0.6)';
    sctx.fillText('frameshot.app', outW / 2, outH - 8 * S * 0.5 - 4);
    sctx.textAlign = 'start';
  }

  // preview fit
  stage.classList.remove('hide');
  const maxW = main.clientWidth - 48, maxH = main.clientHeight - (state.images.length > 1 ? 110 : 48);
  const k = Math.min(maxW / outW, maxH / outH, 1);
  stage.style.width = outW * k + 'px';
  stage.style.height = outH * k + 'px';
}

function isLight(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return (r * 299 + g * 587 + b * 114) / 1000 > 150;
}

/* ---------- export ---------- */
$('#btnExport').onclick = async () => {
  const cur = state.images[state.idx];
  if (!cur) return;
  render();
  const blob = await new Promise(r => stage.toBlob(r, 'image/png'));
  download(blob, `frameshot-${cur.name || 'shot'}.png`);
  toast('Exported PNG ✓');
};

$('#btnZip').onclick = async () => {
  if (!state.pro) { toast('Batch ZIP is Pro — $19 one-time'); return; }
  if (!state.images.length) return;
  toast('Rendering batch…');
  let JSZipC = window.JSZip;
  if (!JSZipC) {
    JSZipC = await loadScript('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js')
      .then(() => window.JSZip).catch(() => null);
    if (!JSZipC) { toast('Could not load ZIP lib (offline?)'); return; }
  }
  const zip = new JSZipC();
  for (let i = 0; i < state.images.length; i++) {
    state.idx = i;
    render();
    const blob = await new Promise(r => stage.toBlob(r, 'image/png'));
    zip.file(`frameshot-${state.images[i].name || i + 1}.png`, blob);
  }
  state.idx = Math.min(state.idx, state.images.length - 1);
  const out = await zip.generateAsync({ type: 'blob' });
  download(out, 'frameshot-batch.zip');
  refreshStrip(); render();
  toast(`ZIP ready: ${state.images.length} images ✓`);
};

function loadScript(src) {
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = src; s.onload = res; s.onerror = rej;
    document.head.appendChild(s);
  });
}

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

/* ---------- license ---------- */
function applyPro() {
  document.body.classList.toggle('pro', state.pro);
  $('#proState').textContent = state.pro ? '— activated ✓' : '— not activated';
  $('#proState').style.color = state.pro ? 'var(--ok)' : 'var(--muted)';
  $('#scale4').classList.toggle('locked', !state.pro);
  if (state.pro && !localStorage.getItem('fs_wm_hidden')) { /* watermark off via state.pro */ }
}
$('#btnActivate').onclick = () => {
  const k = $('#licenseKey').value.trim().toUpperCase();
  const keys = window.FS_KEYS || [];
  if (keys.includes(k)) {
    state.pro = true;
    localStorage.setItem('fs_pro', '1');
    applyPro(); render();
    toast('Pro unlocked — 4×, batch ZIP, no watermark ✓');
  } else {
    toast('Invalid key. Check the one Gumroad emailed you.');
  }
};
applyPro();
if (window.FS_GUMROAD) $('#buyLink').href = window.FS_GUMROAD;

/* ---------- toast ---------- */
let toastTimer;
function toast(msg) {
  const el = $('#status');
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('on'), 2600);
}

/* demo image so first-time visitors see something */
window.addEventListener('load', () => {
  const c = document.createElement('canvas');
  c.width = 1200; c.height = 750;
  const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 1200, 750);
  g.addColorStop(0, '#1d2440'); g.addColorStop(1, '#3a1d40');
  x.fillStyle = g; x.fillRect(0, 0, 1200, 750);
  x.fillStyle = '#6c8cff'; roundRect(x, 80, 90, 420, 54, 12); x.fill();
  x.fillStyle = '#fff'; x.font = '700 30px Segoe UI,Arial';
  x.fillText('Your app looks like this', 80, 220);
  x.fillStyle = 'rgba(255,255,255,0.75)'; x.font = '400 22px Segoe UI,Arial';
  x.fillText('Drop your real screenshot to replace this demo.', 80, 268);
  x.fillStyle = 'rgba(255,255,255,0.12)';
  for (let i = 0; i < 3; i++) { roundRect(x, 80, 330 + i * 120, 1040, 96, 14); x.fill(); }
  const img = new Image();
  img.onload = () => {
    state.images.push({ img, name: 'demo', url: c.toDataURL() });
    refreshStrip(); render(); updateBatchInfo();
    $('#dropzone').classList.add('hide');
  };
  img.src = c.toDataURL();
});