# Contributing

Thank you for helping. Please open an issue before larger changes so we can agree on the approach.

## Where does my change belong?

- **The AI Unified Process itself** (a skill's instructions, templates, scripts): upstream, in the
  [AI Unified Process Marketplace](https://github.com/AI-Unified-Process/marketplace). Files under
  `packages/pi-aiup/aiup/` are vendored and never edited here; CI rejects changes to them.
- **How AIUP runs on pi** (commands, system prompt, status, layer selection, the `aiup` CLI): here.

## Setup

```bash
git clone https://github.com/ValentinBossi/aiup-pi.git
cd aiup-pi
npm install
npm run check
```

Run your build with `node packages/aiup-agent/bin/aiup.js`, or `pi -e ./packages/pi-aiup` in an installed pi.

## Pull requests

- Keep them focused; add or update tests in `packages/*/test/`.
- `npm run check` must pass (Biome, TypeScript, Vitest).
- Add a changeset (`npm run changeset`) when users notice the change.
- Commit messages: imperative mood, short subject line (for example `Add /aiup-layers completion`).

## Code style

TypeScript with strict settings, loaded by pi without a build step. Biome formats and lints (`npm run format`).
Extension code lives in `packages/pi-aiup/extensions/aiup/`; keep pure logic (state, config, prompt) separate from
the pi API wiring in `index.ts` so it stays testable.
