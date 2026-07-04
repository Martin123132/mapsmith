# Mapsmith Examples

This folder contains small, synthetic `.mapsmith` boards that are safe to use in public issues, tests, screenshots, and export/import checks.

## Try the Sample Board

1. From the repository root, start Mapsmith with `npm run dev`.
2. In the app toolbar, choose **Open**.
3. Select `examples/portable-flow.mapsmith`.
4. Use **SVG** or **Save** to confirm the sample exports and round-trips as a portable board.
5. Try `+`, `-`, and `Ctrl/Cmd + 0` on the canvas to confirm zoom controls.

The sample is intentionally tiny and synthetic, so it is safe to attach to public bug reports or use in release dry runs.

## Portable Workflow

[portable-flow.mapsmith](portable-flow.mapsmith) demonstrates the current board file shape:

- `type: "canvasforge-board"` compatibility marker,
- `version: 1`,
- local-first board metadata,
- shape nodes,
- connector endpoints with named ports,
- and demo-only text.

The example contains no private diagrams, credentials, customer data, local machine paths, or internal URLs.

See [WALKTHROUGH.md](WALKTHROUGH.md) for the checked open/export/save flow.

## Checking Examples

Run:

```bash
npm run verify:examples
```

The verifier parses the example, checks deterministic round-tripping, renders an SVG string from it, and rejects obvious path or secret-like content.

For parser coverage, also run:

```bash
npm run verify:import-smoke
```
