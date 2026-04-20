# Dashboard Grid Layout: Changes and Technical Explanation

For Focus Mode fullscreen behavior, see: `docs/dashboard-focus-mode-fullscreen.md`.

## 1) Purpose
This document explains:
- what was changed to implement draggable/resizable dashboard widgets,
- why each change was made,
- how the updated `dashboard.component.ts` works internally.

The goal was to support:
- 12-column grid alignment,
- drag + resize with real-time feedback,
- collision-safe reflow (no overlap),
- responsive breakpoints,
- size constraints (`minW/maxW/minH/maxH`),
- persisted layout state from JSON + local storage.

## 1.1 Simple Explanation (Plain Language)
Think of the dashboard like movable tiles on graph paper.

- Each chart is one tile with coordinates (`x`,`y`) and size (`w`,`h`).
- When you click `Edit`, move/resize is enabled.
- While you drag or resize, charts rearrange so they do not overlap.
- Nothing is permanently saved until you click `Save`.
- On `Save`, the latest positions/sizes are stored in browser local storage.
- Next time you open the same dashboard (same browser/profile), it reads that saved layout and places charts in the same positions.

Simple flow:
1. Open dashboard -> load config.
2. Build layout -> apply previously saved layout if found.
3. Click `Edit` -> move/resize charts.
4. Click `Save` -> store layout (`x,y,w,h`) per breakpoint.
5. Reload app -> restore saved layout.

## 2) Files Changed
- `projects/my-app/src/app/dashboard/dashboard.component.ts`
- `projects/my-app/src/app/dashboard/dashboard.component.html`
- `projects/my-app/src/app/dashboard/dashboard.component.scss`
- `projects/my-app/src/app/widget-renderer/widget-renderer.component.scss`

## 3) What Changed and Why

### 3.1 Dashboard Rendering Switched from Static Rows to Grid Engine
What changed:
- The old nested row/column loop rendering was replaced by a single widget-grid render pipeline using CSS Grid.

Why:
- Static bootstrap classes can display charts but cannot support drag/resize/reflow behavior.
- A coordinate-based grid (`x,y,w,h`) is required for interactive dashboards.

### 3.2 Layout Data Model Added in TypeScript
What changed:
- Added `GridItem` model (`x,y,w,h,min/max constraints, lock state`).
- Added widget-to-layout mapping (`WidgetRec`) and breakpoint layout map (`layouts`).

Why:
- Interactive operations must mutate normalized layout coordinates, not raw template loops.
- Constraint-aware sizing needs explicit min/max values in state.

### 3.3 Responsive Breakpoint and Column System Added
What changed:
- Added defaults for breakpoints and columns (`BPS`, `COLS`).
- Added active breakpoint resolution and per-breakpoint layout selection.

Why:
- A 12-column desktop layout alone is not enough on tablet/mobile.
- Each breakpoint needs its own layout footprint to avoid overlaps and preserve alignment.

### 3.4 Drag and Resize Interaction Pipeline Added
What changed:
- Pointer event handlers (`pointerdown/move/up/cancel`) added.
- Added active interaction state (`Interaction`) and RAF-throttled move application.

Why:
- Direct, frame-throttled pointer updates provide smooth, real-time UI feedback.
- Touch and mouse interactions both work through pointer events.

### 3.5 Collision Handling and Reflow Added
What changed:
- Added packing algorithm (`pack`, `collides`, `sanitize`) to:
  - prevent overlaps,
  - push conflicting widgets down,
  - compact empty vertical gaps.

Why:
- After drag/resize, neighboring widgets must automatically adjust to valid positions.
- This is the core behavior expected in dashboard builders.

### 3.6 Layout Persistence Added
What changed:
- Added `readPersisted`, `writePersisted`, and `persistKey` logic.
- Layouts are stored per breakpoint in local storage.

Why:
- Users expect custom widget arrangements to survive refresh/navigation.
- Persistence key is configurable via JSON (`persistKey`) to isolate dashboards.

### 3.7 Grid + Chart Height Synchronization Fixed
What changed:
- Added flex/height chain in dashboard SCSS so card body and chart container fully fill grid cell.
- Adjusted `widget-renderer` host styles to avoid collapsing dynamic chart hosts.

