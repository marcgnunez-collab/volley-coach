/* V20.7.60 · Historical record preparation, no writes or storage access.
 * Ports preserve the native clock and chained action normalizers. Errors propagate
 * instead of replaying callbacks and allocating a second ID. */
// Historical data may contain unknown fields, numeric strings and null values.
type Raw = Record<string, any> | null | undefined;
type Normalizer = (value: any) => any;
const arr = (v: unknown): any[] => Array.isArray(v) ? v : [];
interface ClockPort {
    now: () => string;
}
export interface RallyPort extends ClockPort {
    nowId: () => number;
    normalizeLineup: Normalizer;
    normalizeLibero: Normalizer;
    normalizeRoles: Normalizer;
    normalizeAction: Normalizer;
    videoReady: boolean;
    videoBounds: (value: Raw) => {
        videoStart: number | null;
        videoEnd: number | null;
    };
}
export interface SetPort extends ClockPort {
    normalizeRally: Normalizer;
}
export interface MatchPort extends ClockPort {
    nowId: () => number;
    localDate: () => string;
    normalizeSet: (value: any, index: number) => any;
    normalizeLineup: Normalizer;
    normalizeRoles: Normalizer;
    normalizeLibero: Normalizer;
    emptySet: (number: number) => any;
    normalizeAction: Normalizer;
    clone: Normalizer;
}
export function normalizeRally(r: Raw, port: RallyPort) {
    const x: Record<string, any> = { ...(r && typeof r === 'object' && !Array.isArray(r) ? r : {}), id: Number(r?.id) || port.nowId(), setNumber: Number(r?.setNumber) || 1, servingBefore: r?.servingBefore === 'opponent' ? 'opponent' : 'ours', rotationBefore: Math.min(6, Math.max(1, Number(r?.rotationBefore) || 1)), opponentRotationBefore: Math.min(6, Math.max(1, Number(r?.opponentRotationBefore) || 1)), lineupBefore: port.normalizeLineup(r?.lineupBefore), baseLineupBefore: r?.baseLineupBefore ? port.normalizeLineup(r.baseLineupBefore) : null, liberoBefore: r?.liberoBefore ? port.normalizeLibero(r.liberoBefore) : null, lineupRolesBefore: r?.lineupRolesBefore ? port.normalizeRoles(r.lineupRolesBefore) : null, scoreBefore: { us: Number(r?.scoreBefore?.us) || 0, opponent: Number(r?.scoreBefore?.opponent) || 0 }, scoreAfter: { us: Number(r?.scoreAfter?.us) || 0, opponent: Number(r?.scoreAfter?.opponent) || 0 }, winner: r?.winner === 'opponent' ? 'opponent' : 'ours', actions: arr(r?.actions).map(port.normalizeAction), startedAt: String(r?.startedAt || port.now()), endedAt: String(r?.endedAt || port.now()), scoutStartMs: Math.max(0, Number(r?.scoutStartMs) || 0), scoutEndMs: Math.max(0, Number(r?.scoutEndMs) || 0), editedAt: r?.editedAt ? String(r.editedAt) : null, editCount: Math.max(0, Number(r?.editCount) || 0) };
    if (port.videoReady) {
        const video = port.videoBounds(r);
        x.videoStart = video.videoStart;
        x.videoEnd = video.videoEnd;
    }
    return x;
}
export function normalizeSet(s: Raw, i: number, port: SetPort) {
    return { ...(s && typeof s === 'object' && !Array.isArray(s) ? s : {}), number: Number(s?.number) || i + 1, scoreUs: Number(s?.scoreUs) || 0, scoreOpponent: Number(s?.scoreOpponent) || 0, finished: !!s?.finished, winner: s?.winner === 'opponent' ? 'opponent' : s?.winner === 'ours' ? 'ours' : null, rallies: arr(s?.rallies).map(port.normalizeRally), startedAt: String(s?.startedAt || port.now()), endedAt: s?.endedAt ? String(s.endedAt) : null };
}
function normalizeEvent(e: Raw, port: MatchPort) {
    return { ...(e && typeof e === 'object' && !Array.isArray(e) ? e : {}), id: Number(e?.id) || port.nowId(), type: ['libero', 'libero_auto', 'substitution', 'timeout_ours', 'timeout_opponent', 'challenge_ours', 'challenge_opponent', 'card', 'injury', 'interruption', 'note'].includes(e?.type) ? e!.type : 'substitution', team: e?.team === 'opponent' ? 'opponent' : 'ours', setNumber: Number(e?.setNumber) || 1, scoreUs: Number(e?.scoreUs) || 0, scoreOpponent: Number(e?.scoreOpponent) || 0, position: String(e?.position || ''), uid: String(e?.uid || ''), action: String(e?.action || ''), rallyId: e?.rallyId != null ? (Number(e.rallyId) || null) : null, rotationNo: Number(e?.rotationNo) || null, opponentRotationNo: Number(e?.opponentRotationNo) || null, videoTime: e?.videoTime == null ? null : Number(e.videoTime), videoSource: String(e?.videoSource || ''), videoExact: !!e?.videoExact, outPlayerId: e?.outPlayerId != null ? Number(e.outPlayerId) : null, inPlayerId: e?.inPlayerId != null ? Number(e.inPlayerId) : null, outLabel: String(e?.outLabel || ''), inLabel: String(e?.inLabel || ''), createdAt: String(e?.createdAt || port.now()), scoutMs: Math.max(0, Number(e?.scoutMs) || 0) };
}
function normalizeLiveRally(m: Raw, port: MatchPort) {
    return { ...(m?.liveRally && typeof m.liveRally === 'object' && !Array.isArray(m.liveRally) ? m.liveRally : {}), id: Number(m?.liveRally?.id) || port.nowId(), actions: arr(m?.liveRally?.actions).map(port.normalizeAction), startedAt: String(m?.liveRally?.startedAt || port.now()), scoutStartMs: Math.max(0, Number(m?.liveRally?.scoutStartMs) || 0), startSnapshot: m?.liveRally?.startSnapshot ? port.clone(m.liveRally.startSnapshot) : null };
}
export function normalizeMatch(m: Raw, port: MatchPort) {
    const sets = arr(m?.sets).map(port.normalizeSet);
    return { ...(m && typeof m === 'object' && !Array.isArray(m) ? m : {}), dataVersion: String(m?.dataVersion || '6.8.0'), id: Number(m?.id) || port.nowId(), linkedMatchId: m?.linkedMatchId ? Number(m.linkedMatchId) : null, date: String(m?.date || port.localDate()), opponent: String(m?.opponent || 'Rival'), competition: String(m?.competition || ''), status: m?.status === 'finished' ? 'finished' : 'live', currentSet: Math.max(1, Number(m?.currentSet) || 1), servingTeam: m?.servingTeam === 'opponent' ? 'opponent' : 'ours', rotationNo: Math.min(6, Math.max(1, Number(m?.rotationNo) || 1)), opponentRotationNo: Math.min(6, Math.max(1, Number(m?.opponentRotationNo) || 1)), lineup: port.normalizeLineup(m?.lineup), baseLineup: port.normalizeLineup(m?.baseLineup || m?.lineup), lineupRoles: port.normalizeRoles(m?.lineupRoles), libero: port.normalizeLibero(m?.libero), sets: sets.length ? sets : [port.emptySet(1)], events: arr(m?.events).map(e => normalizeEvent(e, port)), clockStartedAt: String(m?.clockStartedAt || m?.createdAt || port.now()), clockAccumulatedMs: Math.max(0, Number(m?.clockAccumulatedMs) || 0), clockMode: 'active-only', liveRally: normalizeLiveRally(m, port), createdAt: String(m?.createdAt || port.now()), updatedAt: String(m?.updatedAt || port.now()), endedAt: m?.endedAt ? String(m.endedAt) : null };
}
export function mutationState(m: Raw, s: Raw) {
    const rallies = arr(m?.sets).reduce((n, x) => n + arr(x?.rallies).length, 0), liveActions = arr(m?.liveRally?.actions).length;
    /* V9.3.1: do not recount every closed action on every input.
       Editing an old rally is already protected by Editor checkpoints and is
       consolidated by the idle/full save path. */
    return {
        id: Number(m?.id) || 0, currentSet: Number(m?.currentSet) || 1, status: String(m?.status || ''),
        scoreUs: Number(s?.scoreUs) || 0, scoreOpponent: Number(s?.scoreOpponent) || 0, rallies, liveActions,
        rotationNo: Number(m?.rotationNo) || 1, opponentRotationNo: Number(m?.opponentRotationNo) || 1,
        servingTeam: String(m?.servingTeam || ''), lineup: JSON.stringify(m?.lineup || {})
    };
}
// Compare the persisted checkpoint identity in the exact historical order.
// A changed action count alone does not turn a delta into a critical save.
function sameCheckpoint(prev: Raw, next: Raw): boolean {
    return !!prev && !!next && prev.id === next.id &&
        prev.currentSet === next.currentSet && prev.status === next.status &&
        prev.scoreUs === next.scoreUs && prev.scoreOpponent === next.scoreOpponent &&
        prev.rallies === next.rallies && prev.rotationNo === next.rotationNo &&
        prev.opponentRotationNo === next.opponentRotationNo &&
        prev.servingTeam === next.servingTeam && prev.lineup === next.lineup;
}
export function isActionOnly(prev: Raw, next: Raw): boolean {
    return sameCheckpoint(prev, next) && prev!.liveActions !== next!.liveActions;
}
export function isCritical(prev: Raw, next: Raw): boolean {
    return !sameCheckpoint(prev, next);
}
export function clockRecordedMax(m: Raw) {
    let max = 0;
    arr(m?.sets).forEach(s => arr(s?.rallies).forEach(r => {
        max = Math.max(max, Number(r?.scoutEndMs) || 0, Number(r?.scoutStartMs) || 0);
        arr(r?.actions).forEach(a => max = Math.max(max, Number(a?.scoutMs) || 0));
    }));
    arr(m?.liveRally?.actions).forEach(a => max = Math.max(max, Number(a?.scoutMs) || 0));
    arr(m?.events).forEach(e => max = Math.max(max, Number(e?.scoutMs) || 0));
    return Math.max(0, max);
}
