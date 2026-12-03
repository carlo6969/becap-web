/* Be Cap Studio · Ropa — simulador de playeras y sudaderas (2D, vista frente y espalda)
   Colores, tallas, técnicas y precios: ropa/config-ropa.js */
(() => {
const C = window.BECAP_ROPA;
const root = document.getElementById('rpApp');
if (!C || !root) return;
const $ = s => root.querySelector(s);
const $$ = s => [...root.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = n => '$' + Number(n).toLocaleString('es-MX', {maximumFractionDigits: 2});

/* ---------- colores ---------- */
const hex2rgb = h => { h = h.replace('#',''); if (h.length === 3) h = h.replace(/./g, '$&$&'); return [0,2,4].map(i => parseInt(h.substr(i,2),16)); };
const rgb2hex = a => '#' + a.map(v => Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
const mix = (h, to, t) => { const a = hex2rgb(h), b = hex2rgb(to); return rgb2hex(a.map((v,i) => v + (b[i]-v)*t)); };
const lum = h => { const [r,g,b] = hex2rgb(h).map(v => { v/=255; return v<=.03928 ? v/12.92 : ((v+.055)/1.055)**2.4; }); return .2126*r + .7152*g + .0722*b; };
const INK = [['Negro','#151515'],['Blanco','#f7f6f2'],['Amarillo Be Cap','#ffd24a'],['Rojo','#c41f2e'],['Naranja','#e5652a'],['Rosa','#efa6bf'],['Lila','#b6a2d8'],['Celeste','#9bc2e5'],['Azul rey','#2541a6'],['Verde','#2f7a45'],['Dorado','#c9a24a'],['Gris','#8a8c90']];
const autoInk = bg => lum(bg) < .3 ? '#ffd24a' : '#151515';

/* ---------- geometría de las prendas (unidades del dibujo; U = unidades por cm, talla M) ---------- */
const U = { playera: 5.55, sudadera: 5.4 };
const RECT = {
  playera: { frente:[222,132,156,194], pecho:[334,124,50,50], espalda:[216,118,167,222], nuca:[278,82,44,22] },
  sudadera: { frente:[232,210,135,130], pecho:[331,192,49,49], espalda:[219,264,162,184] }
};
const VB = '20 -40 560 590';
const mirror = d => d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (m, x, y) => (600 - x) + ',' + y);
const TEE = {
  body: n => `M250,62 ${n} C380,70 420,80 450,92 C480,112 520,160 540,214 L482,248 C470,232 458,218 448,206 C450,300 452,420 452,516 C380,522 220,522 148,516 C148,420 150,300 152,206 C142,218 130,232 118,248 L60,214 C80,160 120,112 150,92 C180,80 220,70 250,62 Z`,
  neckF: 'C268,98 332,98 350,62', neckB: 'C270,74 330,74 350,62'
};
const HOOD = {
  body: n => `M230,118 ${n} C400,124 425,130 442,140 C480,190 505,330 512,480 L466,484 C460,380 450,300 438,240 C440,320 440,400 440,480 L160,480 C160,400 160,320 162,240 C150,300 140,380 134,484 L88,480 C95,330 120,190 158,140 C175,130 200,124 230,118 Z`,
  neckF: 'C262,134 338,134 370,118', neckB: 'C262,124 338,124 370,118',
  cuffL: 'M88,478 L134,482 L132,530 L90,528 Z', waist: 'M160,478 L440,478 L440,528 C380,532 220,532 160,528 Z',
  hoodBack: 'M220,135 C205,70 240,22 300,20 C360,22 395,70 380,135 Z',
  hoodIn: 'M246,142 C240,92 262,54 300,52 C338,54 360,92 354,142 C348,162 324,176 300,182 C276,176 252,162 246,142 Z',
  hoodOnBack: 'M222,122 C205,60 245,18 300,16 C355,18 395,60 378,122 C372,200 340,246 300,252 C260,246 228,200 222,122 Z'
};
const both = d => [d, mirror(d)];

function silhouette(p, v){
  if (p === 'playera') return [TEE.body(v === 'front' ? TEE.neckF : TEE.neckB)];
  return [HOOD.body(v === 'front' ? HOOD.neckF : HOOD.neckB), ...both(HOOD.cuffL), HOOD.waist, v === 'front' ? HOOD.hoodBack : HOOD.hoodOnBack];
}
const stroke = (d, w, col, op, f) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"${f ? ` filter="url(#${f})"` : ''}/>`;

// Arma el SVG de la prenda. prints = contenido del grupo de estampados (se reemplaza al arrastrar)
function garmentSVG(o){
  const {p, v, col, prints = '', guides = '', id = 'rp'} = o;
  const dark = lum(col.hex) < .12, light = lum(col.hex) > .55;
  const sh = light ? .75 : dark ? 1.25 : 1, hi = dark ? 2.1 : light ? .7 : 1.15;
  const base = col.hex, sil = silhouette(p, v);
  const SD = (d, w, op) => stroke(d, w, '#000', (op*sh).toFixed(3), id+'b');
  const HL = (d, w, op) => stroke(d, w, '#fff', (op*hi).toFixed(3), id+'b2');
  const rib = d => `<path d="${d}" fill="#000" opacity="${(.05*sh).toFixed(3)}"/><path d="${d}" fill="url(#${id}rib)"/>`;
  let under = '', over = '', hook = '', back = '';
  if (p === 'playera'){
    hook = `<path d="M300,60 L300,26 C300,6 327,4 329,22" fill="none" stroke="#8e8e8e" stroke-width="4.2" stroke-linecap="round"/><path d="M301,58 L301,27" stroke="#d9d9d9" stroke-width="1.2" opacity=".8"/>`;
    if (v === 'front'){
      const inner = 'M250,62 C272,55 328,55 350,62 C332,98 268,98 250,62 Z';
      back += `<clipPath id="${id}nk"><path d="${inner}"/></clipPath><path d="${inner}" fill="${mix(base,'#000',.42)}"/>
        <g clip-path="url(#${id}nk)"><path d="M252,74 C280,64 320,64 348,74 L348,84 C320,74 280,74 252,84 Z" fill="#c38c4c"/><path d="M252,74 C280,64 320,64 348,74" stroke="#e2b57a" stroke-width="1.5" fill="none"/>${SD('M256,70 C280,92 320,92 344,70',10,.35)}</g>
        ${stroke('M250,62 C272,55 328,55 350,62', 7, mix(base,'#000',.16), 1)}`;
      over += stroke('M250,62 C268,98 332,98 350,62', 10, mix(base,'#000',.1), 1) + stroke('M253,66 C270,99 330,99 347,66', 1, '#000', .25) + stroke('M245,62 C262,106 338,106 355,62', 1.2, '#000', .18);
    } else {
      over += stroke('M250,62 C270,74 330,74 350,62', 10, mix(base,'#000',.1), 1) + stroke('M246,63 C268,82 332,82 354,63', 1.2, '#000', .18);
    }
    over += SD('M156,212 C186,250 200,300 206,360',22,.16) + SD('M444,212 C414,250 400,300 394,360',22,.16)
      + SD('M225,430 C238,465 242,495 238,516',16,.1) + SD('M378,436 C366,470 362,495 364,516',16,.1)
      + SD('M120,246 C130,232 142,218 152,206',14,.2) + SD('M480,246 C470,232 458,218 448,206',14,.2)
      + SD('M152,206 L150,516',26,.2) + SD('M448,206 L452,516',26,.2) + SD('M148,512 L452,512',12,.14)
      + HL('M300,140 L300,470',120,.05) + HL('M150,100 C120,140 95,180 80,215',18,.1) + HL('M450,100 C480,140 505,180 520,215',18,.1)
      + HL('M210,150 C230,250 240,330 238,420',22,.05)
      + stroke('M150,92 C156,130 156,170 152,206',1.4,'#000',.24) + stroke('M450,92 C444,130 444,170 448,206',1.4,'#000',.24)
      + `<g stroke="#000" stroke-width="1" fill="none" stroke-dasharray="3 3" opacity=".22"><path d="M150,503 C220,509 380,509 450,503"/><path d="M66,202 L124,236"/><path d="M534,202 L476,236"/></g>`;
  } else {
    const hookD = 'M300,24 L300,-4 C300,-26 327,-28 329,-10';
    hook = `<path d="${hookD}" fill="none" stroke="#8e8e8e" stroke-width="4.2" stroke-linecap="round"/>`;
    const cuffs = both(HOOD.cuffL);
    if (v === 'front'){
      back += `<path d="${HOOD.hoodBack}" fill="${mix(base,'#000',.1)}"/>`;
      over += HL('M230,122 C218,70 250,30 300,28',12,.12) + HL('M370,122 C382,70 350,30 300,28',12,.08);
      under += SD('M226,120 C214,70 246,30 300,28',14,.18) + SD('M374,120 C386,70 354,30 300,28',14,.18);
      const pocket = 'M206,362 L394,362 C400,402 414,442 424,480 L176,480 C186,442 200,402 206,362 Z';
      over += `<path d="${HOOD.hoodIn}" fill="${mix(base,'#000',.45)}"/>` + stroke('M258,140 C258,100 274,72 300,70 C326,72 342,100 342,140',20,'#000',.25)
        + SD('M232,150 C270,198 330,198 368,150',26,.24)
        + stroke('M354,140 C348,162 324,178 292,186',13,mix(base,'#fff',.04),1) + stroke('M360,142 C352,168 326,184 292,192',1.2,'#000',.25)
        + stroke('M246,140 C252,162 276,178 308,186',13,mix(base,'#fff',.06),1) + stroke('M240,142 C248,168 274,184 308,192',1.2,'#000',.28)
        + `<path d="${pocket}" fill="none" stroke="#000" stroke-opacity=".3" stroke-width="1.4"/>` + stroke('M206,363 L394,363',1,'#fff',(.12*hi).toFixed(3))
        + `<path d="M210,368 L390,368" stroke="#000" stroke-opacity=".2" stroke-dasharray="3 3" fill="none"/>`
        + SD('M210,364 C202,404 188,444 180,478',9,.3) + SD('M390,364 C398,404 412,444 420,478',9,.3) + SD('M206,364 L394,364',6,.12)
        + HL('M216,372 C210,410 200,446 194,476',6,.12) + HL('M384,372 C390,410 400,446 406,476',6,.12);
    } else {
      under += SD('M232,180 C250,244 280,266 300,268 C320,266 350,244 368,180',18,.24);
      over += `<clipPath id="${id}hb"><path d="${HOOD.hoodOnBack}"/></clipPath><path d="${HOOD.hoodOnBack}" fill="${base}"/><g clip-path="url(#${id}hb)">${noiseR()}</g>`
        + stroke('M300,18 L300,250',1.4,'#000',.26) + stroke('M303,20 L303,248',1,'#000',.14)
        + SD('M226,120 C222,180 250,232 296,248',18,.2) + SD('M374,120 C378,180 350,232 304,248',18,.2)
        + HL('M262,40 C240,70 236,120 250,170',18,.1) + HL('M338,40 C360,70 364,120 350,170',18,.06)
        + stroke(HOOD.hoodOnBack,1.2,'#000',.3) + HL('M226,118 C214,66 250,26 300,24 C350,26 386,66 374,118',8,.12) + stroke('M224,122 C230,196 262,244 300,250 C338,244 370,196 376,122',2,'#fff',(.07*hi).toFixed(3));
    }
    over += SD('M162,244 C150,300 142,380 136,482',20,.22) + SD('M438,244 C450,300 458,380 464,482',20,.22)
      + SD('M98,340 C110,332 126,332 140,342',8,.18) + SD('M502,340 C490,332 474,332 460,342',8,.18)
      + SD('M94,395 C108,388 122,390 136,398',8,.14) + SD('M506,395 C492,388 478,390 464,398',8,.14)
      + SD('M163,250 L161,478',24,.18) + SD('M437,250 L439,478',24,.18) + SD('M170,470 C250,478 350,478 430,470',14,.18)
      + HL('M158,148 C128,200 108,300 100,470',20,.1) + HL('M442,148 C472,200 492,300 500,470',20,.1) + HL('M300,210 L300,450',130,.045)
      + stroke('M158,140 C166,170 166,210 162,240',1.4,'#000',.24) + stroke('M442,140 C434,170 434,210 438,240',1.4,'#000',.24)
      + rib(HOOD.waist) + cuffs.map(rib).join('')
      + stroke('M160,479 L440,479',1.2,'#000',.22) + stroke('M88,479 L134,483',1.2,'#000',.22) + stroke('M512,479 L466,483',1.2,'#000',.22)
      + SD('M164,524 C220,530 380,530 436,524',6,.16);
    if (v === 'front'){
      const cord = lum(base) > .6 ? mix(base,'#000',.06) : mix(base,'#fff',.14);
      over += `<g fill="${mix(base,'#000',.55)}" stroke="#b9b9b9" stroke-width="1.6"><circle cx="282" cy="176" r="3.6"/><circle cx="318" cy="176" r="3.6"/></g>`
        + stroke('M282,178 C279,222 285,262 279,302',5.5,'#000',.25,id+'b3') + stroke('M318,178 C322,226 315,264 322,308',5.5,'#000',.25,id+'b3')
        + stroke('M282,178 C279,222 285,262 279,302',5,cord,1) + stroke('M318,178 C322,226 315,264 322,308',5,cord,1)
        + stroke('M279,302 L278,318',5.4,'#c9c9c9',1) + stroke('M322,308 L323,324',5.4,'#c9c9c9',1);
    }
  }
  const noise = noiseR();
  function noiseR(){ return `<rect x="20" y="-40" width="560" height="590" filter="url(#${id}n)" opacity="${dark ? .42 : light ? .1 : .2}"/>` + (col.jaspe ? `<rect x="20" y="-40" width="560" height="590" filter="url(#${id}j)" opacity=".55"/>` : ''); }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VB}" class="rp-svg">
<defs>
  <clipPath id="${id}c">${sil.map(d => `<path d="${d}"/>`).join('')}</clipPath>
  <filter id="${id}b" filterUnits="userSpaceOnUse" x="-100" y="-140" width="800" height="800"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="${id}b2" filterUnits="userSpaceOnUse" x="-100" y="-140" width="800" height="800"><feGaussianBlur stdDeviation="14"/></filter>
  <filter id="${id}b3" filterUnits="userSpaceOnUse" x="-100" y="-140" width="800" height="800"><feGaussianBlur stdDeviation="2.5"/></filter>
  <filter id="${id}sh" filterUnits="userSpaceOnUse" x="-100" y="-140" width="800" height="800"><feGaussianBlur stdDeviation="12"/></filter>
  <filter id="${id}n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.5" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.3 0 0 0 -.52"/></filter>
  <filter id="${id}j" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.4 .32" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  -2.2 0 0 0 1.05"/></filter>
  <linearGradient id="${id}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="${(.07*hi).toFixed(3)}"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${(.14*sh).toFixed(3)}"/></linearGradient>
  <pattern id="${id}rib" width="5" height="10" patternUnits="userSpaceOnUse"><rect width="1.6" height="10" fill="#000" opacity=".16"/><rect x="2.6" width="1" height="10" fill="#fff" opacity=".06"/></pattern>
</defs>
<g opacity=".2" filter="url(#${id}sh)" transform="translate(6,14)">${sil.map(d => `<path d="${d}"/>`).join('')}</g>
${back}${hook}
<g clip-path="url(#${id}c)">
  ${sil.map(d => `<path d="${d}" fill="${base}"/>`).join('')}
  ${noise}${under}
  <g id="${id}Prints">${prints}</g>
  ${over}
  <rect x="20" y="-40" width="560" height="590" fill="url(#${id}v)"/>
</g>
<g id="${id}Guides">${guides}</g>
</svg>`;
}

/* ---------- estado ---------- */
const PR = () => C.prendas[S.p];
const COL = () => PR().colores[S.col[S.p]];
const ZON = id => PR().zonas.find(z => z.id === id);
const newDesign = o => Object.assign({mode:'none', t1:'', t2:'', font:'Archivo Black', ink:null, size:80, px:.5, py:null, img:null, knock:true, file:null, art:null}, o);
function freshDesigns(){
  const D = {};
  Object.keys(C.prendas).forEach(p => {
    D[p] = {};
    C.prendas[p].zonas.forEach(z => D[p][z.id] = newDesign());
    D[p].frente = newDesign({mode:'text', t1:'BE CAP', t2:'PACHUCA · HGO', size:75});
  });
  return D;
}
function defaults(){
  const col = {}; Object.keys(C.prendas).forEach(p => col[p] = 0);
  const tallas = {}; C.tallas.forEach(t => tallas[t] = 0); tallas.M = 1;
  return {p:'playera', col, v:'front', zone:'frente', tec:'dtf', step:0, D: freshDesigns(), tallas};
}
let S = defaults();
const DZ = (z = S.zone) => S.D[S.p][z];
const inkOf = d => d.ink || autoInk(COL().hex);

/* ---------- arte del diseño (texto → imagen, logo → imagen) ---------- */
const artCache = new Map();
function textArt(d){
  const key = [d.t1, d.t2, d.font, inkOf(d)].join('|');
  if (artCache.has(key)) return artCache.get(key);
  const L = [[d.t1, 150], [d.t2, 80]].filter(l => l[0].trim());
  if (!L.length) return null;
  const c = document.createElement('canvas'), x = c.getContext('2d');
  const fontOf = s => `${s}px "${d.font}", "Archivo Black", sans-serif`;
  const ws = L.map(([t, s]) => { x.font = fontOf(s); return x.measureText(t).width; });
  const pad = 24, gap = 18;
  c.width = Math.ceil(Math.max(...ws) + pad*2);
  c.height = Math.ceil(L.reduce((a, l) => a + l[1]*1.12, 0) + gap*(L.length-1) + pad*2);
  x.fillStyle = inkOf(d); x.textAlign = 'center'; x.textBaseline = 'middle';
  let y = pad;
  L.forEach(([t, s]) => { x.font = fontOf(s); y += s*.56; x.fillText(t, c.width/2, y); y += s*.56 + gap; });
  const a = {src: c.toDataURL('image/png'), w: c.width, h: c.height};
  artCache.set(key, a); return a;
}
function logoArt(d){
  if (!d.img) return null;
  const key = d.img.src.slice(-40) + d.img.src.length + d.knock;
  if (d.art && d.art.key === key) return d.art;
  const im = d.img, k = Math.min(1, 1400 / Math.max(im.naturalWidth, im.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth*k); c.height = Math.round(im.naturalHeight*k);
  const x = c.getContext('2d'); x.drawImage(im, 0, 0, c.width, c.height);
  if (d.knock){
    const id = x.getImageData(0, 0, c.width, c.height), p = id.data;
    for (let i = 0; i < p.length; i += 4){ const m = Math.min(p[i], p[i+1], p[i+2]); if (m > 238) p[i+3] = 0; else if (m > 215) p[i+3] = Math.min(p[i+3], (238 - m) * 11); }
    x.putImageData(id, 0, 0);
  }
  d.art = {key, src: c.toDataURL('image/png'), w: c.width, h: c.height};
  return d.art;
}
const artOf = d => d.mode === 'text' ? textArt(d) : d.mode === 'logo' ? logoArt(d) : null;

// posición y medida del diseño dentro de su zona
function place(p, zid, d, art){
  const [x, y, w, h] = RECT[p][zid], ar = art.h / art.w;
  let dw = w * d.size / 100, dh = dw * ar;
  if (dh > h){ dh = h; dw = dh / ar; }
  const py = d.py == null ? (dh/2) / h : d.py;
  const cx = Math.min(x + w - dw/2, Math.max(x + dw/2, x + w*d.px));
  const cy = Math.min(y + h - dh/2, Math.max(y + dh/2, y + h*py));
  return {x: cx - dw/2, y: cy - dh/2, w: dw, h: dh, cm: [dw / U[p], dh / U[p]]};
}
const cmTxt = c => `${c[0].toFixed(1)} × ${c[1].toFixed(1)} cm`;

function printsFor(p, v){
  return C.prendas[p].zonas.filter(z => z.vista === v).map(z => {
    const d = S.D[p][z.id], art = artOf(d); if (!art) return '';
    const b = place(p, z.id, d, art);
    return `<image data-z="${z.id}" href="${art.src}" x="${b.x.toFixed(1)}" y="${b.y.toFixed(1)}" width="${b.w.toFixed(1)}" height="${b.h.toFixed(1)}" preserveAspectRatio="none" opacity=".97" style="cursor:grab"/>`;
  }).join('');
}
function guidesFor(){
  if (S.step !== 2) return '';
  const z = ZON(S.zone); if (!z || z.vista !== S.v) return '';
  const [x, y, w, h] = RECT[S.p][z.id];
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="none" stroke="#fff" stroke-width="2.4" opacity=".75"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="none" stroke="#151515" stroke-width="1.2" stroke-dasharray="5 4"/>`;
}

/* ---------- interfaz ---------- */
const ICON = {
  dl: '<svg viewBox="0 0 24 24" class="rp-ic"><path d="M12 4v11M7 10l5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  undo: '<svg viewBox="0 0 24 24" class="rp-ic"><path d="M9 14L4 9l5-5M4 9h11a5 5 0 010 10h-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  left: '<svg viewBox="0 0 24 24" class="rp-ic"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  arrow: '<svg viewBox="0 0 24 24" class="rp-ic"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  wa: '<svg viewBox="0 0 24 24" class="rp-ic"><path fill="currentColor" d="M12 2a10 10 0 00-8.6 15.1L2 22l5-1.3A10 10 0 1012 2zm0 18.2a8.2 8.2 0 01-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1112 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.3-.4.3-.4.7-1.3a.5.5 0 000-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 001.8-1.2 2.2 2.2 0 00.1-1.2c0-.1-.2-.2-.5-.3z"/></svg>',
  up: '<svg viewBox="0 0 24 24" class="rp-ic"><path d="M12 20V9M7 14l5-5 5 5M5 4h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};
const STEPS = ['Prenda', 'Color', 'Diseño', 'Cotizar'];
const FONTS = [['Archivo Black','Bloque urbano'],['Graduate','Varsity / universitaria'],['Pirata One','Gótica (old english)'],['Yellowtail','Script / firma'],['Bungee','Display redondeada']];
root.innerHTML = `
<div class="rp-grid">
  <div class="rp-stage" id="rpStage">
    <div class="rp-top">
      <div class="rp-views" id="rpViews"><button data-v="front" class="on">Frente</button><button data-v="back">Espalda</button></div>
      <div class="rp-tools"><button id="rpShot" title="Descargar imagen" aria-label="Descargar imagen">${ICON.dl}</button><button id="rpReset" title="Reiniciar diseño" aria-label="Reiniciar diseño">${ICON.undo}</button></div>
    </div>
    <div class="rp-svgwrap" id="rpSvg"></div>
    <div class="rp-sum" id="rpSum"></div>
    <div class="rp-hint" id="rpHint">Arrastra tu diseño para acomodarlo</div>
  </div>
  <div class="rp-panel">
    <div class="rp-tabs" id="rpTabs">${STEPS.map((s,i) => `<button data-s="${i}"${i ? '' : ' class="on"'}><small>0${i+1}</small>${s}</button>`).join('')}</div>
    <div class="rp-body">
      <div class="rp-step on" data-s="0">
        <p class="rp-l">¿Qué prenda quieres?</p>
        <div class="rp-prendas" id="rpPrendas"></div>
        <p class="rp-l">Técnica de personalización</p>
        <div class="rp-opts" id="rpTec"></div>
        <p class="rp-l">Especificaciones</p>
        <div class="rp-specs" id="rpSpecs"></div>
      </div>
      <div class="rp-step" data-s="1">
        <p class="rp-l" id="rpColT">Colores disponibles</p>
        <div class="rp-sw" id="rpCol"></div>
        <div class="rp-cname" id="rpCname"></div>
      </div>
      <div class="rp-step" data-s="2">
        <p class="rp-l">Zona del estampado</p>
        <div class="rp-zones" id="rpZones"></div>
        <p class="rp-note" id="rpZnote"></p>
        <p class="rp-l">¿Qué quieres poner?</p>
        <div class="rp-opts c3" id="rpMode">
          <button class="rp-opt" data-m="text"><b>Texto</b><small>Frase o nombre</small></button>
          <button class="rp-opt" data-m="logo"><b>Imagen</b><small>Logo, foto o arte</small></button>
          <button class="rp-opt" data-m="none"><b>Nada</b><small>Zona lisa</small></button>
        </div>
        <div id="rpText">
          <div class="rp-field"><label for="rpT1">Línea 1</label><input type="text" id="rpT1" maxlength="22" placeholder="Ej. BE CAP"></div>
          <div class="rp-field"><label for="rpT2">Línea 2 (opcional)</label><input type="text" id="rpT2" maxlength="30" placeholder="Ej. PACHUCA · HGO"></div>
          <div class="rp-field"><label for="rpFont">Tipografía</label><select id="rpFont">${FONTS.map(f => `<option value="${f[0]}">${f[1]}</option>`).join('')}</select></div>
          <p class="rp-l">Color de la tinta</p>
          <div class="rp-sw sm" id="rpInk"></div>
        </div>
        <div id="rpLogo" style="display:none">
          <label class="rp-upl" for="rpFile">${ICON.up}<span id="rpFileL">Sube tu imagen (PNG o JPG). El DTF imprime a todo color.</span></label>
          <input type="file" id="rpFile" accept="image/png,image/jpeg,image/webp" hidden>
          <label class="rp-toggle"><input type="checkbox" id="rpKnock" checked> Quitar fondo blanco</label>
        </div>
        <div id="rpSizeBox">
          <div class="rp-field"><label for="rpSize">Tamaño <span id="rpCm" class="rp-cm"></span></label><input type="range" id="rpSize" min="15" max="100" value="80"></div>
          <div class="rp-row"><button class="rp-mini" id="rpCenter">Centrar</button><button class="rp-mini" id="rpTopB">Subir arriba</button></div>
        </div>
      </div>
      <div class="rp-step" data-s="3">
        <p class="rp-l">Piezas por talla</p>
        <div class="rp-tallas" id="rpTallas"></div>
        <p class="rp-total" id="rpTotal"></p>
        <p class="rp-l">Tu pedido</p>
        <ul class="rp-spec" id="rpSpec"></ul>
        <div class="rp-quote" id="rpQuote"></div>
        <div class="rp-field"><label for="rpName">Tu nombre</label><input type="text" id="rpName" placeholder="Nombre y apellido" autocomplete="name"></div>
        <div class="rp-field"><label for="rpUse">Uso</label><select id="rpUse"><option>Personal / regalo</option><option>Mi marca</option><option>Negocio / uniforme</option><option>Evento</option><option>Equipo deportivo</option></select></div>
        <div class="rp-field"><label for="rpNotes">Comentarios</label><textarea id="rpNotes" placeholder="Fecha que lo necesitas, detalles de tu diseño…"></textarea></div>
        <p class="rp-note">Si subiste una imagen, mándanosla también por WhatsApp en buena calidad para imprimirla.</p>
      </div>
    </div>
    <div class="rp-foot">
      <button class="rp-btn ghost" id="rpPrev" aria-label="Paso anterior">${ICON.left}</button>
      <button class="rp-btn y" id="rpNext"></button>
      <a class="rp-btn y" id="rpWa" href="#" target="_blank" rel="noopener" style="display:none">${ICON.wa} Cotizar por WhatsApp</a>
    </div>
  </div>
</div>`;

/* ---------- dibujo ---------- */
function draw(){
  $('#rpSvg').innerHTML = garmentSVG({p: S.p, v: S.v, col: COL(), prints: printsFor(S.p, S.v), guides: guidesFor()});
  $$('#rpViews button').forEach(b => b.classList.toggle('on', b.dataset.v === S.v));
  const zs = PR().zonas.filter(z => artOf(S.D[S.p][z.id]));
  $('#rpSum').innerHTML = [PR().nombre + ' · ' + COL().n, C.tecnicas.find(t => t.id === S.tec).nombre, zs.length ? zs.map(z => z.nombre).join(' + ') : 'Sin estampado'].map(t => `<span>${esc(t)}</span>`).join('');
  const hasHere = PR().zonas.some(z => z.vista === S.v && artOf(S.D[S.p][z.id]));
  $('#rpHint').style.opacity = S.step === 2 && hasHere ? 1 : 0;
}
function redrawPrints(){ const g = $('#rpPrints'); if (g) g.innerHTML = printsFor(S.p, S.v); const gg = $('#rpGuides'); if (gg) gg.innerHTML = guidesFor(); }

/* ---------- pasos ---------- */
function setStep(i){
  S.step = Math.max(0, Math.min(3, i));
  $$('#rpTabs button').forEach(b => b.classList.toggle('on', +b.dataset.s === S.step));
  $$('.rp-step').forEach(s => s.classList.toggle('on', +s.dataset.s === S.step));
  $('#rpPrev').style.visibility = S.step ? 'visible' : 'hidden';
  const last = S.step === 3;
  $('#rpNext').style.display = last ? 'none' : ''; $('#rpWa').style.display = last ? '' : 'none';
  if (!last) $('#rpNext').innerHTML = `Siguiente: ${STEPS[S.step+1]} ${ICON.arrow}`;
  if (S.step === 2){ const z = ZON(S.zone); if (z) S.v = z.vista; }
  if (last) quoteUI();
  draw();
}
$('#rpTabs').onclick = e => { const b = e.target.closest('button'); if (b) setStep(+b.dataset.s); };
$('#rpPrev').onclick = () => setStep(S.step - 1);
$('#rpNext').onclick = () => setStep(S.step + 1);
$('#rpViews').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.v = b.dataset.v; const z = ZON(S.zone); if (z && z.vista !== S.v){ const nz = PR().zonas.find(x => x.vista === S.v); if (nz){ S.zone = nz.id; designUI(); } } draw(); };

/* 01 · prenda y técnica */
function prendaUI(){
  $('#rpPrendas').innerHTML = Object.entries(C.prendas).map(([k, p]) => `<button class="rp-prenda${k === S.p ? ' on' : ''}" data-p="${k}">${garmentSVG({p: k, v: 'front', col: {hex: k === S.p ? COL().hex : '#3a3936'}, id: 'th' + k})}<b>${esc(p.nombre)}</b><small>${esc(p.desc)}</small><span class="rp-pr">${p.precio != null ? 'Desde ' + money(p.precio) : 'Precio por definir'}</span></button>`).join('');
  $('#rpTec').innerHTML = C.tecnicas.map(t => `<button class="rp-opt${t.id === S.tec ? ' on' : ''}" data-t="${t.id}"${t.activa ? '' : ' disabled'}><b>${esc(t.nombre)}</b><small>${esc(t.desc)}</small></button>`).join('');
  $('#rpSpecs').innerHTML = PR().specs.map(s => `<span>${esc(s)}</span>`).join('');
}
$('#rpPrendas').onclick = e => { const b = e.target.closest('button'); if (!b || b.dataset.p === S.p) return; S.p = b.dataset.p; if (!ZON(S.zone)) S.zone = 'frente'; S.v = 'front'; syncUI(); draw(); };
$('#rpTec').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled) return; S.tec = b.dataset.t; prendaUI(); draw(); };

/* 02 · color */
function colorUI(){
  $('#rpColT').textContent = `Colores de ${PR().nombre.toLowerCase()} (${PR().colores.length})`;
  $('#rpCol').innerHTML = PR().colores.map((c, i) => `<button class="rp-swatch${i === S.col[S.p] ? ' on' : ''}${c.jaspe ? ' jaspe' : ''}" data-i="${i}" title="${esc(c.n)}" aria-label="${esc(c.n)}" style="background:${c.hex}"></button>`).join('');
  $('#rpCname').innerHTML = `<b>${esc(COL().n)}</b><span>${esc(PR().nombre)} · tallas ${C.tallas[0]} a ${C.tallas[C.tallas.length-1]}</span>`;
}
$('#rpCol').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.col[S.p] = +b.dataset.i; colorUI(); prendaUI(); inkUI(); draw(); };

