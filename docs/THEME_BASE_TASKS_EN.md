# Theme System — Base Setup Tasks

**This document covers ONLY the base setup tasks — the core infrastructure that makes the theme system work.**
**SCSS migration and chart migration come later — the base must be ready first.**

---

## What Is the Base?

The base is the **core infrastructure** without which no theme change will work.

```
Once the base is ready:
  ✅ ThemeService exists
  ✅ default-theme.json loads on app init
  ✅ CSS variables are set on <html>
  ✅ ECharts 'dvm' theme is registered
  ✅ Setting "theme": "dark" in a dashboard JSON loads the dark theme
  ✅ Setting "themeOverrides" applies partial overrides
  ✅ Switching dashboards resets the theme
  ✅ deepMerge works correctly (widget > dashboard > central)
```

---

## Task List — Base Setup

### Task 1: `theme.types.ts` — TypeScript Interfaces

**File:** `libs/shared/libraries/generic-shared-library/src/lib/shared-services/theme.types.ts`
**Time:** 2 hours

**What to do:**
- Create an interface for each theme category:

```typescript
export interface SidebarTheme {
  bg: string;
  text: string;
  hoverBg: string;
  activeBg: string;
  borderColor: string;
}

export interface ToolbarTheme {
  bg: string;
  text: string;
  shadow: string;
}

export interface ContentTheme {
  bg: string;
  text: string;
  headingText: string;
}

export interface LayoutTheme {
  sidebar: SidebarTheme;
  toolbar: ToolbarTheme;
  content: ContentTheme;
}

export interface CardTheme {
  bg: string;
  headerBg: string;
  headerText: string;
  bodyBg: string;
  borderColor: string;
  shadow: string;
  hoverShadow: string;
}

export interface ChartTheme {
  palette: string[];
  bg: string;
  textColor: string;
  axisLineColor: string;
  axisLabelColor: string;
  splitLineColor: string;
  legendTextColor: string;
  emphasisShadowColor: string;
  dataLabelInside: string;
  dataLabelOutside: string;
}

export interface TooltipTheme {
  bg: string;
  borderColor: string;
  textColor: string;
  fontSize: number;
}

export interface TableTheme {
  headerBg: string;
  headerText: string;
  rowBg: string;
  altRowBg: string;
  hoverBg: string;
  borderColor: string;
  commonBg: string;
  nonCommonBg: string;
  frozenBg: string;
  frozenBorderColor: string;
}

export interface FilterTheme {
  bg: string;
  borderColor: string;
  text: string;
  iconColor: string;
}

export interface StatCardTheme {
  bg: string;
  titleColor: string;
  valueColor: string;
  borderColor: string;
  shadow: string;
}

export interface LegendTheme {
  textColor: string;
  borderColor: string;
  hoverBg: string;
  activeBg: string;
  arrowColor: string;
}

export interface DialogTheme {
  bg: string;
  headerBg: string;
  headerText: string;
  bodyText: string;
  borderColor: string;
  confirmBtnBg: string;
  confirmBtnText: string;
  cancelBtnBg: string;
  cancelBtnText: string;
}

export interface FormTheme {
  bg: string;
  labelColor: string;
  inputBg: string;
  inputBorder: string;
  inputText: string;
  focusBorder: string;
  errorColor: string;
  placeholderColor: string;
}

export interface ButtonTheme {
  primaryBg: string;
  primaryText: string;
  primaryHoverBg: string;
  secondaryBg: string;
  secondaryText: string;
  disabledBg: string;
}

export interface ScrollbarTheme {
  trackBg: string;
  thumbBg: string;
  borderColor: string;
}
```

- Root `Theme` interface:

```typescript
export interface Theme {
  name: string;
  layout: LayoutTheme;
  card: CardTheme;
  chart: ChartTheme;
  tooltip: TooltipTheme;
  table: TableTheme;
  filter: FilterTheme;
  statCard: StatCardTheme;
  legend: LegendTheme;
  dialog: DialogTheme;
  form: FormTheme;
  button: ButtonTheme;
  scrollbar: ScrollbarTheme;
}
```

- `DeepPartial` utility type (for partial overrides):

```typescript
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends (infer U)[]
    ? U[]
    : T[P] extends object
      ? DeepPartial<T[P]>
      : T[P];
};
```

**Done criteria:** File compiles without errors.

---

### Task 2: `default-theme.json` — Central Source of Truth

**File:** `projects/my-app/public/assets/theme-config/default-theme.json`
**Time:** 3 hours

**What to do:**
- Find all current hardcoded colors across the app and write them into one JSON file
- Every value must be EXACTLY what is currently hardcoded in the code (so there is zero visual change)

**Where to find the values:**

