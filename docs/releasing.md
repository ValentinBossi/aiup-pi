# Releasing

Releases use [Changesets](https://github.com/changesets/changesets). Both packages share one version.

## Every change

Add a changeset in the pull request when users notice the change:

```bash
npm run changeset
```

## Publishing

1. Merging to `main` makes the release workflow open (or update) a "Version Packages" pull request.
2. Merging that pull request publishes both packages to npm with provenance and tags the release.

The workflow uses [npm trusted publishing](https://docs.npmjs.com/trusted-publishers): no npm token is stored in
GitHub.

## One-time setup

1. Create the npm organization `bss` (free for public packages) or make sure you can publish to that scope.
2. Publish the first version by hand, because trusted publishing can only be configured for an existing package:

   ```bash
   npm login
   npm publish -w @bss/pi-aiup --provenance=false
   npm publish -w @bss/aiup-agent --provenance=false
   ```

3. On npmjs.com, for each package: Settings → Trusted publishing → GitHub Actions, repository `ValentinBossi/aiup-pi`,
   workflow `release.yml`.
4. In the GitHub repository: Settings → Actions → General → allow GitHub Actions to create pull requests (used by the
   release and the upstream sync workflows).

## Updating the AIUP skills

The weekly `upstream-sync` workflow opens a pull request when the AIUP Marketplace has new commits. By hand:

```bash
npm run sync -- --ref main      # or a tag / commit
npm run check
```

Review the upstream changes for new Claude Code assumptions the system prompt must translate
(`packages/pi-aiup/extensions/aiup/prompt.ts`), and add a changeset.
