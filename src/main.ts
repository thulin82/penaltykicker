import './style.css';
import {
  beginMatch, commitMove, continueMatch, DIRECTIONS, keeperReady, newMatch, other, tally,
} from './game';
import type { Direction, Match, Mode, Player } from './game';
import { stadium } from './stadium';

const root = document.querySelector<HTMLDivElement>('#app');
if (!root) throw new Error('Game container not found.');
const app = root;
let match: Match | null = null;
let selection: Direction | null = null;
let revealed = false;
let animationTimer: ReturnType<typeof setTimeout> | undefined;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function playerName(player: Player): string {
  return match?.mode === 'solo' ? (player === 0 ? 'You' : 'Computer') : `Player ${player + 1}`;
}

function button(label: string, action: string, extra = ''): string {
  return `<button type="button" class="button" data-action="${action}" ${extra}>${label}</button>`;
}

function scoreBoard(game: Match, hideLast = false): string {
  const history = hideLast ? game.kicks.slice(0, -1) : game.kicks;
  return `<section class="scoreboard" aria-label="Score and kick history">${([0, 1] as const).map(player => {
    const own = history.filter(kick => kick.taker === player);
    const goals = tally(history, player).goals;
    const slots = Math.max(5, own.length);
    return `<div class="score-player ${game.taker === player ? 'active' : ''}">
      <div class="score-top"><span>${playerName(player)}</span><strong>${goals}</strong></div>
      <ol class="kick-history" aria-label="${playerName(player)} kick history">${Array.from({ length: slots }, (_, i) => {
        const result = own[i]?.result;
        const label = `Kick ${i + 1}: ${result === 'goal' ? 'goal' : result === 'save' ? 'saved' : 'not taken'}`;
        return `<li class="kick-dot ${result ?? 'pending'}" aria-label="${label}" title="${label}">${result === 'goal' ? '&#10003;' : result === 'save' ? '&#215;' : ''}</li>`;
      }).join('')}</ol>
    </div>`;
  }).join('<div class="score-divider" aria-hidden="true">:</div>')}</section>`;
}

function roundLabel(game: Match): string {
  const own = tally(game.kicks, game.taker);
  const a = tally(game.kicks, 0);
  const b = tally(game.kicks, 1);
  return a.taken >= 5 && b.taken >= 5
    ? `Sudden death &middot; pair ${Math.floor((game.kicks.length - 10) / 2) + 1}`
    : `Regulation &middot; ${playerName(game.taker)}'s kick ${own.taken + 1} of 5`;
}

function home(): string {
  return `<section class="home">
    <div class="eyebrow">One kick. Three choices.</div>
    <h1 tabindex="-1">Read the player.<br><span>Own the moment.</span></h1>
    <p class="intro">A football guessing game. Pick your direction, outwit your opponent, and take the shoot-out.</p>
    <div class="hero-scene">${stadium('taker')}<div class="scene-caption">Five kicks each. One winner.</div></div>
    <div class="mode-grid">
      <button class="mode-card" data-action="local"><span class="mode-icon" aria-hidden="true">02</span><strong>Two players</strong><span>One device. Keep your choice secret.</span><span class="mode-link">Pass &amp; play &rarr;</span></button>
      <button class="mode-card" data-action="solo"><span class="mode-icon" aria-hidden="true">01</span><strong>You vs computer</strong><span>No mind-reading. Just random guesses.</span><span class="mode-link">Play solo &rarr;</span></button>
    </div>
    <p class="later-note">Invite-link multiplayer and a graphical coin toss are planned for a later release.</p>
  </section>`;
}

function starting(game: Match): string {
  return `<section class="panel starting">
    <div class="eyebrow">The starting player is selected</div>
    <h1 tabindex="-1">${playerName(game.starter)} ${game.mode === 'solo' && game.starter === 0 ? 'take' : 'takes'} the first kick.</h1>
    <p class="intro">Randomly drawn for this match. ${playerName(other(game.starter))} ${game.mode === 'solo' && other(game.starter) === 0 ? 'start' : 'starts'} in goal.</p>
    ${scoreBoard(game)}
    <div class="role-pair"><span><b>Taker</b>${playerName(game.starter)} &middot; #14</span><span><b>Keeper</b>${playerName(other(game.starter))} &middot; #1</span></div>
    ${game.mode === 'local' ? '<p class="privacy-note">The keeper should look away while the taker chooses. Pass the device only after the choice is locked.</p>' : ''}
    ${button('Begin shoot-out &rarr;', 'begin')}
  </section>`;
}