| Category | Source File | Values |
|----------|-----------|--------|
| `layout.sidebar` | `side-navbar.component.ts` line 64-67, `environment.ts` line 14 | bg: `#9ccafb`, text: `#000000` |
| `layout.toolbar` | `side-navbar.component.html` line 8-9 | bg: `#9ccafb`, text: `rgb(37, 32, 97)` |
| `layout.content` | `dashboard.component.scss` line 10, 17 | bg: `#f5f5f5`, text: `#222`, heading: `rgb(35, 5, 1)` |
| `card` | `styles.scss` (Bootstrap defaults) | bg: `#fff`, headerBg: `transparent`, headerText: `#222` |
| `chart` | `color.utils.ts` line 129-149 | palette: `['#5470C6', '#91CC75', ...]` (20 colors) |
| `tooltip` | `chart.utils.ts` line 244-251 | bg: `#fff`, border: `#ccc`, text: `#333`, fontSize: 13 |
| `table` | `table.component.scss` line 8-9, 24, 28 | header: `black`/`white`, common: `#DCEAF7`, alt: `#f2f2f2` |
| `filter` | `global-dropdown.component.scss` | bg: `#fff`, border: `#ccc`, icon: `#888` |
| `statCard` | `number-stats.component.scss` line 2-4, 29, 33 | bg: `#fdfdfb`, border: `#626060`, title: `#333`, value: `#000` |
| `legend` | `donut-chart.component.scss`, `treemap-chart.component.scss` | text: `#333`, border: `#ccc`, hover: `#e0e0e0` |
| `dialog` | `confirmation-dialog.component.scss` | headerBg: `#f5f7fa`, bodyText: `#444` |
| `form` | `configurable-form.component.scss` | label: `#1f2937`, inputBorder: `#d1d5db`, focusBorder: `#3a7ced` |
| `button` | `button.component.scss` | primaryBg: `#b4061b`, primaryText: `#fff` |
| `scrollbar` | `clustered-bar-chart.component.scss` | track: `#f5f5f5`, border: `#e0e0e0` |

**Done criteria:** JSON file is valid and every category has all keys present.

---

### Task 3: `dark-theme.json` — Alternate Theme

**File:** `projects/my-app/public/assets/theme-config/dark-theme.json`
**Time:** 2 hours

**What to do:**
- Copy `default-theme.json`
- Change all values to dark versions

**Key changes:**

| Token | Default | Dark |
|-------|---------|------|
| `layout.content.bg` | `#f5f5f5` | `#0f0f23` |
| `card.bg` | `#ffffff` | `#1e1e2f` |
| `card.headerBg` | `transparent` | `#252540` |
| `card.headerText` | `#222222` | `#e0e0e0` |
| `table.headerBg` | `#000000` | `#252540` |
| `table.rowBg` | `#ffffff` | `#1e1e2f` |
| `tooltip.bg` | `#ffffff` | `#2a2a44` |
| `tooltip.textColor` | `#333333` | `#e0e0e0` |
| `chart.textColor` | `#333333` | `#cccccc` |
| `chart.axisLineColor` | `#cccccc` | `#444466` |
| `chart.splitLineColor` | `#eeeeee` | `#2a2a44` |

**Done criteria:** JSON file is valid and all categories are present.

---

### Task 4: `theme.service.ts` — Core Engine

**File:** `libs/shared/libraries/generic-shared-library/src/lib/shared-services/theme.service.ts`
**Time:** 4 hours

**What to build — 5 core functions:**

#### 4a. `deepMerge()` — Private helper

```
Input:  base object + 1 or more partial overrides
Output: merged object
Rules:
  - Nested objects are recursively merged
  - Arrays (like palette) are REPLACED entirely, not appended
  - undefined values are skipped (inherited from base)
```

#### 4b. `loadTheme(themeName)` — Load JSON via HTTP

```
Input:  theme name (e.g. "dark")
Output: Observable<Theme>
Logic:
  - HTTP GET: assets/theme-config/{name}-theme.json
  - On failure: fall back to "default"
  - Cache results in a Map so the same theme is never fetched twice
```

#### 4c. `initFromLoaded(themeName, theme)` — Apply an already-loaded theme

```
Input:  theme name + theme object
Logic:
  - Set centralTheme = theme
  - Store in cache
  - Call applyCssVariables()
  - Call registerEChartsTheme()
```

#### 4d. `resolve(widgetOverrides?)` — Get the effective theme

```
Input:  optional widget-level overrides
Output: deepMerge(centralTheme, dashboardOverrides, widgetOverrides)
```

Every chart component will call this in its `renderChart()` method.

#### 4e. `applyCssVariables(theme)` — Set CSS variables on `<html>`

```
Input:  resolved Theme object
Logic:  document.documentElement.style.setProperty('--dvm-card-bg', theme.card.bg)
        ... one setProperty call for every token
```

**CSS Variable naming convention:** `--dvm-{category}-{property}`

