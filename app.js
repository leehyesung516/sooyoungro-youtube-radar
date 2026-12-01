const $ = id => document.getElementById(id);
const scopes={church:'기독교',general:'일반 인기',all:'전체'};
const topics={official:'수영로교회 콘텐츠 인기 순위',sermon:'인기 설교',theology:'신학 · 성경 · 변증',believer:'성도 · 가나안 성도의 질문',seeker:'비신자의 기독교 질문',gospel:'전도 · 복음',aiChristian:'AI 제작 기독교 콘텐츠',all:'기독교 전체'};
const typeNames={video:'일반 영상',short:'숏츠 후보',unknown:'미분류'};
const ideas={official:'우리 채널에서 반응이 좋은 제목·설교자·형식을 비교해 후속 콘텐츠를 기획해 보세요.',sermon:'설교자의 인기뿐 아니라 제목, 본문, 질문, 전달 형식을 비교하세요.',theology:'신학적 정확성을 확인한 뒤, 핵심 질문을 일상 언어로 풀어 보세요.',believer:'신앙 고민과 교회 상처를 실제 목양의 질문으로 연결해 보세요.',seeker:'교회 용어를 일상 언어로 바꾸고 부담 없이 복음을 접할 수 있게 구성하세요.',gospel:'간증이나 일상 질문에서 복음의 핵심으로 자연스럽게 연결해 보세요.',aiChristian:'실제 AI 사용 여부와 저작권, 성경 묘사 및 신학적 정확성을 확인하세요.'};
let data,scope='church',topic='official',format='video',pending=false,notice='';
const dt=new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false});
const dateText=s=>s&&Number.isFinite(Date.parse(s))?dt.format(new Date(s))+' KST':'미확인';
const fmt=n=>n==null?'미공개 / 미확인':Number(n).toLocaleString('ko-KR');
function lengthText(n){if(n==null)return '';return n>=3600?Math.floor(n/3600)+'시간 '+Math.floor(n%3600/60)+'분':Math.floor(n/60)+'분 '+n%60+'초';}
function el(tag,cls,value){const node=document.createElement(tag);if(cls)node.className=cls;if(value!=null)node.textContent=value;return node;}
function filters(id,options,current,change){$(id).replaceChildren(...Object.entries(options).map(([key,label])=>{const b=el('button',key===current?'on':'',label);b.setAttribute('aria-pressed',String(key===current));b.onclick=()=>{change(key);render();$(id).querySelector('.on')?.focus();};return b;}));}
function card(v,index){
 const a=el('article','card'),link=el('a','video');link.href='https://www.youtube.com/watch?v='+encodeURIComponent(v.id);link.target='_blank';link.rel='noopener noreferrer';
 const frame=el('div','frame','YouTube'),img=el('img');img.src=v.image||'https://i.ytimg.com/vi/'+encodeURIComponent(v.id)+'/hqdefault.jpg';img.alt='';img.loading=index<3?'eager':'lazy';img.onerror=()=>img.remove();
 frame.append(img,el('span','rank',String(index+1).padStart(2,'0')),el('span','duration',[typeNames[v.format||'unknown'],lengthText(v.duration)].filter(Boolean).join(' · ')));
 const body=el('div','body');body.append(el('span','label',v.tags.map(t=>topics[t]||scopes[t]||t).join(' · ')),el('h3','',v.title),el('div','channel',v.channel),el('div','published','게시 '+dateText(v.published)),el('p','brief',(v.description||'업로더 설명이 없습니다.')+(v.descriptionTruncated?'…':'')));
 if(v.tags.includes('sermon')){const match=v.title.match(/(?:^|[\s|·,:(\[])(([가-힣]{2,4})\s*목사)(?=$|[\s|·,):\]님])/);if(match&&!/^(담임|원로|부|청년|교구|우리|한국|유명|어떤|모든)$/.test(match[2]))body.append(el('p','evidence','설교자 표기 (제목 기준) · '+match[1]));}
 if(v.aiBasis)body.append(el('p','evidence',v.aiBasis));
 if(v.format==='short'&&v.shortHint)body.append(el('p','evidence','숏츠 해시태그 표시 있음'));
 link.append(frame,body);a.append(link);
 const metrics=el('div','metrics');for(const [label,value] of [['조회수',v.views],['좋아요',v.likes],['댓글',v.comments]]){const m=el('div','metric');m.append(el('span','',label),el('b','',fmt(value)));metrics.append(m);}a.append(metrics);
 return a;
}
function render(){
 filters('scope',scopes,scope,k=>{scope=k;topic=k==='church'?'official':'all';});
 $('topics').hidden=scope!=='church';$('topics').style.display=scope==='church'?'':'none';filters('topics',topics,topic,k=>topic=k);
 filters('formats',{video:'일반 영상 순위',short:'숏츠 순위 (후보)',unknown:'미분류'},format,k=>format=k);
 $('formatNote').textContent=format==='short'?'3분 이하 · 실제 Shorts 여부는 확인 필요':format==='video'?'3분 초과 또는 라이브 영상':'길이 정보 미확인';
 if(!data)return;
 const archive=data.mode==='archive';$('period').disabled=archive;
 const q=$('search').value.trim().toLocaleLowerCase(),cut=Date.now()-Number($('period').value)*86400000;
 const rows=data.videos.filter(v=>(archive||Date.parse(v.published)>=cut)&&(scope==='all'||(scope==='church'?v.tags.some(t=>Object.hasOwn(topics,t)):v.tags.includes('general')))&&(scope!=='church'||topic==='all'||v.tags.includes(topic))&&(v.format||'unknown')===format&&(v.title+' '+v.channel+' '+(v.description||'')).toLocaleLowerCase().includes(q));
 const order=$('sort').value;rows.sort((a,b)=>order==='recent'?(Date.parse(b.published)||0)-(Date.parse(a.published)||0):(b[order]??-1)-(a[order]??-1)||(b.views??-1)-(a.views??-1));
 const title=scope==='church'?topics[topic]:scopes[scope];$('section').textContent=title+' · '+typeNames[format]+' 순위';$('count').textContent=rows.length+'편';
 const discovery=data.discovered?' · 후보 수집 '+dateText(data.discovered):'';
 $('info').textContent=archive?'아직 실제 API 자료가 없습니다. GitHub Actions에서 수집과 배포를 실행해 주세요.':(topic==='official'&&scope==='church'?'공식 채널 최근 업로드 목록 기준. ':'주제별 검색 후보 기준이며 전체 유튜브 순위는 아닙니다. ')+(order==='recent'?'게시일 순. ':'누적 '+({views:'조회수',likes:'좋아요',comments:'댓글'}[order])+' 순. ')+(scope==='church'&&ideas[topic]?ideas[topic]+' ':'')+discovery;
 const age=Date.now()-Date.parse(data.updated),mode=data.mode==='live'?'방문 시 갱신 (5분 캐시)':'자동 수집 (4시간 간격)';
 $('updated').textContent=(notice?notice+' · ':'')+(archive?'API 자료 연결 전':(age>(data.mode==='live'?15*60000:8*3600000)?'갱신 지연 · ':'')+mode+' · 집계 '+dateText(data.updated));
 $('cards').replaceChildren(...(rows.length?rows.map(card):[el('div','empty',archive?'첫 API 수집 및 배포 후 실제 순위가 표시됩니다.':'이 조건에 맞는 영상이 없습니다. 주제, 기간 또는 영상 유형을 바꿔보세요.')]));
}
async function get(url){const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('load');const d=await r.json();if(!Array.isArray(d.videos))throw Error('format');return d;}
async function refresh(){if(pending)return;pending=true;$('refresh').disabled=true;$('updated').textContent='영상 확인 중…';notice='';try{let next;if(window.RADAR_LIVE_URL){try{next=await get(window.RADAR_LIVE_URL);}catch{notice='방문 시 갱신 실패 · 저장 자료 사용';}}if(!next&&location.protocol!=='file:')next=await get('./data/videos.json');if(next&&(!data||data.mode==='archive'||next.mode!=='archive'&&Date.parse(next.updated)>=Date.parse(data.updated)))data=next;if(!data)data=window.RADAR_EXAMPLE;}catch{notice='갱신 실패 · 마지막 자료 표시';data=data||window.RADAR_EXAMPLE;}finally{pending=false;$('refresh').disabled=false;render();}}
for(const id of ['period','sort','search'])$(id).oninput=render;$('refresh').onclick=refresh;refresh();setInterval(()=>{if(!document.hidden)refresh();},300000);
