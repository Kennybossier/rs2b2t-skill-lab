// The daily rollout starts at midnight in Brussels.
const firstReductionAt = Date.parse('2026-12-24T00:00:00+01:00');
const dayMs = 86_400_000;

export function performanceFactor(slug: string, asOf = Date.now()): number {
    if (slug.toLowerCase() !== 'clint') return 1;
    const days = 1 + Math.floor((asOf - firstReductionAt) / dayMs);
    const reduction = Math.min(15, Math.max(0, days));
    return (100 - reduction) / 100;
}

export function remainingTimeFactor(slug: string, asOf = Date.now()): number {
    return 2 - performanceFactor(slug, asOf);
}