| JSON Path | CSS Variable |
|-----------|-------------|
| `layout.sidebar.bg` | `--dvm-sidebar-bg` |
| `card.headerBg` | `--dvm-card-header-bg` |
| `card.headerText` | `--dvm-card-header-text` |
| `table.headerBg` | `--dvm-table-header-bg` |
| `table.headerText` | `--dvm-table-header-text` |
| `table.rowBg` | `--dvm-table-row-bg` |
| `table.altRowBg` | `--dvm-table-alt-row-bg` |
| `table.hoverBg` | `--dvm-table-hover-bg` |
| `table.borderColor` | `--dvm-table-border-color` |
| `table.commonBg` | `--dvm-table-common-bg` |
| `table.nonCommonBg` | `--dvm-table-non-common-bg` |
| `table.frozenBg` | `--dvm-table-frozen-bg` |
| `table.frozenBorderColor` | `--dvm-table-frozen-border-color` |
| `filter.bg` | `--dvm-filter-bg` |
| `filter.borderColor` | `--dvm-filter-border-color` |
| `filter.text` | `--dvm-filter-text` |
| `filter.iconColor` | `--dvm-filter-icon-color` |
| `statCard.bg` | `--dvm-stat-card-bg` |
| `statCard.titleColor` | `--dvm-stat-card-title-color` |
| `statCard.valueColor` | `--dvm-stat-card-value-color` |
| `statCard.borderColor` | `--dvm-stat-card-border-color` |
| `legend.textColor` | `--dvm-legend-text-color` |
| `legend.borderColor` | `--dvm-legend-border-color` |
| `legend.hoverBg` | `--dvm-legend-hover-bg` |
| `legend.activeBg` | `--dvm-legend-active-bg` |
| `dialog.headerBg` | `--dvm-dialog-header-bg` |
| `dialog.headerText` | `--dvm-dialog-header-text` |
| `dialog.bodyText` | `--dvm-dialog-body-text` |
| `dialog.borderColor` | `--dvm-dialog-border-color` |
| `dialog.confirmBtnBg` | `--dvm-dialog-confirm-btn-bg` |
| `dialog.confirmBtnText` | `--dvm-dialog-confirm-btn-text` |
| `dialog.cancelBtnText` | `--dvm-dialog-cancel-btn-text` |
| `form.bg` | `--dvm-form-bg` |
| `form.labelColor` | `--dvm-form-label-color` |
| `form.inputBg` | `--dvm-form-input-bg` |
| `form.inputBorder` | `--dvm-form-input-border` |
| `form.inputText` | `--dvm-form-input-text` |
| `form.focusBorder` | `--dvm-form-focus-border` |
| `form.errorColor` | `--dvm-form-error-color` |
| `button.primaryBg` | `--dvm-btn-primary-bg` |
| `button.primaryText` | `--dvm-btn-primary-text` |
| `button.primaryHoverBg` | `--dvm-btn-primary-hover-bg` |
| `button.disabledBg` | `--dvm-btn-disabled-bg` |
| `scrollbar.trackBg` | `--dvm-scrollbar-track-bg` |
| `scrollbar.thumbBg` | `--dvm-scrollbar-thumb-bg` |
| `scrollbar.borderColor` | `--dvm-scrollbar-border-color` |

#### 4f. `registerEChartsTheme(theme)` — Register custom ECharts theme

```typescript
echarts.registerTheme('dvm', {
  color: theme.chart.palette,
  backgroundColor: theme.chart.bg,
  textStyle: { color: theme.chart.textColor },
  categoryAxis: {
    axisLine: { lineStyle: { color: theme.chart.axisLineColor } },
    axisLabel: { color: theme.chart.axisLabelColor },
    splitLine: { lineStyle: { color: [theme.chart.splitLineColor] } },
  },
  valueAxis: {
    axisLabel: { color: theme.chart.axisLabelColor },
    splitLine: { lineStyle: { color: [theme.chart.splitLineColor] } },
  },
  tooltip: {
    backgroundColor: theme.tooltip.bg,
    borderColor: theme.tooltip.borderColor,
    textStyle: { color: theme.tooltip.textColor, fontSize: theme.tooltip.fontSize },
  },
});
```

#### 4g. `setDashboardOverrides()` / `clearDashboardOverrides()`

```
setDashboardOverrides(overrides):
  - Store the overrides
  - Re-apply CSS vars with the merged theme

clearDashboardOverrides():
  - Clear the overrides
  - Re-apply CSS vars with the central theme only
  - Must be called in DashboardComponent.ngOnDestroy()
```

**Done criteria:** Service compiles, `resolve()` works, CSS vars appear on `<html>`.

---

### Task 5: Dashboard Component — Wire ThemeService

**File:** `projects/my-app/src/app/dashboard/dashboard.component.ts`
**Time:** 2 hours

**What to do:**

#### 5a. Import + Inject

```typescript
import { ThemeService } from '@shared-lib/shared-services/theme.service';
import { switchMap, of, tap } from 'rxjs';

// Add to constructor:
private themeService: ThemeService
```

#### 5b. `loadCharts()` — Load theme FIRST, render charts AFTER

Current code:
```typescript
loadCharts() {
  this.configService.getDashboardConfig(this.configFileName)
    .subscribe((response) => {
      this.configurations = response;  // charts render immediately
    });
}
```

New code:
```typescript
loadCharts() {
  this.configService.getDashboardConfig(this.configFileName)
    .pipe(
      switchMap((response) => {
        const themeName = response?.theme || 'default';
        return this.themeService.loadTheme(themeName).pipe(
          tap((theme) => {
            this.themeService.initFromLoaded(themeName, theme);
            if (response?.themeOverrides) {
              this.themeService.setDashboardOverrides(response.themeOverrides);
            }
          }),
          switchMap(() => of(response)),
        );
      }),
    )
    .subscribe((response) => {
      this.configurations = response;  // charts render AFTER theme is ready
    });
}
```

**WHY switchMap?** If you call `themeService.init()` directly, it makes an async HTTP request. Meanwhile, charts render in parallel. Charts will finish rendering before the theme loads, so the theme won't apply. `switchMap` ensures the theme loads FIRST, then charts render AFTER.

