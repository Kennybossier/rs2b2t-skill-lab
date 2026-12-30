import {test,expect} from 'bun:test';
import {createHistory,historyHours,mergeHistory,pointRanks} from '../src/leaderboardHistory';
import {candidateDays} from '../src/recordDiscovery';
import {topFiveHours} from '../src/xpAnalytics';

test('recent chart contenders and legacy winners compete with retained records exactly once',()=>{
    const hour=(slug:string,xp:number)=>({slug,name:slug,xp,from:0,to:3600000,samples:5});
    const snapshots=[{boards:[
        {skill:'mining',record:hour('legacy',115)},
        {skill:'mining',records:[hour('old',90),hour('new',120),hour('legacy',105)]},
    ]}];
    const scan={players:[{slug:'old',name:'old',skill:'mining',best:hour('old',100),days:[],next:0}]};
    const history=createHistory(snapshots,scan);
    mergeHistory(history,snapshots,scan);
    const pairs=Object.values(history.pairs);
    expect(topFiveHours(historyHours(pairs),'mining').map(p=>p.xp)).toEqual([120,115,100]);
    expect(history.pairs['mining:new'].records).toHaveLength(1);
    expect(pointRanks(pairs,86400000).map(p=>p.value)).toEqual([5,4,3]);
});

test('daily gains identify unlisted contenders including midnight splits without awarding XP',()=>{
    const history=createHistory([],{players:[]});
    const xp={'2026-10-01':0,'2026-10-02':60,'2026-10-03':110,'2026-10-06':1000};
    history.players.new={slug:'new',name:'New',skills:{mining:{xp,readAt:1,unavailable:false}}};
    const candidates=candidateDays(history,new Map([['mining',100]]),Date.parse('2026-10-07'));
    expect(candidates.map(p=>p.day)).toEqual(['2026-10-01','2026-10-02']);
    expect(Object.keys(history.pairs)).toHaveLength(0);
});
