// Public metadata only; no scraping, OAuth or AI model required.
export const searches = [
  ['sermon', '설교|주일설교|말씀 묵상|설교 말씀'],
  ['theology', '기독교 신학|성경 해석|기독교 변증|교리 강의'],
  ['believer', '신앙 고민|기도 응답|교회 상처|가나안 성도|믿음의 회복'],
  ['seeker', '기독교 궁금증|교회 처음|하나님 존재|예수님은 누구|기독교 질문'],
  ['gospel', '복음 소개|전도 간증|복음 메시지|예수 그리스도 복음'],
  ['aiChristian', 'AI 성경 이야기|AI 성경 애니메이션|AI 기독교 영상|AI Bible story|AI Christian animation'],
  ['general', '예능|인터뷰|일상|이야기|뉴스|지식|쇼츠']
];
export const CHANNEL_HANDLE='@sooyoungrochurch7718';
const day=86400000;
async function api(key, endpoint, params) {
  const url = new URL('https://www.googleapis.com/youtube/v3/' + endpoint);
  url.search = new URLSearchParams(params);
  const res = await fetch(url, {headers:{'X-Goog-Api-Key':key}, signal:AbortSignal.timeout(20000)});
  const json=await res.json();
  if (!res.ok) throw Error('YouTube '+endpoint+' HTTP '+res.status+' '+(json.error?.errors?.[0]?.reason||''));
  if(!Array.isArray(json.items)) throw Error('Unexpected YouTube response: '+endpoint);
  return json;
}
export function durationSeconds(s=''){
  const m=/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/.exec(s);
  return m ? (+m[1]||0)*86400+(+m[2]||0)*3600+(+m[3]||0)*60+(+m[4]||0) : null;
}
export function formatOf(v){
  const d=durationSeconds(v.contentDetails?.duration);
  if(v.snippet?.liveBroadcastContent==='live'||v.liveStreamingDetails?.actualStartTime) return 'video';
  if(!d) return 'unknown';
  // No public Shorts flag or reliable aspect ratio for third-party uploads.
  return d<=180?'short':'video';
}
const aiTutorial=/(제작\s*(방법|법|과정|강의|튜토리얼)|만드는\s*(법|방법|과정)|만들기\s*(강의|방법|튜토리얼)|사용법|how\s+to\s+(make|create)|tutorial|behind the scenes|making of|workflow|prompt tutorial)/i;
const aiEvidence=/(\bai\b|인공지능|생성형|midjourney|미드저니|sora|runway|veo|chatgpt|grok|kling)/i;
const aiProduced=/(ai[ -]*(generated|made|created|animated|animation|bible|christian|성경|기독교|영상|애니|제작)|(?:made|created|generated|animated)\s+(?:with|by|using)\s+ai|ai\s*(?:로|를 활용해|를 사용해|로 제작)|인공지능으로\s*(?:제작|만든)|생성형 ai로|#aibible|#aianimation|#aigenerated)/i;
const sermon=/(설교|주일\s*말씀|sermon|말씀\s*선포)/i;
const aiFaith=/(성경|기독교|예수|하나님|복음|교회|신앙|묵상|bible|christian|jesus|gospel|scripture|biblical|christ\b|god\b)/i;
export async function discover(key, now = new Date()) {
  const ids = new Map();
  function add(id, tag) {
    if (!id) return;
    if (!ids.has(id)) ids.set(id, new Set());
    ids.get(id).add(tag);
  }
  const after = new Date(+now - 30*day).toISOString();
  const {items:[channel]}=await api(key,'channels',{part:'id,contentDetails',forHandle:CHANNEL_HANDLE});
  if(!channel?.contentDetails?.relatedPlaylists?.uploads) throw Error('Official channel uploads not found: '+CHANNEL_HANDLE);
  let token;
  // Read actual official channel uploads, not keyword-matched external channels.
  // Bound to 20 pages / 1000 uploads; stop once a full page is older than the window.
  for(let p=0;p<20;p++){
    const page=await api(key,'playlistItems',{part:'contentDetails',playlistId:channel.contentDetails.relatedPlaylists.uploads,maxResults:'50',...(token?{pageToken:token}:{})});
    for(const row of page.items){const cd=row.contentDetails;if(cd?.videoPublishedAt>=after) add(cd.videoId,'official');}
    token=page.nextPageToken;
    if(!token||!page.items.length||page.items.every(row=>row.contentDetails?.videoPublishedAt&&row.contentDetails.videoPublishedAt<after)) break;
  }
  // Separate short and medium/long candidates. One extra long-form sermon search.
  // 14 search.list requests per run (84/day at 4-hour intervals).
  for (const [tag,q] of searches) {
    for(const videoDuration of (tag==='sermon'?['short','medium','long']:tag==='theology'?['short','any']:tag==='general'?['short']:['short','medium'])){
      // Short search returns <4 min; hydrate classifies candidates at 3 min.
      const filter=videoDuration==='any'?{}:{videoDuration};
      const {items}=await api(key,'search',{part:'snippet',type:'video',order:'viewCount',regionCode:'KR',...(tag==='aiChristian'?{}:{relevanceLanguage:'ko'}),maxResults:'50',publishedAfter:after,q,...filter});
      items.forEach(row=>add(row.id.videoId,tag));
    }
  }
  const {items:chart}=await api(key,'videos',{part:'snippet',chart:'mostPopular',regionCode:'KR',maxResults:'50'});
  chart.filter(v=>v.snippet.publishedAt>=after).forEach(v=>add(v.id,'general'));
  return [...ids].map(([id,tags])=>({id,tags:[...tags],officialChannelId:channel.id}));
}
function count(v){return v==null||v===''?null:Number.isFinite(Number(v))?Number(v):null;}
export async function hydrate(key, entries, now=new Date()) {
  const map = new Map(entries.map(v=>[v.id,v]));
  const videos = [];
  for(let i=0;i<entries.length;i+=50){
    const {items:rows}=await api(key,'videos',{part:'snippet,statistics,contentDetails,status,liveStreamingDetails',id:entries.slice(i,i+50).map(v=>v.id).join(',')});
    for(const v of rows){
      const s=v.snippet,entry=map.get(v.id);
      if(!s||v.status?.privacyStatus!=='public'||s.liveBroadcastContent==='upcoming') continue;
      const tags=new Set(entry.tags);
      if(entry.officialChannelId&&s.channelId===entry.officialChannelId) tags.add('official');
      if(tags.has('official')&&sermon.test(s.title)) tags.add('sermon');
      const metadata=[s.title,s.description,...(s.tags||[])].join(' ');
      // Do not treat a tutorial or a generic AI mention as a verified AI-produced video.
      let aiBasis=null;
      if(tags.has('aiChristian')){
        if(aiTutorial.test(s.title)||!aiFaith.test(metadata)||(!(aiEvidence.test(metadata)&&aiProduced.test(metadata))&&v.status?.containsSyntheticMedia!==true)) tags.delete('aiChristian');
        else aiBasis=v.status?.containsSyntheticMedia===true?'합성 콘텐츠 공개 표시 · 기독교 검색 후보':'AI 제작 관련 제목·설명·태그 · 실제 제작 여부 확인 필요';
      }
      if(!tags.size) continue;
      const image=s.thumbnails?.high||s.thumbnails?.medium||s.thumbnails?.default;
      const description=(s.description||'').replace(/https?:\/\/\S+/g,'').replace(/\s+/g,' ').trim();
      videos.push({id:v.id,title:s.title,channel:s.channelTitle,channelId:s.channelId,published:s.publishedAt,views:count(v.statistics?.viewCount),likes:count(v.statistics?.likeCount),comments:count(v.statistics?.commentCount),image:image?.url,description:description.slice(0,230),descriptionTruncated:description.length>230,tags:[...tags],duration:durationSeconds(v.contentDetails?.duration),format:formatOf(v),shortHint:/(#shorts\b|#쇼츠|#숏츠|#쇼트)/i.test(metadata),aiBasis,officialChannelId:entry.officialChannelId||null});
    }
  }
  if(!videos.length) throw Error('No public videos');
  return {mode:'api',updated:new Date().toISOString(),discovered:now.toISOString(),videos};
}
