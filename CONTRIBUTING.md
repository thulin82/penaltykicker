# Contributing

Thanks for your interest in improving Penalty shoot-out. Contributions are welcome through issues and pull requests.

## Before you start

- Check existing issues and pull requests to avoid duplicating work.
- For a substantial change, open an issue first to discuss the proposed approach.
- Keep changes focused and explain the user-visible effect.

## Development setup

This project requires Node.js 22.13+ or 20.19+.

```powershell
npm install
npm run dev
```

## Checks

Before opening a pull request, run:

```powershell
npm run lint
npm run build
npm test
```

Add or update tests when changing game rules or graphical-coordinate behavior. Keep the application browser-only; matches are currently held in memory and there is no account system, backend, analytics, or external asset dependency.

## Pull requests

- Describe the problem and the change.
- Include steps to verify behavior; add screenshots for meaningful visual changes when useful.
- Mention any known limitations.
- Confirm that lint, build, and test checks pass, or explain any checks you could not run.

By submitting a contribution, you agree that it may be distributed under the project's [MIT License](LICENSE).
