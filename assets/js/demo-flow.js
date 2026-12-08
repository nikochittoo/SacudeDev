
(() => {
  'use strict';

  const $ = id => document.getElementById(id);

  const members = [
    {id:'NB',name:'Nicolás Brito',role:'Project lead',color:'purple'},
    {id:'VM',name:'Valentina Moreno',role:'Diseño UX/UI',color:'green'},
    {id:'JP',name:'Julián Pérez',role:'Desarrollo frontend',color:'amber'},
    {id:'MR',name:'Martina Ruiz',role:'Desarrollo backend',color:'pink'},
    {id:'LC',name:'Lucas Castro',role:'QA y testing',color:'blue'}
  ];

  const initialTasks = [
    {id:1,title:'Rediseñar página de inicio',desc:'Actualizar la experiencia visual y responsive.',project:'Sitio web institucional',status:'doing',priority:'Alta',assignee:'VM',due:'Hoy'},
    {id:2,title:'Preparar estructura del proyecto',desc:'Organizar componentes y carpetas principales.',project:'Sitio web institucional',status:'done',priority:'Media',assignee:'JP',due:'Ayer'},
    {id:3,title:'Revisar flujo de contacto',desc:'Validar formulario y mensajes de confirmación.',project:'Sitio web institucional',status:'todo',priority:'Media',assignee:'NB',due:'10 dic'},
    {id:4,title:'Configurar base de datos',desc:'Crear tablas iniciales y relaciones.',project:'Portal de clientes',status:'doing',priority:'Alta',assignee:'MR',due:'11 dic'},
    {id:5,title:'Diseñar dashboard',desc:'Definir tarjetas, métricas y navegación.',project:'Portal de clientes',status:'todo',priority:'Baja',assignee:'VM',due:'12 dic'},
    {id:6,title:'Pruebas de autenticación',desc:'Revisar acceso, cierre de sesión y permisos.',project:'Portal de clientes',status:'todo',priority:'Alta',assignee:'LC',due:'13 dic'},
    {id:7,title:'Documentar API',desc:'Registrar endpoints y ejemplos de uso.',project:'API interna',status:'doing',priority:'Media',assignee:'MR',due:'Hoy'},
    {id:8,title:'Corregir errores visuales',desc:'Resolver detalles detectados en QA.',project:'App móvil',status:'done',priority:'Media',assignee:'JP',due:'Ayer'}
  ];

  const initialProjects = [
    {name:'Sitio web institucional',desc:'Nueva presencia digital de Sacude Devs.',progress:72,color:'purple',tasks:3},
    {name:'Portal de clientes',desc:'Espacio privado para clientes y seguimiento.',progress:38,color:'green',tasks:3},
    {name:'API interna',desc:'Servicios y conexiones entre plataformas.',progress:64,color:'amber',tasks:1},
    {name:'App móvil',desc:'Primera versión de la aplicación.',progress:86,color:'pink',tasks:1}
  ];

  let tasks, projects, activity, nextId, toastTimer, modal;
  let filterMode = false;
  let sortMode = false;
  let unread = 0;

  const $all = (sel, root = document) =>
    [...root.querySelectorAll(sel)];

  const esc = s => String(s).replace(/[&<>"']/g, c => ({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
  }[c]));

  function init() {
    tasks = initialTasks.map(t => ({...t}));
    projects = initialProjects.map(p => ({...p}));

    activity = [
      {
        icon:'✓',
        title:'Julián completó “Preparar estructura del proyecto”',
        meta:'Sitio web institucional · Hace 18 min'
      },
      {
        icon:'✎',
        title:'Valentina actualizó el diseño de inicio',
        meta:'Sitio web institucional · Hace 42 min'
      },
      {
        icon:'＋',
        title:'Martina agregó una tarea',
        meta:'Portal de clientes · Hace 1 h'
      },
      {
        icon:'↗',
        title:'Nicolás creó el proyecto Portal de clientes',
        meta:'Espacio de trabajo · Ayer'
      }
    ];

    nextId = 9;
    unread = 0;
    filterMode = false;
    sortMode = false;
  }

  function toast(msg) {
    const t = $('flowToast');
    t.textContent = msg;
    t.classList.add('show');

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
      t.classList.remove('show');
    }, 2300);
  }

  function person(id) {
    return members.find(m => m.id === id) || members[0];
  }

  function addActivity(
    title,
    meta = 'Espacio de trabajo · Ahora',
    icon = '✦'
  ) {
    activity.unshift({title, meta, icon});
    unread++;
    renderActivity();
    updateStats();
  }

  function counts() {
    return {
      todo: tasks.filter(t => t.status === 'todo').length,
      doing: tasks.filter(t => t.status === 'doing').length,
      done: tasks.filter(t => t.status === 'done').length
    };
  }

  function updateStats() {
    const c = counts();

    $('statTotal').textContent = tasks.length;
    $('statDone').textContent = c.done;

    $('statDue').textContent = tasks.filter(t =>
      t.status !== 'done' &&
      ['Hoy', '10 dic', '11 dic'].includes(t.due)
    ).length;

    $('taskCounter').textContent = tasks.length + ' tareas';

    $('countTodo').textContent = c.todo;
    $('countDoing').textContent = c.doing;
    $('countDone').textContent = c.done;

    $('kpiProjects').textContent = projects.length;
    $('kpiActive').textContent = c.todo + c.doing;
    $('kpiCompleted').textContent = c.done;

    const b = $('swBadge');
    b.textContent = unread;
    b.hidden = !unread;
  }

  function taskCard(t) {
    const p = person(t.assignee);

    const priority =
      t.priority === 'Alta' ? 'urgent' :
      t.priority === 'Baja' ? 'low' : '';

    const card = document.createElement('article');
    card.className = 'flow-task';

    card.innerHTML = `
      <div class="flow-task-top">
        <span class="flow-tag ${priority}">
          ${esc(t.priority.toUpperCase())}
        </span>
        <button
          class="flow-task-menu"
          data-delete="${t.id}"
          aria-label="Eliminar tarea"
        >···</button>
      </div>

      <h3>${esc(t.title)}</h3>
      <p>${esc(t.desc || t.project)}</p>

      <div class="flow-task-foot">
        <small>◷ ${esc(t.due)}</small>
        <span class="mini-avatar" title="${esc(p.name)}">
          ${esc(p.id)}
        </span>
      </div>

      <div class="flow-task-actions">
        ${t.status !== 'todo' ? `
          <button data-move="${t.id}" data-to="todo">
            ← Por hacer
          </button>
        ` : ''}

        ${t.status !== 'doing' ? `
          <button data-move="${t.id}" data-to="doing">
            En progreso
          </button>
        ` : ''}

        ${t.status !== 'done' ? `
          <button data-move="${t.id}" data-to="done">
            ✓ Listo
          </button>
        ` : ''}
      </div>
    `;

    return card;
  }

  function renderBoard() {
    ['todo', 'doing', 'done'].forEach(status => {
      let arr = tasks.filter(t => t.status === status);

      if (filterMode) {
        arr = arr.filter(t => t.priority === 'Alta');
      }

      if (sortMode) {
        arr = arr.slice().sort((a, b) =>
          a.title.localeCompare(b.title)
        );
      }

      const box = $('list' + status[0].toUpperCase() + status.slice(1));

      box.replaceChildren(...arr.map(taskCard));

      if (!arr.length) {
        const empty = document.createElement('div');
        empty.className = 'flow-empty';
        empty.textContent = filterMode
          ? 'No hay tareas de prioridad alta.'
          : 'Todavía no hay tareas.';

        box.append(empty);
      }
    });

    updateStats();
  }

  function renderProjects() {
    $('projectGrid').replaceChildren(
      ...projects.map(p => {
        const node = document.createElement('article');
        node.className = 'flow-project';

        node.innerHTML = `
          <div class="flow-task-top">
            <span class="flow-tag">
              ${esc(p.name.toUpperCase())}
            </span>
            <button
              class="flow-task-menu"
              data-project-delete="${esc(p.name)}"
            >···</button>
          </div>

          <h3>${esc(p.name)}</h3>
          <p>${esc(p.desc)}</p>

          <div class="flow-progress">
            <i style="width:${p.progress}%"></i>
          </div>

          <div class="flow-project-foot">
            <span>${p.progress}% completado</span>
            <span>
              ${tasks.filter(t => t.project === p.name).length} tareas
            </span>
          </div>
        `;

        return node;
      })
    );
  }

  function renderTeam() {
    $('teamGrid').replaceChildren(
      ...members.map(m => {
        const n = document.createElement('article');
        n.className = 'flow-person';

        n.innerHTML = `
          <span class="flow-avatar">${m.id}</span>
          <div>
            <h3>${esc(m.name)}</h3>
            <p>
              ${esc(m.role)} ·
              ${tasks.filter(t =>
                t.assignee === m.id && t.status !== 'done'
              ).length} tareas activas
            </p>
          </div>
        `;

        return n;
      })
    );
  }

  function renderActivity() {
    $('activityList').replaceChildren(
      ...activity.map(a => {
        const n = document.createElement('article');
        n.className = 'flow-activity';

        n.innerHTML = `
          <span class="flow-activity-icon">${esc(a.icon)}</span>
          <div>
            <strong>${esc(a.title)}</strong>
            <small>${esc(a.meta)}</small>
          </div>
        `;

        return n;
      })
    );
  }

  function renderAll() {
    renderBoard();
    renderProjects();
    renderTeam();
    renderActivity();
    renderAdmin();
  }

  function showSection(which) {
    const map = {
      board: 'Mi tablero',
      projects: 'Proyectos',
      team: 'Equipo',
      activity: 'Actividad'
    };

    Object.keys(map).forEach(k => {
      $('section' + k[0].toUpperCase() + k.slice(1)).hidden =
        k !== which;
    });

    $all('.flow-nav button').forEach(b => {
      b.classList.toggle('is-active', b.dataset.section === which);
    });

    $('sectionTitle').textContent = map[which];

    if (which === 'activity') {
      unread = 0;
      updateStats();
    }
  }

  function showView(which) {
    $('stage').dataset.view = which;

    $('swCliente').setAttribute(
      'aria-selected',
      String(which === 'equipo')
    );

    $('swLocal').setAttribute(
      'aria-selected',
      String(which === 'admin')
    );
  }

  function makeModal(title, desc, fields, onSave) {
    closeModal();

    const back = document.createElement('div');
    back.className = 'flow-modal-backdrop';

    const box = document.createElement('form');
    box.className = 'flow-modal';

    box.innerHTML = `
      <h2>${esc(title)}</h2>
      <p>${esc(desc)}</p>
    `;

    fields.forEach(f => {
      const wrap = document.createElement('div');
      wrap.className = 'flow-field';

      const label = document.createElement('label');
      label.textContent = f.label;
      label.htmlFor = 'mf-' + f.id;

      let input;

      if (f.options) {
        input = document.createElement('select');

        f.options.forEach(o => {
          const op = document.createElement('option');
          op.value = o.value;
          op.textContent = o.label;
          input.append(op);
        });
      } else {
        input = document.createElement('input');
        input.type = f.type || 'text';
        input.placeholder = f.placeholder || '';
        input.maxLength = f.maxLength || 100;
      }

      input.id = 'mf-' + f.id;
      input.name = f.id;
      input.required = !!f.required;

      wrap.append(label, input);
      box.append(wrap);
    });

    const actions = document.createElement('div');
    actions.className = 'flow-modal-actions';

    const cancel = document.createElement('button');
    cancel.type = 'button';
    cancel.className = 'flow-cancel';
    cancel.textContent = 'Cancelar';
    cancel.addEventListener('click', closeModal);

    const save = document.createElement('button');
    save.type = 'submit';
    save.className = 'flow-primary';
    save.textContent = 'Guardar';

    actions.append(cancel, save);
    box.append(actions);

    box.addEventListener('submit', e => {
      e.preventDefault();

      const data = Object.fromEntries(new FormData(box));

      if (onSave(data) !== false) {
        closeModal();
      }
    });

    back.addEventListener('click', e => {
      if (e.target === back) closeModal();
    });

    back.append(box);
    $('flowApp').append(back);

    modal = back;

    const first = box.querySelector('input,select');
    if (first) first.focus();
  }

  function closeModal() {
    if (modal) {
      modal.remove();
      modal = null;
    }
  }

  function createTask(status = 'todo') {
    makeModal(
      'Nueva tarea',
      'Agregá una tarea al tablero del equipo.',
      [
        {
          id:'title',
          label:'Nombre de la tarea',
          required:true,
          placeholder:'Ej. Preparar presentación'
        },
        {
          id:'desc',
          label:'Descripción',
          placeholder:'¿Qué hay que hacer?'
        },
        {
          id:'project',
          label:'Proyecto',
          options:projects.map(p => ({
            value:p.name,
            label:p.name
          }))
        },
        {
          id:'assignee',
          label:'Responsable',
          options:members.map(m => ({
            value:m.id,
            label:m.name
          }))
        },
        {
          id:'priority',
          label:'Prioridad',
          options:[
            {value:'Media',label:'Media'},
            {value:'Alta',label:'Alta'},
            {value:'Baja',label:'Baja'}
          ]
        }
      ],
      d => {
        tasks.unshift({
          id:nextId++,
          title:d.title.trim(),
          desc:d.desc.trim(),
          project:d.project,
          status,
          priority:d.priority,
          assignee:d.assignee,
          due:'Sin fecha'
        });

        addActivity(
          'Se creó la tarea “' + d.title.trim() + '”',
          'Asignada a ' + person(d.assignee).name + ' · Ahora',
          '＋'
        );

        renderAll();
        toast('Tarea creada');
      }
    );
  }

  function createProject() {
    makeModal(
      'Nuevo proyecto',
      'Creá un espacio para organizar un nuevo trabajo.',
      [
        {
          id:'name',
          label:'Nombre del proyecto',
          required:true,
          placeholder:'Ej. App de reservas'
        },
        {
          id:'desc',
          label:'Descripción',
          placeholder:'Objetivo del proyecto'
        }
      ],
      d => {
        if (projects.some(p =>
          p.name.toLowerCase() === d.name.trim().toLowerCase()
        )) {
          toast('Ya existe un proyecto con ese nombre');
          return false;
        }

        projects.push({
          name:d.name.trim(),
          desc:d.desc.trim(),
          progress:0,
          color:'purple',
          tasks:0
        });

        addActivity(
          'Se creó el proyecto “' + d.name.trim() + '”',
          'Espacio de trabajo · Ahora',
          '▣'
        );

        renderAll();
        toast('Proyecto creado');
      }
    );
  }

  function moveTask(id, to) {
    const t = tasks.find(x => x.id === Number(id));
    if (!t) return;

    t.status = to;

    addActivity(
      '“' + t.title + '” pasó a ' +
      ({
        todo:'Por hacer',
        doing:'En progreso',
        done:'Completadas'
      }[to]),
      t.project + ' · Ahora',
      '↗'
    );

    renderAll();
    toast('Estado actualizado');
  }

  function renderAdmin() {
    const summary = $('paneContenido');

    summary.innerHTML = `
      <section class="st-card">
        <h3>Estado del espacio</h3>
        <p>Resumen actualizado según las tareas de esta demo.</p>

        <div class="flow-admin-row">
          <span>Proyectos activos</span>
          <strong>${projects.length}</strong>
        </div>

        <div class="flow-admin-row">
          <span>Integrantes</span>
          <strong>${members.length}</strong>
        </div>

        <div class="flow-admin-row">
          <span>Tareas totales</span>
          <strong>${tasks.length}</strong>
        </div>

        <div class="flow-admin-row">
          <span>Avance global</span>
          <strong>
            ${tasks.length
              ? Math.round(
                  tasks.filter(t => t.status === 'done').length /
                  tasks.length * 100
                )
              : 0}%
          </strong>
        </div>
      </section>

      <section class="st-card">
        <h3>Accesos rápidos</h3>
        <p>Acciones de administración.</p>
        <button class="flow-admin-btn" id="adminCreateTask">
          ＋ Crear tarea
        </button>
        <button class="flow-admin-btn" id="adminCreateProject">
          ＋ Crear proyecto
        </button>
      </section>
    `;

    $('paneDiseno').innerHTML = `
      <section class="st-card">
        <h3>Gestión de proyectos</h3>
        <p>Proyectos registrados en el espacio de trabajo.</p>

        ${projects.map(p => `
          <div class="flow-admin-row">
            <span>
              <strong>${esc(p.name)}</strong>
              <small>
                ${p.progress}% de avance ·
                ${tasks.filter(t => t.project === p.name).length} tareas
              </small>
            </span>

            <button
              class="flow-admin-btn"
              data-admin-project="${esc(p.name)}"
            >Eliminar</button>
          </div>
        `).join('')}
      </section>

      <button class="flow-admin-btn" id="adminCreateProject2">
        ＋ Nuevo proyecto
      </button>
    `;

    $('paneLeads').innerHTML = `
      <section class="st-card">
        <h3>Integrantes del equipo</h3>
        <p>Distribución de responsabilidades.</p>

        ${members.map(m => `
          <div class="flow-admin-row">
            <span>
              <strong>${esc(m.name)}</strong>
              <small>${esc(m.role)}</small>
            </span>

            <strong>
              ${tasks.filter(t =>
                t.assignee === m.id && t.status !== 'done'
              ).length} activas
            </strong>
          </div>
        `).join('')}
      </section>
    `;

    const c = counts();
    const max = Math.max(tasks.length, 1);

    $('paneResultados').innerHTML = `
      <section class="st-card">
        <h3>Rendimiento de tareas</h3>
        <p>Distribución actual del trabajo.</p>

        <div class="flow-report-bars">
          <div class="flow-report-line">
            <span>Por hacer</span>
            <i><b style="width:${c.todo / max * 100}%"></b></i>
            <strong>${c.todo}</strong>
          </div>

          <div class="flow-report-line">
            <span>En progreso</span>
            <i><b style="width:${c.doing / max * 100}%"></b></i>
            <strong>${c.doing}</strong>
          </div>

          <div class="flow-report-line">
            <span>Completadas</span>
            <i><b style="width:${c.done / max * 100}%"></b></i>
            <strong>${c.done}</strong>
          </div>
        </div>
      </section>

      <section class="st-card">
        <h3>Actividad reciente</h3>
        <p>${activity.length} movimientos registrados en esta sesión.</p>
        <strong>
          ${c.done} de ${tasks.length} tareas completadas
        </strong>
      </section>
    `;

    updateStats();
  }

  const tabs = [
    ['tabContenido','paneContenido'],
    ['tabDiseno','paneDiseno'],
    ['tabLeads','paneLeads'],
    ['tabResultados','paneResultados']
  ];

  function setAdminTab(id) {
    tabs.forEach(([tid, pid]) => {
      $(tid).setAttribute('aria-selected', String(tid === id));
      $(pid).hidden = tid !== id;
    });
  }

  tabs.forEach(([tid]) => {
    $(tid).addEventListener('click', () => setAdminTab(tid));
  });

  document.addEventListener('click', e => {
    const nav = e.target.closest('[data-section]');

    if (nav) {
      showSection(nav.dataset.section);
      return;
    }

    const move = e.target.closest('[data-move]');

    if (move) {
      moveTask(move.dataset.move, move.dataset.to);
      return;
    }

    const del = e.target.closest('[data-delete]');

    if (del) {
      const t = tasks.find(x => x.id === Number(del.dataset.delete));

      if (t && confirm('¿Eliminar la tarea “' + t.title + '”?')) {
        tasks = tasks.filter(x => x.id !== t.id);

        addActivity(
          'Se eliminó la tarea “' + t.title + '”',
          t.project + ' · Ahora',
          '−'
        );

        renderAll();
      }

      return;
    }

    const add = e.target.closest('[data-add-status]');

    if (add) {
      createTask(add.dataset.addStatus);
      return;
    }

    if (e.target.closest('#openCreate')) {
      createTask();
      return;
    }

    if (
      e.target.closest('#newProject') ||
      e.target.closest('#adminCreateProject') ||
      e.target.closest('#adminCreateProject2')
    ) {
      createProject();
      return;
    }

    if (e.target.closest('#adminCreateTask')) {
      createTask();
      return;
    }

    if (e.target.closest('#filterTasks')) {
      filterMode = !filterMode;

      toast(
        filterMode
          ? 'Mostrando tareas de prioridad alta'
          : 'Filtro desactivado'
      );

      renderBoard();
      return;
    }

    if (e.target.closest('#sortTasks')) {
      sortMode = !sortMode;

      toast(
        sortMode
          ? 'Tareas ordenadas alfabéticamente'
          : 'Orden original'
      );

      renderBoard();
      return;
    }

    const pd =
      e.target.closest('[data-project-delete]') ||
      e.target.closest('[data-admin-project]');

    if (pd) {
      const name =
        pd.dataset.projectDelete ||
        pd.dataset.adminProject;

      if (confirm('¿Eliminar el proyecto “' + name + '”?')) {
        projects = projects.filter(p => p.name !== name);
        tasks = tasks.filter(t => t.project !== name);

        addActivity(
          'Se eliminó el proyecto “' + name + '”',
          'Administración · Ahora',
          '−'
        );

        renderAll();
      }

      return;
    }

    if (e.target.closest('#resetDemo')) {
      if (confirm('¿Reiniciar todos los cambios de la demo?')) {
        init();
        renderAll();
        setAdminTab('tabContenido');
        showSection('board');
        showView('equipo');
        toast('Demo reiniciada');
      }

      return;
    }
  });

  $('swCliente').addEventListener('click', () => {
    showView('equipo');
  });

  $('swLocal').addEventListener('click', () => {
    showView('admin');
    setAdminTab('tabContenido');
  });

  init();
  renderAll();
  showSection('board');

})();