function handover(game: Match): string {
  return `<section class="panel handover">
    <div class="lock-symbol" aria-hidden="true"><svg viewBox="0 0 64 64"><rect x="14" y="27" width="36" height="29" rx="6" fill="none" stroke="currentColor" stroke-width="4"/><path d="M22 27V17a10 10 0 0 1 20 0v10" fill="none" stroke="currentColor" stroke-width="4"/><circle cx="32" cy="41" r="4" fill="currentColor"/></svg></div>
    <div class="eyebrow">Locked. Hidden. No take-backs.</div>
    <h1 tabindex="-1">Pass the device<br>to ${playerName(other(game.taker))}.</h1>
    <p class="intro">${playerName(game.taker)}, look away now.<br>Your opponent is about to choose where to dive.</p>
    ${button(`I'm ${playerName(other(game.taker))} &mdash; ready`, 'ready')}
    <p class="subtle">Neither direction will be revealed until both players have locked a choice.</p>
  </section>`;
}

function choosing(game: Match): string {
  const keeper = game.phase === 'keeper';
  const player = keeper ? other(game.taker) : game.taker;
  const role = keeper ? 'keeper' : 'taker';
  return `<section class="panel play">
    <div class="eyebrow">${roundLabel(game)}</div>
    ${scoreBoard(game)}
    <div class="play-heading"><h1 tabindex="-1">${playerName(player)} &mdash; ${keeper ? 'make the save.' : 'take your shot.'}</h1><span class="role-tag">${role} &middot; #${keeper ? '1' : '14'}</span></div>
    <p class="role-note">${keeper ? `Face the taker. <b>Your Left covers the taker's Right.</b>` : 'Face the goal. Choose <b>your own</b> left, middle, or right.'}</p>
    <div class="pitch">${stadium(role)}</div>
    ${keeper ? '<p class="locked-note">Taker choice locked &amp; hidden</p>' : game.mode === 'local' ? '<p class="locked-note">Keeper, look away while the taker chooses.</p>' : '<p class="locked-note">The computer guesses independently of your choice.</p>'}
    <div class="directions" role="group" aria-label="${keeper ? 'Dive' : 'Shot'} direction from your viewpoint">
      ${DIRECTIONS.map(direction => `<button class="direction" type="button" data-direction="${direction}" aria-pressed="false"><span aria-hidden="true">${direction === 'Left' ? '&larr;' : direction === 'Right' ? '&rarr;' : '&bull;'}</span>${direction}</button>`).join('')}
    </div>
    ${button('Lock choice', 'commit', 'disabled')}
    <p class="subtle">Once locked, your move cannot be changed.</p>
  </section>`;
}

function reveal(game: Match): string {
  const kick = game.kicks.at(-1);
  if (!kick) throw new Error('Cannot reveal a kick that has not resolved.');
  const taker = playerName(kick.taker);
  const keeper = playerName(other(kick.taker));
  const winner = game.winner === null ? null : playerName(game.winner);
  const a = tally(game.kicks, 0);
  const b = tally(game.kicks, 1);
  const reply = a.taken >= 5 && b.taken >= 5 && a.taken !== b.taken;
  const completedPair = a.taken >= 5 && b.taken >= 5 && a.taken === b.taken;
  const status = winner
    ? `${winner} ${game.mode === 'solo' && game.winner === 0 ? 'win' : 'wins'} the shoot-out!`
    : reply ? 'The other player still gets a reply kick. No winner yet.'
      : completedPair ? 'Still level after equal kicks. Another sudden-death pair.'
        : `Next: ${keeper} ${game.mode === 'solo' && other(kick.taker) === 0 ? 'take' : 'takes'} the shot.`;
  return `<section class="panel reveal">
    <div class="eyebrow">Both moves locked &middot; kick ${game.kicks.length}</div>
    <h1 tabindex="-1" id="reveal-heading" aria-live="polite" aria-atomic="true">${revealed ? kick.result === 'goal' ? 'Goal!' : 'Saved!' : 'Here comes the kick...'}</h1>
    ${scoreBoard(game, !revealed)}
    <div class="pitch">${stadium('taker', kick)}</div>
    <div id="result-details" class="result-details ${revealed ? '' : 'concealed'}" ${revealed ? '' : 'hidden'}>
      <div class="move-pair"><span><b>${taker} &middot; taker</b>${kick.takerMove}</span><span><b>${keeper} &middot; keeper</b>${kick.keeperMove}</span></div>
      <p>${kick.result === 'save' ? 'Same physical lane. The keeper meets the ball.' : 'Different physical lanes. The ball finds the net.'}</p>
      <p class="match-status">${status}</p>
    </div>
    ${button(winner ? 'See final result &rarr;' : 'Next kick &rarr;', 'continue', revealed ? '' : 'disabled')}
  </section>`;
}

function finished(game: Match): string {
  if (game.winner === null) throw new Error('A finished match must have a winner.');
  const loser = other(game.winner);
  const winnerScore = tally(game.kicks, game.winner);
  const loserScore = tally(game.kicks, loser);
  const sudden = winnerScore.taken > 5 || loserScore.taken > 5;
  const unplayed = Math.max(0, 5 - loserScore.taken);
  const early = unplayed > 0;
  return `<section class="panel finished">
    <div class="eyebrow">${sudden ? 'Sudden-death victory' : early ? 'Early victory' : 'Full-time'}</div>
    <div class="trophy" aria-hidden="true"><svg viewBox="0 0 80 80"><path d="M23 12H57V32C57 49 23 49 23 32ZM23 17H12V25C12 37 23 39 27 39M57 17H68V25C68 37 57 39 53 39M40 45V61M26 66H54" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round"/></svg></div>
    <h1 tabindex="-1">${playerName(game.winner)} ${game.mode === 'solo' && game.winner === 0 ? 'win' : 'wins'}!</h1>
    <p class="intro">${sudden ? 'Decided after a completed sudden-death pair.' : early ? `${playerName(loser)} cannot catch up: ${unplayed} regulation kick${unplayed === 1 ? '' : 's'} left, with ${winnerScore.goals - loserScore.goals} goals needed to draw.` : 'The shoot-out is decided.'}</p>
    ${scoreBoard(game)}
    <p class="subtle">${tally(game.kicks, 0).taken} kicks for ${playerName(0)} &middot; ${tally(game.kicks, 1).taken} for ${playerName(1)}</p>
    ${button('Play again &mdash; new random starter', 'rematch')}
    ${button('Choose a mode', 'home')}
  </section>`;
}

function render(): void {
  clearTimeout(animationTimer);
  selection = null;
  const content = !match ? home() : match.phase === 'starting' ? starting(match)
    : match.phase === 'handover' ? handover(match)
      : match.phase === 'reveal' ? reveal(match)
        : match.phase === 'finished' ? finished(match) : choosing(match);
  app.innerHTML = `<header class="site-header"><div class="wordmark"><span class="ball-mark" aria-hidden="true">&#9917;</span>Penalty <span>shoot-out</span></div><nav aria-label="Game tools">${match ? '<button class="text-button" data-action="leave">Leave match</button>' : ''}<button class="text-button" data-action="rules">How to play</button></nav></header>
    <main>${content}<p id="error" class="error" role="alert" hidden></p></main>
    <footer>Left. Middle. Right. &nbsp; Football comes down to a feeling.</footer>
    <dialog id="rules" aria-labelledby="rules-title">
      <div class="dialog-header"><h2 id="rules-title">Read the opponent,<br>not the labels.</h2><button class="text-button" data-action="close" aria-label="Close rules">Close</button></div>
      <p>Choose <b>your own</b> Left, Middle, or Right in your role. The keeper faces the taker, so left and right mirror.</p>
      <table class="rules-table"><caption>Which combinations make a save?</caption><thead><tr><th scope="col">Taker</th><th scope="col">Keeper</th><th scope="col">Result</th></tr></thead><tbody><tr><td>Left</td><td>Right</td><td>Save</td></tr><tr><td>Middle</td><td>Middle</td><td>Save</td></tr><tr><td>Right</td><td>Left</td><td>Save</td></tr></tbody></table>
      <p>Every other pairing is a <b>goal</b>.</p><p>Alternate taking kicks. Five each, unless a comeback is already impossible. Tied after five? Both get a kick in each sudden-death pair before a winner is decided.</p>
      <p>On one device, look away while your opponent chooses. Lock the shot, pass the device, then lock the dive. The solo computer chooses randomly; it never reacts to your choice.</p>
    </dialog>
    <dialog id="leave" aria-labelledby="leave-title"><h2 id="leave-title">Leave this shoot-out?</h2><p>Your current match will be lost. Matches stay in memory and also reset when the page is reloaded.</p><div class="dialog-actions">${button('Keep playing', 'close')}${button('Leave match', 'home')}</div></dialog>`;
  app.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  if (match?.phase === 'reveal' && !revealed) {
    animationTimer = setTimeout(showResult, reducedMotion.matches ? 0 : 2100);
  }
}

function showResult(): void {
  if (match?.phase !== 'reveal' || revealed) return;
  revealed = true;
  const kick = match.kicks.at(-1);
  if (!kick) throw new Error('Resolved kick missing.');
  const heading = app.querySelector('#reveal-heading');
  const details = app.querySelector<HTMLElement>('#result-details');
  const board = app.querySelector('.scoreboard');
  const next = app.querySelector<HTMLButtonElement>('[data-action="continue"]');
  if (!heading || !details || !board || !next) throw new Error('Reveal controls missing.');
  heading.textContent = kick.result === 'goal' ? 'Goal!' : 'Saved!';
  details.hidden = false;
  details.classList.remove('concealed');
  board.outerHTML = scoreBoard(match);
  next.disabled = false;
}

function showError(error: unknown): void {
  console.error('Penalty shoot-out:', error);
  const notification = app.querySelector<HTMLElement>('#error');
  if (notification) {
    notification.hidden = false;
    notification.textContent = error instanceof Error ? error.message : 'An unexpected game error occurred. Please reload to start a new match.';
  }
}

function action(name: string): void {
  if (name === 'rules' || name === 'leave') {
    app.querySelector<HTMLDialogElement>(`#${name}`)?.showModal();
    return;
  }
  if (name === 'close') {
    app.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach(dialog => dialog.close());
    return;
  }
  if (name === 'home') {
    match = null;
    revealed = false;
    render();
    return;
  }
  if (name === 'solo' || name === 'local' || name === 'rematch') {
    const mode: Mode = name === 'rematch' ? match?.mode ?? 'local' : name;
    match = newMatch(mode);
    revealed = false;
    render();
    return;
  }
  if (!match) throw new Error('Start a match first.');
  switch (name) {
    case 'begin': match = beginMatch(match); break;
    case 'ready': match = keeperReady(match); break;
    case 'commit':
      if (!selection) throw new Error('Select a direction before locking your choice.');
      match = commitMove(match, selection);
      revealed = false;
      break;
    case 'continue':
      if (!revealed) throw new Error('Wait for the kick to finish.');
      match = continueMatch(match);
      revealed = false;
      break;
    default: throw new Error('Unknown game action.');
  }
  render();
}

app.addEventListener('click', event => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const control = target.closest<HTMLButtonElement>('button');
  if (!control || control.disabled) return;
  try {
    if (control.dataset.direction) {
      if (!match || (match.phase !== 'taker' && match.phase !== 'keeper')) throw new Error('Not accepting a direction right now.');
      const direction = DIRECTIONS.find(item => item === control.dataset.direction);
      if (!direction) throw new Error('Invalid direction.');
      selection = direction;
      app.querySelectorAll<HTMLButtonElement>('[data-direction]').forEach(item => {
        item.setAttribute('aria-pressed', String(item === control));
      });
      const commit = app.querySelector<HTMLButtonElement>('[data-action="commit"]');
      if (!commit) throw new Error('Lock control missing.');
      commit.disabled = false;
    } else if (control.dataset.action) action(control.dataset.action);
  } catch (error) {
    showError(error);
  }
});

reducedMotion.addEventListener('change', () => {
  if (reducedMotion.matches && match?.phase === 'reveal') {
    clearTimeout(animationTimer);
    showResult();
  }
});

render();
