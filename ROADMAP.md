# Mapsmith Roadmap

Mapsmith is early, but the direction is simple: a fast, local-first diagram editor that covers everyday visual mapping without a subscription.

The project is source-available for personal and non-commercial use; commercial use requires a separate written licence from TWO HANDS NETWORK LTD.

## Now

- Keep native SVG editing responsive and predictable.
- Keep direct SVG export deterministic and demo-safe.
- Preserve `.mapsmith` save/open compatibility.
- Keep board JSON round-trips covered by a deterministic fixture.
- Keep public examples synthetic, path-free, and parser-verified.
- Keep legacy `.canvasforge` imports working.
- Maintain green CI for lint and production builds.
- Maintain in-app starter templates (blank, flowchart, system, process, SaaS replacement, release review).
- Keep snap-to-grid movement and resizing predictable without changing saved board files.
- Maintain multi-select alignment and distribution with deterministic geometry checks.
- Keep direct connector-label dragging, keyboard nudging, and reset controls consistent.
- Maintain local browser auto-save and explicit draft recovery controls.
- Keep SVG exports accessible with sanitized title and description metadata.
- Maintain the secure Windows desktop shell, native file dialogs, and deterministic desktop smoke test.

## Next

- Connector polish: improve routing around dense and overlapping boards.
- Export polish: expand extreme-bounds, empty-board, and PNG parity coverage.
- Test coverage: more import/export edge cases, keyboard controls, and connector port behavior.
- Templates and docs: more demo-safe example diagrams, short usage clips, contributor setup, and architecture notes.
- Desktop distribution: add code signing and an app-store manifest after the private store contract is defined.

## Later

- Multi-page boards.
- Themeable export styles.
- Share-safe static viewer export.
- Self-hosted collaboration experiments.

## Non-Goals

- No account requirement for the core editor.
- No forced cloud storage.
- No proprietary file lock-in for basic boards.
