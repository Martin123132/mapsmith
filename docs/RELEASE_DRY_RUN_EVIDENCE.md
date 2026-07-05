# Release Dry-Run Evidence

Use this document to record a future first-release dry run. filling it out does not create a release, upload assets, tag a commit, or publish a package.

Generate and overwrite a checked evidence copy with:

```bash
npm run release:dry-run:evidence
```

Generated evidence is written to `docs/RELEASE_DRY_RUN_EVIDENCE.generated.md`.
CI also uploads this file as the `release-dry-run-evidence` artifact.
In GitHub Actions runs, a concise result is additionally posted to the workflow summary via `GITHUB_STEP_SUMMARY`.

## Dry-Run Scope

- Date:
- Commit:
- Reviewer:
- Commercial contact: Glyn (glyn@twohandsnetwork.co.uk)
- GitHub CI URL: <paste GitHub Actions run URL>

## Required Commands

- [ ] `npm run verify:examples`
  - Result:
  - Notes:
- [ ] `npm run verify:public`
  - Result:
  - Notes:
- [ ] `npm run verify:snap-grid`
  - Result:
  - Notes:
- [ ] `npm audit --omit=dev`
  - Result:
  - Notes:
- [ ] `npm run check`
  - Result:
  - Notes:

## Demo-Safe Proof

- [ ] `examples/portable-flow.mapsmith` remains synthetic/demo-only.
- [ ] The checked open/export/save walkthrough is current.
- [ ] `.mapsmith` save/open round-trip proof is still represented by the checked fixtures.
- [ ] Snap-grid proof uses synthetic node data only.
- [ ] SVG/export proof contains only synthetic labels.
- [ ] Proof material contains no private paths, secrets, credentials, tokens, private URLs, or real customer diagrams.

## Release Posture

- [ ] No public release was created.
- [ ] No release assets were uploaded.
- [ ] No git tag was created.
- [ ] No package was published.
- [ ] `package.json` remains `private: true`.

## Follow-Up

- Blockers:
- Known limitations:
- Follow-up issues:
