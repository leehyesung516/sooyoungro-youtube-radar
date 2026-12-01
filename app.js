const $ = id => document.getElementById(id);
const scopes={church:'기독교',general:'일반 인기',all:'전체',library:'내 자료함',planner:'AI 기획실'};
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
function card(v,index,savedItem=null){
 const a=el('article','card'),link=el('a','video');link.href='https://www.youtube.com/watch?v='+encodeURIComponent(v.id);link.target='_blank';link.rel='noopener noreferrer';
 const frame=el('div','frame','YouTube'),img=el('img');img.src=v.image||'https://i.ytimg.com/vi/'+encodeURIComponent(v.id)+'/hqdefault.jpg';img.alt='';img.loading=index<3?'eager':'lazy';img.onerror=()=>img.remove();
 frame.append(img,el('span','rank',savedItem?'저장':String(index+1).padStart(2,'0')),el('span','duration',[typeNames[v.format||'unknown'],lengthText(v.duration)].filter(Boolean).join(' · ')));
 const body=el('div','body');body.append(el('span','label',v.tags.map(t=>topics[t]||scopes[t]||t).join(' · ')),el('h3','',v.title),el('div','channel',v.channel),el('div','published','게시 '+dateText(v.published)),el('p','brief',(v.description||'업로더 설명이 없습니다.')+(v.descriptionTruncated?'…':'')));
 if(v.tags.includes('sermon')){const match=v.title.match(/(?:^|[\s|·,:(\[])(([가-힣]{2,4})\s*목사)(?=$|[\s|·,):\]님])/);if(match&&!/^(담임|원로|부|청년|교구|우리|한국|유명|어떤|모든)$/.test(match[2]))body.append(el('p','evidence','설교자 표기 (제목 기준) · '+match[1]));}
 if(v.aiBasis)body.append(el('p','evidence',v.aiBasis));
 if(v.format==='short'&&v.shortHint)body.append(el('p','evidence','숏츠 해시태그 표시 있음'));
 link.append(frame,body);a.append(link);
 const metrics=el('div','metrics');for(const [label,value] of [['조회수',v.views],['좋아요',v.likes],['댓글',v.comments]]){const m=el('div','metric');m.append(el('span','',label),el('b','',fmt(value)));metrics.append(m);}a.append(metrics);
 if(savedItem){if(savedItem.label)body.prepend(el('p','saved-label',savedItem.label));if(savedItem.note)a.append(el('p','saved-note',savedItem.note));a.append(el('p','saved-date','저장 '+dateText(new Date(savedItem.savedAt).toISOString())+' · '+(savedItem.snapshot?'통계 집계 '+dateText(new Date(savedItem.fetchedAt).toISOString()):'영상 정보 갱신 필요')));}
 const actions=el('div','card-actions'),existing=library.items.find(i=>i.id===v.id),b=el('button',existing?'save-button saved':'save-button',existing?'✓ '+(savedItem?'폴더 · 메모 편집':'저장됨 · 편집'):'＋ 내 자료함에 저장');b.onclick=()=>openSave(v,existing);actions.append(b);if(savedItem){const del=el('button','delete-button','삭제');del.onclick=()=>removeItem(v.id);actions.append(del);}a.append(actions);
 return a;
}
function updateStatus(){if(!data)return;const archive=data.mode==='archive',age=Date.now()-Date.parse(data.updated),mode=data.mode==='live'?'방문 시 갱신 (5분 캐시)':'자동 수집 (4시간 간격)';$('updated').textContent=(notice?notice+' · ':'')+(archive?'API 자료 연결 전':(age>(data.mode==='live'?15*60000:8*3600000)?'갱신 지연 · ':'')+mode+' · 집계 '+dateText(data.updated));}
function render(){
 filters('scope',scopes,scope,k=>{scope=k;topic=k==='church'?'official':'all';});
 const ai=scope==='planner';$('aiPanel').hidden=!ai;$('rankHeading').hidden=$('info').hidden=$('cards').hidden=ai;$('rankPanel').hidden=scope==='library'||ai;$('libraryPanel').hidden=scope!=='library';if(ai){updateStatus();window.RadarPlanner?.show();return;}if(scope==='library'){updateStatus();renderLibrary();return;}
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
 updateStatus();
 $('cards').replaceChildren(...(rows.length?rows.map(card):[el('div','empty',archive?'첫 API 수집 및 배포 후 실제 순위가 표시됩니다.':'이 조건에 맞는 영상이 없습니다. 주제, 기간 또는 영상 유형을 바꿔보세요.')]));
}
async function get(url){const r=await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(30000)});if(!r.ok)throw Error('load');const d=await r.json();if(!Array.isArray(d.videos))throw Error('format');return d;}
async function refresh(){if(pending)return;pending=true;$('refresh').disabled=true;$('updated').textContent='영상 확인 중…';notice='';try{let next;if(window.RADAR_LIVE_URL){try{next=await get(window.RADAR_LIVE_URL);}catch{notice='방문 시 갱신 실패 · 저장 자료 사용';}}if(!next&&location.protocol!=='file:')next=await get('./data/videos.json');if(next&&(!data||data.mode==='archive'||next.mode!=='archive'&&Date.parse(next.updated)>=Date.parse(data.updated)))data=next;if(!data)data=window.RADAR_EXAMPLE;}catch{notice='갱신 실패 · 마지막 자료 표시';data=data||window.RADAR_EXAMPLE;}finally{pending=false;$('refresh').disabled=false;syncLibrary();render();}}
const L=window.RadarLibrary;let library=L.empty(),activeFolder='all',editing=null,storageError='',toastTimer;
try{library=L.read(localStorage);}catch(e){storageError=e.message;}
function toast(message){$('libraryToast').textContent=message;$('libraryToast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('libraryToast').classList.remove('visible'),3500);}
function mutate(fn){try{const draft=JSON.parse(JSON.stringify(library));const result=fn(draft);library=L.write(localStorage,draft);storageError='';return {ok:true,result};}catch(e){toast(e.message||'자료함 저장 실패');return {ok:false};}}
function syncLibrary(){try{const draft=L.normalize(library);const before=JSON.stringify(draft);L.sync(draft,data);if(JSON.stringify(library)!==JSON.stringify(draft)||before!==JSON.stringify(draft))library=L.write(localStorage,draft);}catch(e){storageError='자료함 저장 실패 · 브라우저 저장 설정을 확인하세요.';}}
function folderName(id){return id==='inbox'?'미분류':library.folders.find(f=>f.id===id)?.name||'미분류';}
function folderOptions(selected){$('saveFolder').replaceChildren(...[{id:'inbox',name:'미분류'},...library.folders].map(f=>{const o=el('option','',f.name);o.value=f.id;return o;}));$('saveFolder').value=selected==='all'?'inbox':selected||'inbox';}
function createFolder(inDialog=false){const name=prompt('새 폴더 이름을 입력하세요.');if(name===null)return;const r=mutate(s=>L.addFolder(s,name));if(r.ok){if(inDialog)folderOptions(r.result);else{activeFolder=r.result;render();}toast('폴더를 만들었습니다.');}}
function openSave(v,existing){editing={id:v.id,video:existing?.snapshot===v||!data?.videos.some(x=>x.id===v.id)?null:data.videos.find(x=>x.id===v.id),stamp:Date.parse(data?.updated)};const item=library.items.find(x=>x.id===v.id);$('saveHeading').textContent=item?'저장 영상 편집':'내 자료함에 저장';$('saveTitle').textContent=v.title||item?.label||'유튜브 영상';$('saveNote').value=item?.note||'';$('saveLabel').value=item?.label||'';$('saveError').textContent='';$('removeSaved').hidden=!item;folderOptions(item?.folder||(scope==='library'?activeFolder:'inbox'));$('saveDialog').showModal();}
function removeItem(id){if(!confirm('내 자료함에서 이 영상을 삭제할까요? 유튜브 원본은 삭제되지 않습니다.'))return;const r=mutate(s=>{s.items=s.items.filter(i=>i.id!==id);});if(r.ok){if($('saveDialog').open)$('saveDialog').close();render();toast('자료함에서 삭제했습니다.');}}
function renderLibrary(){syncLibrary();if(activeFolder!=='all'&&activeFolder!=='inbox'&&!library.folders.some(f=>f.id===activeFolder))activeFolder='all';
 const fs=[{id:'all',name:'전체 저장'},{id:'inbox',name:'미분류'},...library.folders];$('folders').replaceChildren(...fs.map(f=>{const b=el('button','folder-tile'+(f.id===activeFolder?' on':''));b.setAttribute('aria-pressed',String(f.id===activeFolder));b.append(el('span','folder-icon',f.id==='all'?'▤':'▰'),el('b','',f.name),el('small','',(f.id==='all'?library.items.length:library.items.filter(i=>i.folder===f.id).length)+'편'));b.onclick=()=>{activeFolder=f.id;renderLibrary();};return b;}));
 $('renameFolder').disabled=$('deleteFolder').disabled=activeFolder==='all'||activeFolder==='inbox';
 const q=$('librarySearch').value.trim().toLowerCase(),sort=$('librarySort').value;let rows=library.items.filter(i=>(activeFolder==='all'||i.folder===activeFolder)&&[i.label,i.note,i.snapshot?.title,i.snapshot?.channel,i.snapshot?.description].join(' ').toLowerCase().includes(q));rows.sort((a,b)=>sort==='views'?(b.snapshot?.views??-1)-(a.snapshot?.views??-1)||b.savedAt-a.savedAt:sort==='title'?(a.label||a.snapshot?.title||a.id).localeCompare(b.label||b.snapshot?.title||b.id,'ko'):b.savedAt-a.savedAt);
 $('section').textContent=activeFolder==='all'?'전체 저장 영상':folderName(activeFolder);$('count').textContent=rows.length+'편';$('info').textContent=(storageError?storageError+' · ':'')+'개인 자료함 · 순위에서 사라져도 영상 링크와 기획 메모는 유지됩니다. 29일 이상 갱신되지 않은 영상 정보는 자동 제거됩니다.';
 $('cards').replaceChildren(...(rows.length?rows.map((i,n)=>{const v=i.snapshot||{id:i.id,title:i.label||'저장한 유튜브 영상',channel:'영상 정보 갱신 필요',tags:[],format:'unknown',description:'유튜브에서 원본 영상을 열 수 있습니다.'};const c=card(v,n,i);c.querySelector('.body').prepend(el('span','folder-label',folderName(i.folder)));return c;}):[el('div','empty',q?'검색 결과가 없습니다.':'아직 저장한 영상이 없습니다. 인기 순위에서 내 자료함에 저장해 보세요.')]));
}
$('newFolder').onclick=()=>createFolder();$('dialogNewFolder').onclick=()=>createFolder(true);$('closeDialog').onclick=()=>$('saveDialog').close();$('removeSaved').onclick=()=>editing&&removeItem(editing.id);
$('saveForm').onsubmit=e=>{e.preventDefault();if(!editing)return;const r=mutate(s=>L.saveItem(s,editing.id,$('saveFolder').value,$('saveNote').value,$('saveLabel').value,editing.video,editing.stamp));if(r.ok){$('saveDialog').close();render();toast('내 자료함에 저장했습니다.');}else $('saveError').textContent='저장하지 못했습니다. 브라우저 저장 공간을 확인해 주세요.';};
$('renameFolder').onclick=()=>{const name=prompt('폴더 이름을 변경하세요.',folderName(activeFolder));if(name!==null&&mutate(s=>L.renameFolder(s,activeFolder,name)).ok)render();};
$('deleteFolder').onclick=()=>{if(confirm('폴더를 삭제할까요? 안에 있는 영상은 미분류 폴더로 이동합니다.')&&mutate(s=>L.deleteFolder(s,activeFolder)).ok){activeFolder='inbox';render();}};
$('librarySearch').oninput=renderLibrary;$('librarySort').onchange=renderLibrary;
$('exportLibrary').onclick=()=>{const blob=new Blob([JSON.stringify(L.backup(library),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='radar-library-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);toast('폴더 · 링크 · 기획 메모 백업');};
$('importLibrary').onclick=()=>$('importFile').click();$('importFile').onchange=async()=>{const f=$('importFile').files[0];if(!f)return;try{if(f.size>5000000)throw Error('백업 파일이 너무 큽니다.');const raw=JSON.parse(await f.text());if(confirm('백업을 가져올까요? 이미 저장된 영상과 메모는 유지됩니다.')){if(mutate(s=>{Object.assign(s,L.merge(s,raw));}).ok){activeFolder='all';render();toast('자료함 백업을 가져왔습니다.');}}}catch(e){toast(e.message||'백업 파일을 읽지 못했습니다.');}finally{$('importFile').value='';}};
window.addEventListener('storage',e=>{if(e.key===L.KEY){try{library=L.read(localStorage);render();}catch{}}});
for(const id of ['period','sort','search'])$(id).oninput=render;$('refresh').onclick=refresh;refresh();setInterval(()=>{if(!document.hidden)refresh();},300000);