Why:
- Without a valid height chain, charts can render at 0 height and appear missing.
- This specifically fixed the issue where drag/resize worked but charts were not visible.

## 4) `dashboard.component.ts` Deep Explanation

## 4.1 Core Interfaces
- `GridItem`: Single widget layout state (`x,y,w,h`) plus constraints.
- `WidgetRec`: Links generated layout id to original widget config object.
- `Interaction`: Temporary pointer interaction state used during drag/resize.

Why it matters:
- Keeps rendering/config/input concerns separated and predictable.

## 4.2 Component State
- `configurations`: Raw dashboard JSON config.
- `widgets`: Flattened list of renderable widgets extracted from nested dashboard JSON.
- `widgetMap`: Fast lookup by layout id.
- `layouts`: `Record<breakpoint, GridItem[]>`.
- `currentBp`, `containerWidth`: Current responsive context.
- `activeDragId`, `activeResizeId`: UI feedback state.
- `grid`: Runtime grid config (defaults + JSON overrides).

Why it matters:
- All drag/resize/reflow operations are applied to `layouts[currentBp]`.

## 4.3 Lifecycle Flow
- `ngOnInit`
  - Initializes responsive service.
  - Loads dashboard config from file or API.
  - Resets global filters.
- `ngAfterViewInit`
  - Starts chart auto-resize observer.
  - Starts grid container `ResizeObserver`.
  - Resolves viewport and breakpoint immediately.
- `ngOnDestroy`
  - Cleans interaction state.
  - Stops observers/subscriptions.
  - Restores shared layout service state and clears filters.

Why it matters:
- Guarantees predictable setup/teardown and no stale observers.

## 4.4 Config Loading and Grid Initialization
- `loadCharts` / `loadDashboardFromApi` fetch config.
- `applyConfig` performs the full setup pipeline:
  - screen floating mode,
  - widget extraction,
  - grid config resolution,
  - base layouts generation,
  - merge with JSON layouts,
  - merge with persisted layouts,
  - collision-safe pack.

Why it matters:
- Maintains backward compatibility with old configs while enabling new layout behavior.

## 4.5 Breakpoint Handling
- `onViewportChange`:
  - updates container width,
  - resolves active breakpoint,
  - ensures layout exists for that breakpoint.

- `resolveBp`:
  - returns first matching breakpoint based on width thresholds.

Why it matters:
- Widget placement adapts as viewport changes with no overlap.

## 4.6 Interaction Handling (Drag/Resize)
- `startDrag` / `startResize` -> `startInteraction`.
- `onPointerMove` queues movement and applies via `requestAnimationFrame`.
- `applyInteraction` converts pixel movement to grid deltas:
  - drag updates `x,y`,
  - resize updates `w,h` respecting min/max limits.
- `onPointerUp` / `onBlur` -> `finishInteraction(false)` (interaction ends, but no persistence write yet).
- `toggleEditMode`:
  - `Edit` -> `Save` label means edit mode is active.
  - Clicking `Save` (while edit mode is active) calls persistence write.

Why it matters:
- Updates are smooth and constrained during interaction.
- Persistence is explicit and controlled by the user via `Save`.

## 4.7 Reflow and Safety
- `updateItem` applies change to target item then repacks whole layout.
- `pack`:
  - sorts items (active item gets precedence),
  - pushes colliding items down,
  - compacts vertical gaps for non-active items.
- `sanitize` clamps all values to valid bounds.

Why it matters:
- Prevents invalid coordinates, overflow, and collisions.

## 4.8 Widget Extraction from Existing Nested JSON
- `extractWidgets` recursively traverses:
  - `columns`,
  - `rows`,
  - `stats`.
- Generates unique layout ids even for repeated widget ids.

Why it matters:
- Existing deeply nested dashboard JSON works without manual migration.

## 4.9 Conversion Helpers
- `span`, `spanToCols`: convert bootstrap-style `col-*` classes into grid width.
- `heightToRows`: convert pixel chart heights into grid row spans.
- `mapNumbers`, `num`, `clamp`: normalization and validation helpers.

Why it matters:
- Legacy config can seed the initial grid layout automatically.

