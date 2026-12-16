import { getStore } from '@netlify/blobs';
import { timingSafeEqual } from 'node:crypto';
const store = getStore({ name: 'facha-private-backups', consistency: 'strong' });
const KEY = 'workshop-backup-v1';
const json = (data, status=200) => new Response(JSON.stringify(data), {status, headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
function authorized(req){
  const expected=process.env.FTX_AI_ACCESS_CODE||''; const supplied=req.headers.get('x-ftx-access-code')||'';
  if(!expected||!supplied)return false; const a=Buffer.from(supplied),b=Buffer.from(expected);
  return a.length===b.length && timingSafeEqual(a,b);
}
export default async (req, context) => {
  try {
    if(!['GET','PUT'].includes(req.method)) return json({error:'Método no permitido.'},405);
    const origin=req.headers.get('origin'); if(origin && origin!==new URL(req.url).origin)return json({error:'Origen no permitido.'},403);
    if(!process.env.FTX_AI_ACCESS_CODE)return json({error:'Falta configurar FTX_AI_ACCESS_CODE en Netlify.'},503);
    if(!authorized(req))return json({error:'Código privado incorrecto.'},401);
    if(req.method==='GET'){
      const backup=await store.get(KEY,{type:'json',consistency:'strong'});
      return backup ? json({ok:true,backup}) : json({ok:false,error:'Todavía no existe un respaldo en la nube.'},404);
    }
    const body=await req.json();
    if(body?.app!=='Facha Technology'||body?.backupType!=='browser-local-data'||body?.schemaVersion!==1||!body.storage||typeof body.storage!=='object')return json({error:'Formato de respaldo no válido.'},400);
    const serialized=JSON.stringify(body); if(serialized.length>8*1024*1024)return json({error:'El respaldo supera el límite de 8 MB.'},413);
    const saved={...body,cloudSavedAt:new Date().toISOString()};
    await store.setJSON(KEY,saved);
    return json({ok:true,savedAt:saved.cloudSavedAt,bytes:serialized.length});
  } catch(e){ console.error('cloud-backup',e); return json({error:'Error interno al procesar el respaldo.'},500); }
};
