/* LabelLens ID core — deterministic, offline, no paid API, no OCR claim.
   UMD: works in browser (window.LabelLens) and Node (require). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.LabelLens = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var MONTHS_ID = { jan:0, januari:0, feb:1, februari:1, mar:2, maret:2, apr:3, april:3,
    mei:4, may:4, jun:5, juni:5, jul:6, juli:6, agu:7, ags:7, agustus:7, aug:7,
    sep:8, september:8, okt:9, oktober:9, oct:9, nov:10, november:10, des:11, desember:11, dec:11 };

  var ALLERGENS = [
    { id:'peanut', label:'Peanut / Kacang tanah', terms:['kacang tanah','peanut','groundnut'] },
    { id:'milk', label:'Milk / Susu', terms:['susu','milk','laktosa','lactose','whey'] },
    { id:'egg', label:'Egg / Telur', terms:['telur','egg','albumin'] },
    { id:'soy', label:'Soy / Kedelai', terms:['kedelai','soya','soy','lecithin kedelai'] },
    { id:'gluten', label:'Gluten / Gandum', terms:['gandum','gluten','terigu','wheat'] },
    { id:'fish', label:'Fish / Ikan', terms:['ikan','fish','anchovy','teri'] },
    { id:'shellfish', label:'Shellfish / Udang & kerang', terms:['udang','kerang','kepiting','shrimp','crab','shellfish'] },
    { id:'sesame', label:'Sesame / Wijen', terms:['wijen','sesame'] },
    { id:'tree_nut', label:'Tree nuts / Kacang pohon', terms:['almond','mete','cashew','hazelnut','walnut','kemiri'] }
  ];

  function pad(n){ return (n<10?'0':'')+n; }
  function iso(y,m,d){ return y+'-'+pad(m+1)+'-'+pad(d); }
  function validDate(y,m,d){
    if (m<0||m>11||d<1||d>31) return false;
    var dt=new Date(Date.UTC(y,m,d));
    return dt.getUTCFullYear()===y && dt.getUTCMonth()===m && dt.getUTCDate()===d;
  }

  /* Parse expiry dates as printed on Indonesian labels.
     Accepts: 2027-01-18, 18/01/2027, 18-01-27, 18 Jan 2027, 18 Januari 2027,
     EXP 01/2027 (month/year -> last day of month, flagged), 01.2027.
     Returns {iso, precision:'day'|'month', raw} or null. Never guesses. */
  function parseExpiry(text){
    if (!text) return null;
    var s = String(text).trim().toLowerCase()
      .replace(/^(exp|expiry|kedaluwarsa|baik digunakan sebelum|best before|bb)[:.\s]*/,'');
    var m;
    m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
    if (m){ var y=+m[1],mo=+m[2]-1,d=+m[3]; return validDate(y,mo,d)?{iso:iso(y,mo,d),precision:'day',raw:text}:null; }
    m = s.match(/^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/);
    if (m){ var d2=+m[1],mo2=+m[2]-1,y2=+m[3]; if(y2<100)y2+=2000;
      return validDate(y2,mo2,d2)?{iso:iso(y2,mo2,d2),precision:'day',raw:text}:null; }
    m = s.match(/^(\d{1,2})\s+([a-z]+)\s+(\d{4})$/);
    if (m && MONTHS_ID[m[2]]!==undefined){ var d3=+m[1],mo3=MONTHS_ID[m[2]],y3=+m[3];
      return validDate(y3,mo3,d3)?{iso:iso(y3,mo3,d3),precision:'day',raw:text}:null; }
    m = s.match(/^(\d{1,2})[\/.\-](\d{4})$/);
    if (m){ var mo4=+m[1]-1,y4=+m[2]; if(mo4<0||mo4>11)return null;
      var last=new Date(Date.UTC(y4,mo4+1,0)).getUTCDate();
      return {iso:iso(y4,mo4,last),precision:'month',raw:text}; }
    m = s.match(/^([a-z]+)\s+(\d{4})$/);
    if (m && MONTHS_ID[m[1]]!==undefined){ var mo5=MONTHS_ID[m[1]],y5=+m[2];
      var last5=new Date(Date.UTC(y5,mo5+1,0)).getUTCDate();
      return {iso:iso(y5,mo5,last5),precision:'month',raw:text}; }
    return null;
  }

  function daysToExpiry(isoDate, todayIso){
    var a=Date.parse(isoDate+'T00:00:00Z'), b=Date.parse(todayIso+'T00:00:00Z');
    if (isNaN(a)||isNaN(b)) return null;
    return Math.round((a-b)/86400000);
  }

  function expiryStatus(days){
    if (days===null||days===undefined) return {id:'unknown',label:'Unknown — date not parsed'};
    if (days<0) return {id:'expired',label:'EXPIRED '+Math.abs(days)+' day(s) ago'};
    if (days===0) return {id:'today',label:'Expires TODAY'};
    if (days<=7) return {id:'critical',label:'Expires in '+days+' day(s) — use first'};
    if (days<=30) return {id:'soon',label:'Expires in '+days+' day(s)'};
    return {id:'ok',label:'OK — '+days+' day(s) left'};
  }

  /* Deterministic allergen scan over human/model-transcribed label text.
     selected: array of allergen ids the user cares about (empty = report all). */
  function scanAllergens(text, selected){
    var s=' '+(text||'').toLowerCase()+' ';
    var hits=[];
    ALLERGENS.forEach(function(a){
      var found=a.terms.filter(function(t){ return s.indexOf(t)!==-1; });
      if (found.length) hits.push({id:a.id,label:a.label,matched:found,
        flagged:!selected||!selected.length||selected.indexOf(a.id)!==-1});
    });
    return hits;
  }

  /* ---- Vision pipeline over raw RGBA pixels (deterministic, OCR-free) ---- */
  function analyzePixels(rgba, width, height){
    var n=width*height, i, r,g,b;
    var sumL=0,sumL2=0, satSum=0;
    var buckets={};
    var gray=new Float32Array(n);
    for(i=0;i<n;i++){
      r=rgba[i*4];g=rgba[i*4+1];b=rgba[i*4+2];
      var lum=0.2126*r+0.7152*g+0.0722*b; gray[i]=lum;
      sumL+=lum; sumL2+=lum*lum;
      var mx=Math.max(r,g,b), mn=Math.min(r,g,b);
      satSum += mx===0?0:(mx-mn)/mx;
      var key=((r>>5)<<6)|((g>>5)<<3)|(b>>5);
      buckets[key]=(buckets[key]||0)+1;
    }
    var mean=sumL/n, variance=sumL2/n-mean*mean, std=Math.sqrt(Math.max(0,variance));
    var keys=Object.keys(buckets).sort(function(a,b2){return buckets[b2]-buckets[a];});
    var dominant=keys.slice(0,5).map(function(k){
      k=+k; var rr=((k>>6)&7)*36+18, gg=((k>>3)&7)*36+18, bb=(k&7)*36+18;
      return {hex:'#'+[rr,gg,bb].map(function(v){return pad(v.toString(16)).slice(-2);}).join(''),
              share:+(buckets[k]/n).toFixed(4)};
    });
    /* Edge density + blur estimate via Laplacian variance on grayscale. */
    var edgeCount=0, lapSum=0, lapSq=0, lapN=0, x,y,idx;
    for(y=1;y<height-1;y++)for(x=1;x<width-1;x++){
      idx=y*width+x;
      var gx=gray[idx+1]-gray[idx-1], gy=gray[idx+width]-gray[idx-width];
      if (Math.abs(gx)+Math.abs(gy)>60) edgeCount++;
      var lap=gray[idx-1]+gray[idx+1]+gray[idx-width]+gray[idx+width]-4*gray[idx];
      lapSum+=lap; lapSq+=lap*lap; lapN++;
    }
    var lapVar=lapN?lapSq/lapN-Math.pow(lapSum/lapN,2):0;
    var edgeDensity=lapN?edgeCount/lapN:0;
    var quality = lapVar>500?'sharp':(lapVar>80?'readable':'blurry');
    var exposure = mean<60?'dark':(mean>210?'overexposed':'balanced');
    return {
      width:width, height:height, megapixels:+(n/1e6).toFixed(3),
      brightness:+mean.toFixed(1), contrast:+std.toFixed(1),
      saturation:+(satSum/n).toFixed(3), exposure:exposure,
      dominantColors:dominant, edgeDensity:+edgeDensity.toFixed(4),
      laplacianVariance:+lapVar.toFixed(1), quality:quality
    };
  }

  /* Honest heuristic scene guess — clearly labelled, never presented as AI/OCR. */
  function classifyHeuristic(stats){
    var reasons=[];
    var label='unknown';
    if (stats.edgeDensity>0.08 && stats.contrast>45){ label='text-heavy label / document-like'; reasons.push('high edge density + high contrast'); }
    else if (stats.saturation>0.45){ label='colorful packaging-like'; reasons.push('high saturation'); }
    else if (stats.brightness>200 && stats.edgeDensity<0.02){ label='mostly blank / white surface'; reasons.push('bright, few edges'); }
    else if (stats.edgeDensity>0.03){ label='object / scene with detail'; reasons.push('moderate edge density'); }
    else { label='plain surface'; reasons.push('low edge density'); }
    if (stats.quality==='blurry') reasons.push('blurry — retake advised before trusting any reading');
    if (stats.exposure!=='balanced') reasons.push('exposure: '+stats.exposure);
    return {label:label, method:'deterministic heuristic (not a neural network, not OCR)',
            confidence:'low — verify manually', reasons:reasons};
  }

  /* Full agent run: vision stats -> heuristic -> transcription validation.
     transcription: {product, expiryText, ingredientsText, batch} typed by human
     or filled by an optional on-device model (VisionPsy2) when available. */
  function runAgent(stats, transcription, selectedAllergens, todayIso){
    var steps=[];
    steps.push({step:'1. See', detail:stats.width+'x'+stats.height+', quality='+stats.quality+
      ', exposure='+stats.exposure+', edgeDensity='+stats.edgeDensity});
    var cls=classifyHeuristic(stats);
    steps.push({step:'2. Classify (heuristic)', detail:cls.label+' — '+cls.reasons.join('; ')});
    var t=transcription||{};
    var parsed=parseExpiry(t.expiryText||'');
    var days=parsed?daysToExpiry(parsed.iso,todayIso):null;
    var status=expiryStatus(days);
    steps.push({step:'3. Validate expiry', detail:parsed?
      ('"'+t.expiryText+'" -> '+parsed.iso+' ('+parsed.precision+' precision), '+status.label):
      ('could not parse "'+(t.expiryText||'')+'" — human correction required, no guess made')});
    var allergens=scanAllergens(t.ingredientsText||'', selectedAllergens||[]);
    var flagged=allergens.filter(function(a){return a.flagged;});
    steps.push({step:'4. Allergen scan', detail:flagged.length?
      flagged.map(function(a){return a.label;}).join(', '):'no selected allergen found in transcribed text'});
    var needsCorrection = !parsed || stats.quality==='blurry' || !t.product;
    steps.push({step:'5. Decide', detail:needsCorrection?
      'Ask human to confirm/correct before saving':'Ready to save to pantry list'});
    return {steps:steps, classification:cls, expiry:{parsed:parsed,days:days,status:status},
            allergens:allergens, flaggedAllergens:flagged, needsCorrection:needsCorrection,
            product:t.product||'', batch:t.batch||''};
  }

  return {parseExpiry:parseExpiry, daysToExpiry:daysToExpiry, expiryStatus:expiryStatus,
          scanAllergens:scanAllergens, analyzePixels:analyzePixels,
          classifyHeuristic:classifyHeuristic, runAgent:runAgent, ALLERGENS:ALLERGENS};
});