/* 03 · diseño */
function zonesUI(){
  $('#rpZones').innerHTML = PR().zonas.map(z => `<button data-z="${z.id}"${z.id === S.zone ? ' class="on"' : ''}>${esc(z.nombre)}${artOf(S.D[S.p][z.id]) ? '<i></i>' : ''}</button>`).join('');
  const z = ZON(S.zone);
  $('#rpZnote').textContent = `${z.nombre} · ${z.vista === 'front' ? 'vista de frente' : 'vista de espalda'} · medida máxima ${z.cm[0]} × ${z.cm[1]} cm (talla M).`;
}
function inkUI(){
  const d = DZ(), cur = inkOf(d).toLowerCase();
  $('#rpInk').innerHTML = INK.map(([n, h]) => `<button class="rp-swatch${h === cur ? ' on' : ''}" data-h="${h}" title="${n}" aria-label="${n}" style="background:${h}"></button>`).join('') + `<label class="rp-swatch rp-custom${INK.some(i => i[1] === cur) ? '' : ' on'}" title="Otro color"><input type="color" id="rpInkC" value="${cur}"></label>`;
}
function designUI(){
  const d = DZ();
  zonesUI();
  $$('#rpMode .rp-opt').forEach(b => b.classList.toggle('on', b.dataset.m === d.mode));
  $('#rpText').style.display = d.mode === 'text' ? '' : 'none';
  $('#rpLogo').style.display = d.mode === 'logo' ? '' : 'none';
  $('#rpSizeBox').style.display = d.mode === 'none' ? 'none' : '';
  $('#rpT1').value = d.t1; $('#rpT2').value = d.t2; $('#rpFont').value = d.font;
  $('#rpKnock').checked = d.knock;
  $('#rpFileL').textContent = d.file ? d.file.name + ' · toca para cambiarla' : 'Sube tu imagen (PNG o JPG). El DTF imprime a todo color.';
  $('#rpSize').value = d.size;
  inkUI(); cmUI();
}
function cmUI(){
  const d = DZ(), a = artOf(d);
  $('#rpCm').textContent = a ? '· ' + cmTxt(place(S.p, S.zone, d, a).cm) : '';
}
const changed = () => { redrawPrints(); cmUI(); zonesUI(); draw(); };
$('#rpZones').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.zone = b.dataset.z; S.v = ZON(S.zone).vista; designUI(); draw(); };
$('#rpMode').onclick = e => { const b = e.target.closest('button'); if (!b) return; const d = DZ(); d.mode = b.dataset.m; if (d.mode === 'text' && !d.t1 && !d.t2) d.t1 = 'BE CAP'; if (d.mode === 'logo' && !d.img) $('#rpFile').click(); designUI(); draw(); };
$('#rpT1').oninput = e => { DZ().t1 = e.target.value; changed(); };
$('#rpT2').oninput = e => { DZ().t2 = e.target.value; changed(); };
$('#rpFont').onchange = async e => { DZ().font = e.target.value; try { await document.fonts.load(`80px "${e.target.value}"`); } catch(_){} changed(); };
$('#rpInk').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; DZ().ink = b.dataset.h; inkUI(); changed(); });
$('#rpInk').addEventListener('input', e => { if (e.target.id === 'rpInkC'){ DZ().ink = e.target.value; changed(); } });
$('#rpInk').addEventListener('change', e => { if (e.target.id === 'rpInkC') inkUI(); });
$('#rpSize').oninput = e => { DZ().size = +e.target.value; redrawPrints(); cmUI(); };
$('#rpCenter').onclick = () => { const d = DZ(); d.px = .5; d.py = .5; redrawPrints(); };
$('#rpTopB').onclick = () => { const d = DZ(); d.px = .5; d.py = null; redrawPrints(); };
$('#rpKnock').onchange = e => { DZ().knock = e.target.checked; changed(); };
$('#rpFile').onchange = e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  if (f.size > 15*1024*1024){ $('#rpFileL').textContent = 'La imagen pesa más de 15 MB. Prueba con una más ligera.'; return; }
  const r = new FileReader();
  r.onload = () => { const im = new Image(); im.onload = () => { const d = DZ(); d.img = im; d.file = f; d.art = null; d.mode = 'logo'; d.size = Math.max(d.size, 70); designUI(); draw(); }; im.onerror = () => { $('#rpFileL').textContent = 'No pudimos abrir esa imagen. Usa PNG o JPG.'; }; im.src = r.result; };
  r.readAsDataURL(f);
};

