import assert from 'node:assert/strict';
import {discover,hydrate,formatOf,durationSeconds} from './youtube.mjs';
const now=new Date('2026-12-01T00:00:00Z');
const recent='2026-11-29T00:00:00Z';
let calls=[];
const sample={
 official1:{title:'이규현 목사 | 주일설교',channelId:'official',duration:'PT35M',views:'100',likes:'8',comments:'2'},
 official2:{title:'수영로교회 짧은 묵상 #shorts',channelId:'official',duration:'PT2M59S',views:'123',likes:'0'},
 sermon:{title:'설교',duration:'PT40M',views:'1000'},
 theology:{title:'기독교 신학',duration:'PT12M',views:'220'},
 believer:{title:'가나안 성도의 고민',duration:'PT1M',views:'100'},
 seeker:{title:'기독교 질문',duration:'PT5M',views:'0'},
 gospel:{title:'복음 소개',duration:'PT6M',views:'300'},
 ai:{title:'AI Bible story',description:'Made with AI. Bible animation.',duration:'PT3M',views:'200'},
 tutorial:{title:'How to make AI Bible animation',duration:'PT8M',views:'999'},
 general:{title:'일반 인기 영상',duration:'PT8M',views:'9999'},
 live:{title:'라이브',duration:'PT0S',live:true,views:'50'}
};
const response=items=>Response.json({items});
globalThis.fetch=async (url,options)=>{
 const u=new URL(url),method=u.pathname.split('/').pop(),q=u.searchParams.get('q')||'';calls.push({method,q,duration:u.searchParams.get('videoDuration')});assert.equal(options.headers['X-Goog-Api-Key'],'mock-key');
 if(method==='channels')return response([{id:'official',contentDetails:{relatedPlaylists:{uploads:'UU-test'}}}]);
 if(method==='playlistItems')return response(['official1','official2'].map(videoId=>({contentDetails:{videoId,videoPublishedAt:recent}})));
 if(method==='search'){
  const ids=q.startsWith('설교')?['sermon']:q.startsWith('기독교 신학')?['theology']:q.startsWith('신앙 고민')?['believer']:q.startsWith('기독교 궁금증')?['seeker']:q.startsWith('복음 소개')?['gospel']:q.startsWith('AI 성경')?['ai','tutorial']:['general'];
  return response(ids.map(videoId=>({id:{videoId}})));
 }
 if(method==='videos'&&u.searchParams.has('chart'))return response([{id:'general',snippet:{publishedAt:recent}},{id:'live',snippet:{publishedAt:recent}}]);
 if(method==='videos')return response(u.searchParams.get('id').split(',').map(id=>{const s=sample[id];return {id,snippet:{title:s.title,description:s.description||'',channelId:s.channelId||'other',channelTitle:s.channelId||'other',publishedAt:recent,liveBroadcastContent:s.live?'live':'none'},contentDetails:{duration:s.duration},statistics:{viewCount:s.views,likeCount:s.likes,commentCount:s.comments},status:{privacyStatus:'public'}};}));
 throw Error(method);
};
assert.equal(durationSeconds('PT3M'),180);assert.equal(durationSeconds('PT1H2M3S'),3723);assert.equal(durationSeconds('PT0S'),0);assert.equal(durationSeconds('bad'),null);
assert.equal(formatOf({contentDetails:{duration:'PT3M1S'}}),'video');assert.equal(formatOf({contentDetails:{duration:'PT3M'}}),'short');assert.equal(formatOf({}),'unknown');
const pool=await discover('mock-key',now);assert.equal(calls.filter(c=>c.method==='search').length,14);assert.equal(pool.filter(v=>v.tags.includes('official')).length,2);
const d=await hydrate('mock-key',pool,now);const byId=Object.fromEntries(d.videos.map(v=>[v.id,v]));
assert.equal(d.mode,'api');assert.equal(byId.official1.format,'video');assert.deepEqual(byId.official1.tags,['official','sermon']);assert.equal(byId.official1.likes,8);assert.equal(byId.official1.comments,2);assert.equal(byId.official2.format,'short');assert.equal(byId.official2.likes,0);assert.equal(byId.official2.comments,null);assert.equal(byId.official2.shortHint,true);assert.equal(byId.seeker.views,0);assert.equal(byId.ai.format,'short');assert.ok(byId.ai.aiBasis);assert.ok(!byId.tutorial);assert.equal(byId.live.format,'video');assert.equal(byId.general.tags[0],'general');
console.log('PASS: 14 searches, official uploads, short/long/live, duplicate merge, AI tutorial exclusion, metrics and null/zero handling.');
