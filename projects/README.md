# Generic Angular Visualization Framework

**Version: 2.0**

## 1. Philosophy: Configuration Over Code

Welcome to the Generic Visualization Framework. The fundamental goal of this starter project is to empower developers to build rich, interactive data visualization dashboards with minimal new code.

You do **not** need to build the application from the ground up. This repository provides a pre-built shell (`my-app`) that is dynamically driven by a series of JSON configuration files. Your primary role will be to **define the what, not the how**. You will define what dashboards, widgets, and filters to display, and the framework will handle the rest.

---

## 2. How to Start a New Project: A Step-by-Step Guide

Follow these steps to bootstrap your new application.

### Step 1: Create Your Project Branch

All new projects must start from the `generic-base` branch.

```bash
# Ensure you are on the latest version of the generic base
git checkout generic-base
git pull

# Create a new branch for your application
git checkout -b <your-new-project-name>
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Define Your Application via JSON Configuration

This is the most important step. Your entire application is defined by the JSON files you create within the `my-app/public/assets/` directory. You will find example files there to get you started.

**A. Configure Your Dashboard Layouts**

A dashboard is a collection of widgets. You define this collection in a layout file.

*   **Location**: `my-app/public/assets/dashboard-config/`
*   **Action**: Create a new JSON file (e.g., `example.json`) that lists the widgets you want to display on this page.

*Example: `opportunity-overview.json`*
```json
[
  {
    "widgetId": "widget1",
    "component": "bar-chart",
    "configUrl": "/assets/charts-config/sales-by-region-bar.json"
  },
  {
    "widgetId": "widget2",
    "component": "pie-chart",
    "configUrl": "/assets/charts-config/deal-status-pie.json"
  },
  {
    "widgetId": "widget3",
    "component": "table",
    "configUrl": "/assets/charts-config/recent-activity-table.json"
  }
]
```

**B. Configure Your Widgets**

Each widget (a chart, a table, etc.) needs its own configuration file.

*Example: *
```json
{
  "title": "Sales by Region",
  "type":"line-column-chart",
  "apiUrl": "/api/v1/data/sales-by-region",
  "useQueryParams": true,
  "seriesNames": ["Sales", "Target"],
  "xAxis": "data.regions",
  "barSeries": "data.salesData",
  "lineSeries": "data.targetData"
}
```

**C. Configure Your Global Filters**

*Example: *
```json
{
  "key": "region",
  "label": "Region",
  "component": "global-dropdown",
  "apiUrl": "/api/v1/filters/regions"
}
```
****Now your json file is completed 

### Step 4: Configure the Routes

Tell the application which dashboard layout to load for a specific URL.

*   **Location**: `my-app/src/app/app.routes.ts`
*   **Action**: Update the routes array to point to your new dashboard configurations.

```typescript
export const routes: Routes = [
  {
    path: 'example-dashboard',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'example.json' },
  },
  // Add other routes here
  { path: '', redirectTo: '/opportunity-overview', pathMatch: 'full' }
];
```

### Step 5: Configure It in the sidenav.config.json

To navigate to the particular dashboard easily.

*   **Location**: `my-app/public/assets/side-navbar-config/sidenav.config.json`
*   **Action**: Update the sidenav array to point to your new dashboard configurations.

```Json
[
  
  {
    "name": "Example Dashboard",
    "icon": "dashboard",
    "path": "example-dashboard",
    "config_path": "assets/dashboard-config/example.json"
  }
]
```

### Step 5: Run Your Application

```bash
ng serve
```

Your application will now be running, displaying the dashboards and widgets you defined in your configuration files.

---

## 3. How to Use Shared Components

The power of this framework comes from its rich, generic component library located in `my-shared-lib`. You almost never need to use these components directly in your HTML. Instead, you specify them in your **dashboard layout configuration**.

**To use a chart component:**

1.  In your `dashboard-config/example.json` file, add a new widget entry.
2.  Set the `"component"` property to the selector of the chart you want to use (e.g., `"bar-chart"`, `"pie-chart"`, `"table"`).
3.  Create a corresponding widget configuration file and link it in the `"configUrl"` property.

The `widget-renderer` will automatically find and render the correct component for you.

### Available Chart & Global Components

| Component Selector     | Description                               |
| ---------------------- | ----------------------------------------- |
| `bar-chart`            | A standard bar chart.                     |
| `pie-chart`            | A standard pie chart.                     |
| `line-column-chart`    | A combination line and column chart.      |
| `treemap-chart`        | A hierarchical treemap chart.             |
| `table`                | A generic, read-only data table.          |
| `editable-table`       | A table with in-line editing capabilities.|
| `global-dropdown`      | A standard dropdown filter.               |
| `mat-slider`           | A material design range slider.           |
| *(...and many more)*   |                                           |


---

## 4. Authentication

The framework includes a ready-to-use authentication system.

*   **`AuthGuard`**: Protects your routes. Simply add `canActivate: [AuthGuard]` to any route in `app.routes.ts` to make it secure.
*   **`AuthHeadersInterceptor`**: Automatically attaches authentication tokens to all outgoing API requests made by the `ConfigService`.
*   **Configuration**: Your authentication provider details (e.g., Keycloak URL, realm, clientId) should be set in the environment files (`my-app/src/environments/`).

By following this guide, you can leverage the full power of the generic framework to build and deploy sophisticated data visualization applications quickly and efficiently.