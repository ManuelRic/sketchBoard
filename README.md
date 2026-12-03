# Plane whiteboard

A dependency-free web whiteboard. Source lives in `dist/`; no build step is required.

Run `npm run dev`, then open the printed local address. Run `npm run check` for syntax checks and the board-model tests.

## Controls

- **V** select and move objects. **H**, Space + drag, or middle mouse drag pans.
- **T** then click creates editable text. Double-click existing text to edit it. Ctrl/Command + Enter finishes; Escape cancels the edit.
- **I** imports images. Images can also be dropped or pasted onto the canvas.
- **A** then click two objects creates an attached arrow. Drag across empty space for a free arrow. Select an arrow and drag its endpoints to attach or detach them.
- **P** opens drawing controls. Choose Pencil, Ink pen, Ink brush, or Fountain pen, then set a palette/custom color, width, and smoothing (0–100%). Ink brush supports stylus pressure and simulated variation from mouse speed. Fountain pen uses an angled nib. Drawing controls can also change a selected existing drawing; raw samples are preserved for reversible smoothing. A tap creates a dot.
- Use the four edge **+** buttons to add space in any direction. Each click adds a strip and moves the view into it; existing object coordinates remain unchanged.
- Scroll pans; Ctrl/Command + scroll zooms. Shift + 1 fits the canvas.
- Delete removes the selection. Ctrl/Command + D duplicates it. Ctrl/Command + Z undoes; Ctrl/Command + Shift + Z redoes.
- Layers can be created, renamed, hidden, locked, deleted, and reordered. Consecutive strokes appear as collapsed Drawings groups; expand them to edit individual strokes. Each layer has a collapse control, with Expand all and Collapse all in the panel. Drag object rows to reorder them or move them between unlocked, visible layers.
- Boards save automatically in this browser on this device. View and panels → Saved boards reopens previous work; New board starts a separate board. Ctrl/Command + S saves immediately. Export board file downloads a portable backup; Import board file, Ctrl/Command + O, or dropping a .sketchboard file imports a saved file as a separate board.

## Current scope

Boards and embedded images are stored locally in IndexedDB and restored on reopening. There are no accounts, cloud sync, or collaboration. Saved boards belong to this browser and device; clearing site data removes them. Export files for backups or to move work to another device. Storage failures show Not saved and leave file export available.

## Validation

Syntax checks and tests cover board files, autosave ordering and failure recovery, stroke grouping, geometry, text, selection, connectors, layers, and undo/redo. Live browser checks cover refresh recovery, saved-board switching, and layer group expansion and collapse.

Optional feature-detected WebMCP tools (`read_board`, `add_texts`, `connect_objects`) share the editor state and mutations. Text created through WebMCP participates in automatic saving.