#### 5c. `loadDashboardFromApi()` — Same pattern

Apply the same `switchMap` pattern to `loadDashboardFromApi()`.

#### 5d. `ngOnDestroy()` — Clear theme

```typescript
ngOnDestroy() {
  this.themeService.clearDashboardOverrides();  // ADD THIS
  // ... existing cleanup
}
```

**Done criteria:** When the dashboard loads, CSS vars appear on `<html>` in browser DevTools. Setting `"theme": "dark"` in a dashboard JSON loads the dark theme variables.

---

### Task 6: `styles.scss` — Global Card/Content CSS Variable Rules

**File:** `projects/my-app/src/styles.scss`
**Time:** 1 hour

**What to do:**
- After the `@import` line, add these rules:

```scss
// Content area background
.mat-sidenav-content,
mat-sidenav-content {
  background-color: var(--dvm-content-bg, #f5f5f5);
  color: var(--dvm-content-text, #222);
}

// Card theme
.card {
  background-color: var(--dvm-card-bg, #fff);
  border-color: var(--dvm-card-border-color, transparent);
  box-shadow: var(--dvm-card-shadow, none);

  .card-header {
    background-color: var(--dvm-card-header-bg, transparent);
  }
  .card-body {
    background-color: var(--dvm-card-body-bg, #fff);
  }
}
```

- In the existing `.card .card-header h4` rule, add:
```scss
color: var(--dvm-card-header-text, #222);
```

**IMPORTANT:** The fallback value (`#fff`, `#222`, etc.) must be EXACTLY the current hardcoded value. This ensures the app looks identical without any theme applied.

**Done criteria:** Setting `"theme": "dark"` changes the content area and card backgrounds.

---

### Task 7: Smoke Test — Base Verification

**Time:** 1 hour

**Steps:**

1. **Default theme test:**
   - Start the app without any JSON changes
   - Browser DevTools > Elements > select `<html>` > check Styles tab for `--dvm-*` variables
   - The app must look EXACTLY the same as before (zero visual change)

2. **Dark theme test:**
   - Add `"theme": "dark"` to `all-charts.json`
   - Navigate to `/all-charts`
   - Content area should be dark (`#0f0f23`)
   - Cards should be dark (`#1e1e2f`)
   - Card headers should be dark (`#252540`) with light text (`#e0e0e0`)

3. **Override test:**
   - Add to `all-charts.json`:
   ```json
   "themeOverrides": { "card": { "headerBg": "#ff0000" } }
   ```
   - Card headers should be RED, everything else should use dark theme colors

4. **Navigation test:**
   - Navigate from `/all-charts` (dark) to `/dashboard` (default)
   - Dashboard should return to the light theme (overrides cleared)

5. **Console check:**
   - No errors should appear
   - No `[ThemeService]` warnings should appear

---

## Task Summary Table

| # | Task | File(s) | Time | Depends On |
|---|------|---------|-----:|-----------|
| 1 | `theme.types.ts` — Interfaces | 1 new | 2h | — |
| 2 | `default-theme.json` — Central config | 1 new | 3h | — |
| 3 | `dark-theme.json` — Alternate theme | 1 new | 2h | Task 2 |
| 4 | `theme.service.ts` — Core engine | 1 new | 4h | Task 1 |
| 5 | Dashboard wiring — switchMap | 1 modified | 2h | Task 4 |
| 6 | `styles.scss` — CSS variable rules | 1 modified | 1h | Task 2 (variable names) |
| 7 | Smoke test | — | 1h | All above |
| **Total** | | **4 new + 2 modified** | **15h (~2 days)** | |

```
Dependency chain:

  Task 1 (types) ──────┐
                        ├──> Task 4 (service) ──> Task 5 (dashboard wiring) ──┐
  Task 2 (JSON) ───────┤                                                      ├──> Task 7 (test)
                        ├──> Task 3 (dark JSON)                                │
                        └──> Task 6 (styles.scss) ────────────────────────────┘
```

Task 1 + Task 2 can be done in **parallel** (different developers).
Task 3 + Task 6 can be done in **parallel** after Task 2.
Task 4 needs Task 1.
Task 5 needs Task 4.
Task 7 needs everything.

---

## What Comes After the Base?

Once the base is ready, the following 4 phases remain.
Total: **~60 files, ~11 days across 2 developers.**

---

## PHASE A: SCSS Migration (Day 3–5, ~3 days)

**Goal:** Replace every hardcoded color in SCSS with `var(--dvm-*, fallback)`.
The fallback is the EXACT current value, so the app looks identical until a theme is applied.

**Pattern (same for every file):**
```scss
// BEFORE
background-color: black !important;
color: white !important;

// AFTER
background-color: var(--dvm-table-header-bg, black) !important;
color: var(--dvm-table-header-text, white) !important;
```

### A1: Dashboard SCSS — **[Dev A]**

| # | Task | File | Time | Owner |
|---|------|------|-----:|:-----:|
| A1.1 | Replace `color: #222` with `var(--dvm-content-text, #222)` and `color: rgb(35, 5, 1)` with `var(--dvm-content-heading-text, rgb(35, 5, 1))` | `dashboard.component.scss` | 0.5h | **Dev A** |