/* arrastrar el diseño sobre la prenda */
let drag = null;
$('#rpSvg').addEventListener('pointerdown', e => {
  const im = e.target.closest('image[data-z]'); if (!im) return;
  const z = im.dataset.z;
  if (S.step !== 2 || S.zone !== z){ S.zone = z; if (S.step !== 2) setStep(2); designUI(); draw(); return; }
  const svg = $('#rpSvg svg'), m = svg.getScreenCTM().inverse();
  const pt = (ev) => { const p = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(m); return p; };
  const p0 = pt(e), x0 = +im.getAttribute('x'), y0 = +im.getAttribute('y');
  drag = {im, pt, p0, x0, y0, w: +im.getAttribute('width'), h: +im.getAttribute('height'), z};
  im.style.cursor = 'grabbing'; e.preventDefault();
  $('#rpSvg').setPointerCapture(e.pointerId);
});
$('#rpSvg').addEventListener('pointermove', e => {
  if (!drag) return;
  const p = drag.pt(e), [x, y, w, h] = RECT[S.p][drag.z];
  const nx = Math.min(x + w - drag.w, Math.max(x, drag.x0 + p.x - drag.p0.x));
  const ny = Math.min(y + h - drag.h, Math.max(y, drag.y0 + p.y - drag.p0.y));
  drag.im.setAttribute('x', nx.toFixed(1)); drag.im.setAttribute('y', ny.toFixed(1));
  const d = S.D[S.p][drag.z]; d.px = (nx + drag.w/2 - x) / w; d.py = (ny + drag.h/2 - y) / h;
});
const endDrag = () => { if (drag){ drag.im.style.cursor = 'grab'; drag = null; } };
$('#rpSvg').addEventListener('pointerup', endDrag); $('#rpSvg').addEventListener('pointercancel', endDrag);

