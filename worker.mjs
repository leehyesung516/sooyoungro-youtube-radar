import {hydrate} from '../tools/youtube.mjs';
export default {
 async fetch(req,env){
   const url=new URL(req.url);
   const headers={'Access-Control-Allow-Origin':env.SITE_ORIGIN,'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'};
   if(req.method!=='GET'||url.pathname!=='/videos')return new Response(null,{status:404});
   try{
     const stamp=Date.now();
     const result=await env.FEED.get('stats-v2',{type:'json'});
     if(result&&stamp-Date.parse(result.updated)<300000)return Response.json(result,{headers});
     // Reuse the published candidate list, no duplicate search.list quota for live mode.
     const feed=await fetch(env.FEED_URL,{signal:AbortSignal.timeout(15000)});
     if(!feed.ok)throw Error('Feed not available');
     const source=await feed.json();
     if(source.mode!=='api'||!source.videos?.length)throw Error('Initial GitHub collection required');
     const pool=source.videos.map(({id,tags,officialChannelId})=>({id,tags,officialChannelId}));
     const next=await hydrate(env.YOUTUBE_API_KEY,pool,new Date(source.discovered||source.updated));
     next.mode='live';
     await env.FEED.put('stats-v2',JSON.stringify(next));
     return Response.json(next,{headers});
   }catch{return Response.json({error:'YouTube 갱신 지연'},{status:503,headers});}
 }
};
