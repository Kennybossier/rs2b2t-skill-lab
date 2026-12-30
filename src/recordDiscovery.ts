import {SKILLS, topFiveHours} from './xpAnalytics';
import {DAY, dateKey, historyHours} from './leaderboardHistory';
import type {HistoryState} from './leaderboardHistory';

export type Candidate = {slug:string; name:string; skill:string; day:string; gains:number};

export function cutoffs(history:HistoryState) {
    const hours = historyHours(Object.values(history.pairs));
    return new Map(SKILLS.map(skill => [skill, topFiveHours(hours,skill)[4]?.xp ?? 0]));
}

// A cumulative XP change can identify a promising day, never prove a record.
export function candidateDays(history:HistoryState, thresholds:Map<string,number>, now=Date.now()) {
    const queues = new Map<string,Candidate[]>();
    const today = dateKey(now);
    for (const {slug,name,skills} of Object.values(history.players)) {
        for (const [skill,{xp}] of Object.entries(skills)) {
            const threshold = thresholds.get(skill);
            if (threshold === undefined) continue;
            const pair = history.pairs[skill+':'+slug];
            const dates = Object.keys(xp).sort();
            for (let i=1;i<dates.length;i++) {
                const day = dates[i-1];
                if (day>=today || pair?.done[day]) continue;
                const gains = xp[dates[i]]-xp[day];
                if (gains<=0 || dateKey(Date.parse(day)+DAY)!==dates[i]) continue;
                // Include both halves of a potential cross-midnight record.
                const before = xp[dateKey(Date.parse(day)-DAY)] ?? xp[day];
                const after = xp[dateKey(Date.parse(day)+2*DAY)] ?? xp[dates[i]];
                if (Math.max(gains, xp[dates[i]]-before, after-xp[day])<threshold) continue;
                if (!queues.has(skill)) queues.set(skill,[]);
                queues.get(skill)!.push({slug,name,skill,day,gains});
            }
        }
    }
    return interleave(queues);
}

export function interleave(queues:Map<string,Candidate[]>) {
    const results:Candidate[]=[];
    for (const queue of queues.values()) queue.sort((a,b)=>a.gains-b.gains || a.day.localeCompare(b.day));
    while (queues.size) {
        for (const [skill,queue] of queues) {
            const row=queue.pop();
            if (row) results.push(row);
            if (!queue.length) queues.delete(skill);
        }
    }
    return results;
}