### A2: Table SCSS (6 files) — **[Dev A]**

| # | Task | File | Time | Owner |
|---|------|------|-----:|:-----:|
| A2.1 | Table header `black`/`white` → `var(--dvm-table-header-bg/text)`. Rows `#DCEAF7`/`#f2f2f2` → `var(--dvm-table-common-bg/non-common-bg)`. Legend `#02092e1f`/`#ccc` → `var(--dvm-legend-active-bg/border-color)`. Frozen `#ffffff`/`#d0d0d0` → `var(--dvm-table-frozen-bg/border-color)`. Hover `#f0f0f0` → `var(--dvm-table-hover-bg)`. | `table.component.scss` | 1h | **Dev A** |
| A2.2 | Same as A2.1 plus grouped headers `#000000`/`#ffffff`/`#e0e0e0`, even/odd rows `#ffffff`/`#f5f5f5`, custom table borders. | `generic-table.scss` | 1.5h | **Dev A** |
| A2.3 | Header `#000`/`white`, rows `#f0f0f0`/`#ffff`, hover `#d3d3d3`, borders `#e0e0e0`, frozen cells. Keep `lightgray`, `#656565`, `#F0EA00` as-is. | `drill-down.component.scss` | 1h | **Dev A** |
| A2.4 | Card bg `#fff`/`#e0e0e0`, header `#f8f9fb`/`#ececec`, title `#2b3846`, hover `#f0f4f8`, level-0 `#eef2f7`, chevron `#607080`. | `tree-drill-down.component.scss` | 0.5h | **Dev A** |
| A2.5 | Sticky header `#cdcdcdcb`/`#1e293b`, borders `#e2e8f0`/`#d1d0d0`, hover `#f0f0f0`, alt row `#f6f8fa`, error `#f44336`, disabled `#e0e0e0`. Keep lock message colors as-is. | `dynamic-edit-table.component.scss` | 0.5h | **Dev A** |
| A2.6 | Frozen label bg `#fff` → `var(--dvm-table-frozen-bg, #fff)`. | `editable-table.component.scss` | 0.5h | **Dev A** |

### A3: Table HTML (2 files) — **[Dev A]**

| # | Task | File | Time | Owner |
|---|------|------|-----:|:-----:|
| A3.1 | Legend box `style="background-color: #DCEAF7"` → `var(--dvm-table-common-bg, #DCEAF7)`. Same for `#f2f2f2` → `var(--dvm-table-non-common-bg, #f2f2f2)`. | `table.component.html` | 0.5h | **Dev A** |
| A3.2 | Same as A3.1 | `generic-table.html` | 0.5h | **Dev A** |

### A4: Legend SCSS (2 files) — **[Dev B]**

| # | Task | File | Time | Owner |
|---|------|------|-----:|:-----:|
| A4.1 | Scroll arrow border `#d1d1d1` → `var(--dvm-legend-border-color)`. Button bg `#fff` → `var(--dvm-card-bg)`. Text `#333` → `var(--dvm-legend-text-color)`. Hover `#e0e0e0` → `var(--dvm-legend-hover-bg)`. | `donut-chart.component.scss` | 0.5h | **Dev B** |
| A4.2 | Same pattern as A4.1 | `treemap-chart.component.scss` | 0.5h | **Dev B** |

### A5: Global Component SCSS (9 files) — **[Dev B]**

| # | Task | File | Time | Owner |
|---|------|------|-----:|:-----:|
| A5.1 | Background `#ffffff` → `var(--dvm-filter-bg)` | `global-filter.component.scss` | 0.5h | **Dev B** |
| A5.2 | Border `#ccc` → `var(--dvm-filter-border-color)`. Background `#fff` → `var(--dvm-filter-bg)`. Icon `#888` → `var(--dvm-filter-icon-color)`. | `global-dropdown.component.scss` | 0.5h | **Dev B** |
| A5.3 | Button bg `#b4061b` → `var(--dvm-btn-primary-bg)`. Tooltip bg/text/border. Keep `#083970bf` as-is. | `button.component.scss` | 0.5h | **Dev B** |
| A5.4 | `--toggle-border/bg/text/active` → wrap with `var(--dvm-filter-*/btn-primary-bg)` | `toggle-button.component.scss` | 0.5h | **Dev B** |
| A5.5 | Header bg/border/text, body text, confirm/cancel button colors → `var(--dvm-dialog-*)` | `confirmation-dialog.component.scss` | 0.5h | **Dev B** |
| A5.6 | Form bg, label, input border, focus border, error → `var(--dvm-form-*)`. Keep gradients, step badges, submit green as-is. | `configurable-form.component.scss` | 1h | **Dev B** |
| A5.7 | Text `#999`, border `#ccc`, bg `#fafafa`, icon `#b0bec5` → filter/card vars | `data-error.component.scss` | 0.5h | **Dev B** |
| A5.8 | Border `#ddd`/`#e6e6e6`, text `#555` → `var(--dvm-filter-border-color/text)` | `vertical-filter-box.component.scss` | 0.5h | **Dev B** |
| A5.9 | Stat card bg `#fdfdfb`, border `#626060`, title `#333`, value `#000`, shadow → `var(--dvm-stat-card-*)` | `number-stats.component.scss` | 0.5h | **Dev B** |

