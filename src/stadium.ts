import { lane } from './game';
import type { Kick } from './game';

export function stadium(view: 'taker' | 'keeper', kick?: Kick): string {
  const reveal = kick !== undefined;
  const shot = kick ? 300 + lane(kick.takerMove) * 135 : 315;
  const keeperLane = kick ? -lane(kick.keeperMove) : 0;
  const keeperX = 300 + keeperLane * 110;
  const angle = keeperLane * 64;
  const save = kick?.result === 'save';
  const endX = save ? shot + (lane(kick?.takerMove ?? 'Middle') || 1) * 32 : shot;
  const endY = save ? 225 : 159;
  const crowd = Array.from({ length: 90 }, (_, i) =>
    `<circle cx="${10 + (i * 43) % 580}" cy="${70 + (i * 17) % 44}" r="2" fill="${['#afcbd5', '#e7d5a5', '#72899e'][i % 3]}"/>`).join('');
  const title = kick
    ? `${kick.result === 'goal' ? 'Goal' : 'Save'}. Taker ${kick.takerMove}, keeper ${kick.keeperMove}. Camera behind the taker.`
    : `${view === 'taker' ? 'Taker' : 'Keeper'} viewpoint. ${view === 'taker' ? 'Number 14 faces the goal' : 'Number 1 faces the taker'}.`;
  return `<svg class="stadium ${reveal ? 'is-reveal' : ''} ${save ? 'is-save' : 'is-goal'}" viewBox="0 0 600 355" role="img" aria-label="${title}"
    style="--keeper-x:${keeperX}px;--keeper-angle:${angle}deg;--shot-x:${shot}px;--end-x:${endX}px;--end-y:${endY}px;--impact-x:${shot}px;--impact-y:159px">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#071629"/><stop offset="1" stop-color="#2a4b65"/></linearGradient>
      <linearGradient id="grass" x2="0" y2="1"><stop stop-color="#2d785f"/><stop offset="1" stop-color="#123e33"/></linearGradient>
      <pattern id="net" width="15" height="12" patternUnits="userSpaceOnUse"><path d="M15 0H0V12" fill="none" stroke="#c1dce4" stroke-opacity=".4"/></pattern>
      <radialGradient id="light"><stop stop-color="white" stop-opacity=".5"/><stop offset="1" stop-color="white" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="600" height="355" fill="url(#sky)"/>
    <path d="M0 70Q300 15 600 70V130H0Z" fill="#112d43"/>
    <path d="M0 95Q300 50 600 95" fill="none" stroke="#53758b" stroke-width="2"/>
    ${crowd}
    <path d="M0 130H600V355H0Z" fill="url(#grass)"/>
    <path d="M70 130H126L15 355H0ZM238 130H294L287 355H138ZM406 130H462L580 355H435Z" fill="white" opacity=".04"/>
    <path d="M173 130L65 298H535L427 130M220 130L195 182H405L380 130" fill="none" stroke="#c5e1d3" stroke-opacity=".65" stroke-width="2"/>
    <path d="M212 298Q300 350 388 298" fill="none" stroke="#c5e1d3" stroke-opacity=".65" stroke-width="2"/>
    <ellipse cx="315" cy="278" rx="4" ry="2" fill="#d0e6dc"/>
    <ellipse cx="78" cy="45" rx="125" ry="75" fill="url(#light)"/>
    <ellipse cx="522" cy="45" rx="125" ry="75" fill="url(#light)"/>
    <g fill="#e1edf4"><rect x="28" y="25" width="90" height="9" rx="3"/><rect x="482" y="25" width="90" height="9" rx="3"/></g>
    ${view === 'keeper' && !reveal ? `
      <g transform="translate(300 117) scale(.65)"><circle cy="-24" r="11" fill="#b77d5d"/><path d="M-15-9H15L20 30H-20Z" fill="#e9e9df"/><path d="M-9 30L-14 60M9 30L14 60" stroke="#14263d" stroke-width="12"/></g>
      <circle cx="300" cy="174" r="6" fill="white"/>
      <path d="M100 350V255H500V350" fill="none" stroke="#e1edf4" stroke-width="6"/>
      <path d="M100 255H500V350H100Z" fill="url(#net)" opacity=".55"/>
      <g transform="translate(300 279) scale(1.25)"><circle cy="-26" r="12" fill="#d9a77f"/><path d="M-18-10H18L22 30H-22Z" fill="#f3bd55"/><path d="M-16 0L-45-14M16 0L45-14" stroke="#f3bd55" stroke-width="12" stroke-linecap="round"/><path d="M-10 30L-25 62M10 30L25 62" stroke="#152945" stroke-width="12"/><text x="0" y="19" text-anchor="middle" fill="#152945" font-size="24" font-weight="900">1</text></g>
    ` : `
      <g class="goal-net"><path d="M119 90H481V177H119Z" fill="#082934" fill-opacity=".45"/><path d="M119 90H481V177H119Z" fill="url(#net)"/><path d="M119 177V90H481V177" fill="none" stroke="#eff6f6" stroke-width="6"/><path d="M119 90L135 81H465L481 90" fill="none" stroke="#a9bec6" stroke-width="3"/></g>
      <ellipse cx="300" cy="186" rx="30" ry="6" fill="#041a20" opacity=".4"/>
      <g class="keeper"><circle cy="-26" r="11" fill="#d9a77f"/><path d="M-16-11H16L21 23H-21Z" fill="#f3bd55"/><path d="M-15-4L-35-13M15-4L35-13" stroke="#f3bd55" stroke-width="10" stroke-linecap="round"/><circle cx="-35" cy="-13" r="7" fill="#eff7f5"/><circle cx="35" cy="-13" r="7" fill="#eff7f5"/><path d="M-10 23L-16 48M10 23L16 48" stroke="#122d46" stroke-width="11" stroke-linecap="round"/></g>
      <g class="taker"><ellipse cx="278" cy="321" rx="31" ry="7" fill="#041a20" opacity=".5"/><circle cx="276" cy="222" r="14" fill="#b77d5d"/><path d="M256 238H294L301 278H252Z" fill="#e9edf0"/><path d="M258 246L244 271M291 245L310 260" stroke="#b77d5d" stroke-width="11" stroke-linecap="round"/><path d="M264 278L256 309M286 278L308 300" stroke="#142c47" stroke-width="14" stroke-linecap="round"/><text x="276" y="266" text-anchor="middle" fill="#183c57" font-size="19" font-weight="900">14</text></g>
      ${reveal ? `<path class="ball-trail" d="M315 278Q${shot} 195 ${shot} 159" fill="none" stroke="#fff1ba" stroke-width="5" stroke-linecap="round"/>
        <g class="impact" fill="none" stroke="${save ? '#ffd57b' : '#c4f5c9'}" stroke-width="3"><circle r="22"/><path d="M0-32V-40M26-15L34-19M27 17L36 23M-23-20L-30-27"/></g>` : ''}
      <g class="ball"><circle r="11" fill="#f9faf7" stroke="#d2dfdf"/><path d="M0-5L5-1L3 5H-3L-5-1Z" fill="#152536"/><path d="M-9-5L-5-1M9-5L5-1M-6 8L-3 5M6 8L3 5" stroke="#152536" stroke-width="2"/></g>
    `}
  </svg>`;
}
