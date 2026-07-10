# Mapsmith Architecture

Mapsmith is a local-first React/Vite diagram editor. The app is source-available for personal and non-commercial use under the PolyForm Noncommercial License 1.0.0; commercial use requires a separate written license from TWO HANDS NETWORK LTD.

## Main Surfaces

- `src/App.tsx`: editor state, toolbar commands, canvas interactions, autosave, import/open, save, PNG/SVG export, and keyboard shortcuts.
- `src/boardFile.ts`: board schema, board-file serialization, legacy raw-board import support, and validation guards.
- `sanitizeBoardForImport` in `src/boardFile.ts` applies safe normalization for malformed incoming boards by removing duplicate ids and dangling connectors before render.
- `src/connectorRouting.ts`: shared orthogonal connector routing and label-point helpers used by the editor and SVG export.
- `src/svgExport.ts`: deterministic SVG export renderer with sanitized accessibility metadata, used by browser export and verification scripts.
- `src/connectorLabelShortcuts.ts`: pure helpers for connector label visibility, keyboard nudging, reset, and pointer-drag offsets.
- `src/alignment.ts`: pure multi-select alignment and equal-distribution helpers used by the editor and deterministic geometry proof.
- `src/snapGrid.ts`: pure snap-to-grid helpers used by direct manipulation and deterministic alignment proof.
- `src/App.css`: responsive app shell, canvas, side panels, inspectors, shortcut panel, and connector affordances.

## Board Model

The saved board model is intentionally small:

- `Board`: `{ name, nodes, connectors }`
- `DiagramNode`: shape type, position, size, fill/stroke, text, and font size
- `Connector`: source/target node ids, optional named ports, optional label state, and stroke

Saved `.mapsmith` files use a wrapped payload with:

```json
{
  "type": "canvasforge-board",
  "version": 1,
  "board": {}
}
```

The legacy `canvasforge-board` marker is preserved so older `.canvasforge` files can still import. Raw legacy board objects (`{ name, nodes, connectors }`) are also accepted by `parseBoardFileText`.

Importing boards now runs an additional normalization step:

- duplicate node/connector IDs are de-duplicated;
- connectors whose endpoints no longer exist after dedupe are removed;
- user-visible diagnostics are shown in the Local Board panel for transparency.

## Editor State

The editor keeps local React state for:

- active board and viewport,
- selected node or connector,
- active tool,
- undo/redo stacks,
- connector source and live preview point,
- snap-to-grid UI preference,
- autosave status and unsaved-change status.

Board mutations flow through `updateBoard` or `recordBoardSnapshot` so undo/redo, autosave, and unsaved-change detection stay aligned.

## Canvas Interactions

The native SVG canvas handles:

- shape creation,
- node dragging,
- multi-select alignment and equal distribution,
- resize handles,
- snap-to-grid creation, dragging, and resizing,
- panning and zooming,
- connector creation,
- orthogonal routed connector paths,
- visible connector port hints,
- live dashed connector preview,
- selected connector port reassignment and direct or keyboard-driven label positioning.

The SVG canvas remains the source of interaction. Exported SVG is generated independently through `src/svgExport.ts` so exports stay deterministic and testable.

Snap-to-grid is a local editor preference only. It affects direct manipulation while the editor is open, but it is not written into `.mapsmith` files and does not change the board schema.

## Local Persistence

Mapsmith is local-first:

- explicit Save downloads a `.mapsmith` JSON file,
- Open parses `.mapsmith`, `.canvasforge`, or compatible JSON,
- autosave writes a draft to browser local storage,
- destructive board replacements prompt when there are unsaved changes.

No account or forced cloud storage is required for the core editor.

## Verification

The main gate is:

```bash
npm run check
```

It runs lint, production build, deterministic SVG proof, board round-trip proof, example proof, import smoke proof, connector shortcut proof, snap-grid proof, and public-readiness docs proof.

Other useful commands:

```bash
npm run audit
npm run verify:examples
npm run verify:import-smoke
npm run verify:public
npm run verify:snap-grid
```

Rendered browser QA is documented in [RENDERED_QA.md](RENDERED_QA.md). Local screenshots and logs should stay under `node_modules/.tmp/rendered-qa` in this repository.
