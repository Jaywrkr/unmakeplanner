// Planner compartido por @jaywrkr y Coresolutions. MISMO archivo en los dos repos: si cambias uno, copia al otro.
// Lo propio de cada app (marca, textos, cómo leer cada pieza) va en window.APP, en index.html. Las reglas de la cola, en reglas.js.
(() => {
'use strict';
const A = window.APP;
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MESL = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
const SEM = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const TIPO = { reel: 'Reel', post: 'Post', carrusel: 'Carrusel' };
const PRUEBA = new URLSearchParams(location.search).has('prueba');
const ancho = matchMedia('(min-width:1100px)');

/* ---------- fechas (Guayaquil) ---------- */
const ahora = () => { const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Guayaquil', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value])); return { fecha: `${p.year}-${p.month}-${p.day}`, h: (+p.hour % 24) + p.minute / 60 } };
const hoyF = () => ahora().fecha;
const D = f => new Date(f + 'T12:00:00Z');
const mas = (f, n) => { const d = D(f); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) };
const nd = f => D(f).getUTCDate(), ds = f => D(f).getUTCDay(), nm = f => D(f).getUTCMonth();
const lunes = f => mas(f, -((ds(f) + 6) % 7));
const fd = f => `${SEM[ds(f)]} ${nd(f)} ${MES[nm(f)]}`;

/* ---------- estado ---------- */
let CRUDO = null, P = [], vista = 'hoy', modo = 'semana', base = null;
let FIL = 'libres', TIPO_F = 'todo', RED_F = 'todo', BUSCA = '';
let SEL = null, DEST = null, FORM = null, MOT = [], NOTA = '', SALTO = 0, ARR = null, ocupado = false, error = '', hojaOn = false;
try { modo = localStorage.getItem('planner-modo') === 'mes' ? 'mes' : 'semana' } catch (_) { }

const leerTodo = d => { CRUDO = d; P = d.piezas.map(A.leer).filter(p => p.media.length) };
async function cargar() {
  try { const r = await fetch('/api/programa', { cache: 'no-store' }); const j = await r.json(); if (!r.ok) throw new Error(j.error || 'sin conexión'); leerTodo(j); error = '' }
  catch (e) { error = e.name === 'TypeError' ? 'Sin conexión' : e.message }
}
async function enviar(b) {
  if (PRUEBA) { const e = REGLAS.aplicar(CRUDO, b, ahora()); if (e) throw new Error(e); leerTodo(CRUDO); return }
  const r = await fetch('/api/programa', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error || 'no se guardó'); leerTodo(j);
}

/* ---------- consultas ---------- */
const pz = id => P.find(p => p.id === id);
const enDia = f => P.find(p => p.fecha === f && (p.estado === 'elegida' || p.estado === 'publicada'));
const libre = f => f >= hoyF() && !enDia(f);
const siguienteLibre = () => { let f = hoyF(); for (let i = 0; i < 400; i++, f = mas(f, 1)) if (!enDia(f)) return f };
const destino = () => DEST && libre(DEST) ? DEST : siguienteLibre();
const FILTROS = {
  libres: ['Libres', p => p.estado === 'banco'], gustan: ['Me gustan', p => p.estado === 'banco' && p.gusta],
  cambio: ['Por rehacer', p => p.estado === 'cambio'], publicadas: ['Publicadas', p => p.estado === 'publicada'], descartadas: ['Descartadas', p => p.estado === 'descartada'],
};
const deRed = p => !A.redes || RED_F === 'todo' || p.red === RED_F;
const buscable = p => norm([p.idea, p.cap, p.tema, TIPO[p.tipo]].join(' '));
function lista() {
  let l = P.filter(p => FILTROS[FIL][1](p) && deRed(p) && (TIPO_F === 'todo' || p.tipo === TIPO_F) && (!BUSCA || buscable(p).includes(norm(BUSCA))));
  if (FIL === 'publicadas') return l.sort((a, b) => b.fecha.localeCompare(a.fecha));
  return A.nuevosPrimero ? l.reverse() : l;
}
/* propuesta para hoy: primero lo que te gusta, sin repetir el tema ni el formato de lo último que salió */
function propuesta() {
  const ult = P.filter(p => p.fecha && p.fecha <= hoyF()).sort((a, b) => b.fecha.localeCompare(a.fecha)).slice(0, 4);
  const temas = ult.map(p => p.tema).filter(Boolean), tipo = ult[0] && ult[0].tipo;
  const l = P.filter(p => p.estado === 'banco'); if (A.nuevosPrimero) l.reverse();
  l.sort((a, b) => (!!b.gusta - !!a.gusta) || (temas.includes(a.tema) - temas.includes(b.tema)) || ((a.tipo === tipo) - (b.tipo === tipo)));
  return l.length ? l[SALTO % l.length] : null;
}

/* ---------- pedazos ---------- */
const im = p => `<span class=im><img src="${esc(p.portada)}" alt="" loading=lazy>${p.gusta && p.estado === 'banco' ? '<i class=gu>Me gusta</i>' : ''}</span>`;
const etq = p => [TIPO[p.tipo] + (p.tipo === 'carrusel' ? ` · ${p.media.length} láminas` : ''), A.redes && p.red ? A.redes[p.red] : '', p.tema].filter(Boolean).join(' · ');
const puedeCompartir = (() => { try { return matchMedia('(pointer:coarse)').matches && !!navigator.canShare && navigator.canShare({ files: [new File([''], 'x.jpg', { type: 'image/jpeg' })] }) } catch (_) { return false } })();
const guardarTxt = p => puedeCompartir && !(p.pdf) ? 'Guardar en Fotos' : 'Descargar' + (p.pdf ? ' PDF' : '');
function grande(p) {
  const arr = ['banco', 'elegida'].includes(p.estado) ? `draggable=true data-arr="${p.id}"` : '';
  if (p.tipo === 'reel') return `<div class=ver ${arr}><video src="${esc(p.media[0])}" poster="${esc(p.portada)}" autoplay muted loop playsinline controls preload=metadata draggable=false></video></div>`;
  if (p.media.length > 1) return `<div class=ver ${arr}><div class=pags id=pags>${p.media.map(u => `<img src="${esc(u)}" alt="" draggable=false>`).join('')}</div><div class=lam><button data-lam=-1 aria-label="Lámina anterior">‹</button><span id=nlam>1 / ${p.media.length}</span><button data-lam=1 aria-label="Lámina siguiente">›</button></div></div>`;
  return `<div class=ver ${arr}><img src="${esc(p.media[0])}" alt="" draggable=false></div>`;
}
const B = (acc, txt, cls = '', extra = '') => `<button class="btn ${cls}" data-acc=${acc} ${extra}>${txt}</button>`;
function mini() {                                       // 3 semanas para elegir día cuando no está el calendario grande
  const h = hoyF(), l = lunes(h), t = destino(); let s = '<div class=mini>' + [1, 2, 3, 4, 5, 6, 0].map(i => `<span class=d>${SEM[i]}</span>`).join('');
  for (let i = 0; i < 28; i++) { const f = mas(l, i); s += f < h ? '<span></span>' : enDia(f) ? `<span class=oc title="${esc(enDia(f).idea)}">${nd(f)}</span>` : `<button data-dest="${f}" aria-pressed=${f === t} aria-label="${fd(f)}">${nd(f)}</button>` }
  return s + '</div>';
}
function formulario(p) {
  const c = FORM === 'cambio';
  return `<div class=form><b>${c ? '¿Qué hay que cambiar?' : '¿Por qué la descartas?'}</b>
  <div class=chips>${A.motivos[FORM].map(m => `<button data-mot="${esc(m)}" aria-pressed=${MOT.includes(m)}>${esc(m)}</button>`).join('')}</div>
  <textarea id=nota maxlength=600 placeholder="${c ? 'Cuéntale a Claude cómo la quieres' : 'Opcional: qué no te gustó'}">${esc(NOTA)}</textarea>
  <div class=acc>${B(FORM, c ? 'Enviar pedido' : 'Descartar', 'pri')}<button class=btn data-cancelar>Cancelar</button></div></div>`;
}
const pedidoTxt = x => [x.motivos.join(' · '), x.nota].filter(Boolean).map(esc).join('<br>') || 'Sin motivo anotado';
function acciones(p, donde) {
  if (FORM) return formulario(p);
  const cop = `<button class=btn data-copiar=cap>Copiar caption</button>${p.cap2 ? `<button class=btn data-copiar=cap2>Caption TikTok</button>` : ''}`;
  const pedir = `<button class=btn data-form=cambio>Pedir cambio</button>`, desc = `<button class=btn data-form=descartar>Descartar</button>`;
  if (donde === 'propuesta') return `<div class=acc>${B('elegir', 'Usar esta hoy', 'pri todo', `data-f=${hoyF()}`)}<button class=btn data-otra>Otra propuesta</button><button class=btn data-ban>Elegir del banco</button>${pedir}${desc}</div>`;
  if (p.estado === 'banco') { const f = destino(), cal = !(vista === 'plan' && ancho.matches);
    return `${cal ? mini() : ''}<div class=acc>${B('elegir', `Poner el ${fd(f)}`, 'pri todo', `data-f=${f}`)}</div>
    <div class=acc>${B('gusta', p.gusta ? 'Te gusta' : 'Me gusta', '', `aria-pressed=${!!p.gusta}`)}${cop}${pedir}${desc}</div>` }
  if (p.estado === 'elegida') return `<div class=acc><button class="btn pri" data-guardar>${guardarTxt(p)}</button>${cop}${B('publique', 'Ya la publiqué')}${B('cancelar', 'Devolver al banco')}${pedir}${desc}</div>`;
  if (p.estado === 'cambio') return `<div class=acc><button class="btn pri todo" data-form=cambio>Editar pedido</button>${B('recuperar', 'Devolver al banco')}${desc}</div>`;
  if (p.estado === 'descartada') return `<div class=acc>${B('recuperar', 'Devolver al banco', 'todo')}</div>`;
  return `<div class=acc><button class=btn data-guardar>${guardarTxt(p)}</button>${cop}</div>`;
}
function ficha(p, donde) {
  const h = hoyF(), e = p.estado === 'elegida' ? (p.fecha < h ? `Era para el ${fd(p.fecha)} · sin marcar` : p.fecha === h ? 'Va hoy' : `Va el ${fd(p.fecha)}`) : p.estado === 'publicada' ? `Publicada el ${fd(p.fecha)}` : donde === 'propuesta' ? 'Propuesta para hoy' : '';
  return `<div class=ficha data-ficha="${p.id}">${grande(p)}<div class=info>
  ${e ? `<div class=est><i class=punto></i>${e}</div>` : ''}<p class=et>${esc(etq(p))}</p><h2>${esc(p.idea)}</h2>
  ${p.estado === 'cambio' && !FORM ? `<div class=pedido>${pedidoTxt(p.pedido)}</div>` : ''}${p.estado === 'descartada' && p.descarte ? `<div class=pedido>${pedidoTxt(p.descarte)}</div>` : ''}
  <div class=decidir style="display:contents">${acciones(p, donde)}</div>
  <p class=cap>${esc(p.cap)}</p>${p.fuente ? `<p class=fuente>${esc(p.fuente)}</p>` : ''}
  ${donde === 'panel' ? '<p class=teclas>← → otra pieza · G me gusta · C cambio · X descartar · Enter poner</p>' : ''}</div></div>`;
}

/* ---------- filtros ---------- */
function filtros() {
  const tipos = ['reel', 'post', 'carrusel'];
  return `<div class=tabs>${Object.entries(FILTROS).map(([k, [t, f]]) => `<button data-fil=${k} aria-pressed=${FIL === k}>${t}<small>${P.filter(p => f(p) && deRed(p)).length}</small></button>`).join('')}</div>
  <div class=filtros>${A.redes ? `<div class=seg>${[['todo', 'Las dos'], ...Object.entries(A.redes)].map(([k, t]) => `<button data-red=${k} aria-pressed=${RED_F === k}>${t}</button>`).join('')}</div>` : ''}
  <div class=seg>${[['todo', 'Todo'], ...tipos.map(t => [t, TIPO[t] + (t === 'carrusel' ? 'es' : 's')])].map(([k, t]) => `<button data-tipo=${k} aria-pressed=${TIPO_F === k}>${t}</button>`).join('')}</div>
  <input class=buscar id=busca type=search placeholder="Buscar" aria-label="Buscar en el banco" autocomplete=off value="${esc(BUSCA)}">
  ${FIL === 'cambio' && P.some(FILTROS.cambio[1]) ? '<button class=btn data-pedidos style="min-height:38px">Copiar pedidos para Claude</button>' : ''}</div>`;
}
const nada = () => `<p class=vacio>${BUSCA ? `Nada con «${esc(BUSCA)}».` : { libres: 'No quedan piezas libres. Pídele más a Claude.', gustan: 'Marca «Me gusta» en las que quieras tener a mano.', cambio: 'No has pedido cambios.', publicadas: 'Todavía nada publicado.', descartadas: 'Nada descartado.' }[FIL]}</p>`;
const tarjeta = p => `<button class=card data-ver="${p.id}" aria-current=${SEL === p.id} ${p.estado === 'banco' ? `draggable=true data-arr="${p.id}"` : ''}>${im(p)}<span class=et>${TIPO[p.tipo]}${p.estado === 'publicada' ? ' · ' + fd(p.fecha) : A.redes && p.red ? ' · ' + A.redes[p.red] : ''}</span><span class=tx>${esc(p.idea)}</span></button>`;

/* ---------- vistas ---------- */
function vHoy() {
  const h = hoyF(), p = enDia(h), q = p || propuesta();
  const sueltas = P.filter(x => x.estado === 'elegida' && x.fecha < h).sort((a, b) => a.fecha.localeCompare(b.fecha));
  return `<div class=hoyv><div class=cab><h1>Hoy</h1><span class=et>${fd(h)}</span></div>
  ${q ? ficha(q, p ? 'hoy' : 'propuesta') : '<p class=vacio>El banco está vacío. Pídele piezas a Claude.</p>'}
  ${sueltas.length ? `<div class=sueltas><p class=et>Pasaron sin marcar · ¿se publicaron?</p>${sueltas.map(x => `<div class=suelta><span class=im><img src="${esc(x.portada)}" alt="" style="width:100%;height:100%;object-fit:cover"></span><p>${esc(x.idea)}<br><span class=et>${fd(x.fecha)}</span></p>${B('publique', 'Sí, se publicó', '', `data-id="${x.id}"`)}${B('cancelar', 'No, al banco', '', `data-id="${x.id}"`)}</div>`).join('')}</div>` : ''}</div>`;
}
function dia(f, mesActual) {
  const h = hoyF(), p = enDia(f), c = `${f === h ? ' hoy' : ''}${f < h ? ' ido' : ''}${mesActual !== null && nm(f) !== mesActual ? ' fuera' : ''}`;
  const n = `<span class=n><b>${nd(f)}</b>${f === h ? 'hoy' : nd(f) === 1 || ds(f) === 1 ? MES[nm(f)] : ''}</span>`;
  if (p) return `<button class="dia${c}${SEL === p.id ? ' act' : ''}" data-ver="${p.id}" ${p.estado === 'elegida' ? `draggable=true data-arr="${p.id}" data-de="${f}"` : ''} ${f >= h ? `data-dia="${f}"` : ''}>${n}${`<span class=im><img src="${esc(p.portada)}" alt="" loading=lazy></span>`}<span class=et>${p.estado === 'publicada' ? 'Publicada' : f < h ? 'Sin marcar' : TIPO[p.tipo]}${A.redes && p.red ? ' · ' + A.redes[p.red] : ''}</span><span class=tx>${esc(p.idea)}</span></button>`;
  if (f < h) return `<div class="dia${c}">${n}</div>`;
  return `<button class="dia libre${c}${destino() === f ? ' dest' : ''}" data-dest="${f}" data-dia="${f}" aria-label="Elegir ${fd(f)}">${n}<span class=mas>${destino() === f ? 'Aquí va' : 'Elegir'}</span></button>`;
}
function calendario() {
  const h = hoyF(); base = base || h; let ini, n, tit, mes = null;
  if (modo === 'mes') { const p1 = base.slice(0, 8) + '01'; mes = nm(p1); ini = lunes(p1); const fin = mas(mas(p1, 31).slice(0, 8) + '01', -1); n = Math.ceil((Math.round((D(fin) - D(ini)) / 864e5) + 1) / 7) * 7; tit = `${MESL[mes]} ${p1.slice(0, 4)}` }
  else { ini = lunes(base); n = 14; const f = mas(ini, 13); tit = `${nd(ini)} ${MES[nm(ini)]} – ${nd(f)} ${MES[nm(f)]}` }
  return `<div class=cab><h1>${tit}</h1><div class=seg><button data-modo=semana aria-pressed=${modo === 'semana'}>Semana</button><button data-modo=mes aria-pressed=${modo === 'mes'}>Mes</button></div>
  <div class=seg><button data-ir=-1 aria-label="Anterior">‹</button><button data-ir=0>Hoy</button><button data-ir=1 aria-label="Siguiente">›</button></div></div>
  <div class=sem>${[1, 2, 3, 4, 5, 6, 0].map(i => `<span class=et>${SEM[i]}</span>`).join('')}</div>
  <div class="cal ${modo}">${Array.from({ length: n }, (_, i) => dia(mas(ini, i), mes)).join('')}</div>`;
}
function navPieza(l) {
  const i = l.findIndex(p => p.id === SEL);
  return `<div class=nav><button class=btn data-paso=-1 aria-label="Pieza anterior">‹</button><button class=btn data-paso=1 aria-label="Pieza siguiente">›</button><span class=et>${i >= 0 ? `${i + 1} de ${l.length}` : `${l.length} en la lista`}</span>${hojaOn ? '<button class=btn data-cerrar>Cerrar</button>' : ''}</div>`;
}
function panel() {
  const l = lista(); if (!pz(SEL)) SEL = l.length ? l[0].id : null; const p = pz(SEL);
  return `${filtros()}${navPieza(l)}${p ? ficha(p, 'panel') : nada()}${vista === 'plan' ? `<div class=tira id=tira>${l.map(x => `<button data-ver="${x.id}" aria-current=${SEL === x.id} ${x.estado === 'banco' ? `draggable=true data-arr="${x.id}"` : ''} title="${esc(x.idea)}">${im(x)}</button>`).join('')}</div>` : ''}`;
}
function vPlan() {
  if (ancho.matches) return `<div class=mesa><section class=izq>${calendario()}</section><aside class=der data-banco>${panel()}</aside></div>`;
  const h = hoyF();
  return `<div class=cab><h1>Planner</h1><span class=et>Una pieza por día</span></div><div class=lista>${Array.from({ length: 28 }, (_, i) => { const f = mas(h, i), p = enDia(f);
    return `<button class="fila${i ? '' : ' hoy'}" ${p ? `data-ver="${p.id}"` : `data-para="${f}"`}><span class=n><b>${nd(f)}</b>${i ? SEM[ds(f)] : 'hoy'}</span><span class=q>${p ? `<span class=im><img src="${esc(p.portada)}" alt="" loading=lazy></span><span><b>${esc(p.idea)}</b><span class=et>${esc(etq(p))}</span></span>` : '<span class=mas>+ Elegir del banco</span>'}</span></button>` }).join('')}</div>`;
}
function vBanco() {
  const l = lista(), g = l.length ? `<div class=grid id=grid>${l.map(tarjeta).join('')}</div>` : nada();
  if (ancho.matches) return `<div class=mesa><section class=izq><div class=cab><h1>Banco</h1></div>${g}</section><aside class=der>${panel()}</aside></div>`;
  return `<div class=cab><h1>Banco</h1></div>${DEST && libre(DEST) ? `<div class=destino>Eligiendo para el ${fd(DEST)}<button class=btn data-sindest>Quitar</button></div>` : ''}${filtros()}${g}`;
}
/* ---------- pintar (guarda scroll y cursor) ---------- */
function pintar(centrar) {
  const sc = ['#tira', '#grid'].map(s => [s, $(s) && $(s).scrollLeft, $(s) && $(s).scrollTop]), foco = document.activeElement && document.activeElement.id, cur = foco === 'busca' ? $('#busca').selectionStart : null;
  const vid = $('main video'), t = vid ? [vid.getAttribute('src'), vid.currentTime, vid.muted] : null;
  $('main').innerHTML = !CRUDO ? `<p class=vacio>${error ? 'No pude cargar: ' + esc(error) + '.' : 'Cargando…'}</p>${error ? '<button class=btn data-recargar>Reintentar</button>' : ''}` : vista === 'hoy' ? vHoy() : vista === 'plan' ? vPlan() : vBanco();
  $$('[data-v]').forEach(b => b.setAttribute('aria-current', b.dataset.v === vista));
  $('#sync').textContent = PRUEBA ? 'Prueba' : error || '';
  sc.forEach(([s, x, y]) => { if ($(s) && x !== null) { $(s).scrollLeft = x; $(s).scrollTop = y } });
  if (centrar) { const a = $('#tira [aria-current=true]') || $('#grid [aria-current=true]'); if (a) a.scrollIntoView({ block: 'nearest', inline: 'center' }) }
  if (cur !== null && $('#busca')) { $('#busca').focus(); $('#busca').setSelectionRange(cur, cur) }
  const v2 = $('main video'); if (v2 && t && v2.getAttribute('src') === t[0]) { v2.currentTime = t[1]; v2.muted = t[2] }
  if (hojaOn) { const p = pz(SEL), y = $('#hoja').scrollTop; if (p) { $('#hoja').innerHTML = navPieza(lista()) + ficha(p, 'hoja'); $('#hoja').scrollTop = centrar ? 0 : y } else cerrar() }
  lamina();
}
function lamina() { $$('.pags').forEach(g => g.onscroll = () => { const n = g.parentElement.querySelector('#nlam'); n.textContent = `${Math.round(g.scrollLeft / g.clientWidth) + 1} / ${g.children.length}` }) }
function aviso(t, deshacer) { const a = $('#aviso'); a.innerHTML = `<span>${esc(t)}</span>${deshacer ? `<button data-deshacer="${deshacer}">Deshacer</button>` : ''}`; a.hidden = false; clearTimeout(aviso.t); aviso.t = setTimeout(() => a.hidden = true, deshacer ? 7000 : 3500) }
function limpiarForm() { FORM = null; MOT = []; NOTA = '' }
function seleccionar(id) { SEL = id; limpiarForm(); if (!ancho.matches) { hojaOn = true; $('#hoja').hidden = $('#velo').hidden = false; document.body.style.overflow = 'hidden' } pintar(true) }
function cerrar() { hojaOn = false; $('#hoja').hidden = $('#velo').hidden = true; $('#hoja').innerHTML = ''; document.body.style.overflow = ''; limpiarForm() }
function paso(n) { const l = lista(); if (!l.length) return; const i = l.findIndex(p => p.id === SEL); seleccionar(l[i < 0 ? 0 : (i + n + l.length) % l.length].id) }
function ir(v) { cerrar(); vista = v; if (v !== 'hoy' && ancho.matches) { const p = pz(SEL); if (!p) SEL = null } pintar(true); scrollTo(0, 0) }

/* ---------- guardar ---------- */
const MSJ = { elegir: b => b.fecha === hoyF() ? 'Lista. La ves en Hoy.' : `Puesta el ${fd(b.fecha)}.`, mover: b => `Movida al ${fd(b.fecha)}.`, cancelar: () => 'Devuelta al banco.', publique: () => 'Anotada como publicada.', gusta: b => b.valor ? 'Guardada en «Me gustan».' : 'Ya no está en «Me gustan».', cambio: () => 'Pedido guardado. Queda en «Por rehacer».', descartar: () => 'Descartada.', recuperar: () => 'De vuelta en el banco.' };
async function guardar(b, boton) {
  if (ocupado) return; ocupado = true; document.body.classList.add('ocupado');
  const l = lista(), i = l.findIndex(p => p.id === b.id), txt = boton && boton.innerHTML; if (boton) boton.textContent = 'Guardando…'; else aviso('Guardando…');
  try {
    await enviar(b); limpiarForm(); if (b.accion === 'elegir') DEST = null;
    aviso(MSJ[b.accion](b), b.accion === 'descartar' ? b.id : null);
    if (SEL === b.id && ['elegir', 'cambio', 'descartar', 'recuperar'].includes(b.accion)) {      // pasa sola a la siguiente para seguir revisando
      const q = lista(), s = q[Math.min(Math.max(i, 0), q.length - 1)]; SEL = s ? s.id : null;
      if (hojaOn && b.accion === 'elegir') cerrar();
    }
    ocupado = false; document.body.classList.remove('ocupado'); pintar(true);
  } catch (e) { ocupado = false; document.body.classList.remove('ocupado'); if (boton) boton.innerHTML = txt; aviso(e.name === 'TypeError' ? 'Sin conexión. No se guardó.' : `No se guardó: ${e.message}.`); if (!boton) pintar() }
}
async function bajar(p, b) {
  const t = b.textContent; b.disabled = true; b.textContent = 'Preparando…';
  try {
    const fs = []; for (const [i, u] of (p.pdf ? [p.pdf] : p.media).entries()) { const r = await fetch(u); if (!r.ok) throw 0; const bl = await r.blob(), ext = u.split('.').pop(); fs.push(new File([bl], `${A.archivo}-${p.id}${p.media.length > 1 && !p.pdf ? '-' + (i + 1) : ''}.${ext}`, { type: bl.type })) }
    if (puedeCompartir && navigator.canShare({ files: fs })) await navigator.share({ files: fs });
    else { for (const f of fs) { const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; document.body.append(a); a.click(); a.remove(); await new Promise(r => setTimeout(r, 250)) } aviso(fs.length > 1 ? `Descargados ${fs.length} archivos.` : 'Descargado.') }
  } catch (e) { if (e.name !== 'AbortError') aviso('No se pudo preparar el archivo.') }
  b.disabled = false; b.textContent = t;
}
async function copiar(t, b) { try { await navigator.clipboard.writeText(t); const o = b.textContent; b.textContent = 'Copiado'; setTimeout(() => b.textContent = o, 1400) } catch (_) { aviso('No se pudo copiar.') } }
const pedidosTxt = () => `Rehaz estas piezas de ${A.nombre} (repo ${A.repo}). Están en «Por rehacer» del planner:\n\n` + P.filter(p => p.estado === 'cambio').map(p => `- ${p.id} · ${p.idea}\n  Pedido: ${[p.pedido.motivos.join(', '), p.pedido.nota].filter(Boolean).join('. ')}`).join('\n');

/* ---------- clics ---------- */
document.addEventListener('click', e => {
  if (e.target.id === 'velo') { cerrar(); return pintar() }
  const t = e.target.closest('button'); if (!t || ocupado) return; const d = t.dataset, f = t.closest('[data-ficha]'), p = f && pz(f.dataset.ficha);
  if (d.v) return ir(d.v);
  if ('recargar' in d) return cargar().then(() => pintar());
  if (d.deshacer) return guardar({ id: d.deshacer, accion: 'recuperar' }).then(() => { SEL = d.deshacer; pintar(true) });
  if ('cerrar' in d) { cerrar(); return pintar() }
  if (d.fil) { FIL = d.fil; limpiarForm(); if (ancho.matches) { const l = lista(); SEL = l.length ? l[0].id : null } return pintar() }
  if (d.tipo || d.red) { if (d.tipo) TIPO_F = d.tipo; else RED_F = d.red; if (ancho.matches) { const l = lista(); SEL = l.length ? l[0].id : null } return pintar() }
  if (d.modo) { modo = d.modo; try { localStorage.setItem('planner-modo', modo) } catch (_) { } return pintar() }
  if (d.ir) { const n = +d.ir; base = !n ? hoyF() : modo === 'mes' ? mas(base.slice(0, 8) + '15', n * 30).slice(0, 8) + '01' : mas(base, n * 7); return pintar() }
  if (d.dest) { DEST = d.dest; return pintar() }
  if ('sindest' in d) { DEST = null; return pintar() }
  if (d.para) { DEST = d.para; FIL = 'libres'; return ir('banco') }
  if ('ban' in d) { DEST = hoyF(); FIL = 'libres'; return ir(ancho.matches ? 'plan' : 'banco') }
  if ('otra' in d) { SALTO++; limpiarForm(); return pintar() }
  if (d.ver) return seleccionar(d.ver);
  if (d.paso) return paso(+d.paso);
  if (d.lam) { const g = t.closest('.ver').querySelector('.pags'); return g.scrollTo({ left: (Math.round(g.scrollLeft / g.clientWidth) + +d.lam) * g.clientWidth, behavior: 'smooth' }) }
  if (d.form) return abrirForm(d.form, p);
  if (d.mot) { MOT = MOT.includes(d.mot) ? MOT.filter(x => x !== d.mot) : [...MOT, d.mot]; t.setAttribute('aria-pressed', MOT.includes(d.mot)); return }
  if ('cancelar' in d) { limpiarForm(); return pintar() }
  if ('pedidos' in d) return copiar(pedidosTxt(), t);
  if (d.copiar) return copiar(p[d.copiar], t);
  if ('guardar' in d) return bajar(p, t);
  if (d.acc) { const b = { id: d.id || p.id, accion: d.acc }; if (d.f) b.fecha = d.f; if (d.acc === 'gusta') b.valor = !p.gusta;
    if (d.acc === 'cambio' || d.acc === 'descartar') { b.motivos = MOT; b.nota = NOTA.trim(); if (d.acc === 'cambio' && !MOT.length && !b.nota) { aviso('Elige un motivo o escribe qué cambiar.'); return $$('#nota').pop().focus() } }
    return guardar(b, t) }
});
function abrirForm(k, p) { FORM = k; MOT = k === 'cambio' && p.pedido ? [...p.pedido.motivos] : []; NOTA = k === 'cambio' && p.pedido ? p.pedido.nota : ''; pintar(); const n = $$('#nota').pop(); if (n && ancho.matches) n.focus(); else if (n) n.closest('.form').scrollIntoView({ block: 'center' }) }
document.addEventListener('input', e => { if (e.target.id === 'nota') NOTA = e.target.value; if (e.target.id === 'busca') { BUSCA = e.target.value; if (ancho.matches) { const l = lista(); SEL = l.length ? l[0].id : null } pintar() } });

/* ---------- arrastrar y soltar ---------- */
const soltar = e => { if (!ARR) return null; const c = e.target.closest && e.target.closest('[data-dia]');
  if (c) { const f = c.dataset.dia, q = enDia(f); if (f === ARR.de) return null; return !q || (ARR.de && ARR.de >= hoyF() && q.estado === 'elegida') ? c : null }
  const b = e.target.closest && e.target.closest('[data-banco]'); return b && ARR.de ? b : null };
const sinSobre = x => $$('.sobre').forEach(s => { if (s !== x) s.classList.remove('sobre') });
document.addEventListener('dragstart', e => { const s = e.target.closest && e.target.closest('[data-arr]'); if (!s || ocupado) return; const p = pz(s.dataset.arr);
  ARR = { id: p.id, de: p.estado === 'elegida' ? p.fecha : null }; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', p.id); const i = s.querySelector('.im img'); if (i) e.dataTransfer.setDragImage(i, 20, 20) });
document.addEventListener('dragend', () => { ARR = null; sinSobre() });
document.addEventListener('dragover', e => { const d = soltar(e); sinSobre(d); if (!d) return; e.preventDefault(); e.dataTransfer.dropEffect = 'move'; d.classList.add('sobre') });
document.addEventListener('drop', e => { const d = soltar(e); if (!d) return; e.preventDefault(); const { id, de } = ARR; sinSobre(); ARR = null;
  guardar(d.dataset.dia ? { id, accion: de ? 'mover' : 'elegir', fecha: d.dataset.dia } : { id, accion: 'cancelar' }) });

/* ---------- teclado ---------- */
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (FORM) { limpiarForm(); return pintar() } if (hojaOn) { cerrar(); return pintar() } if (document.activeElement) document.activeElement.blur(); return }
  if (/INPUT|TEXTAREA/.test(e.target.tagName)) { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && FORM) $(`.form [data-acc]`).click(); return }
  if (e.metaKey || e.ctrlKey || e.altKey || ocupado) return; const v = { 1: 'hoy', 2: 'plan', 3: 'banco' }[e.key]; if (v) return ir(v);
  if (e.key === '/' && $('#busca')) { e.preventDefault(); return $('#busca').focus() }
  if (vista === 'hoy' || !ancho.matches || FORM) return; const k = e.key.toLowerCase();
  if (k === 'arrowright' || k === 'arrowleft') { if (e.target.tagName === 'VIDEO') return; e.preventDefault(); return paso(k === 'arrowright' ? 1 : -1) }
  const s = { g: '[data-acc=gusta]', c: '[data-form=cambio]', x: '[data-form=descartar]', enter: '[data-acc=elegir]' }[k], b = s && $('.der ' + s);
  if (b && !(k === 'enter' && e.target.tagName === 'BUTTON')) { e.preventDefault(); b.click() }
});

/* ---------- arranque ---------- */
const tabs = [['hoy', 'Hoy'], ['plan', 'Planner'], ['banco', 'Banco']];
document.body.innerHTML = `<div id=app><header><span class=marca>${A.marca}</span><nav>${tabs.map(([k, t], i) => `<button data-v=${k}>${t}<span class=kbd>${i + 1}</span></button>`).join('')}</nav><span class=sync id=sync></span></header>
${PRUEBA ? '<div class=prueba>Modo prueba: lo que muevas no se guarda.</div>' : ''}<main></main><p class=pie>${A.version}</p>
<nav class=abajo>${tabs.map(([k, t]) => `<button data-v=${k}>${t}</button>`).join('')}</nav><div id=velo hidden></div><div id=hoja hidden role=dialog aria-modal=true></div></div><div id=aviso hidden role=status></div>`;
$('header').insertAdjacentHTML('beforeend', `<span class="et kbd" style="margin-left:0">${A.version}</span>`);
ancho.addEventListener('change', () => { cerrar(); pintar() });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !PRUEBA && !FORM && !ocupado) cargar().then(() => pintar()) });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => { });
pintar(); cargar().then(() => { if (ancho.matches) vista = 'plan'; pintar(true) });
})();
