import {mkdir,copyFile,readdir,access,writeFile,readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
const state=resolve('state');await mkdir(state,{recursive:true});
for(const file of ['xp-analytics-cache.json','xp-alltime-records.json']){
 try{await access(join(state,file));}catch{await copyFile(join('seed',file),join(state,file));}
}
process.env.DASHBOARD_DATA_DIR=state;
const {rankPlayers,allTimeStatus,handleXpRoute,publishCharacter,publishHour}=await import('../src/xpAnalytics');
const {loadHistory,saveHistory}=await import('./history-state');
const {buildHistory,historyHours}=await import('../src/leaderboardHistory');
const {RATE_SOURCE}=await import('../src/xpRates');
const history=await loadHistory();
const hours=historyHours(Object.values(history.pairs));
const builtAt=Date.now();
await mkdir('dist/data',{recursive:true});
for(const file of await readdir('public')){
 if(file==='index.html'||file.endsWith('.js'))continue;
 await copyFile(join('public',file),join('dist',file));
}
await Bun.build({entrypoints:['public/xp.js'],outdir:'dist',target:'browser'});
const html=await readFile('public/index.html','utf8');
await writeFile('dist/index.html',html.replace('src="./xp.js"',`src="./xp.js?v=${builtAt}"`));
const raw=JSON.parse(await readFile(join(state,'xp-analytics-cache.json'),'utf8'));
import type {Player} from '../src/xpAnalytics';
import {latestProfiles} from '../src/roster';
const valid=raw.snapshots.filter((s:any)=>!s.error&&s.boards.length===19&&s.players.length);
const profiles=latestProfiles(valid);
const roster=[...profiles.values()].map(({player,range,updatedAt})=>({name:player.name,slug:player.slug,range,updatedAt}));
const lifetime=[...profiles.values()].map(entry=>entry.player);

const ranges:string[]=[];
const output=async(file:string,value:unknown)=>writeFile(join('dist/data',file),JSON.stringify(value));
await output('rankings.json',rankPlayers(lifetime,builtAt).ranked);
for(const snapshot of valid){
 const range=snapshot.range;ranges.push(range);
 const response=await handleXpRoute(new Request(`http://localhost/api/xp/overview?range=${range}`),builtAt);
 if(!response.ok)throw new Error(`Overview failed for range ${range}`);
 const overview=await response.json() as any;
 overview.phase='Published snapshot';overview.running=false;overview.recordsRunning=false;
 await output(`overview-${range}.json`,overview);
 const players=Object.fromEntries(snapshot.players.map((player:Player)=>{

  return [player.slug,publishCharacter(player,builtAt)];
 }));
 await output(`characters-${range}.json`,players);
}
if(!ranges.length)throw new Error('No valid snapshots; refusing to publish an empty site.');
const alltime=allTimeStatus(hours,builtAt);
alltime.running=false;alltime.error=null;alltime.phase=alltime.complete?'Complete · retained history checked':'Saved historical scan checkpoint';
await output('alltime.json',alltime);
await output('hours.json',Object.fromEntries(hours.map(p=>[`${p.slug}:${p.skill}`,publishHour(p.best,p.slug,builtAt)])));
let warning='';try{warning=JSON.parse(await readFile(join(state,'refresh-status.json'),'utf8')).warning??'';}catch{}
const manifest={version:1,builtAt,ranges:ranges.sort((a,b)=>Number(a)-Number(b)),characters:roster.sort((a,b)=>a.name.localeCompare(b.name)),warning,
 source:'https://rs2b2t.com/progress',rateSource:RATE_SOURCE,scanDays:alltime.scannedDays};
await saveHistory(history);
await output('history.json',buildHistory(history,builtAt));
await output('manifest.json',manifest);await writeFile('dist/.nojekyll','');
console.log(JSON.stringify({ranges:manifest.ranges,characters:roster.length,scanDays:alltime.scannedDays,output:resolve('dist')}));
