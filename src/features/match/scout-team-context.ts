/* Explicit, synchronous domain queries for the legacy team context.
 * No window, DOM, persistence, clock, shared mutable state or implicit team.
 * Keep historical numeric coercion and original match/set/player references. */
export function scoutContextMatches<T>(raw: unknown, normalize: (record: any) => T): T[] {
 return (Array.isArray(raw) ? raw : []).map(normalize);
}
export function scoutContextActiveId(raw: unknown): number | null {
 return Number(raw) || null;
}
export function scoutContextFind<T extends {id?: unknown}>(records: readonly T[], id: unknown): T | null {
 return records.find(record => Number(record.id) === Number(id)) || null;
}
export function scoutContextSet<T extends {number?: unknown}>(match: {sets?: readonly T[] | null; currentSet?: unknown} | null | undefined): T | null {
 return match?.sets?.find(set => Number(set.number) === Number(match.currentSet)) || null;
}
export function scoutContextOpenId<T extends {id?: unknown; status?: unknown}>(matches: readonly T[], activeId: unknown): number | null {
 const wanted = Number(activeId) || 0;
 return wanted && matches.some(record => Number(record.id) === wanted && record.status !== 'finished') ? wanted : null;
}
