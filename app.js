'use strict';
const cv = document.getElementById('cv'), ctx = cv.getContext('2d');
let lastStats = null;

function analyze() {
  const img = ctx.getImageData(0, 0, cv.width, cv.height);
  lastStats = LabelLens.analyzePixels(img.data, cv.width, cv.height);
  const cls = LabelLens.classifyHeuristic(lastStats);
  document.getElementById('vision').innerHTML =
    '<p><code>' + lastStats.width + '×' + lastStats.height + '</code> · quality <b>' +
    lastStats.quality + '</b> · exposure ' + lastStats.exposure +
    ' · brightness ' + lastStats.brightness + ' · contrast ' + lastStats.contrast +
    ' · edge density ' + lastStats.edgeDensity + '</p>' +
    '<p>Dominant colors: ' + lastStats.dominantColors.map(c =>
      '<span class="chip" style="background:' + c.hex + '"></span>' + c.hex +
      ' (' + Math.round(c.share * 100) + '%)').join(' ') + '</p>' +
    '<p>Heuristic scene: <b>' + cls.label + '</b> <span class="warn">(' + cls.method +
    '; confidence ' + cls.confidence + ')</span></p>';
}

document.getElementById('file').addEventListener('change', e => {
  const f = e.target.files[0]; if (!f) return;
  const url = URL.createObjectURL(f), im = new Image();
  im.onload = () => {
    const scale = Math.min(1, 800 / im.width);
    cv.width = Math.round(im.width * scale); cv.height = Math.round(im.height * scale);
    ctx.drawImage(im, 0, 0, cv.width, cv.height);
    URL.revokeObjectURL(url); analyze();
  };
  im.src = url;
});

document.getElementById('sample').addEventListener('click', () => {
  cv.width = 640; cv.height = 400;
  ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, 640, 400);
  ctx.fillStyle = '#0369a1'; ctx.fillRect(0, 0, 640, 90);
  ctx.fillStyle = '#ffffff'; ctx.font = 'bold 40px sans-serif';
  ctx.fillText('SUSU KOTAK CONTOH', 30, 58);
  ctx.fillStyle = '#111827'; ctx.font = '28px sans-serif';
  ctx.fillText('Susu sapi segar 250 ml', 30, 150);
  ctx.fillText('Komposisi: susu sapi, gula', 30, 200);
  ctx.fillText('Mengandung alergen: susu', 30, 250);
  ctx.font = 'bold 34px sans-serif';
  ctx.fillText('EXP 18 Jan 2027', 30, 320);
  ctx.font = '24px sans-serif'; ctx.fillText('Batch B123 · @winterbearid sample', 30, 365);
  document.getElementById('product').value = 'Susu Kotak Contoh 250ml';
  document.getElementById('expiry').value = '18 Jan 2027';
  document.getElementById('ingredients').value = 'susu sapi, gula, mengandung alergen susu';
  document.getElementById('batch').value = 'B123';
  document.getElementById('allergens').value = 'milk, peanut';
  analyze();
});

document.getElementById('run').addEventListener('click', () => {
  if (!lastStats) { document.getElementById('result').textContent = 'Pick a photo or the sample first.'; return; }
  const sel = document.getElementById('allergens').value.split(',').map(s => s.trim()).filter(Boolean);
  const today = new Date().toISOString().slice(0, 10);
  const r = LabelLens.runAgent(lastStats, {
    product: document.getElementById('product').value,
    expiryText: document.getElementById('expiry').value,
    ingredientsText: document.getElementById('ingredients').value,
    batch: document.getElementById('batch').value
  }, sel, today);
  const st = r.expiry.status;
  const cls = st.id === 'expired' || st.id === 'today' ? 'bad'
    : (st.id === 'critical' || st.id === 'soon' || st.id === 'unknown') ? 'warn' : 'good';
  document.getElementById('result').innerHTML =
    '<ol>' + r.steps.map(s => '<li><b>' + s.step + '</b> — ' + s.detail + '</li>').join('') + '</ol>' +
    '<p class="' + cls + '"><b>' + st.label + '</b></p>' +
    (r.flaggedAllergens.length
      ? '<p class="bad">⚠ Selected allergen found: ' + r.flaggedAllergens.map(a => a.label).join(', ') + '</p>'
      : '<p class="good">No selected allergen found in the transcribed text.</p>') +
    (r.needsCorrection
      ? '<p class="warn">Human correction required before saving — the agent will not guess.</p>'
      : '<p class="good">Ready to save to your pantry list.</p>');
});
