/* FACHA TECHNOLOGY — Centro de Datos v8 */
(() => {
  'use strict';
  const LOCAL_KEYS = ['facha_tickets','facha_folio','facha_facturas','facha_print_history','facha_print_services','facha_lealtad_clientes','facha_ticket_color'];
  const parseArray = key => { try { const v=JSON.parse(localStorage.getItem(key)||'[]'); return Array.isArray(v)?v:[]; } catch (_) { return []; } };
  const download = (filename, content, type) => { const blob=new Blob([content],{type}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(url),1000); };
  const stamp = () => new Date().toISOString().replace(/[:.]/g,'-');
  const csvCell = value => '"'+String(value??'').replace(/"/g,'""')+'"';
  function refreshDataSummary(){
    const values={'#ftx-data-tickets':parseArray('facha_tickets').length,'#ftx-data-vouchers':parseArray('facha_facturas').length,'#ftx-data-prints':parseArray('facha_print_history').length,'#ftx-data-services':parseArray('facha_print_services').length};
    Object.entries(values).forEach(([s,v])=>{const n=document.querySelector(s);if(n)n.textContent=String(v)});
  }
  function exportBackup(){
    const storage={}; LOCAL_KEYS.forEach(key=>storage[key]=localStorage.getItem(key));
    const payload={app:'Facha Technology',backupType:'browser-local-data',schemaVersion:1,createdAt:new Date().toISOString(),storage};
    download(`FTX-respaldo-local-${stamp()}.json`,JSON.stringify(payload,null,2),'application/json;charset=utf-8');
  }
  async function importBackup(event){
    const file=event.target.files&&event.target.files[0]; if(!file)return;
    try{
      if(file.size>15*1024*1024)throw new Error('El archivo supera el límite de 15 MB.');
      const p=JSON.parse(await file.text());
      if(p.app!=='Facha Technology'||p.backupType!=='browser-local-data'||p.schemaVersion!==1||!p.storage||typeof p.storage!=='object')throw new Error('El archivo no es un respaldo local compatible.');
      for(const key of LOCAL_KEYS){if(!Object.prototype.hasOwnProperty.call(p.storage,key))continue;const raw=p.storage[key];if(raw!==null){if(typeof raw!=='string')throw new Error(`El dato ${key} no es válido.`);JSON.parse(raw)}}
      if(!confirm('Restaurar reemplazará los datos locales incluidos en la copia. Haz respaldo de los datos actuales antes de continuar. ¿Deseas restaurar?'))return;
      LOCAL_KEYS.forEach(key=>{if(!Object.prototype.hasOwnProperty.call(p.storage,key))return;const raw=p.storage[key];if(raw===null)localStorage.removeItem(key);else localStorage.setItem(key,raw)});
      alert('Respaldo restaurado correctamente. El portal se actualizará.'); location.reload();
    }catch(e){alert('No se pudo restaurar el respaldo: '+(e.message||'archivo inválido'))}finally{event.target.value=''}
  }
  function exportCSV(kind){
    let filename,headers,rows;
    if(kind==='tickets'){
      filename='FTX-ordenes';headers=['Folio','Fecha','Cliente','Telefono','Equipo','Modelo','Estado','Total','Saldo','Metodo'];
      rows=parseArray('facha_tickets').map(t=>[t.folio,t.fecha,t.cliente,t.telefono,t.equipo,t.modelo,t.estado||'Recibido',t.total,t.saldo,t.metodo]);
    }else if(kind==='vouchers'){
      filename='FTX-comprobantes-internos';headers=['Folio','Fecha','Emisor','Cliente','RFC capturado','Concepto','Total'];
      rows=parseArray('facha_facturas').map(v=>[v.id,v.fecha,v.emisor,v.cliente,v.rfc,v.concepto,v.total]);
    }else if(kind==='prints'){
      filename='FTX-cobros-impresiones';headers=['ID','Fecha','Servicio','Copias','Precio unitario','Total'];
      rows=parseArray('facha_print_history').map(p=>[p.id,p.fecha,p.servicio,p.copias,p.precio,p.total]);
    }else return;
    const csv='\uFEFF'+[headers,...rows].map(row=>row.map(csvCell).join(',')).join('\r\n');
    download(`${filename}-${stamp()}.csv`,csv,'text/csv;charset=utf-8');
  }
  async function exportCloudLoyalty(){
    const button=document.activeElement; const original=button&&button.textContent;
    if(button instanceof HTMLButtonElement){button.disabled=true;button.textContent='Consultando Netlify…'}
    try{
      const r=await window.ftxPrivateFetch('/.netlify/functions/loyalty',{headers:{'Accept':'application/json'},cache:'no-store'});
      if(!r.ok)throw new Error(`El servicio respondió ${r.status}.`);
      const data=await r.json(); if(!Array.isArray(data.clients))throw new Error('La respuesta no contiene tarjetas.');
      const p={app:'Facha Technology',backupType:'cloud-loyalty-snapshot',schemaVersion:1,createdAt:new Date().toISOString(),clients:data.clients};
      download(`FTX-tarjetas-lealtad-online-${stamp()}.json`,JSON.stringify(p,null,2),'application/json;charset=utf-8');
      alert(`Se exportaron ${data.clients.length} tarjetas online. Es un archivo de lectura; no restaura tarjetas en Netlify.`);
    }catch(e){alert('No se pudo exportar la lealtad online. Comprueba que el portal esté publicado y la función activa. '+(e.message||''))}
    finally{if(button instanceof HTMLButtonElement){button.disabled=false;button.textContent=original||'Exportar tarjetas online'}}
  }

  function ticketColor(){return localStorage.getItem('facha_ticket_color')||'#00c6ff'}
  function applyTicketColor(value){
    if(!/^#[0-9a-f]{6}$/i.test(value))return;
    localStorage.setItem('facha_ticket_color',value);
    const root=document.getElementById('ticket-render'); if(root){root.style.setProperty('--ftx-ticket-accent',value);root.querySelectorAll('.ticket-header-recibo h3,.ticket-seccion-titulo,.ticket-fila-total').forEach(el=>{el.style.setProperty('color',value,'important');el.style.setProperty('border-color',value,'important')})}
    const picker=document.getElementById('ftx-ticket-color');if(picker&&picker.value!==value)picker.value=value;
  }
  async function cloudBackup(method, payload){
    const options={method,headers:{'Accept':'application/json'}};
    if(method==='PUT'){options.headers['Content-Type']='application/json';options.body=JSON.stringify(payload)}
    const r=await window.ftxPrivateFetch('/.netlify/functions/cloud-backup',options);
    const data=await r.json().catch(()=>({})); if(!r.ok)throw new Error(data.error||`Servicio respondió ${r.status}.`); return data;
  }
  async function saveCloudBackup(){
    const status=document.getElementById('ftx-cloud-status');
    try{const storage={};LOCAL_KEYS.forEach(key=>storage[key]=localStorage.getItem(key));
      const payload={app:'Facha Technology',backupType:'browser-local-data',schemaVersion:1,createdAt:new Date().toISOString(),storage};
      const result=await cloudBackup('PUT',payload);if(status)status.textContent=`Respaldo guardado en Netlify: ${new Date(result.savedAt).toLocaleString()}.`;
      alert('Respaldo del taller guardado correctamente en la nube.');
    }catch(e){if(status)status.textContent='No se pudo guardar: '+e.message;alert('No se pudo guardar el respaldo en la nube. '+e.message)}
  }
  async function restoreCloudBackup(){
    const status=document.getElementById('ftx-cloud-status');
    try{const result=await cloudBackup('GET');const p=result.backup;
      if(p.app!=='Facha Technology'||p.backupType!=='browser-local-data'||p.schemaVersion!==1||!p.storage||typeof p.storage!=='object')throw new Error('La copia guardada no tiene un formato compatible.');
      for(const key of LOCAL_KEYS){if(!(key in p.storage))continue;const raw=p.storage[key];if(raw!==null){if(typeof raw!=='string')throw new Error(`Dato inválido: ${key}`);JSON.parse(raw)}}
      if(!confirm(`Se reemplazarán los datos locales de este navegador con la copia guardada en la nube (${p.cloudSavedAt||p.createdAt||'fecha desconocida'}). ¿Continuar?`))return;
      LOCAL_KEYS.forEach(key=>{if(!(key in p.storage))return;const raw=p.storage[key];if(raw===null)localStorage.removeItem(key);else localStorage.setItem(key,raw)});
      alert('Respaldo descargado de la nube y restaurado. El portal se actualizará.');location.reload();
    }catch(e){if(status)status.textContent='No se pudo restaurar: '+e.message;alert('No se pudo restaurar desde la nube. '+e.message)}
  }

  window.ftxSaveCloudBackup=saveCloudBackup; window.ftxRestoreCloudBackup=restoreCloudBackup;
  window.ftxResetTicketColor=function(){applyTicketColor('#00c6ff')};
  document.addEventListener('DOMContentLoaded',()=>{const picker=document.getElementById('ftx-ticket-color');if(picker){picker.value=ticketColor();picker.addEventListener('input',()=>applyTicketColor(picker.value));}applyTicketColor(ticketColor());const target=document.getElementById('ticket-render');if(target)new MutationObserver(()=>applyTicketColor(ticketColor())).observe(target,{childList:true,subtree:true});});
  window.ftxExportBackup=exportBackup; window.ftxImportBackup=importBackup; window.ftxExportCSV=exportCSV; window.ftxExportCloudLoyalty=exportCloudLoyalty;
  window.actualizarEstadoTicket=function(folio,estado){
    const allowed=['Recibido','En diagnóstico','Esperando autorización','Esperando refacción','En reparación','Listo para entrega','Entregado','Cancelado'];
    if(!allowed.includes(estado))return alert('Estado no válido.');
    let tickets;try{tickets=JSON.parse(localStorage.getItem('facha_tickets')||'[]')}catch(_){tickets=[]}
    const t=tickets.find(item=>String(item.folio)===String(folio));if(!t)return alert('No se encontró esa orden.');
    t.estado=estado;t.actualizadoEn=new Date().toISOString();localStorage.setItem('facha_tickets',JSON.stringify(tickets));
    if(typeof window.cargarHistorialTickets==='function')window.cargarHistorialTickets();
    window.dispatchEvent(new Event('facha:data-updated'));
  };
  document.addEventListener('DOMContentLoaded',refreshDataSummary);window.addEventListener('facha:data-updated',refreshDataSummary);
})();
