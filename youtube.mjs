const searches = [
  ['pastor', '이규현 목사|유기성 목사|조정민 목사|이찬수 목사'],
  ['believer', '기도 응답|성경 질문|신앙 고민'],
  ['seeker', '교회 처음|기독교 궁금증|가나안 성도'],
  ['gospel', '복음이란|복음 소개|전도 영상'],
  ['ai', 'AI 성경 애니메이션|AI 설교 영상|AI bible animation']
];
async function api(key, endpoint, params) {
  const url = new URL('https://www.googleapis.com/youtube/v3/' + endpoint);
  url.search = new URLSearchParams(params);
  const res = await fetch(url, {headers:{'X-Goog-Api-Key':key}, signal:AbortSignal.timeout(20000)});
  if (!res.ok) throw Error('YouTube ' + endpoint + ' HTTP ' + res.status);
  return (await res.json()).items;
}
export async function discover(key, now = new Date()) {
  const ids = new Map();
  function add(id, tag) {
    if (!id) return;
    if (!ids.has(id)) ids.set(id, new Set());
    ids.get(id).add(tag);
  }
  const after = new Date(+now - 30*86400000).toISOString();
  const [channel] = await api(key,'channels',{part:'id',forHandle:'@sooyoungrochurch7718'});
  const feeds = searches.map(([tag,q]) => [tag,{q}]);
  if (channel) feeds.push(['pastor',{q:'이규현',channelId:channel.id}]);
  for (const [tag,params] of feeds) {
    const rows = await api(key,'search',{part:'snippet',type:'video',order:'viewCount',regionCode:'KR',relevanceLanguage:'ko',maxResults:'25',publishedAfter:after,...params});
    rows.forEach(row=>add(row.id.videoId,tag));
  }
  const chart = await api(key,'videos',{part:'snippet',chart:'mostPopular',regionCode:'KR',maxResults:'50'});
  chart.filter(v=>v.snippet.publishedAt>=after).forEach(v=>add(v.id,'general'));
  return [...ids].map(([id,tags])=>({id,tags:[...tags]}));
}
export async function hydrate(key, entries, now=new Date()) {
  const tags = new Map(entries.map(v=>[v.id,v.tags]));
  const videos = [];
  for(let i=0;i<entries.length;i+=50){
    const rows = await api(key,'videos',{part:'snippet,statistics,contentDetails,status',id:entries.slice(i,i+50).map(v=>v.id).join(',')});
    for(const v of rows){
      const s=v.snippet;
      if(v.status.privacyStatus!=='public'||!v.statistics?.viewCount||s.liveBroadcastContent==='upcoming') continue;
      const image=s.thumbnails.high||s.thumbnails.medium||s.thumbnails.default;
      videos.push({id:v.id,title:s.title,channel:s.channelTitle,published:s.publishedAt,views:Number(v.statistics.viewCount),image:image?.url,description:s.description.split(/https?:\/\//)[0].trim().slice(0,210),tags:tags.get(v.id)});
    }
  }
  if(!videos.length) throw Error('No public videos');
  return {mode:'api',updated:now.toISOString(),videos};
}
