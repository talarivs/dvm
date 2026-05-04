# Dashboard Focus Mode (Fullscreen) - Logic and Implementation

## Simple Explanation (Non-Technical)
Think of Focus Mode like a “zoom” button for one chart card.

How it works in simple terms:
1. You click the focus icon on a chart card.
2. That one card is opened in full screen.
3. The chart is resized to fit the full screen.
4. Tooltips and interactions still work inside that full-screen chart.
5. You click the same icon again (or press `Esc`) to return to normal dashboard view.

Why it is done at dashboard level:
- We control this once in the dashboard wrapper.
- We do not need to rewrite every chart component separately.
- Any supported chart gets the same full-screen behavior.

## 1) Goal
Focus Mode lets a user expand one dashboard widget (chart) to full screen and restore it back with the same icon.

Key design decision:
- Implemented at **dashboard level** (wrapper/grid item), not inside each chart component.

This keeps chart components unchanged and gives one shared behavior for all supported chart types.

## 2) Why previous overlay approach was replaced
An earlier CSS-only overlay (`position: fixed` inside dashboard layout context) could look misaligned depending on parent containers/sidenav/topbar offsets.

Current solution uses browser-native Fullscreen API:
- `requestFullscreen()` on the widget container.
- `document.exitFullscreen()` to restore.

This guarantees viewport fit and consistent escape behavior (`Esc`).

## 3) Files involved
- `projects/my-app/src/app/dashboard/dashboard.component.ts`
- `projects/my-app/src/app/dashboard/dashboard.component.html`
- `projects/my-app/src/app/dashboard/dashboard.component.scss`
- `projects/my-app/src/styles.scss`
- `projects/my-app/public/assets/dashboard-config/dashboard-config.json` (example enablement)

## 4) JSON configuration model
Focus Mode is configurable from dashboard JSON.

Supported forms:

### Boolean form
```json
"focusMode": true
```

or

```json
"focusMode": false
```

### Object form
```json
"focusMode": {
  "enabled": true,
  "includeTypes": ["bar-chart", "line-chart"],
  "excludeTypes": ["table-generic"]
}
```

Also supported in:
- `layoutConfig.focusMode`
- `gridLayout.focusMode`

Behavior:
- `enabled: false` disables icon and exits active focus mode.
- `includeTypes` (if provided) acts as allow-list.
- `excludeTypes` always blocks specific types.

## 5) Dashboard-level state and gating logic
State in `DashboardComponent`:
- `focusedWidgetId: string | null`
- `focusMode: { enabled, includeTypes, excludeTypes }`

Eligibility logic:
- `canShowFocusToggle(widget)` decides whether a widget gets focus icon.
- Non-chart and utility widgets are filtered by a deny-list (`NON_FOCUS_WIDGET_TYPES`) unless explicitly included.

## 6) Event flow (how focus works)

### A) User clicks focus icon
1. Template calls `toggleFocus(widgetId)`.
2. If same widget is focused, `exitFocusMode()`.
3. Else `enterFocusMode(widgetId)`.

### B) Enter fullscreen
`enterFocusMode()`:
1. Validates widget and focus eligibility.
2. Finds wrapper element using `data-widget-id`.
3. Calls `target.requestFullscreen()`.
4. Sets `focusedWidgetId`.
5. Triggers dashboard reflow so chart resizes correctly.

### C) Exit fullscreen
`exitFocusMode()`:
1. Calls `document.exitFullscreen()` if active.
2. Clears `focusedWidgetId`.
3. Updates body class and reflow.

### D) Browser fullscreen sync
`@HostListener('document:fullscreenchange')` keeps component state aligned with browser state:
- Reads `document.fullscreenElement`.
- Uses element’s `data-widget-id` to update `focusedWidgetId`.
- Handles exits done by `Esc`/browser UI automatically.

### E) Keyboard close
`@HostListener('window:keydown.escape')` calls `exitFocusMode()`.

## 7) Template wiring
Each widget wrapper (`article.grid-widget`) now has:
- `data-widget-id` attribute
- focus icon button (when eligible)
- icon switches between expand/compress based on `isFocused(id)`

Because fullscreen targets the wrapper element, chart internals remain untouched.

## 8) CSS strategy
Main focus CSS:
- `.grid-widget:fullscreen { width: 100vw; height: 100vh; ... }`
- `.grid-widget:fullscreen .focus-mode-toggle` positions close icon.
- `.grid-widget:fullscreen .resize-handle { display: none; }`

Supplementary dashboard-state CSS:
- `.dashboard-grid.has-focus .grid-widget` dims non-focused cards for context.

Global behavior:
- `body.dashboard-focus-active { overflow: hidden; }`

## 9) How chart resize stays correct
After focus enter/exit, component calls:
- `this.responsiveLayoutService.triggerReflow()`

