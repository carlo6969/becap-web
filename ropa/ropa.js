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

/* ---------- prendas a partir de las fotos (plantillas en ropa/img/) ----------
   Cada plantilla guarda el sombreado de la foto en gris y la silueta en transparencia.
   El color se aplica aquí, así cualquier color nuevo de config-ropa.js funciona solo.
   U = pixeles por cm (talla M); RECT = zonas de estampado en pixeles de la plantilla. */
const BASE = (document.currentScript && document.currentScript.src) ? document.currentScript.src.replace(/ropa\.js.*$/, '') : 'ropa/';
const TPL = { playera: {W:1040, H:1160, U:9.2, vb:[110,110,820,900]}, sudadera: {W:984, H:1392, U:8.0, vb:[30,150,924,1200]} };
const U = { playera: TPL.playera.U, sudadera: TPL.sudadera.U };
const RECT = {
  playera: { frente:[405,315,257,323], pecho:[587,304,83,83], espalda:[369,291,276,368], nuca:[469,253,75,37] },
  sudadera: { frente:[409,491,200,200], pecho:[581,469,72,72], espalda:[355,448,240,272] }
};
const VIEWS = {front:'frente', back:'espalda'};
const tplCache = {}, colCache = new Map();
function loadImg(src){ return new Promise((ok, ko) => { const im = new Image(); im.onload = () => ok(im); im.onerror = ko; im.src = src; }); }
async function tpl(p, v){
  const k = p + v; if (tplCache[k]) return tplCache[k];
  return tplCache[k] = (async () => {
    const f = `${BASE}img/${p}-${VIEWS[v]}`;
    const [im, hg] = await Promise.all([loadImg(f + '.webp'), loadImg(f + '-gancho.webp')]);
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const x = c.getContext('2d'); x.drawImage(im, 0, 0);
    const data = x.getImageData(0, 0, c.width, c.height);
    // sombra para los estampados: solo oscurece donde la tela hace pliegues
    const sh = x.createImageData(c.width, c.height);
    for (let i = 0; i < data.data.length; i += 4){ const s = data.data[i] / 170, g = Math.min(255, Math.round(255 * Math.min(1, s / .97))); sh.data[i] = sh.data[i+1] = sh.data[i+2] = g; sh.data[i+3] = data.data[i+3]; }
    x.putImageData(sh, 0, 0);
    const hc = document.createElement('canvas'); hc.width = c.width; hc.height = c.height; hc.getContext('2d').drawImage(hg, 0, 0);
    return {W: c.width, H: c.height, data, fold: c.toDataURL('image/png'), hang: hc.toDataURL('image/png'), mask: f + '.webp'};
  })();
}
async function colored(p, v, col){
  const k = [p, v, col.hex, !!col.jaspe].join('|'); if (colCache.has(k)) return colCache.get(k);
  const t = await tpl(p, v), [r, g, b] = hex2rgb(col.hex), L = lum(col.hex), light = L > .45, dark = L < .03;
  const c = document.createElement('canvas'); c.width = t.W; c.height = t.H;
  const x = c.getContext('2d'), out = x.createImageData(t.W, t.H), d = t.data.data, o = out.data;
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < d.length; i += 4){
    if (!d[i+3]) continue;
    let s = d[i] / 170; if (light) s = 1 - .72 * (1 - s);
    const hl = (s - 1) * (dark ? 55 : light ? 18 : 38);
    let n = 0; if (col.jaspe) n = (rnd() - .5) * 34 + ((i >> 2) % t.W % 3 === 0 ? 6 : 0);
    o[i] = r*s + hl + n; o[i+1] = g*s + hl + n; o[i+2] = b*s + hl + n; o[i+3] = d[i+3];
  }
  x.putImageData(out, 0, 0);
  const url = c.toDataURL('image/png'); colCache.set(k, url); return url;
}
// Arma el SVG de la prenda (necesita la plantilla y el color ya calculados). prints = estampados.
function garmentSVG(o){
  const {p, v, prints = '', guides = '', id = 'rp', base, t} = o, vb = TPL[p].vb;
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="${vb.join(' ')}" class="rp-svg">
<defs>
  <filter id="${id}sh" x="-10%" y="-10%" width="120%" height="120%"><feDropShadow dx="6" dy="14" stdDeviation="12" flood-color="#2a2014" flood-opacity=".22"/></filter>
  <mask id="${id}gm" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="${t.W}" height="${t.H}"><image href="${base}" width="${t.W}" height="${t.H}"/></mask>
  <mask id="${id}pm" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="0" y="0" width="${t.W}" height="${t.H}"><use href="#${id}Prints"/></mask>
</defs>
<image href="${base}" width="${t.W}" height="${t.H}" filter="url(#${id}sh)"/>
<g mask="url(#${id}gm)"><g id="${id}Prints">${prints}</g></g>
<image href="${t.fold}" width="${t.W}" height="${t.H}" mask="url(#${id}pm)" style="mix-blend-mode:multiply"/>
<image href="${t.hang}" width="${t.W}" height="${t.H}"/>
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
    D[p].frente = newDesign({mode:'text', t1:'BE CAP', t2:'PACHUCA · HGO', size:92});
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
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="none" stroke="#fff" stroke-width="3.4" opacity=".8"/>
    <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="none" stroke="#151515" stroke-width="1.8" stroke-dasharray="7 5"/>`;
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
let drawN = 0;
async function draw(){
  const n = ++drawN, p = S.p, v = S.v, col = COL();
  let t, base;
  try { [t, base] = await Promise.all([tpl(p, v), colored(p, v, col)]); }
  catch(e){ console.error(e); $('#rpSvg').innerHTML = '<p class="rp-err">No se pudo cargar la prenda. Recarga la página.</p>'; return; }
  if (n !== drawN) return;
  $('#rpSvg').innerHTML = garmentSVG({p, v, t, base, prints: printsFor(p, v), guides: guidesFor()});
  $('#rpStage').classList.add('ready');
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
  $('#rpPrendas').innerHTML = Object.entries(C.prendas).map(([k, p]) => `<button class="rp-prenda${k === S.p ? ' on' : ''}" data-p="${k}"><span class="rp-thumb" data-th="${k}"></span><b>${esc(p.nombre)}</b><small>${esc(p.desc)}</small><span class="rp-pr">${p.precio != null ? 'Desde ' + money(p.precio) : 'Precio por definir'}</span></button>`).join('');
  Object.keys(C.prendas).forEach(async k => { const col = C.prendas[k].colores[S.col[k]]; try { const u = await colored(k, 'front', col); const el = root.querySelector(`[data-th="${k}"]`); if (el) el.innerHTML = `<img src="${u}" alt="">`; } catch(e){} });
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
      const [t, base] = await Promise.all([tpl(S.p, v), colored(S.p, v, COL())]);
      const vb = TPL[S.p].vb, h = W * vb[3] / vb[2], sc = Math.min(1, H / h), dw = W*sc, dh = h*sc;
      const im = await load(garmentSVG({p: S.p, v, t, base, prints: printsFor(S.p, v), id: 'ex' + v}).replace('<svg ', `<svg width="${vb[2]}" height="${vb[3]}" `));
      x.drawImage(im, 40 + i*(W + 40) + (W - dw)/2, 40 + (H - dh)/2, dw, dh);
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