### A6: Chart Component SCSS (5 files) — **[Dev B]**

| # | Task | File | Time | Owner |
|---|------|------|-----:|:-----:|
| A6.1 | Bubble text `#fff` → `var(--dvm-card-bg)`. Label text `#2b2b2b` → `var(--dvm-content-text)`. Keep `#555` connectors and `#162c62` bar bg as-is. | `comparison-bar-chart.component.scss` | 0.5h | **Dev B** |
| A6.2 | Container borders, bg, icons, file text, cancel/disabled colors → appropriate `--dvm-*` vars. Keep lock message and dragging bg as-is. | `upload-file.component.scss` | 1h | **Dev B** |
| A6.3 | Scrollbar track `#f5f5f5` → `var(--dvm-scrollbar-track-bg)`. Border `#e0e0e0` → `var(--dvm-scrollbar-border-color)`. Keep linear gradients as-is. | `clustered-bar-chart.component.scss` | 0.5h | **Dev B** |
| A6.4 | Same scrollbar pattern | `stacked-barchart-hundred-percentage.component.scss` | 0.5h | **Dev B** |
| A6.5 | Same scrollbar pattern | `stacked-horizontal-bar-chart.component.scss` | 0.5h | **Dev B** |

### A7: Sidebar SCSS + HTML + TS (3 files) — **[Dev A]**

| # | Task | File | Time | Owner |
|---|------|------|-----:|:-----:|
| A7.1 | Submenu bg `rgba(255,255,255,0.05)` → `var(--dvm-sidebar-hover-bg)`. Child hover `rgba(255,255,255,0.1)` → same. | `side-navbar.component.scss` | 0.5h | **Dev A** |
| A7.2 | Replace all `[style.color]="useAltSidenav ? 'white' : 'black'"` → `style="color: var(--dvm-sidebar-text)"`. Replace `[style.background-color]="..."` → `style="background-color: var(--dvm-sidebar-bg)"`. Replace toolbar `[style.background-image]` → `style="background-color: var(--dvm-toolbar-bg)"`. | `side-navbar.component.html` | 1.5h | **Dev A** |
| A7.3 | Remove `ngOnInit_initLogosAndColors()` color logic (toolbar/sidebar bg). Replace with ThemeService — `this.themeService.resolve().layout.toolbar.bg` etc. Keep logo logic as-is. | `side-navbar.component.ts` | 1.5h | **Dev A** |

### Phase A Summary

| Group | Files | Time | Owner |
|-------|------:|-----:|:-----:|
| Dashboard SCSS | 1 | 0.5h | Dev A |
| Table SCSS | 6 | 5h | Dev A |
| Table HTML | 2 | 1h | Dev A |
| Legend SCSS | 2 | 1h | Dev B |
| Global component SCSS | 9 | 5h | Dev B |
| Chart component SCSS | 5 | 3h | Dev B |
| Sidebar (scss + html + ts) | 3 | 3.5h | Dev A |
| **Total Phase A** | **28** | **19h (~3 days)** | |
| | | **Dev A: 10h** | **Dev B: 9h** |

---

## PHASE B: Utility Files Update (Day 6, ~0.5 day)

**Goal:** Chart utility functions accept optional theme parameters so chart components can pass theme colors.

| # | Task | File | Time | Owner |
|---|------|------|-----:|:-----:|
| B1 | Add optional `themeTooltip` param to `buildTooltipConfig()` — uses `themeTooltip.bg \|\| '#fff'`, `themeTooltip.textColor \|\| '#333'`, etc. as defaults instead of hardcoded values. Add `dataLabelInsideColor`, `dataLabelOutsideColor`, `totalLabelColor` to `ChartConfig` interface. Use them in `buildSeriesWithLabels()` and `buildTotalLabelSeries()`. | `chart.utils.ts` | 1.5h | **Dev A** |
| B2 | Add `data?.themeAxisLineColor` fallback to secondary X-axis tick color (`'#ccc'`) and secondary Y-axis line color (`'#999'`). | `axis.utils.ts` | 0.5h | **Dev A** |
| B3 | Add `getThemePalette(theme?)` helper that returns `theme.chart.palette` if provided, else `EXTENDED_CHART_COLORS`. | `color.utils.ts` | 0.5h | **Dev A** |
| **Total Phase B** | **3 files** | **2.5h** | **Dev A** |

**Important:** All parameters are optional. Existing calls without theme params keep working unchanged.

---

## PHASE C: ECharts Component Migration (Day 6–10, ~5 days)

**Goal:** Every chart component reads colors from ThemeService instead of hardcoded values.

**Pattern (same 5 steps for every chart component):**

```typescript
// Step 1: Add import
import { ThemeService } from '../../shared-services/theme.service';

// Step 2: Add injection (alongside existing inject() calls)
private themeService = inject(ThemeService);

// Step 3: Change ECharts init (every occurrence in the file)
this.myChart = echarts.init(chartDom, 'dvm');  // was: echarts.init(chartDom)

// Step 4: Resolve theme at the start of renderChart()
const theme = this.themeService.resolve(this.data?.themeOverrides);

// Step 5: Use theme values instead of hardcoded colors
tooltip: {
  backgroundColor: theme.tooltip?.bg || '#fff',
  borderColor: theme.tooltip?.borderColor || '#ccc',
  textStyle: { color: theme.tooltip?.textColor || '#333', fontSize: theme.tooltip?.fontSize || 13 },
},
series: [{
  itemStyle: { color: theme.chart?.palette?.[0] || '#5470C6' },  // was: '#5470C6'
}],
```