This integrates with existing dashboard/chart resize observers so ECharts recalculates size for fullscreen and restore transitions.

## 10) How fullscreen visual scaling works
Originally, focus mode only resized the chart container. That made the widget fill the screen, but line thickness, axis text, legend text, symbol size, and similar ECharts visuals still looked like a normal dashboard card.

The fullscreen improvement keeps the same reflow trigger, but extends the responsive service so it also scales chart visuals.

Main logic in `ResponsiveLayoutService`:
- Base scale still comes from the existing responsive logic:
  - tablet shrink
  - Windows/browser zoom compensation
  - large / TV screen font scaling
- Fullscreen adds one more scale factor when a chart is inside `document.fullscreenElement`

Formula used:
```ts
focusScale = sqrt(fullscreenArea / baselineArea)
```

Where:
- `fullscreenArea = width * height` of the fullscreen widget
- `baselineArea = 1280 * 720`
- result is clamped to a safe range (`1.15` to `1.9`)

Why `sqrt(areaRatio)` was chosen:
- Fullscreen is a 2D size increase, not just a width increase
- if area becomes 4x larger, visual weight should feel about 2x larger, not 4x larger
- this gives a more natural “use the space” effect

Final effective scale:
```ts
effectiveScale = baseScale * focusScale
```

What gets scaled for ECharts:
- title text
- legend text, item width, item height, and gap
- tooltip text and padding
- axis label text and axis name gap
- line widths
- bar widths
- symbol sizes
- label lines
- markPoint / markLine / markArea labels
- common emphasis and itemStyle stroke/shadow values

What gets scaled for CSS-based UI:
- the fullscreen widget gets its own local `--dvm-font-scale`
- this lets card headers and other CSS-driven text grow too, not only ECharts internals

Important design decision:
- scaling is handled centrally in `ResponsiveLayoutService`
- chart components still only react to reflow
- this keeps the behavior shared across line, bar, pie, treemap, waterfall, and other ECharts-based widgets

## 11) Safety and edge handling
- If focus config is turned off at runtime, active fullscreen is closed.
- If focused widget disappears after config reload, fullscreen is closed.
- If browser blocks fullscreen request, error is caught and state is reset.
- Drag/resize interaction is ended before entering fullscreen.

## 12) Usage checklist
1. Enable in dashboard JSON (`focusMode`).
2. Open dashboard.
3. Click expand icon on supported chart.
4. Exit using same icon or `Esc`.

## 13) Quick troubleshooting
- Icon not visible:
  - Check `focusMode.enabled`.
  - Check `includeTypes`/`excludeTypes`.
  - Check widget `type` spelling.
- Fullscreen opens but wrong card:
  - Ensure `data-widget-id` is present on `.grid-widget`.
- Does not close with `Esc`:
  - Verify `fullscreenchange` and `keydown.escape` listeners are present.

## 14) Generic Fix Guide: Tooltip Not Working In Fullscreen
Use this checklist for any chart type when tooltip works in normal mode but fails in Focus Mode.

### A) Check tooltip target behavior
In ECharts option, verify tooltip append settings:
- Avoid hardcoded `appendToBody: true` for fullscreen scenarios.
- Prefer `confine: true` for chart-local tooltip rendering.
- If needed, set `appendTo` to the fullscreen widget element while fullscreen is active.

Recommended safe baseline:
```ts
tooltip: {
  trigger: 'item',
  confine: true
}
```

### B) Check helper series that can block hover
If chart has transparent helper series (for totals/labels), it can capture hover and hide real tooltip.
For helper series, use:
- `silent: true`
- `tooltip: { show: false }`

### C) Check custom tooltip HTML containers
If chart creates custom DOM tooltips (for example `document.getElementById('tooltip-chart')`):
- Ensure that DOM is inside fullscreen element, not outside it.
- Avoid global fixed ids reused across multiple charts.

### D) Check runtime option resets
Some charts call `setOption` again after API responses, legend actions, or resize.
If tooltip settings get reset after entering fullscreen:
- Re-apply fullscreen tooltip patch on `fullscreenchange`.
- Optionally run a lightweight interval while fullscreen is active to enforce tooltip container mapping.

### E) Check chart instance discovery
If dashboard-level patch misses only some charts:
- Discover ECharts instances from the focused widget subtree, not only one selector path.
- Use `echarts.getInstanceByDom(...)` across descendants to patch every active instance.

### F) Validate ids and uniqueness
- `widgetId` must be unique per rendered chart host.
- Duplicate ids can patch one chart while another remains unpatched.

### G) Last-mile verification steps
1. Enter fullscreen and hover bar/line/pie points.
2. Exit fullscreen and verify tooltip still works normally.
3. Re-enter fullscreen after filter/legend interaction to confirm settings persist.
