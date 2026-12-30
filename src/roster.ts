import type {Player} from './xpAnalytics';

type Profile = Player & {observedAt?: number};
type Window = {range: string; updatedAt: number; players: Profile[]};

export function latestProfiles(snapshots: Window[]) {
    const profiles = new Map<string, {player: Profile; updatedAt: number; range: string}>();
    for (const {range, updatedAt, players} of snapshots) {
        for (const player of players) {
            const observed = player.observedAt ?? updatedAt;
            const prior = profiles.get(player.slug);
            if (!prior || observed > prior.updatedAt) {
                profiles.set(player.slug, {player, updatedAt: observed, range});
            }
        }
    }
    return profiles;
}

export function mergeRoster(previous: Window | undefined, current: Window) {
    const profiles = latestProfiles(previous ? [previous, current] : [current]);
    return new Map([...profiles].map(([slug, entry]) => [
        slug, {...entry.player, observedAt: entry.updatedAt}
    ] as const));
}

export function nextRosterPage(page: number, html: string, count: number) {
    // The first two pages are always refreshed separately.
    const next = new RegExp('[?&](?:amp;)?page=' + (page + 1) + '([&"\'\\s>]|$)');
    return count && next.test(html) ? page + 1 : 3;
}