### C1: Simple Charts (7 files)

| # | Task | File | Time | Owner |
|---|------|------|-----:|:-----:|
| C1.1 | Apply 5-step pattern. `itemStyle.color: '#5470C6'` → `theme.chart.palette[0]` | `bar-chart.component.ts` | 0.5h | **Dev A** |
| C1.2 | Apply 5-step pattern. `itemStyle.color: '#91cc75'` → `theme.chart.palette[1]` | `line-chart.component.ts` | 0.5h | **Dev A** |
| C1.3 | Apply 5-step pattern. `shadowColor: 'rgba(0,0,0,0.5)'` → `theme.chart.emphasisShadowColor` | `pie-chart.component.ts` | 0.5h | **Dev B** |
| C1.4 | Apply 5-step pattern. `itemStyle.color: '#5470C6'` → `theme.chart.palette[0]` | `bubble-chart.component.ts` | 0.5h | **Dev B** |
| C1.5 | Apply 5-step pattern. Tooltip only. | `stacked-area-chart.component.ts` | 0.5h | **Dev B** |
| C1.6 | Apply 5-step pattern. Tooltip only. | `line-column-chart.component.ts` | 0.5h | **Dev B** |
| C1.7 | Apply 5-step pattern. Tooltip only. | `quad-bubble-chart.component.ts` | 0.5h | **Dev B** |

### C2: Complex Charts — Custom Palette/Colors (7 files)

| # | Task | File | Time | Owner |
|---|------|------|-----:|:-----:|
| C2.1 | Apply pattern. Default palette array → `theme.chart.palette`. Emphasis shadow → `theme.chart.emphasisShadowColor`. | `donut-chart.component.ts` | 1h | **Dev A** |
| C2.2 | Apply pattern. Pass theme palette to color utility calls. | `stack-bar-chart.component.ts` | 1h | **Dev A** |
| C2.3 | Apply pattern. Bar color fallback `'#91CC75'` → `theme.chart.palette[1]`. Label color `'black'` → `theme.chart.textColor`. Keep highlight dim as-is. | `horizontal-bar-chart.component.ts` | 1h | **Dev A** |
| C2.4 | Apply pattern. Large 25-color palette → `theme.chart.palette`. Border `'#fff'` → `theme.card.bg`. | `treemap-chart.component.ts` | 1h | **Dev A** |
| C2.5 | Apply pattern. Default palette → `theme.chart.palette`. Label `'#333'` → `theme.chart.textColor`. | `clustered-bar-chart.component.ts` | 1h | **Dev B** |
| C2.6 | Apply pattern. Label colors `'#333'` → `theme.chart.textColor`. Tooltip bg/border/text. | `generic-stackbar-chart.ts` | 1h | **Dev B** |
| C2.7 | Apply pattern. Fallback palette → `theme.chart.palette`. | `comparison-bar-chart.component.ts` | 0.5h | **Dev B** |

### C3: Special Charts — Multiple init calls / Complex structure (4 files) — **[Dev A]**

| # | Task | File | Time | Owner |
|---|------|------|-----:|:-----:|
| C3.1 | Apply pattern. Tooltip only. | `waterfall-chart.component.ts` | 0.5h | **Dev A** |
| C3.2 | Apply pattern. **2 echarts.init calls** (main + nested tooltip chart). | `waterfall-stack-chart.component.ts` | 1h | **Dev A** |
| C3.3 | Apply pattern. **2 echarts.init calls** (main + nested tooltip chart). Keep data-specific series colors (`'#1E90FF'`, `'#00008B'`, etc.) as-is. | `combined-chart.component.ts` | 1h | **Dev A** |
| C3.4 | Apply pattern. Many hardcoded axis/text/split colors — keep as-is for safety, only add tooltip theme. | `gantt-chart.component.ts` | 1.5h | **Dev A** |

### C4: Remaining Charts — Tooltip only (7 files) — **[Dev B]**

| # | Task | File | Time | Owner |
|---|------|------|-----:|:-----:|
| C4.1 | Apply 5-step pattern. Tooltip only. | `bar-line.ts` | 0.5h | **Dev B** |
| C4.2 | Apply 5-step pattern. Tooltip only. | `mbar-mline.ts` | 0.5h | **Dev B** |
| C4.3 | Apply 5-step pattern. Tooltip only. | `mixed-stackbar-chart.component.ts` | 0.5h | **Dev B** |
| C4.4 | Apply 5-step pattern. Tooltip only. | `stacked-barchart-hundred-percentage.component.ts` | 0.5h | **Dev B** |
| C4.5 | Apply 5-step pattern. Tooltip only. | `stacked-horizontal-bar-chart.component.ts` | 0.5h | **Dev B** |
| C4.6 | Apply 5-step pattern. **2 echarts.init calls.** Tooltip only. Map colors stay as-is. | `multi-level-comparison-chart.component.ts` | 0.5h | **Dev B** |
| C4.7 | Apply 5-step pattern. Tooltip only. Map colors stay as-is. | `world-map.component.ts` | 0.5h | **Dev B** |