/* 04 · cotizar */
const pieces = () => C.tallas.reduce((a, t) => a + (S.tallas[t] || 0), 0);
const activeZones = () => PR().zonas.filter(z => artOf(S.D[S.p][z.id]));
function quote(){
  const p = PR(), zs = activeZones(), n = pieces();
  const zp = zs.map(z => (z.precio || {})[S.tec]);
  if (p.precio == null || zp.some(v => v == null) || !n) return null;
  const unit = p.precio + zp.reduce((a, v) => a + v, 0);
  const extra = C.tallas.reduce((a, t) => a + (S.tallas[t] || 0) * ((p.extraTalla || {})[t] || 0), 0);
  return {unit, total: unit * n + extra, extra};
}
function zoneLine(z){
  const d = S.D[S.p][z.id], a = artOf(d), cm = cmTxt(place(S.p, z.id, d, a).cm);
  return d.mode === 'text' ? `${z.nombre}: texto "${[d.t1, d.t2].filter(Boolean).join(' / ')}" · ${FONTS.find(f => f[0] === d.font)[1]} · ${cm}` : `${z.nombre}: imagen${d.file ? ' (' + d.file.name + ')' : ''} · ${cm}`;
}
function quoteUI(){
  $('#rpTallas').innerHTML = C.tallas.map(t => `<div class="rp-talla"><b>${t}</b><div class="rp-qty"><button data-t="${t}" data-d="-1" aria-label="Menos ${t}">−</button><input type="number" inputmode="numeric" min="0" max="999" data-t="${t}" value="${S.tallas[t] || 0}" aria-label="Piezas talla ${t}"><button data-t="${t}" data-d="1" aria-label="Más ${t}">+</button></div></div>`).join('');
  totalsUI();
}
function totalsUI(){
  const n = pieces(), zs = activeZones(), q = quote(), tec = C.tecnicas.find(t => t.id === S.tec);
  $('#rpTotal').textContent = n ? `${n} pieza${n === 1 ? '' : 's'} en total` : 'Agrega al menos una pieza';
  $('#rpSpec').innerHTML = [`<li><span>Prenda</span><b>${esc(PR().nombre)} · ${esc(COL().n)}</b></li>`, `<li><span>Técnica</span><b>${esc(tec.nombre)}</b></li>`,
    ...(zs.length ? zs.map(z => `<li><span>${esc(z.nombre)}</span><b>${esc(zoneLine(z).split(': ').slice(1).join(': '))}</b></li>`) : ['<li><span>Estampado</span><b>Prenda lisa</b></li>'])].join('');
  $('#rpQuote').innerHTML = q ? `<div><span>Precio por pieza</span><b>${money(q.unit)}</b></div>${q.extra ? `<div><span>Extra por tallas</span><b>+${money(q.extra)}</b></div>` : ''}<div class="t"><span>Total estimado</span><b>${money(q.total)}</b></div>`
    : `<div class="t"><span>Precio</span><b>Por definir</b></div><p>Be Cap te cotiza por WhatsApp según la prenda, las zonas y el número de piezas.</p>`;
  $('#rpWa').href = waURL();
}
$('#rpTallas').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const t = b.dataset.t; S.tallas[t] = Math.max(0, Math.min(999, (S.tallas[t] || 0) + +b.dataset.d)); root.querySelector(`#rpTallas input[data-t="${t}"]`).value = S.tallas[t]; totalsUI(); });
$('#rpTallas').addEventListener('input', e => { const t = e.target.dataset.t; if (!t) return; S.tallas[t] = Math.max(0, Math.min(999, parseInt(e.target.value, 10) || 0)); totalsUI(); });
['#rpName', '#rpUse', '#rpNotes'].forEach(s => $(s).addEventListener('input', () => { $('#rpWa').href = waURL(); $('#rpName').classList.remove('err'); }));
function waURL(){
  const zs = activeZones(), q = quote(), tec = C.tecnicas.find(t => t.id === S.tec), n = pieces();
  const tallas = C.tallas.filter(t => S.tallas[t]).map(t => `${t} ×${S.tallas[t]}`).join(', ') || 'por definir';
  const notes = $('#rpNotes').value.trim(), nm = $('#rpName').value.trim();
  const L = [
    `¡Hola Be Cap! ${S.p === 'sudadera' ? '🧥' : '👕'} Diseñé esta ${PR().nombre.toLowerCase()} en Be Cap Studio y quiero cotizarla:`, '',
    `• Prenda: ${PR().nombre} · color ${COL().n}`, `• Técnica: ${tec.nombre}`,
    ...(zs.length ? zs.map(z => '• ' + zoneLine(z)) : ['• Sin estampado (prenda lisa)']),
    `• Tallas: ${tallas}${n ? ` (${n} pz)` : ''}`, `• Uso: ${$('#rpUse').value}`, ...(notes ? [`• Notas: ${notes}`] : []), '',
    q ? `💲 Total estimado: ${money(q.total)} (${money(q.unit)} por pieza)` : '💲 Precio: por definir, quedo atento a su cotización.',
    ...(zs.some(z => S.D[S.p][z.id].mode === 'logo') ? ['', '🎨 Les mando mi imagen en buena calidad por aquí.'] : []),
    ...(nm ? ['', `Nombre: ${nm}`] : [])
  ];
  return `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(L.join('\n'))}`;
}
$('#rpWa').addEventListener('click', e => {
  if (!$('#rpName').value.trim()){ e.preventDefault(); $('#rpName').classList.add('err'); $('#rpName').focus(); return; }
  if (!pieces()){ e.preventDefault(); $('#rpTotal').classList.add('err'); setTimeout(() => $('#rpTotal').classList.remove('err'), 1600); return; }
  $('#rpWa').href = waURL();
});

