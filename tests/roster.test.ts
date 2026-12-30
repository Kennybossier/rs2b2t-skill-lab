import {test, expect} from 'bun:test';
import {latestProfiles, mergeRoster} from '../src/roster';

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