## 4.10 Persistence
- `persistKey` determines storage key (`layoutConfig.persistKey` or route/source fallback).
- `readPersisted` restores layout if available.
- `writePersisted` stores full breakpoint layout map.

Why it matters:
- Layout changes persist across reloads and sessions.

## 4.11 Runtime Logic (End-to-End)
The runtime logic currently works like this:
1. Load dashboard config (`file` or `API`).
2. Flatten widgets from nested JSON.
3. Build default layout from classes/heights.
4. Merge JSON-defined layout (`layoutConfig.layouts`) if present.
5. Merge locally persisted layout (if present).
6. Pack/compact to enforce non-overlap.
7. During drag/resize:
   - update target widget coordinates,
   - re-pack all widgets so neighbors reflow automatically.
8. On pointer release:
   - stop interaction,
   - keep changes in memory (not written yet).
9. On `Save` click:
   - write coordinates/sizes to browser local storage.

## 4.12 Exactly What Gets Saved on Save Click
When `Save` is clicked in dashboard edit mode:
- `toggleEditMode()` calls `writePersisted()`.
- The component writes to `localStorage`:
  - key: `dashboard-grid:<persistKeyOrRoute>`
  - value:
    ```json
    {
      "version": 1,
      "layouts": {
        "xl": [{ "id":"widget-1", "x":0, "y":0, "w":4, "h":4, "minW":2, "maxW":12, "minH":2, "maxH":16, "locked":false }],
        "lg": [...],
        "md": [...],
        "sm": [...],
        "xs": [...],
        "xxs": [...]
      }
    }
    ```

This means both position and size are saved (`x,y,w,h`) per breakpoint.

## 4.13 Will Layout Stay After Logout/Close/Reopen?
Yes, in normal browser usage, if you clicked `Save`, layout usually remains after:
- page refresh,
- app close/open,
- browser restart,
- app logout/login (as long as localStorage is not cleared).

Important limits:
- Storage is browser + machine + profile specific (not shared across devices/browsers).
- Incognito/private sessions may clear it automatically.
- If app code clears localStorage on logout, layout will be lost.
- If user edits layout but does not click `Save`, only in-memory state changes and may be lost on reload.

If cross-device or account-level persistence is required, this must be saved to backend DB/API instead of only localStorage.

## 5) Template and Styling Notes

### Template (`dashboard.component.html`)
- Renders `viewItems` from active breakpoint layout.
- Uses inline CSS grid placement from `widgetStyle`.
- Adds drag and resize handles with pointer events.

### Styles (`dashboard.component.scss`)
- Defines grid container and widget visual states (`dragging/resizing/locked`).
- Adds handle styling and touch-safe behavior.
- Adds explicit flex-height chain to ensure chart containers fill resized cells.

### Widget renderer style update
- `widget-renderer.component.scss` keeps renderer host at full height.
- Placeholder uses `min-height: 100%` so it also scales with widget size.

## 6) JSON Configuration (Supported Inputs)
The component can read optional `layoutConfig` or `gridLayout` in dashboard JSON:
- `breakpoints`, `columns`,
- `rowHeight`, `gap` (or margin),
- `draggable`, `resizable`, `persist`, `persistKey`,
- `defaultWidth/defaultHeight/defaultMinW/defaultMinH/defaultMaxH`,
- `layouts` per breakpoint.
- `focusMode` (dashboard-level fullscreen toggle controls):
  - `true/false` to enable or disable globally,
  - or object form: `{ "enabled": true, "includeTypes": [...], "excludeTypes": [...] }`.

It also supports per-item fields in layout entries:
- `id` (or legacy `i`),
- `x,y,w,h`,
- `minW,maxW,minH,maxH`,
- `locked`.

## 7) Known Current Tradeoff
- The new TS file is intentionally compact in some utility sections for delivery speed.
- Behavior is correct and build passes, but readability can be further improved by splitting into:
  - `layout-engine.service.ts`,
  - `layout-persistence.service.ts`,
  - typed config interfaces.

## 8) Validation Status
- Build verified with `npm run build -- --configuration development`.
- Drag/resize/reflow/persistence path implemented.
- Chart visibility regression was fixed by CSS height-chain updates.
