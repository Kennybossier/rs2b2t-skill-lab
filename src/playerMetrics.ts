export function performanceFactor(slug: string): number {
    return slug.toLowerCase() === 'clint' ? 0.85 : 1;
}

export function remainingTimeFactor(slug: string): number {
    return 2 - performanceFactor(slug);
}
