import {performanceFactor} from './playerMetrics';

type Player = {name: string; slug: string};

export function scoreHourlyRecords(boards: {leaders: Player[]}[]) {
    const players = new Map<string, Player & {points: number}>();
    for (const {leaders} of boards) {
        leaders.slice(0, 5).forEach(({name, slug}, index) => {
            const player = players.get(slug) ?? {name, slug, points: 0};
            player.points += 5 - index;
            players.set(slug, player);
        });
    }

    return [...players.values()]
        .map(player => ({...player, points: player.points * performanceFactor(player.slug)}))
        .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name, 'en') ||
            a.slug.localeCompare(b.slug, 'en'));
}
