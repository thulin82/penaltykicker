import assert from 'node:assert/strict';
import test from 'node:test';
import {
  beginMatch, commitMove, continueMatch, DIRECTIONS, keeperReady, matchWinner,
  newMatch, other, randomDirection, resolve, tally,
} from '../src/game';
import type { Direction, Kick, Match, Player } from '../src/game';
import { stadium } from '../src/stadium';

function localKick(match: Match, goal: boolean): Match {
  const committed = commitMove(match, 'Right');
  return commitMove(keeperReady(committed), goal ? 'Middle' : 'Left');
}

function next(match: Match): Match {
  return continueMatch(match, () => 0);
}

test('all nine role-relative pairings: exactly the three mirrored saves', () => {
  const expected = [
    ['goal', 'goal', 'save'],
    ['goal', 'save', 'goal'],
    ['save', 'goal', 'goal'],
  ];
  DIRECTIONS.forEach((taker, i) => DIRECTIONS.forEach((keeper, j) => {
    assert.equal(resolve(taker, keeper), expected[i]?.[j], `${taker}/${keeper}`);
  }));
});

test('either player starts in either mode; starter never changes within a match', () => {
  for (const mode of ['local', 'solo'] as const) {
    for (const random of [0, 0.4999, 0.5, 0.9999]) {
      const match = newMatch(mode, () => random);
      const starter = random < 0.5 ? 0 : 1;
      assert.equal(match.starter, starter);
      assert.equal(match.phase, 'starting');
      const begun = beginMatch(match, () => 0.7);
      assert.equal(begun.taker, starter);
      assert.equal(begun.starter, starter);
      assert.throws(() => beginMatch(begun));
      assert.equal(begun.phase, mode === 'solo' && starter === 1 ? 'keeper' : 'taker');
    }
  }
});

test('local commitment conceals the outcome until keeper commits and rejects take-backs', () => {
  const original = beginMatch(newMatch('local', () => 0));
  const locked = commitMove(original, 'Right');
  assert.equal(original.takerMove, null);
  assert.equal(locked.phase, 'handover');
  assert.equal(locked.kicks.length, 0);
  assert.throws(() => commitMove(locked, 'Left'));
  assert.throws(() => continueMatch(locked));
  const keeper = keeperReady(locked);
  assert.throws(() => keeperReady(keeper));
  const revealed = commitMove(keeper, 'Left');
  assert.equal(revealed.phase, 'reveal');
  assert.equal(revealed.kicks.length, 1);
  assert.equal(revealed.takerMove, null);
  assert.equal(revealed.kicks[0]?.result, 'save');
  assert.throws(() => commitMove(revealed, 'Left'));
  assert.equal(next(revealed).taker, 1);
});

test('random opponent covers equal-probability intervals without consulting the human move', () => {
  for (const [input, expected] of [[0, 'Left'], [1 / 3 - 0.0001, 'Left'], [1 / 3, 'Middle'], [2 / 3 - 0.0001, 'Middle'], [2 / 3, 'Right'], [0.9999, 'Right']] as const) {
    assert.equal(randomDirection(() => input), expected);
    for (const human of DIRECTIONS) {
      const humanFirst = beginMatch(newMatch('solo', () => 0));
      const result = commitMove(humanFirst, human, () => input);
      assert.equal(result.kicks[0]?.keeperMove, expected);
      assert.equal(result.phase, 'reveal');
      const computerFirst = beginMatch(newMatch('solo', () => 0.9), () => input);
      assert.equal(computerFirst.takerMove, expected);
      assert.equal(computerFirst.phase, 'keeper');
      const reply = commitMove(computerFirst, human, () => { throw new Error('No redraw allowed'); });
      assert.equal(reply.kicks[0]?.takerMove, expected);
    }
  }
  for (const invalid of [-1, 1, NaN, Infinity]) assert.throws(() => randomDirection(() => invalid));
});

test('local and solo histories use identical resolution and turn rules', () => {
  for (const start of [0, 0.9]) {
    let local = beginMatch(newMatch('local', () => start));
    let solo = beginMatch(newMatch('solo', () => start), () => 0.9);
    const moves: readonly [Direction, Direction][] = [
      ['Right', 'Middle'], ['Right', 'Left'], ['Right', 'Left'], ['Right', 'Middle'],
      ['Right', 'Middle'], ['Right', 'Middle'], ['Right', 'Left'], ['Right', 'Left'],
      ['Right', 'Middle'], ['Right', 'Middle'],
    ];
    for (const [taker, keeper] of moves) {
      local = commitMove(keeperReady(commitMove(local, taker)), keeper);
      solo = commitMove(solo, solo.taker === 0 ? taker : keeper, () => keeper === 'Left' ? 0 : keeper === 'Middle' ? 0.5 : 0.9);
      assert.deepEqual(solo.kicks, local.kicks);
      assert.equal(solo.winner, local.winner);
      if (local.winner !== null) break;
      local = next(local);
      solo = continueMatch(solo, () => 0.9);
      assert.equal(solo.taker, local.taker);
    }
  }
});

