(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const stage = $('stage'), lp = $('lp'), scrollEl = $('lpScroll'), toastEl = $('lpToast');
  const panes = { resumen:$('paneContenido'), dispositivos:$('paneDiseno'), eventos:$('paneLeads'), config:$('paneResultados') };
  const TYPES = {
    smoke:{name:'Detector de humo',icon:'♨',severity:'Crítica'}, motion:{name:'Sensor de movimiento',icon:'◉',severity:'Advertencia'},
    door:{name:'Sensor de apertura',icon:'⌑',severity:'Advertencia'}, water:{name:'Detector de fugas',icon:'≋',severity:'Crítica'},
    gas:{name:'Detector de gas',icon:'◎',severity:'Crítica'}, temp:{name:'Sensor de temperatura',icon:'♨',severity:'Informativa'},
    siren:{name:'Sirena inteligente',icon:'◖',severity:'Informativa'}, camera:{name:'Cámara de seguridad',icon:'▣',severity:'Informativa'}
  };
  const initialDevices = [
    ['D-001','smoke','Detector de humo','Cocina','online',92],['D-002','motion','Movimiento','Living','online',88],
    ['D-003','door','Apertura','Puerta principal','online',100],['D-004','water','Fuga de agua','Lavadero','online',76],
    ['D-005','gas','Detector de gas','Cocina','online',81],['D-006','temp','Temperatura','Dormitorio','online',95],
    ['D-007','siren','Sirena central','Pasillo','offline',64],['D-008','camera','Cámara IP','Entrada','online',100]
  ];
  let devices, events, armed, alertsToday, nextId, config, newEvents, toastTimer;
  const stamp = () => new Date().toLocaleTimeString('es-AR',{hour:'2-digit',minute:'2-digit'});
  const dateStamp = () => new Date().toLocaleString('es-AR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'});
  const esc = (s) => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const el = (tag,attrs={},...children) => { const n=document.createElement(tag); Object.entries(attrs).forEach(([k,v])=>{ if(k==='class')n.className=v; else if(k==='text')n.textContent=v; else if(k==='html')n.innerHTML=v; else n.setAttribute(k,v); }); children.flat().filter(x=>x!==null&&x!==undefined).forEach(x=>n.append(x instanceof Node?x:document.createTextNode(String(x)))); return n; };
  function init(){
    devices=initialDevices.map(d=>({id:d[0],type:d[1],name:d[2],room:d[3],status:d[4],battery:d[5]}));
    events=[{id:1,type:'system',title:'Sistema iniciado correctamente',detail:'Central de seguridad · Residencia',time:'Hoy, 08:00',level:'ok'}];
    armed=true; alertsToday=0; nextId=9; newEvents=0; config={notifications:true,autoArm:false,theme:'oscuro',color:'verde'};
  }
  function toast(msg){ toastEl.textContent=msg;toastEl.classList.add('is-show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toastEl.classList.remove('is-show'),2600); }
  function onlineCount(){return devices.filter(d=>d.status==='online').length;}
  function addEvent(type,title,detail,level='ok') { const e={id:Date.now()+Math.random(),type,title,detail,time:dateStamp(),level};events.unshift(e);newEvents++;if(level==='alert'||level==='warn')alertsToday++;renderAll();toast(level==='alert'?'🚨 '+title:'✓ '+title); }
  function deviceIcon(d){return TYPES[d.type]?.icon||'⌂';}
  function renderDevices(){
    $('deviceGrid').replaceChildren(...devices.map(d=>{
      const status=d.status==='online'?'En línea':d.status==='offline'?'Sin conexión':'Alerta';
      return el('article',{class:'sg-device'},el('span',{class:'sg-device-icon',text:deviceIcon(d)}),el('div',{class:'sg-device-info'},el('strong',{text:d.name}),el('small',{text:d.room+' · Batería '+d.battery+'%'})),el('span',{class:'sg-status '+(d.status==='online'?'':d.status==='offline'?'off':'warn'),text:status}));
    }));
    $('deviceCount').textContent=devices.length+' dispositivos';
  }
  function eventNode(e){return el('article',{class:'sg-event '+(e.level==='alert'?'alert':'')},el('span',{class:'sg-event-icon',text:TYPES[e.type]?.icon||'✓'}),el('div',{class:'sg-event-info'},el('strong',{text:e.title}),el('small',{text:e.detail})),el('time',{text:e.time}));}
  function renderRecent(){ $('recentEvents').replaceChildren(...events.slice(0,4).map(eventNode)); }
  function renderStatus(){
    $('alarmState').textContent=armed?'Protección activa':'Protección desactivada';
    $('alarmSince').textContent='Última actualización: '+stamp();
    $('protectedCard').classList.toggle('is-alert',!armed);
    $('alarmToggle').textContent=armed?'Desactivar alarma':'Activar alarma';$('alarmToggle').classList.toggle('is-armed',!armed);
    $('systemDot').classList.toggle('bad',devices.some(d=>d.status!=='online')||events[0]?.level==='alert');
    $('systemSummary').textContent=events[0]?.level==='alert'?'Se registró una alerta: revisá la actividad':devices.some(d=>d.status!=='online')?'Hay dispositivos que requieren atención':'Todos los sistemas funcionan correctamente';
    $('metricDevices').textContent=devices.length;$('metricOnline').textContent=onlineCount();$('metricAlerts').textContent=alertsToday;
    $('kpiDevices').textContent=devices.length;$('kpiOnline').textContent=onlineCount();$('kpiAlerts').textContent=alertsToday;
    ['pnBadge','swBadge'].forEach(id=>{const b=$(id);b.textContent=newEvents;b.hidden=!newEvents;});
  }
  function renderAll(){renderStatus();renderDevices();renderRecent();if(!panes.dispositivos.hidden)renderAdminDevices();if(!panes.eventos.hidden)renderAdminEvents();if(!panes.resumen.hidden)renderAdminSummary();}
  function simulate(type){const info=TYPES[type];if(!info)return;const d=devices.find(x=>x.type===type);if(d)d.status='alert';const detail=(d?d.room+' · '+d.name:'Zona de monitoreo')+' · Evento simulado';addEvent(type,info.name+' detectado',detail,info.severity==='Crítica'?'alert':'warn');if(type==='smoke'||type==='gas'||type==='water')toast('🚨 Atención: '+info.name.toLowerCase()+' · Simulación');}
  function setAlarm(){armed=!armed;addEvent('system',armed?'Alarma activada':'Alarma desactivada','Control manual desde la vista de usuario',armed?'ok':'warn');}
  function showView(which){stage.dataset.view=which;$('swCliente').setAttribute('aria-selected',String(which==='cliente'));$('swLocal').setAttribute('aria-selected',String(which==='local'));}
  function setTab(which){const keys=['resumen','dispositivos','eventos','config'];const ids=['tabContenido','tabDiseno','tabLeads','tabResultados'];keys.forEach((k,i)=>{const active=k===which;$(ids[i]).setAttribute('aria-selected',String(active));panes[k].hidden=!active;});if(which==='eventos'){newEvents=0;renderStatus();renderAdminEvents();}if(which==='dispositivos')renderAdminDevices();if(which==='resumen')renderAdminSummary();if(which==='config')renderConfig();}
  function card(title,desc,content){return el('section',{class:'st-card'},el('h3',{text:title}),el('p',{text:desc}),content);}
  function renderAdminSummary(){const critical=events.filter(e=>e.level==='alert').length;panes.resumen.replaceChildren(card('Estado general','Vista rápida de la instalación.',el('div',{class:'sg-admin-stats'},el('div',{class:'sg-admin-stat'},el('small',{text:'Alarma'}),el('strong',{text:armed?'ACTIVA':'INACTIVA'})),el('div',{class:'sg-admin-stat'},el('small',{text:'Alertas críticas'}),el('strong',{text:critical})),el('div',{class:'sg-admin-stat'},el('small',{text:'Dispositivos en línea'}),el('strong',{text:onlineCount()+'/'+devices.length})),el('div',{class:'sg-admin-stat'},el('small',{text:'Eventos registrados'}),el('strong',{text:events.length})))),card('Acciones rápidas','Probá acciones del sistema desde acá.',el('div',{class:'sg-form-row'},el('button',{class:'sg-primary',type:'button','data-admin-action':'arm',text:armed?'Desactivar alarma':'Activar alarma'}),el('button',{class:'sg-mini-btn',type:'button','data-admin-action':'clear',text:'Resolver alertas'}))));}
  function renderAdminDevices(){
    const list=el('div',{});devices.forEach(d=>{list.append(el('div',{class:'sg-admin-device'},el('span',{text:deviceIcon(d)}),el('div',{class:'meta'},el('strong',{text:d.name}),el('small',{text:d.id+' · '+d.room+' · '+d.status})),el('button',{class:'sg-mini-btn',type:'button','data-device-toggle':d.id,text:d.status==='offline'?'Conectar':'Desconectar'}),el('button',{class:'sg-mini-btn',type:'button','data-device-remove':d.id,text:'Quitar'})));});
    const name=el('input',{class:'sg-admin-input',id:'newDeviceName',placeholder:'Nombre del dispositivo',maxlength:'36'});const room=el('input',{class:'sg-admin-input',id:'newDeviceRoom',placeholder:'Ambiente',maxlength:'30'});const type=el('select',{class:'sg-admin-input',id:'newDeviceType'});Object.entries(TYPES).forEach(([k,v])=>type.append(el('option',{value:k,text:v.name})));const add=el('button',{class:'sg-primary',type:'button',id:'addDevice',text:'＋ Agregar dispositivo'});
    panes.dispositivos.replaceChildren(card('Dispositivos registrados','Conectá, desconectá o quitá sensores de la instalación.',list),card('Agregar dispositivo','Sumá un sensor ficticio al sistema.',el('div',{class:'sg-form-row'},name,room,type,add)));
  }
  function renderAdminEvents(){
    const content = events.length
      ? el('div',{},...events.map(e=>el('div',{class:'sg-alert-row'},
          el('span',{text:TYPES[e.type]?.icon||'✓'}),
          el('div',{},el('strong',{text:e.title}),el('small',{text:e.detail+' · '+e.time})),
          el('span',{class:'tag',text:e.level==='alert'?'CRÍTICA':e.level==='warn'?'AVISO':'OK'}))))
      : el('div',{class:'sg-empty',text:'No hay eventos registrados.'});
    panes.eventos.replaceChildren(card('Historial de eventos','Registro cronológico de actividad simulada.',content));
  }
  function renderConfig(){const theme=el('select',{class:'sg-admin-input',id:'cfgTheme'},el('option',{value:'oscuro',text:'Oscuro'}),el('option',{value:'claro',text:'Claro'}));theme.value=config.theme;const color=el('select',{class:'sg-admin-input',id:'cfgColor'},el('option',{value:'verde',text:'Verde'}),el('option',{value:'azul',text:'Azul'}),el('option',{value:'naranja',text:'Naranja'}),el('option',{value:'violeta',text:'Violeta'}));color.value=config.color;const notif=el('input',{type:'checkbox',id:'cfgNotifications'});notif.checked=config.notifications;const auto=el('input',{type:'checkbox',id:'cfgAuto'});auto.checked=config.autoArm;panes.config.replaceChildren(card('Preferencias de interfaz','Personalizá la apariencia de esta demo.',el('div',{class:'sg-form-row'},theme,color)),card('Notificaciones y automatización','Opciones demostrativas; no se envían notificaciones reales.',el('div',{},el('label',{class:'sg-switch'},notif,'Mostrar notificaciones'),el('label',{class:'sg-switch'},auto,'Activación automática simulada'),el('button',{class:'sg-primary',type:'button',id:'saveConfig',text:'Guardar configuración'}))));}
  function addDevice(){const name=$('newDeviceName').value.trim(),room=$('newDeviceRoom').value.trim(),type=$('newDeviceType').value;if(name.length<2||room.length<2){toast('Completá el nombre y el ambiente');return;}devices.push({id:'D-'+String(nextId++).padStart(3,'0'),type,name,room,status:'online',battery:100});addEvent(type,'Dispositivo agregado',name+' · '+room,'ok');renderAdminDevices();}
  function clearAlerts(){devices.forEach(d=>{if(d.status==='alert')d.status='online';});events.forEach(e=>{if(e.level==='alert'||e.level==='warn')e.level='ok';});addEvent('system','Alertas resueltas','Se limpiaron los estados de alerta de la simulación','ok');}
  document.addEventListener('click',e=>{
    const sim=e.target.closest('[data-simulate]');if(sim){simulate(sim.dataset.simulate);return;}
    const go=e.target.closest('[data-go]');if(go){e.preventDefault();const target=$(go.dataset.go);if(target)scrollEl.scrollTo({top:target.offsetTop-65,behavior:'smooth'});return;}
    const admin=e.target.closest('[data-show-admin]');if(admin){showView('local');setTab('eventos');return;}
    const tab=e.target.closest('.pn-tab');if(tab){const map={tabContenido:'resumen',tabDiseno:'dispositivos',tabLeads:'eventos',tabResultados:'config'};setTab(map[tab.id]);return;}
    if(e.target.closest('#alarmToggle')){setAlarm();return;}
    if(e.target.closest('#pnReset')){init();renderAll();setTab('resumen');showView('cliente');toast('Demo reiniciada');return;}
    const toggle=e.target.closest('[data-device-toggle]');if(toggle){const d=devices.find(x=>x.id===toggle.dataset.deviceToggle);if(d){d.status=d.status==='offline'?'online':'offline';addEvent(d.type,d.name+(d.status==='online'?' conectado':' desconectado'),d.room+' · Cambio manual','warn');renderAdminDevices();}return;}
    const remove=e.target.closest('[data-device-remove]');if(remove){const d=devices.find(x=>x.id===remove.dataset.deviceRemove);if(d){devices=devices.filter(x=>x.id!==d.id);addEvent(d.type,'Dispositivo quitado',d.name+' · '+d.room,'warn');renderAdminDevices();}return;}
    if(e.target.closest('#addDevice')){addDevice();return;}
    if(e.target.closest('#saveConfig')){config.theme=$('cfgTheme').value;config.color=$('cfgColor').value;config.notifications=$('cfgNotifications').checked;config.autoArm=$('cfgAuto').checked;lp.dataset.tema=config.theme;lp.dataset.color=config.color;addEvent('system','Configuración actualizada','Preferencias de la interfaz guardadas','ok');toast('Configuración guardada');return;}
    if(e.target.closest('[data-admin-action="arm"]')){setAlarm();setTab('resumen');return;}
    if(e.target.closest('[data-admin-action="clear"]')){clearAlerts();setTab('resumen');return;}
  });
  $('swCliente').addEventListener('click',()=>showView('cliente'));$('swLocal').addEventListener('click',()=>showView('local'));
  init();renderAll();setTab('resumen');
})();