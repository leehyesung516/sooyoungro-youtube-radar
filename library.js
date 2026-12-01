/* Local, private bookmarks. No credentials or user data are sent to a server. */
(function(root){
 const KEY='radar.library.v1', TTL=29*86400000;
 const empty=()=>({version:1,folders:[],items:[]});
 const clean=(s,max=2000)=>typeof s==='string'?s.slice(0,max):'';
 const validId=s=>typeof s==='string'&&/^[A-Za-z0-9_-]{1,64}$/.test(s);
 function normalize(raw,now=Date.now()){
  const out=empty();if(!raw||raw.version!==1||!Array.isArray(raw.folders)||!Array.isArray(raw.items))throw Error('자료함 백업 형식이 올바르지 않습니다.');
  for(const f of raw.folders){if(f&&validId(f.id)&&f.id!=='inbox'&&!out.folders.some(x=>x.id===f.id)&&clean(f.name,80).trim())out.folders.push({id:f.id,name:clean(f.name,80).trim()});}
  for(const i of raw.items){if(!i||!validId(i.id)||out.items.some(x=>x.id===i.id))continue;
   const item={id:i.id,folder:out.folders.some(f=>f.id===i.folder)?i.folder:'inbox',note:clean(i.note),label:clean(i.label,160),savedAt:Number.isFinite(i.savedAt)&&i.savedAt>=0&&i.savedAt<=now?i.savedAt:now};
   if(i.snapshot&&i.snapshot.id===i.id&&Number.isFinite(i.fetchedAt)&&i.fetchedAt<=now&&now-i.fetchedAt<TTL){
    const s=i.snapshot;item.fetchedAt=i.fetchedAt;item.snapshot={id:i.id,title:clean(s.title,500),channel:clean(s.channel,500),published:clean(s.published,60),description:clean(s.description,500),descriptionTruncated:!!s.descriptionTruncated,tags:Array.isArray(s.tags)?s.tags.filter(x=>typeof x==='string').slice(0,20):[],format:['video','short','unknown'].includes(s.format)?s.format:'unknown',duration:Number.isFinite(s.duration)?s.duration:null,views:Number.isFinite(s.views)?s.views:null,likes:Number.isFinite(s.likes)?s.likes:null,comments:Number.isFinite(s.comments)?s.comments:null,aiBasis:clean(s.aiBasis,200),shortHint:!!s.shortHint};
   }
   out.items.push(item);
  }return out;
 }
 function read(storage){try{const raw=storage.getItem(KEY);if(!raw)return empty();const parsed=normalize(JSON.parse(raw));storage.setItem(KEY,JSON.stringify(parsed));return parsed;}catch(e){throw Error('자료함을 읽을 수 없습니다. 브라우저 저장 공간 설정을 확인해 주세요.');}}
 function write(storage,state){const cleanState=normalize(state);storage.setItem(KEY,JSON.stringify(cleanState));return cleanState;}
 function addFolder(state,name){name=clean(name,80).trim();if(!name)throw Error('폴더 이름을 입력하세요.');if(state.folders.some(f=>f.name===name)||name==='미분류')throw Error('같은 이름의 폴더가 있습니다.');const id='f_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,9);state.folders.push({id,name});return id;}
 function renameFolder(state,id,name){name=clean(name,80).trim();const f=state.folders.find(f=>f.id===id);if(!f||!name||name==='미분류'||state.folders.some(x=>x.id!==id&&x.name===name))throw Error('다른 폴더 이름을 입력하세요.');f.name=name;}
 function deleteFolder(state,id){state.folders=state.folders.filter(f=>f.id!==id);state.items.forEach(i=>{if(i.folder===id)i.folder='inbox';});}
 function saveItem(state,id,folder,note,label,video,fetchedAt){if(!validId(id))throw Error('영상 주소가 올바르지 않습니다.');let item=state.items.find(i=>i.id===id);if(!item){item={id,savedAt:Date.now()};state.items.push(item);}item.folder=folder;item.note=clean(note);item.label=clean(label,160);if(video&&Number.isFinite(fetchedAt)&&fetchedAt>=(item.fetchedAt||0)){item.snapshot=video;item.fetchedAt=fetchedAt;}}
 function sync(state,data){const stamp=Date.parse(data?.updated);if(!Number.isFinite(stamp)||data.mode==='archive'||Date.now()-stamp>=TTL)return false;const map=new Map(data.videos.map(v=>[v.id,v]));let changed=false;for(const i of state.items){const v=map.get(i.id);if(v&&stamp>(i.fetchedAt||0)){i.snapshot=v;i.fetchedAt=stamp;changed=true;}}return changed;}
 function backup(state){return {version:1,folders:state.folders,items:state.items.map(({id,folder,note,label,savedAt})=>({id,folder,note,label,savedAt}))};}
 function merge(state,raw){const incoming=normalize(raw);const out=normalize(state);const ids=new Map([['inbox','inbox']]);for(const f of incoming.folders){let same=out.folders.find(x=>x.name===f.name);ids.set(f.id,same?same.id:addFolder(out,f.name));}for(const i of incoming.items){if(!out.items.some(x=>x.id===i.id))out.items.push({id:i.id,folder:ids.get(i.folder)||'inbox',note:i.note,label:i.label,savedAt:i.savedAt});}return out;}
 const api={KEY,TTL,empty,normalize,read,write,addFolder,renameFolder,deleteFolder,saveItem,sync,backup,merge};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RadarLibrary=api;
})(typeof window!=='undefined'?window:globalThis);
