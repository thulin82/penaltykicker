# Penalty shoot-out

Release 1 of the approved visual plan: a responsive browser game with same-device
two-player play and a solo opponent that guesses independently at random.

## Run

Requires Node.js 22.13+ (or 20.19+).

```powershell
npm install
npm run dev
```

Open the URL printed by Vite. For a production bundle, run `npm run build`;
`npm run preview` serves that bundle locally. Run `npm run lint` for static
checks and `npm test` for the game-rule and graphical-coordinate tests.

## Project plans

All project plan sources and generated previews are in
`plans/penalty-shootout/`: `requirements.json`, `plan.json`, the approval record
`plan.review.json`, and the self-contained `plan.html` and `plan.prototype.html`.
The supporting renderer and animation preview script are kept alongside them.

With the reqplan skill installed in your Copilot skills directory, rebuild from
the project root:

```powershell
node .\plans\penalty-shootout\render-plan.mjs
node .\plans\penalty-shootout\render-plan.mjs prototype
```

Both commands validate the plan before rendering and preserve its animated
graphics. Open either HTML file directly in a browser to view it offline.

## Rules

- Each new match randomly selects the starting player once.
- Directions are relative to each role: taker Left / keeper Right,
  taker Right / keeper Left, and Middle / Middle are saves. Everything else is a goal.
- Lock a direction before handing over the device. Committed moves are hidden
  until both players have chosen. Players must look away during each other's selection.
- Players alternate taking kicks, up to five each. The match ends early when the
  trailing player cannot equal the leader with remaining regulation kicks.
- Tied after five each means sudden death. Each pair must finish before a winner
  can be declared.
- Reveals use the taker's camera and normalize the keeper's direction.
  The taker wears number 14 and the keeper wears number 1 on their backs.
- Reduced-motion preferences show the same final scene without animation.

Matches are kept only in memory. Reloading or leaving the page resets the match.
Local choice concealment is for casual pass-and-play, not protection against
someone inspecting the browser's memory or watching the other player's hands.
No accounts, analytics, external assets or backend are required.

## Contributing and policies

See [CONTRIBUTING.md](CONTRIBUTING.md) for development and pull request guidance,
the [Code of Conduct](CODE_OF_CONDUCT.md), and the [Security Policy](SECURITY.md).
This project is distributed under the [MIT License](LICENSE).

## Later phases (not implemented in release 1)

Private invite-link multiplayer with server-authoritative hidden moves and
results, a visible 60-second reconnect deadline before forfeit, and unused
invites that remain valid until explicit host room closure. A separate later
enhancement adds a graphical coin toss to determine the starting player.
