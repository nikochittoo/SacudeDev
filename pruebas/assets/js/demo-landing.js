/* =============================================
   SACUDE DEVS — Demo conceptual: Landing Page (preventa)
   Todo ocurre en el navegador: no hay servidor ni se guarda nada.
   La landing y el panel de campaña comparten el mismo estado.
   ============================================= */
(function () {
  'use strict';

  const isNarrow = () => window.matchMedia('(max-width: 1079px)').matches;
  const SYS_REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ─────────── Utilidades ─────────── */
  const pad = (n) => String(n).padStart(2, '0');
  const money = (n) => '$' + Number(n).toLocaleString('es-AR');
  const pct1 = (n) => (Math.round(n * 10) / 10).toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
  const ahora = () => new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' });

  function track(name, params) { if (typeof window.gtag === 'function') window.gtag('event', name, params || {}); }
  const tracked = {};
  function trackOnce(name) { if (!tracked[name]) { tracked[name] = true; track(name); } }

  function el(tag, props) {
    const node = document.createElement(tag);
    Object.entries(props || {}).forEach(([key, value]) => {
      if (value === false || value == null) return;
      if (key === 'class') node.className = value;
      else if (key === 'text') node.textContent = value;
      else node.setAttribute(key, value === true ? '' : value);
    });
    for (let i = 2; i < arguments.length; i++) {
      [].concat(arguments[i]).forEach((child) => { if (child != null) node.append(child); });
    }
    return node;
  }

  const $ = (id) => document.getElementById(id);
  const stage = $('stage');
  const lp = $('lp');
  const scrollEl = $('lpScroll');
  const toastEl = $('lpToast');
  const paneContenido = $('paneContenido');
  const paneDiseno = $('paneDiseno');
  const paneLeads = $('paneLeads');
  const paneResultados = $('paneResultados');


  /* ─────────── Datos de la demo (producto ficticio) ─────────── */
  const COLORES = {
    arena:   { nombre: 'Arena',   base: '#D9C7A3', dark: '#B7A47F' },
    grafito: { nombre: 'Grafito', base: '#3C4350', dark: '#232831' },
    verde:   { nombre: 'Verde',   base: '#3E7C5A', dark: '#2B5A41' }
  };
  const PALETAS = { naranja: ['Naranja', '#F97316'], azul: ['Azul', '#2563EB'], verde: ['Verde', '#16A34A'], violeta: ['Violeta', '#7C3AED'], rosa: ['Rosa', '#DB2777'] };
  const PACKS = {
    uno: { nombre: 'Kuma Individual', desc: '1 termo + cable USB-C', base: 79900 },
    dos: { nombre: 'Pack x2', desc: '2 termos: uno para vos y otro para regalar', base: 139900, destacado: true }
  };
  const FAQS = [
    ['¿Cuándo llega mi Kuma?', 'Lo enviamos cuando cierra la preventa y lo recibís en unas semanas. Te avisamos por mail en cada paso.'],
    ['¿Y si no me convence?', 'Tenés 30 días para devolverlo, sin vueltas y con reintegro completo.'],
    ['¿Cuánto dura la batería?', 'Con una carga mantiene la temperatura hasta 24 horas, según la que elijas.'],
    ['¿Se puede usar con agua fría?', 'Sí. Kuma mantiene frío o caliente: vos elegís el modo desde la tapa.'],
    ['¿Tiene garantía?', 'Sí, un año de garantía por cualquier defecto de fabricación.']
  ];

  function tempInfo(t) {
    if (t <= 45) return '🍵 Ideal para infusiones suaves';
    if (t <= 60) return '🫖 Ideal para té verde y hierbas';
    if (t <= 70) return '☕ Ideal para café';
    if (t <= 80) return '🧉 La temperatura del mate perfecto';
    return '🔥 Para infusiones intensas';
  }
  const tempColor = (t) => 'hsl(' + Math.round(200 - (t - 40) / 50 * 190) + ' 85% 52%)';


  /* ─────────── Estado compartido ─────────── */
  let cfg, oferta, diseno, prod, stats, leads, endAt, form, formDone, lastLead, seqLead;

  function initState() {
    cfg = {
      titulos: { A: 'Tu agua, siempre a la temperatura justa.', B: 'Se acabó el mate lavado.' },
      activa: 'A',
      bajada: 'Kuma es el termo inteligente que mantiene tu mate, té o café exactamente como te gusta, hasta 24 horas.',
      cta: 'Reservar mi Kuma'
    };
    oferta = { activa: true, pct: 10, dias: 12 };
    endAt = Date.now() + oferta.dias * 86400000 + 4 * 3600000 + 23 * 60000;
    diseno = { color: 'naranja', tema: 'claro', animaciones: true };
    prod = { temp: 80, color: 'arena', pack: 'uno' };
    stats = { A: { visitas: 640, leads: 19 }, B: { visitas: 608, leads: 27 } };
    seqLead = 1;
    leads = [];
    [['Lucía M.', 'lucia@ejemplo.com', 'dos', 'verde', 'B', 'Hace 2 h'], ['Santiago R.', 'santi@ejemplo.com', 'uno', 'grafito', 'B', 'Hace 5 h'],
     ['Carla P.', 'carla@ejemplo.com', 'uno', 'arena', 'A', 'Ayer'], ['Diego F.', 'diego@ejemplo.com', 'dos', 'grafito', 'A', 'Ayer'],
     ['Marina T.', 'marina@ejemplo.com', 'uno', 'verde', 'B', 'Ayer']]
      .forEach((x) => { leads.push({ id: 'L' + (seqLead++), nombre: x[0], email: x[1], pack: x[2], color: x[3], variante: x[4], hora: x[5], nuevo: false }); });
    form = { nombre: '', email: '' };
    formDone = false;
    lastLead = null;
  }

  const precioFinal = (packId) => (oferta.activa && oferta.pct > 0 ? Math.round(PACKS[packId].base * (1 - oferta.pct / 100) / 100) * 100 : PACKS[packId].base);
  const totalVisitas = () => stats.A.visitas + stats.B.visitas;
  const totalLeads = () => stats.A.leads + stats.B.leads;
  const conv = (v) => (stats[v].visitas ? stats[v].leads / stats[v].visitas * 100 : 0);


  /* ─────────── Aviso breve y movimiento ─────────── */
  let toastTimer = null;
  let panelToastTimer = null;
  function toast(msg) {
    clearTimeout(panelToastTimer);   // un aviso explícito tiene prioridad sobre uno diferido
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2600);
  }
  function panelToast(msg) { clearTimeout(panelToastTimer); panelToastTimer = setTimeout(() => toast(msg), 450); }

  const sinMovimiento = () => SYS_REDUCE || !diseno.animaciones;
  function applyMotion() {
    lp.classList.toggle('no-motion', sinMovimiento());
    if (sinMovimiento()) scrollEl.querySelectorAll('.reveal').forEach((n) => n.classList.add('is-in'));
  }


  /* ─────────── Landing: portada ─────────── */
  function renderTitulo(animate) {
    const h = $('lpTitulo');
    const palabras = cfg.titulos[cfg.activa].trim().split(/\s+/);
    h.className = animate && !sinMovimiento() ? '' : 'no-anim';
    const nodos = [];
    palabras.forEach((w, i) => {
      if (i) nodos.push(' ');
      nodos.push(el('span', { class: 'lp-word' + (i === palabras.length - 1 ? ' is-accent' : ''), style: '--i:' + i, text: w }));
    });
    h.replaceChildren(...nodos);
  }

  function renderTextos() {
    $('lpBajada').textContent = cfg.bajada;
    ['lpHeroCta', 'lpStickyCta'].forEach((id) => { $(id).textContent = cfg.cta; });
  }

  function renderBanner() {
    $('lpBanner').textContent = oferta.activa && oferta.pct > 0 ? '🎁 ' + oferta.pct + '% de descuento en la preventa · Envío gratis a todo el país' : '';
  }

  function cuentaRegresiva() {
    const ms = Math.max(0, endAt - Date.now());
    const d = Math.floor(ms / 86400000);
    const h = Math.floor(ms % 86400000 / 3600000);
    const m = Math.floor(ms % 3600000 / 60000);
    const s = Math.floor(ms % 60000 / 1000);
    return d + 'd ' + pad(h) + ':' + pad(m) + ':' + pad(s);
  }

  function renderPill() {
    const pill = $('lpPill');
    if (oferta.activa) pill.replaceChildren(el('span', { class: 'dot', 'aria-hidden': 'true' }), el('span', null, 'Preventa abierta · cierra en ', el('span', { class: 'cd', text: cuentaRegresiva() })));
    else pill.replaceChildren(el('span', { text: 'Preventa cerrada · sumate a la lista de espera' }));
  }
  setInterval(() => { const cd = lp.querySelector('.lp-pill .cd'); if (cd) cd.textContent = cuentaRegresiva(); }, 1000);

  /* Producto (SVG) */
  const TERMO_SVG = '<svg class="lp-termo" viewBox="0 0 200 330" role="img" aria-label="Termo Kuma con display de temperatura">' +
    '<g class="steam" aria-hidden="true"><path d="M82 34 q-10 -16 0 -32"/><path d="M100 34 q-10 -18 0 -36"/><path d="M118 34 q-10 -16 0 -32"/></g>' +
    '<rect class="dark" x="68" y="38" width="64" height="30" rx="9"/>' +
    '<rect class="body" x="48" y="62" width="104" height="256" rx="30"/>' +
    '<rect class="dark" x="48" y="118" width="104" height="16"/>' +
    '<rect class="hi" x="60" y="146" width="12" height="150" rx="6"/>' +
    '<circle class="screen" cx="100" cy="226" r="40"/>' +
    '<circle class="ring" cx="100" cy="226" r="40" pathLength="100" transform="rotate(-90 100 226)"/>' +
    '<text class="num" x="100" y="234">80°</text></svg>';

  function renderProducto() {
    const c = COLORES[prod.color];
    lp.style.setProperty('--termo', c.base);
    lp.style.setProperty('--termo-dark', c.dark);
    const pct = (prod.temp - 40) / 50 * 100;
    lp.style.setProperty('--temp-color', tempColor(prod.temp));
    lp.style.setProperty('--pct', String(Math.round(pct)));
    const svg = $('lpProduct').querySelector('svg');
    if (!svg) return;
    svg.querySelector('.num').textContent = prod.temp + '°';
    svg.querySelector('.ring').style.strokeDasharray = Math.max(8, Math.round(pct)) + ' 100';
    svg.querySelector('.steam').style.setProperty('--steam', String(Math.min(.9, .15 + (prod.temp - 40) / 60)));
    $('lpTempVal').textContent = prod.temp + ' °C';
    $('lpDialNum').textContent = prod.temp + '°';
    $('lpTempHint').textContent = tempInfo(prod.temp);
    $('lpTemp').value = String(prod.temp);
    $('lpTemp').setAttribute('aria-valuetext', prod.temp + ' grados: ' + tempInfo(prod.temp));
  }

  function buildSwatches() {
    $('lpSwatches').replaceChildren(...Object.keys(COLORES).map((k) => {
      const input = el('input', { type: 'radio', name: 'lpColor', value: k, 'aria-label': COLORES[k].nombre });
      input.checked = prod.color === k;
      return el('label', { class: 'lp-swatch', title: COLORES[k].nombre, style: '--sw:' + COLORES[k].base }, input, el('span'));
    }));
  }

  $('lpSwatches').addEventListener('change', (e) => { if (e.target.name === 'lpColor') { prod.color = e.target.value; renderProducto(); syncForm(); } });
  $('lpTemp').addEventListener('input', (e) => { prod.temp = Number(e.target.value); renderProducto(); });


  /* ─────────── Landing: packs, preguntas ─────────── */
  function renderPacks() {
    $('lpPacksSub').textContent = oferta.activa && oferta.pct > 0 ? 'Con ' + oferta.pct + '% de descuento de preventa: pagás cuando lo enviamos.' : 'Pagás cuando lo enviamos.';
    $('lpPacks').replaceChildren(...Object.keys(PACKS).map((k) => {
      const p = PACKS[k];
      const input = el('input', { type: 'radio', name: 'lpPack', value: k });
      input.checked = prod.pack === k;
      const conDto = oferta.activa && oferta.pct > 0;
      return el('label', { class: 'lp-pack' }, input, el('span', null,
        p.destacado ? el('i', { class: 'tag', style: 'font-style:normal', text: 'Más elegido' }) : null,
        el('b', { text: p.nombre }), el('small', { text: p.desc }),
        el('div', { class: 'lp-price' }, el('strong', { text: money(precioFinal(k)) }), conDto ? el('s', { text: money(p.base) }) : null)));
    }));
    $('lpStickyPrice').textContent = 'desde ' + money(precioFinal('uno'));
  }
  $('lpPacks').addEventListener('change', (e) => { if (e.target.name === 'lpPack') { prod.pack = e.target.value; syncForm(); } });

  function buildFaq() {
    $('lpFaq').replaceChildren(...FAQS.map((x, i) => {
      const q = el('button', { type: 'button', class: 'lp-faq-q', 'aria-expanded': 'false', 'aria-controls': 'lpFaqA' + i }, x[0], el('i', { 'aria-hidden': 'true', text: '+' }));
      const item = el('div', { class: 'lp-faq-item' }, q, el('div', { class: 'lp-faq-a', id: 'lpFaqA' + i, role: 'region' }, el('div', null, el('p', { text: x[1] }))));
      q.addEventListener('click', () => {
        const abierto = item.classList.toggle('is-open');
        q.setAttribute('aria-expanded', String(abierto));
      });
      return item;
    }));
  }


  /* ─────────── Landing: reserva (formulario) ─────────── */
  function mini(name, items, actual, label) {
    return el('div', { class: 'lp-field' }, el('fieldset', null, el('legend', { text: label }),
      el('div', { class: 'lp-mini', role: 'radiogroup', 'aria-label': label }, items.map((k) => {
        const input = el('input', { type: 'radio', name: name, value: k[0] });
        input.checked = actual === k[0];
        return el('label', null, input, el('span', { text: k[1] }));
      }))));
  }

  function buildForm() {
    const wrap = $('lpFormWrap');
    if (formDone) { renderFormDone(); return; }
    const nombre = el('input', { class: 'lp-input', type: 'text', id: 'lpNombre', maxlength: '40', autocomplete: 'off', placeholder: 'Ej: Lucía', 'aria-describedby': 'lpNombreErr' });
    const email = el('input', { class: 'lp-input', type: 'email', id: 'lpEmail', maxlength: '60', autocomplete: 'off', placeholder: 'tunombre@ejemplo.com', 'aria-describedby': 'lpEmailErr' });
    nombre.value = form.nombre; email.value = form.email;
    nombre.addEventListener('input', () => { form.nombre = nombre.value; clearErr('lpNombre'); });
    email.addEventListener('input', () => { form.email = email.value; clearErr('lpEmail'); });
    [nombre, email].forEach((i) => i.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); enviar(); } }));
    const campo = (id, label, input) => el('div', { class: 'lp-field' }, el('label', { for: id, text: label }), input, el('p', { class: 'lp-err', id: id + 'Err', role: 'alert', hidden: true }));
    const submit = el('button', { type: 'button', class: 'lp-btn', id: 'lpEnviar' });
    submit.textContent = cfg.cta;
    submit.addEventListener('click', enviar);
    const packItems = Object.keys(PACKS).map((k) => [k, PACKS[k].nombre]);
    const colorItems = Object.keys(COLORES).map((k) => [k, COLORES[k].nombre]);
    const grupo = (name, items, actual, label) => { const n = mini(name, items, actual, label); n.addEventListener('change', (e) => { if (e.target.name === 'lpFPack') prod.pack = e.target.value; if (e.target.name === 'lpFColor') prod.color = e.target.value; renderProducto(); renderPacks(); syncForm(); }); return n; };

    wrap.replaceChildren(el('div', { class: 'lp-form' },
      el('div', null, el('p', { class: 'lp-eyebrow', style: 'color:inherit;opacity:.85', text: 'Reservá el tuyo' }), el('h2', { text: oferta.activa ? 'Sumate a la preventa' : 'Sumate a la lista de espera' }),
        el('p', { class: 'lp-sub', text: oferta.activa && oferta.pct > 0 ? 'Dejanos tus datos y asegurá tu ' + oferta.pct + '% de descuento.' : 'Dejanos tus datos y te avisamos apenas haya stock.' })),
      el('p', { class: 'lp-note', text: 'Es una demo: no ingreses datos reales. Nada se envía ni se guarda.' }),
      el('div', { class: 'lp-row2' }, campo('lpNombre', 'Tu nombre', nombre), campo('lpEmail', 'Tu email', email)),
      grupo('lpFPack', packItems, prod.pack, 'Pack'),
      grupo('lpFColor', colorItems, prod.color, 'Color'),
      submit));
  }

  function syncForm() {
    $('lpFormWrap').querySelectorAll('input[name="lpFPack"]').forEach((i) => { i.checked = i.value === prod.pack; });
    $('lpFormWrap').querySelectorAll('input[name="lpFColor"]').forEach((i) => { i.checked = i.value === prod.color; });
    $('lpPacks').querySelectorAll('input[name="lpPack"]').forEach((i) => { i.checked = i.value === prod.pack; });
    $('lpSwatches').querySelectorAll('input[name="lpColor"]').forEach((i) => { i.checked = i.value === prod.color; });
  }

  const ERR = { lpNombre: 'Escribí tu nombre.', lpEmail: 'Escribí un email válido (ej: nombre@ejemplo.com).' };
  function showErr(id) { const i = $(id); const e = $(id + 'Err'); if (i) i.setAttribute('aria-invalid', 'true'); if (e) { e.textContent = ERR[id]; e.hidden = false; } }
  function clearErr(id) { const i = $(id); const e = $(id + 'Err'); if (i) i.removeAttribute('aria-invalid'); if (e) e.hidden = true; }

  function enviar() {
    const malos = [];
    if (form.nombre.trim().length < 2) malos.push('lpNombre');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(form.email.trim())) malos.push('lpEmail');
    ['lpNombre', 'lpEmail'].forEach(clearErr);
    if (malos.length) { malos.forEach(showErr); $(malos[0]).focus(); return; }

    const l = { id: 'L' + (seqLead++), nombre: form.nombre.trim(), email: form.email.trim(), pack: prod.pack, color: prod.color, variante: cfg.activa, hora: ahora(), nuevo: true };
    leads.unshift(l);
    stats[cfg.activa].leads++;
    lastLead = l;
    formDone = true;
    form = { nombre: '', email: '' };
    renderFormDone();
    renderKpis(); renderLeads(); renderResultados();
    toast('🎉 ¡Reserva confirmada! (demo)');
    track('demo_landing_lead', { variante: l.variante });
  }

  function renderFormDone() {
    const l = lastLead;
    const otra = el('button', { type: 'button', class: 'lp-btn is-ghost', text: 'Reservar otro' });
    otra.addEventListener('click', () => { formDone = false; buildForm(); const n = $('lpNombre'); if (n) n.focus({ preventScroll: true }); });
    $('lpFormWrap').replaceChildren(el('div', { class: 'lp-ok' },
      el('div', { class: 'big', 'aria-hidden': 'true', text: '🎉' }),
      el('h2', { id: 'lpOkTitle', tabindex: '-1', text: '¡Listo, ' + l.nombre + '!' }),
      el('p', { text: 'Reservaste tu ' + PACKS[l.pack].nombre + ' en color ' + COLORES[l.color].nombre + '. En una landing real te llegaría un email a ' + l.email + ' con los próximos pasos.' }),
      otra));
    const t = $('lpOkTitle'); if (t) t.focus({ preventScroll: true });
    if (!sinMovimiento()) confetti();
  }

  function confetti() {
    const card = lp.querySelector('.lp-reserva-card');
    const colores = ['#FFFFFF', '#FDE68A', '#FCA5A5', '#A7F3D0', '#BFDBFE'];
    const caja = el('div', { class: 'lp-confetti', 'aria-hidden': 'true' }, Array.from({ length: 28 }, () =>
      el('i', { style: '--c:' + colores[Math.floor(Math.random() * colores.length)] + ';left:' + Math.round(Math.random() * 100) + '%;--dl:' + (Math.random() * .5).toFixed(2) + 's;--r:' + Math.round(Math.random() * 360) + 'deg' })));
    card.append(caja);
    setTimeout(() => caja.remove(), 2600);
  }


  /* ─────────── Landing: movimiento al hacer scroll y navegación ─────────── */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
      if (e.target.classList.contains('lp-spec')) contar(e.target.querySelector('b'));
    });
  }, { root: scrollEl, threshold: 0.15 }) : null;

  function observarReveals() {
    scrollEl.querySelectorAll('.reveal').forEach((n) => { if (io && !sinMovimiento()) io.observe(n); else n.classList.add('is-in'); });
  }

  function contar(b) {
    if (!b || sinMovimiento()) return;
    const destino = Number(b.dataset.count);
    const t0 = performance.now();
    (function paso(t) {
      const k = Math.min(1, (t - t0) / 1300);
      b.textContent = String(Math.round(destino * (1 - Math.pow(1 - k, 3))));
      if (k < 1) requestAnimationFrame(paso);
    })(t0);
  }

  const stickyBtn = $('lpStickyCta');
  const sticky = $('lpSticky');
  function actualizarSticky() {
    const hero = $('lp-inicio');
    const reserva = $('lp-reserva');
    const visible = scrollEl.scrollTop > hero.offsetHeight * 0.7 && scrollEl.scrollTop + scrollEl.clientHeight < reserva.offsetTop + 60;
    sticky.classList.toggle('is-on', visible);
    sticky.setAttribute('aria-hidden', String(!visible));
    stickyBtn.tabIndex = visible ? 0 : -1;
  }
  let tick = false;
  scrollEl.addEventListener('scroll', () => { if (tick) return; tick = true; requestAnimationFrame(() => { actualizarSticky(); tick = false; }); }, { passive: true });

  function irA(id) {
    const t = $(id);
    if (t) scrollEl.scrollTo({ top: t.offsetTop - $('lpNav').offsetHeight + 1, behavior: sinMovimiento() ? 'auto' : 'smooth' });
  }

  scrollEl.addEventListener('click', (e) => {
    const go = e.target.closest('[data-go]');
    const res = e.target.closest('[data-reservar]');
    if (go) { e.preventDefault(); irA(go.dataset.go); return; }
    if (res) {
      if (formDone) { formDone = false; buildForm(); }
      irA('lp-reserva');
      setTimeout(() => { const n = $('lpNombre'); if (n) n.focus({ preventScroll: true }); }, sinMovimiento() ? 0 : 600);
    }
  });

  /* Un poco de parallax con el mouse en la portada (solo con mouse y con movimiento activo) */
  const hero = $('lp-inicio');
  const puedeHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  hero.addEventListener('mousemove', (e) => {
    if (!puedeHover || sinMovimiento()) return;
    const r = hero.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - .5;
    const y = (e.clientY - r.top) / r.height - .5;
    hero.querySelectorAll('.lp-blob').forEach((b, i) => { b.style.translate = (x * (i ? -30 : 40)) + 'px ' + (y * (i ? -20 : 30)) + 'px'; });
  }, { passive: true });


  /* ─────────── Panel: resumen y pestañas ─────────── */
  function renderKpis() {
    $('kpiVis').textContent = totalVisitas().toLocaleString('es-AR');
    $('kpiLeads').textContent = String(totalLeads());
    $('kpiConv').textContent = pct1(totalLeads() / totalVisitas() * 100);
    const nuevos = leads.filter((l) => l.nuevo).length;
    ['pnBadge', 'swBadge'].forEach((id) => { const b = $(id); b.textContent = String(nuevos); b.hidden = nuevos === 0; });
  }

  function setPanelTab(which) {
    [['contenido', 'tabContenido', paneContenido], ['diseno', 'tabDiseno', paneDiseno], ['leads', 'tabLeads', paneLeads], ['resultados', 'tabResultados', paneResultados]].forEach((x) => {
      $(x[1]).setAttribute('aria-selected', String(x[0] === which));
      x[2].hidden = x[0] !== which;
    });
    if (which === 'leads') { renderLeads(); leads.forEach((l) => { l.nuevo = false; }); renderKpis(); }
    if (which === 'resultados') renderResultados();
  }
  [['tabContenido', 'contenido'], ['tabDiseno', 'diseno'], ['tabLeads', 'leads'], ['tabResultados', 'resultados']].forEach((x) => $(x[0]).addEventListener('click', () => setPanelTab(x[1])));


  /* ─────────── Panel: contenido ─────────── */
  function campo(label, control, id) { return el('div', { class: 'pc-field' }, el('label', { for: id, text: label }), control); }
  const fila = (texto, control) => el('div', { class: 'st-row' }, el('span', { text: texto }), control);

  function buildPanelContenido() {
    const tA = el('input', { class: 'pc-input', type: 'text', id: 'pcTA', maxlength: '70', value: cfg.titulos.A });
    const tB = el('input', { class: 'pc-input', type: 'text', id: 'pcTB', maxlength: '70', value: cfg.titulos.B });
    const bajada = el('textarea', { class: 'pc-textarea', id: 'pcBajada', maxlength: '180' });
    bajada.value = cfg.bajada;
    const cta = el('input', { class: 'pc-input', type: 'text', id: 'pcCta', maxlength: '28', value: cfg.cta });
    const radio = (v) => { const i = el('input', { type: 'radio', name: 'pcVar', value: v }); i.checked = cfg.activa === v; return el('label', { class: 'pc-radio' }, i, el('span', null, 'Titular ' + v, el('small', { text: 'Mostrar este' }))); };
    const sw = el('button', { type: 'button', class: 'pn-switch', role: 'switch', 'aria-checked': String(oferta.activa), 'aria-label': 'Oferta de preventa: ' + (oferta.activa ? 'activa' : 'inactiva'), 'data-oferta-sw': '1' }, el('span'));
    const nPct = el('label', { class: 'pn-price' }, el('input', { type: 'number', min: '0', max: '50', step: '1', inputmode: 'numeric', value: String(oferta.pct), 'aria-label': 'Porcentaje de descuento', 'data-oferta': 'pct' }), '%');
    const nDias = el('label', { class: 'pn-price' }, el('input', { type: 'number', min: '0', max: '60', step: '1', inputmode: 'numeric', value: String(oferta.dias), 'aria-label': 'Días que le quedan a la preventa', 'data-oferta': 'dias' }), 'días');

    paneContenido.replaceChildren(
      el('section', { class: 'st-card' },
        el('h3', { text: 'Titular (test A/B)' }),
        el('p', { text: 'Escribí dos titulares y elegí cuál se muestra. En Resultados ves cuál convierte más.' }),
        el('div', { class: 'pc-var-pick', role: 'radiogroup', 'aria-label': 'Titular que se muestra' }, radio('A'), radio('B')),
        campo('Titular A', tA, 'pcTA'), campo('Titular B', tB, 'pcTB')),
      el('section', { class: 'st-card' },
        el('h3', { text: 'Mensaje' }),
        el('p', { text: 'El texto de apoyo y el botón principal.' }),
        campo('Bajada', bajada, 'pcBajada'), campo('Texto del botón', cta, 'pcCta')),
      el('section', { class: 'st-card' },
        el('h3', { text: 'Oferta de preventa' }),
        el('p', { text: 'Cambia los precios, el banner y la cuenta regresiva.' }),
        fila('Oferta activa', sw), fila('Descuento', nPct), fila('Termina en', nDias)));
  }

  paneContenido.addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'pcTA' || t.id === 'pcTB') {
      const v = t.id === 'pcTA' ? 'A' : 'B';
      cfg.titulos[v] = t.value.trim() ? t.value : cfg.titulos[v];
      if (v === cfg.activa) renderTitulo(false);
      panelToast('Titular ' + v + ' actualizado');
    } else if (t.id === 'pcBajada') { cfg.bajada = t.value; renderTextos(); panelToast('Texto actualizado'); }
    else if (t.id === 'pcCta') { cfg.cta = t.value.trim() || cfg.cta; renderTextos(); const b = $('lpEnviar'); if (b) b.textContent = cfg.cta; panelToast('Botón: ' + cfg.cta); }
    else if (t.dataset.oferta) {
      const v = Number(t.value);
      if (t.value === '' || !isFinite(v) || v < 0) return;
      if (t.dataset.oferta === 'pct') oferta.pct = Math.min(50, Math.round(v));
      else { oferta.dias = Math.min(60, Math.round(v)); endAt = Date.now() + oferta.dias * 86400000; }
      ofertaCambio(t.dataset.oferta === 'pct' ? 'Descuento: ' + oferta.pct + '%' : 'La preventa termina en ' + oferta.dias + ' días');
    } else return;
    trackOnce('demo_landing_panel');
  });

  paneContenido.addEventListener('change', (e) => {
    if (e.target.name !== 'pcVar') return;
    cfg.activa = e.target.value;
    renderTitulo(true);
    renderResultados();
    toast('📝 Ahora se muestra el titular ' + cfg.activa);
    trackOnce('demo_landing_panel');
  });

  paneContenido.addEventListener('click', (e) => {
    const sw = e.target.closest('[data-oferta-sw]');
    if (!sw) return;
    oferta.activa = !oferta.activa;
    if (oferta.activa) endAt = Date.now() + oferta.dias * 86400000;
    sw.setAttribute('aria-checked', String(oferta.activa));
    sw.setAttribute('aria-label', 'Oferta de preventa: ' + (oferta.activa ? 'activa' : 'inactiva'));
    ofertaCambio(oferta.activa ? '🎁 Oferta de preventa activada' : 'Oferta de preventa desactivada');
    trackOnce('demo_landing_panel');
  });

  function ofertaCambio(msg) {
    renderBanner(); renderPill(); renderPacks();
    if (!formDone) { const f = $('lpFormWrap').querySelector('h2'); if (f) f.textContent = oferta.activa ? 'Sumate a la preventa' : 'Sumate a la lista de espera'; const s = $('lpFormWrap').querySelector('.lp-sub'); if (s) s.textContent = oferta.activa && oferta.pct > 0 ? 'Dejanos tus datos y asegurá tu ' + oferta.pct + '% de descuento.' : 'Dejanos tus datos y te avisamos apenas haya stock.'; }
    syncForm();
    panelToast(msg);
  }


  /* ─────────── Panel: diseño ─────────── */
  function buildPanelDiseno() {
    const sw = el('button', { type: 'button', class: 'pn-switch', role: 'switch', 'aria-checked': String(diseno.animaciones), 'aria-label': 'Animaciones: ' + (diseno.animaciones ? 'activadas' : 'desactivadas'), 'data-anim-sw': '1' }, el('span'));
    paneDiseno.replaceChildren(
      el('section', { class: 'st-card' },
        el('h3', { text: 'Color de marca' }),
        el('p', { text: 'Cambia botones, detalles y acentos de toda la landing.' }),
        el('div', { class: 'pc-colors', role: 'group', 'aria-label': 'Color de marca' }, Object.keys(PALETAS).map((k) =>
          el('button', { type: 'button', class: 'pc-color', 'data-paleta': k, style: '--sw:' + PALETAS[k][1], 'aria-pressed': String(diseno.color === k), 'aria-label': PALETAS[k][0], title: PALETAS[k][0] })))),
      el('section', { class: 'st-card' },
        el('h3', { text: 'Tema' }),
        el('p', { text: 'Fondo claro u oscuro.' }),
        el('div', { class: 'pc-seg', role: 'group', 'aria-label': 'Tema de la landing' },
          el('button', { type: 'button', 'data-tema': 'claro', 'aria-pressed': String(diseno.tema === 'claro'), text: '☀️ Claro' }),
          el('button', { type: 'button', 'data-tema': 'oscuro', 'aria-pressed': String(diseno.tema === 'oscuro'), text: '🌙 Oscuro' }))),
      el('section', { class: 'st-card' },
        el('h3', { text: 'Animaciones' }),
        el('p', { text: 'Se respetan siempre las preferencias de accesibilidad de cada visitante.' }),
        fila('Animaciones activadas', sw)));
  }

  paneDiseno.addEventListener('click', (e) => {
    const pal = e.target.closest('[data-paleta]');
    const tema = e.target.closest('[data-tema]');
    const sw = e.target.closest('[data-anim-sw]');
    if (pal) {
      diseno.color = pal.dataset.paleta; lp.dataset.color = diseno.color;
      paneDiseno.querySelectorAll('[data-paleta]').forEach((b) => b.setAttribute('aria-pressed', String(b === pal)));
      toast('🎨 Color de marca: ' + PALETAS[diseno.color][0]);
    } else if (tema) {
      diseno.tema = tema.dataset.tema; lp.dataset.tema = diseno.tema;
      paneDiseno.querySelectorAll('[data-tema]').forEach((b) => b.setAttribute('aria-pressed', String(b === tema)));
      toast(diseno.tema === 'oscuro' ? '🌙 Tema oscuro' : '☀️ Tema claro');
    } else if (sw) {
      diseno.animaciones = !diseno.animaciones;
      sw.setAttribute('aria-checked', String(diseno.animaciones));
      sw.setAttribute('aria-label', 'Animaciones: ' + (diseno.animaciones ? 'activadas' : 'desactivadas'));
      applyMotion();
      toast(diseno.animaciones ? '✨ Animaciones activadas' : 'Animaciones desactivadas');
    } else return;
    trackOnce('demo_landing_panel');
  });


  /* ─────────── Panel: leads y resultados ─────────── */
  function buildPanelLeads() {
    const exportar = el('button', { type: 'button', class: 'pc-btn is-ghost', text: 'Exportar CSV' });
    exportar.addEventListener('click', () => { toast('📥 Exportación simulada: acá descargarías los leads en CSV'); trackOnce('demo_landing_panel'); });
    paneLeads.replaceChildren(
      el('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:.6rem;margin-bottom:.8rem' },
        el('p', { class: 'pc-hint', style: 'margin:0', text: 'Cada reserva de la landing llega acá al instante.' }), exportar),
      el('div', { class: 'pc-list', id: 'pcLeadsList' }));
    renderLeads();
  }

  function renderLeads() {
    const box = $('pcLeadsList');
    if (!box) return;
    box.replaceChildren(...(leads.length ? leads.map((l) => el('div', { class: 'pc-item' + (l.nuevo ? ' is-new' : '') },
      el('div', { class: 'top' }, el('strong', { text: l.nombre }), el('span', { class: 'pn-pill pn-pill-' + (l.nuevo ? 'nuevo' : 'entregado'), text: l.nuevo ? 'Nuevo' : 'Visto' })),
      el('small', { text: l.email }),
      el('small', { text: PACKS[l.pack].nombre + ' · ' + COLORES[l.color].nombre + ' · titular ' + l.variante + ' · ' + l.hora }))) : [el('div', { class: 'pc-empty', text: 'Todavía no hay leads.' })]));
  }

  function renderResultados() {
    const ganadora = conv('A') >= conv('B') ? 'A' : 'B';
    const max = Math.max(conv('A'), conv('B'), 0.1);
    paneResultados.replaceChildren(
      el('p', { class: 'pc-hint', style: 'margin:0 0 .8rem', text: 'Comparación de titulares. Las visitas iniciales son datos de ejemplo; los leads nuevos los generás vos desde la landing.' }),
      ...['A', 'B'].map((v) => el('div', { class: 'pc-res' + (v === ganadora ? ' is-win' : '') },
        el('div', { class: 'pc-res-top' }, el('strong', { text: 'Titular ' + v }),
          el('span', null, v === cfg.activa ? el('span', { class: 'pc-tag act', text: 'Mostrándose' }) : null, ' ', v === ganadora ? el('span', { class: 'pc-tag win', text: 'Convierte más' }) : null)),
        el('p', { text: '“' + cfg.titulos[v] + '”' }),
        el('div', { class: 'pc-bar', role: 'img', 'aria-label': 'Conversión del titular ' + v + ': ' + pct1(conv(v)) }, el('i', { style: 'width:' + Math.round(conv(v) / max * 100) + '%' })),
        el('div', { class: 'pc-res-nums' }, el('span', null, 'Visitas ', el('b', { text: String(stats[v].visitas) })), el('span', null, 'Leads ', el('b', { text: String(stats[v].leads) })), el('span', null, 'Conversión ', el('b', { text: pct1(conv(v)) }))),
        v === cfg.activa ? null : el('div', { style: 'margin-top:.6rem' }, el('button', { type: 'button', class: 'pc-btn is-ghost', 'data-usar': v, text: 'Usar el titular ' + v })))),
      el('p', { class: 'pc-hint', text: 'Con más visitas la comparación es más confiable: un titular no se elige con pocos datos.' }));
    renderKpis();
  }

  paneResultados.addEventListener('click', (e) => {
    const usar = e.target.closest('[data-usar]');
    if (!usar) return;
    cfg.activa = usar.dataset.usar;
    const r = paneContenido.querySelector('input[name="pcVar"][value="' + cfg.activa + '"]'); if (r) r.checked = true;
    renderTitulo(true); renderResultados();
    toast('📝 Ahora se muestra el titular ' + cfg.activa);
    trackOnce('demo_landing_panel');
  });


  /* ─────────── Vistas y reinicio ─────────── */
  function setView(which) {
    stage.dataset.view = which;
    $('swCliente').setAttribute('aria-selected', String(which === 'cliente'));
    $('swLocal').setAttribute('aria-selected', String(which === 'local'));
  }
  $('swCliente').addEventListener('click', () => setView('cliente'));
  $('swLocal').addEventListener('click', () => setView('local'));

  function renderAll(animate) {
    lp.dataset.color = diseno.color;
    lp.dataset.tema = diseno.tema;
    renderTitulo(animate);
    renderTextos();
    renderBanner();
    renderPill();
    renderProducto();
    buildSwatches();
    renderPacks();
    buildForm();
    renderKpis();
    applyMotion();
  }

  function resetDemo() {
    initState();
    buildPanelContenido(); buildPanelDiseno(); buildPanelLeads();
    renderAll(true);
    renderResultados();
    setPanelTab('contenido');
    setView('cliente');
    scrollEl.scrollTop = 0;
    toast('Demo reiniciada');
  }
  $('pnReset').addEventListener('click', resetDemo);


  /* ─────────── Inicio ─────────── */
  initState();
  $('lpProduct').innerHTML = TERMO_SVG;     // SVG estático y propio: no incluye datos de nadie
  buildFaq();
  buildPanelContenido();
  buildPanelDiseno();
  buildPanelLeads();
  renderAll(true);
  renderResultados();
  observarReveals();
  actualizarSticky();
  if (isNarrow()) $('introSteps').removeAttribute('open');
})();