### Phase C Summary

| Group | Files | Time | Owner |
|-------|------:|-----:|:-----:|
| C1: Simple charts | 7 | 3.5h | Dev A: 1h, Dev B: 2.5h |
| C2: Complex charts (palette/colors) | 7 | 6.5h | Dev A: 4h, Dev B: 2.5h |
| C3: Special charts (multiple inits) | 4 | 4h | Dev A |
| C4: Remaining charts (tooltip only) | 7 | 3.5h | Dev B |
| **Total Phase C** | **25** | **17.5h (~5 days with 2 devs)** | |
| | | **Dev A: 9h** | **Dev B: 8.5h** |

---

## PHASE D: Unit Tests + QA (Day 11–13, ~3 days)

| # | Task | File | Time | Owner |
|---|------|------|-----:|-------|
| D1 | Unit tests for `deepMerge()` — nested merge, array replacement, undefined skipping, null handling | `theme.service.spec.ts` | 1.5h | Dev A |
| D2 | Unit tests for `resolve()` — central only, central+dashboard, central+dashboard+widget | `theme.service.spec.ts` | 1h | Dev A |
| D3 | Unit tests for `initFromLoaded()`, `clearDashboardOverrides()` — CSS vars applied/cleared | `theme.service.spec.ts` | 0.5h | Dev A |
| D4 | Visual regression — open all 16 dashboards with default theme, compare with pre-implementation screenshots | Manual | 2h | Dev B |
| D5 | Dark theme QA — set `"theme": "dark"` on `all-charts.json`, verify: content area bg, card bg/header/text, table headers/rows, chart tooltips, stat cards, filter dropdowns, legends | Manual | 2h | Dev B |
| D6 | Widget override QA — add `"themeOverrides"` to one widget, verify only that widget changes | Manual | 1h | Dev B |
| D7 | Dashboard override QA — add `"themeOverrides"` to dashboard root, verify all widgets change | Manual | 0.5h | Dev B |
| D8 | Navigation QA — switch between themed and non-themed dashboards, verify theme resets correctly | Manual | 0.5h | Both |
| D9 | Data color QA — verify `chartConfig.topNColorsByStackPosition` and `colorMap` still work alongside theme | Manual | 0.5h | Both |
| D10 | Bug fixes and polish | Various | 2h | Both |

### Phase D Summary

| Group | Time |
|-------|-----:|
| Unit tests (D1-D3) | 3h |
| Visual regression (D4) | 2h |
| Dark theme QA (D5) | 2h |
| Override QA (D6-D9) | 2.5h |
| Bug fixes (D10) | 2h |
| **Total Phase D** | **11.5h (~3 days with 2 devs)** |

---

## Full Post-Base Summary

| Phase | What | Files | Time (2 devs) | Dev A | Dev B |
|-------|------|------:|------:|------:|------:|
| **A** | SCSS Migration | 28 | 3 days | 10h | 9h |
| **B** | Utility Files | 3 | 0.5 day | 2.5h | — |
| **C** | ECharts Components | 25 | 5 days | 9h | 8.5h |
| **D** | Unit Tests + QA | 1 + manual | 3 days | 6h | 5.5h |
| **Total** | | **~57 files** | **~11 days** | **27.5h** | **23h** |

### Developer Split (Post-Base) — Detailed

| Dev A (27.5h) | Dev B (23h) |
|-------|-------|
| A1.1: Dashboard SCSS (0.5h) | A4.1-A4.2: Legend SCSS (1h) |
| A2.1-A2.6: Table SCSS — 6 files (5h) | A5.1-A5.9: Global component SCSS — 9 files (5h) |
| A3.1-A3.2: Table HTML — 2 files (1h) | A6.1-A6.5: Chart component SCSS — 5 files (3h) |
| A7.1-A7.3: Sidebar — 3 files (3.5h) | |
| B1-B3: Utility files — 3 files (2.5h) | |
| C1.1-C1.2: Bar + Line chart (1h) | C1.3-C1.7: Pie + Bubble + 3 others (2.5h) |
| C2.1-C2.4: Donut + Stack + Horizontal + Treemap (4h) | C2.5-C2.7: Clustered + Generic + Comparison (2.5h) |
| C3.1-C3.4: Waterfall + Combined + Gantt (4h) | C4.1-C4.7: Bar-line + 6 remaining charts (3.5h) |
| D1-D3: Unit tests (3h) | D4-D5: Visual regression + Dark theme QA (4h) |
| D8-D10: Nav QA + bug fixes (3h) | D6-D7: Override QA (1.5h) |

### Complete Timeline (Base + Post-Base)

```
Day  1-2:   Base Setup (Tasks 1-7)              ← YOU ARE HERE
Day  3-5:   Phase A — SCSS Migration
Day  6:     Phase B — Utility Files
Day  6-10:  Phase C — Chart Components
Day 11-13:  Phase D — Tests + QA
             ────────────────────
             Total: 13 days (~2.5 weeks)
```

---

*End of Document*
