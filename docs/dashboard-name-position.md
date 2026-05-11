# Dashboard Name Position

This document explains the new dashboard-level JSON key that controls where the dashboard title is rendered.

## 1) Why this exists

Some dashboards need the dashboard name to appear:
- in the toolbar row above the filters, or
- below the filters, before the dashboard widgets.

Instead of hardcoding that behavior per project, the dashboard shell now reads one JSON key and renders the title accordingly.

## 2) Supported JSON key

Add this key to the dashboard config JSON:

```json
{
  "dashboard-name": "Example Dashboard",
  "dashboardNamePosition": "top"
}
```

Supported values:
- `top`
- `below`
- `default`


Default:
- `below`

## 3) Rendering behavior

`top`
- The dashboard name renders in the top navbar.
- It appears beside the project branding, not inside the dashboard screen.

`below`
- The dashboard name stays in the dashboard screen.
- This matches the current default placement.

## 4) Files involved

- `projects/my-app/src/app/dashboard/dashboard.component.ts`
- `projects/my-app/src/app/dashboard/dashboard.component.html`
- `projects/my-app/src/app/dashboard/dashboard.component.scss`
- `libs/shared/libraries/generic-shared-library/src/lib/chart-components/side-navbar/side-navbar.component.ts`
- `libs/shared/libraries/generic-shared-library/src/lib/chart-components/side-navbar/side-navbar.component.html`
- `libs/shared/libraries/generic-shared-library/src/lib/chart-components/side-navbar/side-navbar.component.scss`
- `projects/my-app/public/assets/dashboard-config/dashboard-config.json`
- `projects/my-app/public/assets/dashboard-config/example.json`

## 5) How the dashboard shell reads it

The dashboard component now resolves the value from the loaded dashboard JSON and normalizes it to:
- `top`
- `below`

If the key is missing or invalid, the component falls back to `below`.

## 6) How to use it in a new dashboard

1. Create or update the dashboard JSON in `projects/my-app/public/assets/dashboard-config/`.
2. Add `dashboardNamePosition: "top"` or `dashboardNamePosition: "below"`.
3. Load the dashboard route in the app.
4. Confirm the title either stays in the dashboard screen (`below`) or moves into the navbar (`top`).

## 7) Notes for the team

- This is dashboard-shell plus navbar behavior, not a chart override.
- Because it is dashboard-level behavior, it should be implemented once in the dashboard wrapper and shared navbar, then reused by all dashboards.
- If a future requirement needs more positions, the same contract can be extended later to support additional values.
