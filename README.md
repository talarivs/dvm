# DVM Visualization Tool

**Version: 2.0**

A configuration-driven Angular visualization framework with shared component library support.

## Table of Contents

- [Quick Start](#quick-start)
- [Project Structure](#project-structure)
- [Development Guide](#development-guide)
- [Shared Library Management](#shared-library-management)
- [Custom Component Overrides](#custom-component-overrides)
- [Configuration Guide](#configuration-guide)
- [Coding Standards](#coding-standards)
- [Available Commands](#available-commands)
- [Available Components](#available-components)

---

## Quick Start

### Prerequisites

- Node.js 18+ and npm 9+
- Angular CLI 20+
- Git

### Initial Setup




```bash

# commands to import the shared library into projects
# Command to add the submodule in another project 
git submodule add <repository-url> {{folder-name}}


# Clone the repository
git clone <repository-url>
cd dvm_visualization_tool

# Initialize submodules (required for shared library)
git submodule init
git submodule update

# Install dependencies
npm install

# Start development server
npm run start
# or
ng serve
```

The application will be available at `http://localhost:4200/`

---

## Project Structure

```
dvm_visualization_tool/
├── angular.json                 # Angular workspace configuration
├── tsconfig.json                # TypeScript configuration with path aliases
├── package.json                 # Dependencies and scripts
│
├── libs/                        # External libraries (submodules)
│   └── shared/                  # Shared library submodule
│       └── libraries/
│           └── generic-shared-library/
│               └── src/lib/
│                   ├── chart-components/    # Chart components
│                   ├── global-components/   # UI components
│                   ├── shared-services/     # Shared services
│                   └── utils/               # Utilities
│
├── custom/                      # Custom overrides for shared library
│   ├── chart-components/        # Chart component overrides
│   ├── global-components/       # Global component overrides
│   ├── shared-services/         # Service overrides
│   └── utils/                   # Utility overrides
│
├── projects/
│   └── my-app/                  # Main application
│       ├── public/assets/       # Configuration files and assets
│       │   ├── dashboard-config/    # Dashboard layout configs
│       │   ├── charts-config/       # Widget configurations
│       │   └── ...
│       └── src/
│           ├── app/
│           │   ├── dashboard/           # Main dashboard component
│           │   ├── widget-renderer/     # Dynamic component renderer
│           │   └── shared/
│           │       ├── auth-services/   # Keycloak authentication
│           │       ├── dashboard-payload-services/
│           │       └── guards/          # Route guards
│           └── environments/            # Environment configs
│
├── tools/                       # Custom schematics
└── docs/                        # Documentation
    └── SHARED_LIBRARY_WORKFLOW.md
```

---

## Development Guide

### Philosophy: Configuration Over Code

This framework is designed for building data visualization dashboards with minimal code. Instead of writing components, you:

1. **Define dashboards** via JSON configuration files
2. **Configure widgets** (charts, tables) with their data sources
3. **Set up filters** to interact with your data
4. The framework handles rendering and interactions

### Starting a New Project

#### Step 1: Create Your Branch

```bash
git checkout main
git pull
git checkout -b <your-project-name>
```

#### Step 2: Initialize Submodules

```bash
git submodule init
git submodule update
npm install
```

#### Step 3: Configure Your Application

**A. Create Dashboard Configuration**

Location: `projects/my-app/public/assets/dashboard-config/`

```json
{
  "dashboard-name": "My Dashboard",
  "dashboardNamePosition": "top",
  "filters": {
    "apiUrl": "/api/filters",
    "content": [
      {
        "name": "Region",
        "key": "region",
        "type": "dropdown",
        "isMultiSelect": true
      }
    ]
  },
  "pageContent": [
    {
      "id": "row1",
      "columns": [
        {
          "widgetId": "widget1",
          "type": "bar-chart",
          "title": "Sales by Region",
          "apiUrl": "/api/data/sales"
        }
      ]
    }
  ]
}
```

`dashboardNamePosition` controls where the dashboard title is rendered:
- `below` is the default and keeps the title in the dashboard screen, where it is rendered today.
- `top` moves the title into the top navbar, beside the project branding.

The dashboard shell reads this key from:
- `projects/my-app/src/app/dashboard/dashboard.component.ts`
- `projects/my-app/src/app/dashboard/dashboard.component.html`
- `projects/my-app/src/app/dashboard/dashboard.component.scss`
The navbar title slot is rendered in:
- `libs/shared/libraries/generic-shared-library/src/lib/chart-components/side-navbar/side-navbar.component.ts`
- `libs/shared/libraries/generic-shared-library/src/lib/chart-components/side-navbar/side-navbar.component.html`
- `libs/shared/libraries/generic-shared-library/src/lib/chart-components/side-navbar/side-navbar.component.scss`

**B. Configure Routes**

Location: `projects/my-app/src/app/app.routes.ts`

```bash
# route for getting config file from db

```
```typescript
export const routes: Routes = [
  {
    path: 'my-dashboard',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { dvmWorkflowAppId: 'my-dashboard-config.json' }
  },
  { path: '', redirectTo: '/my-dashboard', pathMatch: 'full' }
];
```

```bash
# route for getting config file local project directory

```
```typescript
export const routes: Routes = [
  {
    path: 'my-dashboard',
    component: DashboardComponent,
    canActivate: [AuthGuard],
    data: { configFile: 'my-dashboard-config.json' }
  },
  { path: '', redirectTo: '/my-dashboard', pathMatch: 'full' }
];
```

**C. Configure Navigation**

Location: `projects/my-app/public/assets/side-navbar-config/sidenav.config.json`

```json
[
  {
    "name": "My Dashboard",
    "icon": "dashboard",
    "path": "my-dashboard",
    "config_path": "assets/dashboard-config/my-dashboard-config.json"
  }
]
```

#### Step 4: Run Your Application

```bash
ng serve
```

---

## Shared Library Management

The shared library is maintained as a Git submodule, allowing:
- Centralized component updates across all projects
- Version pinning for stability
- Easy contribution back to the shared library

### Import Paths

Use TypeScript path aliases for clean imports:

```typescript
// Import from custom (uses shared library by default, or your overrides)
import { BarChartComponent } from '@custom/chart-components';
import { GlobalFilterComponent } from '@custom/global-components';
import { ConfigService } from '@custom/shared-services';

// Direct import from shared library (not recommended, use @custom instead)
import { ButtonComponent } from '@shared-lib/global-components/button/button.component';
```

### Updating Shared Library

```bash
# Pull latest changes
git submodule update --remote libs/shared

# Test and commit
npm run start
git add libs/shared
git commit -m "chore: update shared library"
```

### Pin to Specific Version

```bash
cd libs/shared
git checkout v1.2.0
cd ../..
git add libs/shared
git commit -m "chore: pin shared library to v1.2.0"
```

For detailed workflow documentation, see [docs/SHARED_LIBRARY_WORKFLOW.md](docs/SHARED_LIBRARY_WORKFLOW.md).

---

## Custom Component Overrides

Override shared library components by placing custom implementations in the `custom/` folder.

### Override Process

1. Create your component in the appropriate `custom/` subfolder
2. Update the corresponding index file to export your component
3. Import from `@custom/*` in your application

### Example: Override Button Component

```bash
# Component already exists at:
# custom/global-components/button/button.component.ts
```

To activate the override, edit `custom/global-components/index.ts`:

```typescript
// Comment out the shared library export
// export { ButtonComponent } from '../../libs/shared/...';

// Export your custom component
export { ButtonComponent } from './button/button.component';
```

For detailed override instructions, see [custom/README.md](custom/README.md).

---

## Configuration Guide

### Dashboard Configuration

| Property | Type | Description |
|----------|------|-------------|
| `dashboard-name` | string | Display name |
| `filters` | object | Filter configuration |
| `filters.apiUrl` | string | API for filter options |
| `filters.content` | array | Filter definitions |
| `pageContent` | array | Row and widget layout |

### Widget Configuration

| Property | Type | Description |
|----------|------|-------------|
| `widgetId` | string | Unique identifier |
| `type` | string | Component type (bar-chart, table, etc.) |
| `title` | string | Widget title |
| `apiUrl` | string | Data endpoint |
| `useQueryParams` | boolean | Use query params vs POST body |
| `filterKey` | array | Keys this widget triggers |
| `filterListner` | array | Widget IDs that react to this widget |

### Filter Configuration

| Property | Type | Description |
|----------|------|-------------|
| `name` | string | Display label |
| `key` | string | Filter key for API |
| `type` | string | Component type |
| `isMultiSelect` | boolean | Allow multiple selections |
| `apiUrl` | string | Optional separate API for options |

---

## Coding Standards

### TypeScript

- Use strict mode (`strict: true` in tsconfig)
- Prefer `const` over `let`
- Use TypeScript interfaces for data structures
- Avoid `any` type - define proper interfaces

```typescript
// Good
interface WidgetConfig {
  widgetId: string;
  type: string;
  title?: string;
  apiUrl: string;
}

// Avoid
const config: any = { ... };
```

### Angular

- Use standalone components (no NgModules)
- Use signals for reactive state where appropriate
- Inject services via constructor
- Use `providedIn: 'root'` for singleton services

```typescript
@Component({
  selector: 'app-my-component',
  standalone: true,
  imports: [CommonModule, MatButtonModule],
  templateUrl: './my-component.html'
})
export class MyComponent {
  constructor(private configService: ConfigService) {}
}
```

### File Naming

- Components: `feature-name.component.ts`
- Services: `feature-name.service.ts`
- Guards: `feature-name.guard.ts`
- Interfaces: `feature-name.interface.ts`

### Component Structure

```typescript
@Component({...})
export class MyComponent implements OnInit, OnDestroy {
  // 1. Inputs/Outputs
  @Input() data!: WidgetConfig;
  @Output() selectionChange = new EventEmitter<string>();

  // 2. Private properties
  private subscription = new Subscription();

  // 3. Constructor with dependency injection
  constructor(private service: ConfigService) {}

  // 4. Lifecycle hooks
  ngOnInit(): void { }
  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }

  // 5. Public methods
  onClick(): void { }

  // 6. Private methods
  private processData(): void { }
}
```

### Git Commit Messages

Follow conventional commits:

```
feat: add new bar chart variant
fix: resolve filter reset issue
chore: update shared library to v1.2.0
docs: update README with override instructions
refactor: simplify dashboard service
```

---

## Available Commands

### Development

```bash
# Start development server
npm run start
# or
ng serve

# Start with specific configuration
ng serve --configuration=development

# Build for production
ng build
ng build --configuration=production

# Build for test/UAT environment
ng build --configuration=test
ng build --configuration=uat

# Run unit tests
ng test

# Lint code
ng lint
```

### Submodule Management

```bash
# Initialize submodules
git submodule init
git submodule update

# Update to latest
git submodule update --remote libs/shared

# Check status
git submodule status
```

### Create New Application

```bash
npm run create-new-app my-new-app
```

This creates a new application based on the my-app template.

---

## Available Components

### Chart Components

| Selector | Description |
|----------|-------------|
| `bar-chart` | Vertical bar chart |
| `horizontal-bar-chart` | Horizontal bar chart |
| `stack-bar-chart` | Stacked bar chart |
| `line-chart` | Line chart |
| `line-column-chart` | Combined line and column chart |
| `pie-chart` | Pie/donut chart |
| `bubble-chart` | Bubble chart |
| `quad-bubble-chart` | 4-dimensional bubble chart |
| `treemap-chart` | Hierarchical treemap |
| `waterfall-chart` | Waterfall chart |
| `waterfall-stack` | Stacked waterfall chart |
| `stacked-area-chart` | Stacked area chart |
| `combined-chart` | Mixed chart types |
| `drill-down` | Drill-down visualization |

### Table Components

| Selector | Description |
|----------|-------------|
| `table` | Read-only data table |
| `editable-table` | In-line editable table |
| `dynamic-edit-table` | Dynamic column editable table |

### Global Components

| Selector | Description |
|----------|-------------|
| `global-filter` | Filter container |
| `global-dropdown` | Multi-select dropdown |
| `button` | Action button |
| `input-box` | Text input |
| `mat-slider` | Range slider |
| `paginator` | Pagination control |
| `search-container` | Search input |
| `data-error` | Error display |
| `confirmation-dialog` | Confirmation modal |
| `chat` | Chat interface |

---

## Authentication

Built-in Keycloak authentication:

- **AuthGuard**: Protect routes with `canActivate: [AuthGuard]`
- **AuthHeadersInterceptor**: Auto-attaches tokens to API requests
- **Configuration**: Set in `environments/environment.ts`

```typescript
export const environment = {
  KEYCLOAK_URL: 'https://auth.example.com/auth',
  KEYCLOAK_REALM: 'YOUR_REALM',
  KEYCLOAK_CLIENT_ID: 'YOUR_CLIENT',
  // ...
};
```

---

## Additional Resources

- [Angular Documentation](https://angular.dev)
- [ECharts Documentation](https://echarts.apache.org)
- [Shared Library Workflow](docs/SHARED_LIBRARY_WORKFLOW.md)
- [Custom Override Guide](custom/README.md)




## COMMAND TO CREATE OVERRIDE COMPOBNENT 
npm run create-override-component -- {{ COMPONENT-NAME }}
