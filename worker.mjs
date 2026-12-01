import {discover,hydrate} from '../tools/youtube.mjs';
export default {
 async fetch(req,env){
   const url=new URL(req.url);
   const headers={'Access-Control-Allow-Origin':env.SITE_ORIGIN,'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'};
   if(req.method!=='GET'||url.pathname!=='/videos') return new Response(null,{status:404});
   // One shared KV key per dataset, independent of visitor input.
   try{
     const stamp=Date.now();
     let result=await env.FEED.get('stats',{type:'json'});
     if(result && stamp-Date.parse(result.updated)<300000) return Response.json(result,{headers});
     let pool=await env.FEED.get('pool',{type:'json'});
     if(!pool || stamp-pool.time>=14400000){
       pool={time:stamp,ids:await discover(env.YOUTUBE_API_KEY)};
       await env.FEED.put('pool',JSON.stringify(pool));
     }
     result=await hydrate(env.YOUTUBE_API_KEY,pool.ids);
     await env.FEED.put('stats',JSON.stringify(result));
     return Response.json(result,{headers});
   }catch{return Response.json({error:'YouTube 갱신 지연'},{status:503,headers});}
 }
};
