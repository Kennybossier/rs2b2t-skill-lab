import {test, expect} from 'bun:test';
import {latestProfiles, mergeRoster, nextRosterPage} from '../src/roster';

test('partial scans retain missing profiles without making old observations look new',()=>{
    const a={name:'A',slug:'a',skills:[]};
    const b={name:'B',slug:'b',skills:[]};
    const old={range:'7',updatedAt:10,players:[a,b]};
    const current={range:'7',updatedAt:30,players:[b]};
    const merged=mergeRoster(old,current);
    expect(merged.get('a')?.observedAt).toBe(10);
    expect(merged.get('b')?.observedAt).toBe(30);
    const profiles=latestProfiles([{...current,players:[...merged.values()]},{range:'30',updatedAt:20,players:[a,b]}]);
    expect(profiles.size).toBe(2);
    expect(profiles.get('a')?.range).toBe('30');
    expect(profiles.get('b')?.range).toBe('7');
});

test('roster discovery follows the source past page 100 and wraps at the end',()=>{
    expect(nextRosterPage(100,'<a href="/progress?range=all&page=101">Next 21</a>',21)).toBe(101);
    expect(nextRosterPage(201,'<a href="/progress?page=202&range=all">Next 21</a>',21)).toBe(202);
    expect(nextRosterPage(202,'<a href="/progress?page=201">Previous</a>',7)).toBe(3);
});
