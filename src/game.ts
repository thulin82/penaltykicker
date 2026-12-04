export type Direction = 'Left' | 'Middle' | 'Right';
export type Player = 0 | 1;
export type Mode = 'local' | 'solo';
export type Phase = 'starting' | 'taker' | 'handover' | 'keeper' | 'reveal' | 'finished';
export type RandomSource = () => number;

export const DIRECTIONS: readonly Direction[] = ['Left', 'Middle', 'Right'];

export interface Kick {
  readonly taker: Player;
  readonly takerMove: Direction;
  readonly keeperMove: Direction;
  readonly result: 'goal' | 'save';
}

export interface Match {
  readonly mode: Mode;
  readonly starter: Player;
  readonly taker: Player;
  readonly phase: Phase;
  readonly kicks: readonly Kick[];
  readonly takerMove: Direction | null;
  readonly winner: Player | null;
}

export function other(player: Player): Player {
  return player === 0 ? 1 : 0;
}

function sample(random: RandomSource): number {
  const value = random();
  if (!Number.isFinite(value) || value < 0 || value >= 1) {
    throw new Error('Random source must return a number in [0, 1).');
  }
  return value;
}

export function randomDirection(random: RandomSource = Math.random): Direction {
  const value = sample(random);
  return value < 1 / 3 ? 'Left' : value < 2 / 3 ? 'Middle' : 'Right';
}

export function lane(direction: Direction): -1 | 0 | 1 {
  switch (direction) {
    case 'Left': return -1;
    case 'Middle': return 0;
    case 'Right': return 1;
    default: throw new Error('Choose Left, Middle, or Right.');
  }
}

export function resolve(takerMove: Direction, keeperMove: Direction): Kick['result'] {
  return lane(takerMove) === -lane(keeperMove) ? 'save' : 'goal';
}

export function tally(kicks: readonly Kick[], player: Player) {
  const own = kicks.filter(kick => kick.taker === player);
  return { taken: own.length, goals: own.filter(kick => kick.result === 'goal').length };
}

export function matchWinner(kicks: readonly Kick[]): Player | null {
  const a = tally(kicks, 0);
  const b = tally(kicks, 1);
  if (a.taken >= 5 && b.taken >= 5) {
    if (a.taken !== b.taken || a.goals === b.goals) return null;
    return a.goals > b.goals ? 0 : 1;
  }
  if (a.goals > b.goals + Math.max(0, 5 - b.taken)) return 0;
  if (b.goals > a.goals + Math.max(0, 5 - a.taken)) return 1;
  return null;
}

export function newMatch(mode: Mode, random: RandomSource = Math.random): Match {
  if (mode !== 'local' && mode !== 'solo') throw new Error('Unsupported game mode.');
  const starter: Player = sample(random) < 0.5 ? 0 : 1;
  return { mode, starter, taker: starter, phase: 'starting', kicks: [], takerMove: null, winner: null };
}

function requirePhase(match: Match, phase: Phase) {
  if (match.phase !== phase) throw new Error(`Cannot act during ${match.phase}; expected ${phase}.`);
}

function prepareKick(match: Match, random: RandomSource): Match {
  if (match.mode === 'solo' && match.taker === 1) {
    return { ...match, phase: 'keeper', takerMove: randomDirection(random) };
  }
  return { ...match, phase: 'taker', takerMove: null };
}

export function beginMatch(match: Match, random: RandomSource = Math.random): Match {
  requirePhase(match, 'starting');
  return prepareKick(match, random);
}

export function keeperReady(match: Match): Match {
  requirePhase(match, 'handover');
  return { ...match, phase: 'keeper' };
}

function recordKick(match: Match, takerMove: Direction, keeperMove: Direction): Match {
  const kick: Kick = { taker: match.taker, takerMove, keeperMove, result: resolve(takerMove, keeperMove) };
  const kicks = [...match.kicks, kick];
  return { ...match, phase: 'reveal', takerMove: null, kicks, winner: matchWinner(kicks) };
}

export function commitMove(match: Match, direction: Direction, random: RandomSource = Math.random): Match {
  lane(direction);
  if (match.phase === 'taker') {
    if (match.mode === 'solo') return recordKick(match, direction, randomDirection(random));
    return { ...match, phase: 'handover', takerMove: direction };
  }
  requirePhase(match, 'keeper');
  if (match.takerMove === null) throw new Error('The taker must commit before the keeper.');
  return recordKick(match, match.takerMove, direction);
}

export function continueMatch(match: Match, random: RandomSource = Math.random): Match {
  requirePhase(match, 'reveal');
  if (match.winner !== null) return { ...match, phase: 'finished' };
  return prepareKick({ ...match, taker: other(match.taker) }, random);
}