/* descargar imagen (frente y espalda) */
$('#rpShot').onclick = async () => {
  const W = 1000, H = 1054, c = document.createElement('canvas'); c.width = W*2 + 120; c.height = H + 150;
  const x = c.getContext('2d'); x.fillStyle = '#efe8db'; x.fillRect(0, 0, c.width, c.height);
  const load = svg => new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ko; im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  try {
    for (const [i, v] of ['front', 'back'].entries()){
      const im = await load(garmentSVG({p: S.p, v, col: COL(), prints: printsFor(S.p, v), id: 'ex' + v}).replace('<svg ', `<svg width="${W}" height="${H}" `));
      x.drawImage(im, 40 + i*(W + 40), 40, W, H);
      x.fillStyle = '#6f6a60'; x.font = '700 28px Manrope, system-ui, sans-serif'; x.textAlign = 'center';
      x.fillText(v === 'front' ? 'FRENTE' : 'ESPALDA', 40 + i*(W + 40) + W/2, H + 80);
    }
    x.textAlign = 'left'; x.fillStyle = '#0f0e0c'; x.font = '800 30px Manrope, system-ui, sans-serif';
    x.fillText(`Be Cap Studio · ${PR().nombre} ${COL().n} · ${C.tecnicas.find(t => t.id === S.tec).nombre}`, 40, H + 128);
    const a = document.createElement('a'); a.download = `becap-${S.p}-${COL().n.toLowerCase().replace(/\s+/g, '-')}.png`;
    a.href = c.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove();
  } catch(err){ console.error(err); }
};
$('#rpReset').onclick = () => { const keep = {p: S.p, step: S.step}; S = defaults(); S.p = keep.p; syncUI(); setStep(keep.step); };

function syncUI(){ prendaUI(); colorUI(); designUI(); if (S.step === 3) quoteUI(); }

/* arranque: espera las tipografías para que el texto salga con su letra */
(async () => {
  syncUI(); setStep(0);
  try { await Promise.race([Promise.all(FONTS.map(f => document.fonts.load(`80px "${f[0]}"`))), new Promise(r => setTimeout(r, 2500))]); } catch(e){}
  artCache.clear(); draw(); cmUI();
})();
})();
