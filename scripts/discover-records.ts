import {loadHistory, saveHistory} from './history-state';
import {SKILLS, source, parseBoard, parsePlayer, chartPoints, bestHourPoints} from '../src/xpAnalytics';
import {ensurePair, rememberHour, recordChart, DAY, dateKey} from '../src/leaderboardHistory';
import {candidateDays, cutoffs, interleave, type Candidate} from '../src/recordDiscovery';

const history=await loadHistory();
const thresholds=cutoffs(history);
const deadline=Date.now()+Number(process.env.RECORD_MINUTES??'2')*60_000;
const recent=new Map<string,Candidate[]>();
let checked=0;
let failures=0;
async function readChart(path:string,slug:string){
    try{
        const html=await source(path);
        const chart=chartPoints(html);
        if(!chart)parsePlayer(html,slug);
        failures=0;
        return chart;
    }catch(error){
        if(++failures>=3)throw error;
        console.warn('Skipping unavailable chart',slug,error);
        return undefined;
    }
}
try {
    for(const skill of SKILLS){
        if(Date.now()>=deadline)break;
        const html=await source(`/progress?range=1&skill=${skill}&sort=gains&dir=desc`);
        history.requests++;
        const rows=parseBoard(html,skill);
        recent.set(skill,rows.flatMap(({name,slug,gains})=>
            gains!==null && gains>0 && gains>=thresholds.get(skill)!
                ? [{name,slug,skill,gains,day:''}] : []));
    }
    const current=interleave(recent);
    const historical=candidateDays(history,thresholds);
    console.log('Recent candidates',current.length,'historical candidates',historical.length);
    for(let i=0;i<Math.max(current.length,historical.length) && Date.now()<deadline;i++){
        for(const candidate of [current[i],historical[i]]){
            if(!candidate || Date.now()>=deadline)continue;
            const {skill,slug,day}=candidate;
            const query=day ? `from=${day}&to=${dateKey(Date.parse(day)+DAY)}` : 'range=1';
            const chart=await readChart(`/progress/${slug}?${query}&skill=${skill}`,slug);
            if(chart===undefined)continue;
            const pair=ensurePair(history,candidate,skill);
            if(day){
                if(!pair.days.includes(day)){
                    pair.days.push(day);
                    pair.days.sort();
                }
                if(chart)recordChart(pair,day,chart);
                else pair.done[day]='unavailable';
            }else if(chart){
                rememberHour(pair,bestHourPoints(chart.points,chart.tolerance));
            }
            history.requests++;
            history.updatedAt=Date.now();
            checked++;
            if(checked%100===0)await saveHistory(history);
        }
    }
}catch(error){
    history.error=error instanceof Error?error.message:String(error);
    console.warn('Additional record scan paused',history.error);
}
await saveHistory(history);
console.log('Additional charts checked',checked);
