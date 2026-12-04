/** Single owner of the current in-memory scouting list and selection.
 * References are intentionally preserved: the native writer and recovery guards
 * compare object identity. Persistence and mutations of match records remain
 * the responsibility of the existing command/storage ports. */
export function createScoutSession<T, I>(matches: T[], activeId: I) {
  return {
    get scoutingMatches(): T[] { return matches; },
    set scoutingMatches(next: T[]) { matches = next; },
    get scoutingActiveId(): I { return activeId; },
    set scoutingActiveId(next: I) { activeId = next; }
  };
}
