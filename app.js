const $ = id => document.getElementById(id);
const scopes = {all:'전체',church:'기독교',general:'일반 인기',ai:'AI 제작 참고'};
const topics = {all:'모든 주제',pastor:'담임목사 알리기',believer:'성도의 질문',seeker:'비신자의 질문',gospel:'전도용'};
const ideas = {pastor:'실제 설교 음성을 살리고 핵심 비유를 일러스트 3컷으로 구성하세요.',believer:'성도의 질문 하나를 골라 짧은 묵상과 기도 자막으로 구성하세요.',seeker:'교회 용어를 일상 질문으로 풀어 두 인물의 그림 대화로 구성하세요.',gospel:'영상의 첫 질문에서 출발해 성경 본문과 첫 방문 안내로 연결하세요.',ai:'그림의 장면 전환과 내레이션 구성을 참고해 교역자가 검수한 대본에 적용하세요.'};
let data, scope='all', topic='all', pending=false, notice='';
const dt = new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'short',day:'numeric'});
function el(tag,cls,value){
  const node=document.createElement(tag);
  if(cls) node.className=cls;
  if(value!=null) node.textContent=value;
  return node;
}
function filters(id,options,current,change){
  $(id).replaceChildren(...Object.entries(options).map(([key,label])=>{
    const b=el('button',key===current?'on':'',label);
    b.setAttribute('aria-pressed',String(key===current));
    b.onclick=()=>{change(key);render();$(id).querySelector('.on')?.focus();};return b;
  }));
}
function card(v,index){
  const a=el('article','card'),link=el('a','video');
  link.href='https://www.youtube.com/watch?v='+encodeURIComponent(v.id);link.target='_blank';link.rel='noopener noreferrer';
  const frame=el('div','frame','YouTube'),img=el('img');
  img.src=v.image||'https://i.ytimg.com/vi/'+encodeURIComponent(v.id)+'/hqdefault.jpg';
  img.alt='';img.loading=index<3?'eager':'lazy';img.onerror=()=>img.remove();
  frame.append(img,el('span','rank',String(index+1).padStart(2,'0')));
  const body=el('div','body');
  body.append(el('span','label',v.tags.map(t=>topics[t]||scopes[t]).join(' · ')),el('h3','',v.title),el('div','channel',v.channel),el('p','brief',v.description?.slice(0,120)||'채널에서 제공한 짧은 설명이 없습니다.'));
  link.append(frame,body);a.append(link);
  const metrics=el('div','metrics');
  metrics.append(el('b','',v.views==null?'조회수 미확인':'조회 '+v.views.toLocaleString('ko-KR')+'회'),el('span','',v.published?dt.format(new Date(v.published)):'게시일 미확인'));a.append(metrics);
  const tag=topic!=='all'?topic:v.tags.find(t=>ideas[t]);
  if(tag && ideas[tag]) a.append(el('div','idea','제작 제안 · '+ideas[tag]));
  return a;
}
function render(){
  filters('scope',scopes,scope,k=>{scope=k;if(k==='general')topic='all';});
  $('topics').hidden=scope==='general';$('topics').style.display=scope==='general'?'none':'';
  filters('topics',topics,topic,k=>topic=k);
  if(!data)return;
  const archive=data.mode==='archive';
  $('period').disabled=archive;
  const q=$('search').value.trim().toLocaleLowerCase(),cut=Date.now()-Number($('period').value)*86400000;
  const rows=data.videos.filter(v=>(archive||Date.parse(v.published)>=cut) &&
    (scope==='all'||(scope==='church'?v.tags.some(t=>topics[t]||t==='ai'):v.tags.includes(scope))) &&
    (topic==='all'||v.tags.includes(topic)) && (v.title+' '+v.channel).toLocaleLowerCase().includes(q));
  rows.sort((a,b)=>$('sort').value==='recent'?(Date.parse(b.published)||0)-(Date.parse(a.published)||0):(b.views??-1)-(a.views??-1));
  $('section').textContent=topic==='all'?scopes[scope]+' 영상':topics[topic];
  $('count').textContent=rows.length+'편';
  $('info').textContent=archive?'연결 전 참고 영상 · 과거 집계값과 공개 사례입니다. 기간 필터는 API 연결 후 적용됩니다.': '한국 인기 차트와 주제별 검색 후보를 비교합니다. 주제는 검색어 기준이며 여러 주제에 포함될 수 있습니다.';
  const age=Date.now()-Date.parse(data.updated);
  $('updated').textContent=notice||(archive?'참고 자료 · API 연결 전':(age>8*3600000?'갱신 지연 · ':'집계 ')+new Date(data.updated).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})+' KST');
  $('cards').replaceChildren(...(rows.length?rows.map(card):[el('div','empty','이 조건에 맞는 영상이 없습니다. 기간이나 주제를 바꿔보세요.')]));
}
async function get(url){
 const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(30000)});
 if(!r.ok)throw Error('load');const d=await r.json();if(!Array.isArray(d.videos))throw Error('format');return d;
}
async function refresh(){
 if(pending)return;pending=true;$('refresh').disabled=true;$('updated').textContent='영상 확인 중…';notice='';
 try{
  let next;
  if(window.RADAR_LIVE_URL){
   try{next=await get(window.RADAR_LIVE_URL);}catch{notice='실시간 연결 지연 · 저장된 자료 표시';}
  }
  if(!next && location.protocol!=='file:')next=await get('./data/videos.json');
  if(next && (!data || data.mode==='archive'||next.mode!=='archive'&&Date.parse(next.updated)>=Date.parse(data.updated))) data=next;
  if(!data)data=window.RADAR_EXAMPLE;
 }catch{notice='갱신 실패 · 마지막으로 불러온 자료 표시';data=data||window.RADAR_EXAMPLE;}
 finally{pending=false;$('refresh').disabled=false;render();}
}
for(const id of ['period','sort','search'])$(id).oninput=render;
$('refresh').onclick=refresh;
refresh();
setInterval(()=>{if(!document.hidden)refresh();},300000);
