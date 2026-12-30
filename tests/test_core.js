const assert = require('assert');
const L = require('../core.js');
let pass = 0;
function t(name, fn){ fn(); pass++; console.log('PASS', name); }

t('parse ISO date', ()=> assert.strictEqual(L.parseExpiry('2027-01-18').iso,'2027-01-18'));
t('parse DD/MM/YYYY', ()=> assert.strictEqual(L.parseExpiry('18/01/2027').iso,'2027-01-18'));
t('parse DD-MM-YY', ()=> assert.strictEqual(L.parseExpiry('18-01-27').iso,'2027-01-18'));
t('parse Indonesian month name', ()=> assert.strictEqual(L.parseExpiry('18 Januari 2027').iso,'2027-01-18'));
t('parse EXP prefix + short month', ()=> assert.strictEqual(L.parseExpiry('EXP 5 Agu 2027').iso,'2027-08-05'));
t('month/year -> last day, month precision', ()=>{
  const p=L.parseExpiry('02/2027'); assert.strictEqual(p.iso,'2027-02-28'); assert.strictEqual(p.precision,'month'); });
t('invalid date rejected, no guess', ()=> assert.strictEqual(L.parseExpiry('31/02/2027'),null));
t('garbage rejected', ()=> assert.strictEqual(L.parseExpiry('soon-ish'),null));
t('days to expiry + status bands', ()=>{
  assert.strictEqual(L.daysToExpiry('2027-01-18','2027-01-11'),7);
  assert.strictEqual(L.expiryStatus(-2).id,'expired');
  assert.strictEqual(L.expiryStatus(0).id,'today');
  assert.strictEqual(L.expiryStatus(7).id,'critical');
  assert.strictEqual(L.expiryStatus(20).id,'soon');
  assert.strictEqual(L.expiryStatus(90).id,'ok');
  assert.strictEqual(L.expiryStatus(null).id,'unknown'); });
t('allergen scan Indonesian terms + selection flag', ()=>{
  const hits=L.scanAllergens('Mengandung susu, kacang tanah, dan wijen.',['peanut']);
  const ids=hits.map(h=>h.id).sort();
  assert.deepStrictEqual(ids,['milk','peanut','sesame']);
  assert.strictEqual(hits.find(h=>h.id==='peanut').flagged,true);
  assert.strictEqual(hits.find(h=>h.id==='milk').flagged,false); });
t('vision stats on synthetic text-like image', ()=>{
  const w=64,h=64,rgba=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;
    const black=(x%8<3&&y%12<8); const v=black?0:255;
    rgba[i]=rgba[i+1]=rgba[i+2]=v; rgba[i+3]=255;}
  const s=L.analyzePixels(rgba,w,h);
  assert.strictEqual(s.width,64); assert.ok(s.edgeDensity>0.05,'edgeDensity '+s.edgeDensity);
  assert.ok(s.dominantColors.length>=2);
  assert.strictEqual(L.classifyHeuristic(s).label,'text-heavy label / document-like'); });
t('vision stats on blank image -> blurry/plain, honest', ()=>{
  const w=32,h=32,rgba=new Uint8ClampedArray(w*h*4).fill(240);
  const s=L.analyzePixels(rgba,w,h);
  assert.strictEqual(s.quality,'blurry'); assert.strictEqual(s.edgeDensity,0);
  assert.ok(L.classifyHeuristic(s).method.includes('not OCR')); });
t('agent end-to-end expired + allergen + correction gate', ()=>{
  const w=64,h=64,rgba=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;
    const v=(x%8<3&&y%12<8)?0:255; rgba[i]=rgba[i+1]=rgba[i+2]=v; rgba[i+3]=255;}
  const s=L.analyzePixels(rgba,w,h);
  const r=L.runAgent(s,{product:'Susu Kotak Contoh',expiryText:'01/01/2027',
    ingredientsText:'susu sapi, gula',batch:'B123'},['milk'],'2027-01-11');
  assert.strictEqual(r.expiry.status.id,'expired');
  assert.strictEqual(r.flaggedAllergens.length,1);
  assert.strictEqual(r.steps.length,5); });
t('agent refuses unparseable date -> needsCorrection', ()=>{
  const s={width:10,height:10,quality:'sharp',exposure:'balanced',edgeDensity:0.1,contrast:60,saturation:0.1,brightness:120};
  const r=L.runAgent(s,{product:'X',expiryText:'lihat kemasan',ingredientsText:''},[],'2027-01-11');
  assert.strictEqual(r.needsCorrection,true); assert.strictEqual(r.expiry.parsed,null); });

console.log(pass+'/'+pass+' PASS');
