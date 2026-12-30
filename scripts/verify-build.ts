import {strict as assert} from 'node:assert';
const manifest=await Bun.file('dist/data/manifest.json').json();
assert.ok(manifest.ranges.length);assert.ok(manifest.characters.length>=400);
const html=await Bun.file('dist/index.html').text(),js=await Bun.file('dist/xp.js').text();
assert.ok(html.includes('href="./xp.css"'));assert.ok(html.includes(`src="./xp.js?v=${manifest.builtAt}"`));
assert.ok(js.includes('function reloadHistory'));
assert.ok(!html.includes('127.0.0.1'));assert.ok(!js.includes('localStorage'));assert.ok(!js.includes('/api/xp/'));
for(const range of manifest.ranges){
 const overview=await Bun.file(`dist/data/overview-${range}.json`).json();
 const players=await Bun.file(`dist/data/characters-${range}.json`).json();
 assert.equal(overview.boards.length,19);assert.equal(overview.running,false);
 assert.equal(overview.boards.find((b:any)=>b.skill==='herblore').baseline,375000);
 const characters=Object.values(players) as {timeToMax:{skills:unknown[];hours:number;totalEhp:number}}[];
 assert.equal(characters.length,overview.playerCount);
 assert.ok(characters.length>0);
 for(const {timeToMax} of characters){
  assert.equal(timeToMax.skills.length,19);
  assert.ok(Number.isFinite(timeToMax.hours)&&timeToMax.hours>=0);
  assert.ok(Number.isFinite(timeToMax.totalEhp)&&timeToMax.totalEhp>=0);
 }
}
const rankings=await Bun.file('dist/data/rankings.json').json();
assert.equal(new Set(rankings.map((row:any)=>row.slug)).size,manifest.characters.length);
assert.equal(rankings.length,manifest.characters.length);
const alltime=await Bun.file('dist/data/alltime.json').json();
assert.ok(alltime.scannedDays>=31564);assert.equal(alltime.boards.length,19);
assert.ok(alltime.scoreboard.length>0);
assert.ok(alltime.scoreboard.every((p:any,i:number)=>Number.isInteger(p.points)&&(i===0||alltime.scoreboard[i-1].points>=p.points)));
const hours=await Bun.file('dist/data/hours.json').json();
for(const board of alltime.boards)for(const record of board.leaders){
 assert.equal(hours[`${record.slug}:${board.skill}`]?.xp,record.xp);
}
const history=await Bun.file('dist/data/history.json').json();
assert.equal(history.version,1);assert.equal(history.days.length,30);
assert.ok(history.coverage.dailyTotal>0);assert.ok(history.coverage.hourlyTotal>0);
assert.ok(history.days.some((d:any)=>d.points.length>0));
assert.ok(history.days.every((d:any)=>d.closest.length<=10&&d.points.length<=10));
assert.ok(history.days.every((d:any)=>d.points.every((p:any)=>Number.isInteger(p.value))));
assert.ok(html.includes('max-history'));assert.ok(html.includes('points-history'));
console.log(JSON.stringify({verified:true,characters:manifest.characters.length,ranges:manifest.ranges,scanDays:alltime.scannedDays,historyRequests:history.coverage.requests}));