function allFinalOutcomes(kicks: readonly Kick[], starter: Player): Set<Player | null> {
  const outcomes = new Set<Player | null>();
  function walk(index: number, score0: number, score1: number): void {
    if (index === 10) {
      outcomes.add(score0 === score1 ? null : score0 > score1 ? 0 : 1);
      return;
    }
    const taker = index % 2 === 0 ? starter : other(starter);
    walk(index + 1, score0, score1);
    walk(index + 1, score0 + (taker === 0 ? 1 : 0), score1 + (taker === 1 ? 1 : 0));
  }
  walk(kicks.length, tally(kicks, 0).goals, tally(kicks, 1).goals);
  return outcomes;
}

test('every reachable regulation prefix ends exactly when all possible completions have the same winner', () => {
  let visited = 0;
  for (const starter of [0, 1] as const) {
    function walk(match: Match): void {
      for (const goal of [false, true]) {
        const resolved = localKick(match, goal);
        visited++;
        const finals = allFinalOutcomes(resolved.kicks, starter);
        const guaranteed = finals.size === 1 ? [...finals][0] ?? null : null;
        assert.equal(resolved.winner, guaranteed, JSON.stringify(resolved.kicks));
        const subsequent = next(resolved);
        if (guaranteed !== null) {
          assert.equal(subsequent.phase, 'finished');
          assert.throws(() => commitMove(subsequent, 'Left'));
          assert.throws(() => continueMatch(subsequent));
        } else if (resolved.kicks.length < 10) {
          assert.equal(subsequent.taker, other(resolved.taker));
          walk(subsequent);
        }
      }
    }
    walk(beginMatch(newMatch('local', () => starter === 0 ? 0 : 0.9)));
  }
  assert.ok(visited > 1000);
});

test('sudden death waits for reply kicks and handles repeated tied pairs for either starter', () => {
  for (const starter of [0, 1] as const) {
    for (const [firstGoal, replyGoal] of [[true, false], [false, true], [true, true], [false, false]]) {
      let match = beginMatch(newMatch('local', () => starter === 0 ? 0 : 0.9));
      for (let i = 0; i < 10; i++) match = next(localKick(match, true));
      for (let pair = 0; pair < 8; pair++) {
        match = next(localKick(match, pair % 2 === 0));
        assert.equal(match.winner, null);
        match = next(localKick(match, pair % 2 === 0));
        assert.equal(match.winner, null);
      }
      const first = localKick(match, firstGoal ?? false);
      assert.equal(first.winner, null, 'never end before the reply');
      const reply = localKick(next(first), replyGoal ?? false);
      assert.equal(reply.winner, firstGoal === replyGoal ? null : firstGoal ? starter : other(starter));
      assert.equal(tally(reply.kicks, 0).taken, tally(reply.kicks, 1).taken);
    }
  }
});

test('a clinch after unequal regulation kick counts is terminal', () => {
  let match = beginMatch(newMatch('local', () => 0.9));
  for (const goal of [true, false, true, false, true, true, true]) match = next(localKick(match, goal));
  assert.equal(match.phase, 'finished');
  assert.equal(match.winner, 1);
  assert.equal(tally(match.kicks, 0).taken, 3);
  assert.equal(tally(match.kicks, 1).taken, 4);
  assert.equal(matchWinner(match.kicks), 1);
});

test('stadium uses actual moves, mirrored keeper coordinates and correct jersey backs', () => {
  assert.match(stadium('taker'), />14<\/text>/);
  assert.match(stadium('keeper'), />1<\/text>/);
  assert.doesNotMatch(stadium('taker'), /YOUR LEFT|YOUR RIGHT/);
  const shotCoordinates = [165, 300, 435];
  const keeperCoordinates = [410, 300, 190];
  DIRECTIONS.forEach((takerMove, i) => DIRECTIONS.forEach((keeperMove, j) => {
    const kick: Kick = { taker: 0, takerMove, keeperMove, result: resolve(takerMove, keeperMove) };
    const svg = stadium('taker', kick);
    assert.ok(svg.includes(`--shot-x:${shotCoordinates[i]}px`));
    assert.ok(svg.includes(`--keeper-x:${keeperCoordinates[j]}px`));
    assert.ok(svg.includes(kick.result === 'save' ? 'is-save' : 'is-goal'));
    assert.ok(svg.includes(`Taker ${takerMove}, keeper ${keeperMove}`));
    assert.match(svg, />14<\/text>/);
  }));
});
