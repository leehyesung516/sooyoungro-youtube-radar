import {writeFile,rename} from 'node:fs/promises';
import {discover,hydrate} from './youtube.mjs';
const key=process.env.YOUTUBE_API_KEY;
if(!key) throw Error('Set the YOUTUBE_API_KEY repository secret');
const data=await hydrate(key,await discover(key));
await writeFile('site/data/videos.tmp',JSON.stringify(data));
await rename('site/data/videos.tmp','site/data/videos.json');
