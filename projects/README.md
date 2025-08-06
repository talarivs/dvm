# Generic Angular Visualization Framework

## 1. Overview

This repository serves as a generic and powerful base branch for building configuration-driven data visualization dashboards. It provides a rich set of reusable components, services, and a flexible architecture designed to accelerate the development of new projects.

The core philosophy is to define the entire application structure—dashboards, widgets, filters, and data sources—through simple JSON configuration files, minimizing the need for custom code for new implementations.

---

## 2. Core Features

*   **Configuration-Driven UI**: Define dashboard layouts, widget types, and data bindings entirely through JSON.
*   **Dynamic Widget Rendering**: A powerful renderer dynamically loads and places components (charts, tables, etc.) based on your configuration.
*   **Rich Component Library**: Includes a wide array of pre-built and generic chart components (Bar, Line, Pie, Treemap, etc.) and global UI elements (Dropdowns, Sliders, Buttons).
*   **Centralized State Management**: The `GlobalFilterService` manages the state of all filters, allowing components to react seamlessly to changes.
*   **Generic Data Service**: The `ConfigService` can fetch data from any API endpoint, making it easy to connect your widgets to different data sources.
*   **Authentication Ready**: Comes with a pre-configured authentication guard and HTTP interceptor (using Keycloak as an example) to secure your application.

---

## 3. Getting Started with a New Project

Follow these steps to bootstrap a new application from this generic base.

**Step 1: Create Your Project Branch**

Create a new branch from `generic-base`. This ensures your new project inherits the entire generic framework without affecting the base.

```bash
# Make sure you are on the generic-base branch
git checkout generic-base

# Create a new branch for your project
git checkout -b <your-new-project-name>
```

**Step 2: Install Dependencies**

```bash
npm install
```

**Step 3: Define Your Configurations**

This is the most critical step. Your application is defined by the JSON files you create in the `my-app/public/assets/` directory. You will need to create configurations for your dashboards, widgets, and filters.

*   **Dashboard Layouts**: Define the structure of your pages.
*   **Widget Configurations**: Define the behavior and data source for each chart or table.
*   **Filter Configurations**: Define the global filters available in your application.

*(See the "Core Concepts" section below for detailed examples of these files.)*

**Step 4: Run the Application**

Once your configurations are in place, you can run the application.

```bash
ng serve
```

Your application will render dynamically based on the JSON files you provided.

---

## 4. Core Concepts: The Configuration-Driven Approach

The framework is designed around three main types of configuration files.

### A. Dashboard Layout Configuration

This file defines which widgets appear on a specific dashboard page and their layout. It is typically an array of widget configurations.

**Example: `my-dashboard-layout.json`**
```json
[
  {
    "widgetId": "widget1",
    "component": "bar-chart",
    "configUrl": "/assets/charts-config/my-bar-chart-config.json"
  },
  {
    "widgetId": "widget2",
    "component": "pie-chart",
    "configUrl": "/assets/charts-config/my-pie-chart-config.json"
  },
  {
    "widgetId": "widget3",
    "component": "table",
    "configUrl": "/assets/charts-config/my-table-config.json"
  }
]
```

### B. Widget Configuration

Each widget has its own configuration file that specifies its title, the API endpoint to fetch data from, and other component-specific properties.

**Example: `my-bar-chart-config.json`**
```json
{
  "title": "Sales by Region",
  "apiUrl": "/api/data/sales-by-region",
  "useQueryParams": true,
  "seriesNames": ["Actual Sales", "Target Sales"],
  "yAxisNames": ["Sales (USD)", "Target (USD)"],
  "barColor": "#5470c6",
  "lineColor": "#91cc75",
  "xAxis": "data.regions",
  "barSeries": "data.sales",
  "lineSeries": "data.targets"
}
```

### C. Global Filter Configuration

This file defines the filters (like dropdowns) that will be available to the user. The `GlobalFilterService` will manage their state.

**Example: `global-filters.json`**
```json
[
  {
    "key": "region",
    "label": "Region",
    "component": "global-dropdown",
    "apiUrl": "/api/filters/regions",
    "default": "All"
  },
  {
    "key": "year",
    "label": "Year",
    "component": "global-dropdown",
    "options": ["2023", "2024", "2025"],
    "default": "2025"
  }
]
```

---



## 6. Available Generic Components & Services

### Core Services (`my-shared-lib/src/lib/shared-services/`)

*   **`ConfigService`**: Fetches data and configuration files.
*   **`GlobalFilterService`**: Manages the state of all global filters.
*   **`ChartRendererService`**: Dynamically loads and renders components.

### Chart Components (`my-shared-lib/src/lib/chart-components/`)

*   `app-bar-chart`
*   `app-bubble-chart`
*   `app-combined-chart`
*   `app-drill-down`
*   `app-editable-table`
*   `app-horizontal-bar-chart`
*   `app-line-chart`
*   `app-line-column-chart`
*   `app-pie-chart`
*   `app-quad-bubble-chart`
*   `app-stacked-area-chart`
*   `app-table`
*   `app-treemap-chart`
*   `app-waterfall-chart`

### Global Components (`my-shared-lib/src/lib/global-components/`)

*   `app-button`
*   `app-data-error`
*   `app-global-dropdown`
*   `app-global-filter`
*   `app-input-box`
*   `app-mat-slider`
