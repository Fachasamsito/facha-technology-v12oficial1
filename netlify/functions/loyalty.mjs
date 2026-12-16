import { getStore } from "@netlify/blobs";
import { timingSafeEqual } from "node:crypto";

const store = getStore({ name: "facha-loyalty", consistency: "strong" });

function json(data, status=200){
  return new Response(JSON.stringify(data), {
    status,
    headers: {"content-type":"application/json; charset=utf-8","cache-control":"no-store"}
  });
}
function id(){ return crypto.randomUUID(); }
function cardNumber(){ return "FT-"+String(Date.now()).slice(-6)+Math.floor(10+Math.random()*90); }


function authorized(req) {
 const expected=process.env.FTX_AI_ACCESS_CODE;
 const supplied=req.headers.get("x-ftx-access-code")||"";
 if(!expected||!supplied)return false;
 const a=Buffer.from(supplied,"utf8"),b=Buffer.from(expected,"utf8");
 return a.length===b.length && timingSafeEqual(a,b);
}
const RATE=new Map();
function rateAllowed(ip){
 const now=Date.now(),cur=RATE.get(ip);
 if(cur&&now-cur.started<60_000){if(cur.count>=30)return false;cur.count++;return true;}
 RATE.set(ip,{started:now,count:1});
 if(RATE.size>500)for(const [k,v] of RATE)if(now-v.started>60_000)RATE.delete(k);
 return true;
}

async function getClient(key){
  return await store.get(key,{type:"json",consistency:"strong"});
}
async function saveClient(c){
  await store.setJSON(c.id,c);
  return c;
}

export default async (req, context) => {
  try{
    if(!["GET","POST"].includes(req.method))return json({error:"Método no permitido"},405);
    const origin=req.headers.get("origin");
    if(origin&&origin!==new URL(req.url).origin)return json({error:"Origen no permitido"},403);
    const ip=context?.ip||req.headers.get("x-nf-client-connection-ip")||"unknown";
    if(!rateAllowed(ip))return json({error:"Límite temporal alcanzado. Intenta de nuevo en un minuto."},429);
    if(!process.env.FTX_AI_ACCESS_CODE)return json({error:"Falta configurar FTX_AI_ACCESS_CODE en Netlify (ámbito Functions)."},503);
    if(!authorized(req))return json({error:"Código privado incorrecto."},401);
    if(req.method==="GET"){
      const u=new URL(req.url), clientId=u.searchParams.get("id");
      if(clientId){
        const c=await getClient(clientId);
        return c ? json({client:c}) : json({error:"Tarjeta no encontrada"},404);
      }
      const listed=await store.list();
      const clients=[];
      for(const b of listed.blobs){
        const c=await getClient(b.key);
        if(c)clients.push(c);
      }
      return json({clients});
    }

    const body=await req.json();
    const action=body.action;

    if(action==="create"){
      const nombre=String(body.nombre||"").trim();
      const telefono=String(body.telefono||"").trim();
      const whatsapp=String(body.whatsapp||telefono).trim();
      if(!nombre)return json({error:"El nombre es obligatorio"},400);

      const listed=await store.list();
      let existing=null;
      for(const b of listed.blobs){
        const c=await getClient(b.key);
        if(c && ((telefono && c.telefono===telefono) || c.nombre.toLowerCase()===nombre.toLowerCase())){existing=c;break;}
      }
      if(existing){
        existing.nombre=nombre;
        existing.telefono=telefono;
        existing.whatsapp=whatsapp;
        return json({client:await saveClient(existing)});
      }

      const client={
        id:id(), tarjeta:cardNumber(), nombre, telefono, whatsapp,
        visitas:0, totalVisitas:0, premios:0, historial:[],
        creado:new Date().toISOString()
      };
      return json({client:await saveClient(client)},201);
    }

    const clientId=String(body.id||"");
    if(!clientId)return json({error:"Falta id"},400);
    const c=await getClient(clientId);
    if(!c)return json({error:"Tarjeta no encontrada"},404);

    if(action==="visit"){
      c.visitas=Number(c.visitas||0)+1;
      c.totalVisitas=Number(c.totalVisitas||0)+1;
      c.historial=c.historial||[];
      c.historial.push({fecha:new Date().toISOString(),tipo:"visita"});
      let reward=false;
      if(c.visitas>=6){
        c.visitas=0;
        c.premios=Number(c.premios||0)+1;
        c.historial.push({fecha:new Date().toISOString(),tipo:"premio",descripcion:"Reparación gratis por 6 visitas"});
        reward=true;
      }
      await saveClient(c);
      return json({client:c,reward});
    }

    if(action==="reset"){
      c.visitas=0;
      c.historial=c.historial||[];
      c.historial.push({fecha:new Date().toISOString(),tipo:"reinicio"});
      await saveClient(c);
      return json({client:c});
    }

    if(action==="delete"){
      await store.delete(c.id);
      return json({ok:true});
    }

    if(action==="get"){
      return json({client:c});
    }

    return json({error:"Acción no válida"},400);
  }catch(e){
    console.error(e);
    return json({error:e.message||"Error interno"},500);
  }
};
