# Quick Start Guide

This guide shows how to use the DVM visualization framework.

## For Creating New Project Branch

```bash
# 1. Clone the repository
git clone https://github.com/simaiserver/dvm_visualization_tool.git
cd dvm_visualization_tool

# 2. Checkout from main/base branch
git checkout base-branch_main
git pull

# 3. Create your project branch
git checkout -b <project_name>_main

# 4. Add Shared Library to a your new Project
git submodule add https://github.com/simaiserver/shared-lib-platform.git libs/shared

# 4. Initialize submodules
git submodule init
git submodule update

# 5. Install dependencies
npm install

# 6. Start development
ng serve
```

## For New Developers (Clone Existing Project)

```bash
# 1. Clone the repository
git clone https://github.com/simaiserver/dvm_visualization_tool.git
cd dvm_visualization_tool

# 2. Checkout your project branch
git checkout <project-branch>  # or your project branch

#Adding Shared Library to a New Project
git submodule add https://github.com/simaiserver/shared-lib-platform.git libs/shared

# 3. Initialize the shared library submodule
git submodule init
git submodule update

# 4. Install dependencies
npm install

# 5. Start development
ng serve
```



## COMMAND TO CREATE OVERRIDE CHART COMPOBNENT 

**If the component exists in the shared library, it will create an override.**
**If it does not exist, it will create a new custom component.**
```bash
# 1. Create command
npm run create-override-component -- {{ COMPONENT-NAME }}

# 2. Export it in custom/index.ts
# export { BarChartComponent } from './chart-components/bar-chart/bar-chart.component';

# 3. Update custom/shared-services/chart-renderer.services.ts file
# Import custom override component 
```

## Override a Component

To customize a shared library component for your project:

```bash
# 1. Create custom component folder
mkdir -p custom/chart-components/bar-chart

# 2. Create your custom component (extending the parent)
# See custom/chart-components/bar-chart/bar-chart.component.ts for example

# 3. Export it in custom/index.ts
# export { BarChartComponent } from './chart-components/bar-chart/bar-chart.component';

# 4. Update app.config.ts to use custom ChartRendererService
# See projects/my-app/src/app/app.config.ts for example
```



### COMMAND TO CREATE OVERRIDE GLOBAL COMPOBNENT 

You can use the helper command to quickly generate a global component.

**If the component exists in the shared library, it will create an override.**
**If it does not exist, it will create a new custom component.**

```bash
npm run create-global-component -- <component-name>
# Example Override:
npm run create-global-component -- table

# Example New Component:
npm run create-global-component -- my-new-widget
```

This will generate the necessary files in `custom/global-components/`.


## Override a Global Component

To create a custom version of a shared global component (like InputBox, Table, etc.):

1.  **Create the Component**:
    Create your custom component in the `custom/global-components/` directory.
    Example: `custom/global-components/input-box/input-box.component.ts`

2.  **Update ChartRendererService**:
    Modify `custom/shared-services/chart-renderer.service.ts` to import your custom component instead of the shared one.

    ```typescript
    // Change this import:
    // import { InputBoxComponent } from '@shared-lib/global-components/input-box/input-box.component';

    // To your custom component:
    import { InputBoxComponent } from "../global-components/input-box/input-box.component";
    ```

3.  **Verify**:
    The system will now use your custom component wherever `InputBoxComponent` is requested by the renderer.




## Custom Config Service (Custom payload) 

We use a `CustomConfigService` in `custom/shared-services/` to handle API logic.

- It extends the base `ConfigService`.
- If you need to change how payloads are built globally for custom components, modify:
  `custom/shared-services/custom-config.service.ts`

### Usage in Components

```bash
# Use the "getApi" method from the CustomConfigService

```
Inject `CustomConfigService` instead of `ConfigService`:

```typescript
import { CustomConfigService } from '../../shared-services/custom-config.service';

constructor(private configService: CustomConfigService) { ... }

```



### Payload Configuration

You can control the API payload structure directly from `dashboard-config.json` (Widget Config).

# 1. Standard Base Payload

Use this for most widgets. It generates a standard structure with `requestData`, `entity`, `workflowId`, etc.

```json
{
   "entity": "quote_details",
    "workflowId": "QUOTE_DETAILS_SUMMARY_001",
    "functionName": "QuoteDetailsSummaryService",
    "version": "1.0",
}
```

# 2. Full Payload Override

Use this when a widget needs a completely unique payload structure.

    **Step A:** In `dashboard-config.json`, set `customPayload` to `true`:

    ```json
    {
    "skipDefaultPayload": true,
    "customPayload": true
    }
    ```

    **Step B:** In `custom/shared-services/custom-config.service.ts`, intercept the call:

    ```typescript
    override getApi(url, filters, data) {
    if (data?.customPayload === true && data?.widgetId === 'myWidget') {
        return this.http.post(url, myUniquePayload);
    }
    return super.getApi(url, filters, data);
    }
    
    ```

# 3. Default Request data
Use this in widgets.It will pass this in inital load

```json
{
   "defaultRequesData":{
            "name":"all"
          }
}
```



## Pull changes from Shared library

```bash
# Pull latest shared library
cd libs/
git checkout <project-barnch>
git pull

#push changes in submodule libs/shared
cd libs/shared
git status (check branch in which you want to push chnages)
git add .
git commit -m "message"
git push

# then, commit the full update in your project branch
git add libs/shared
git commit -m "shared lib updated"
git push
```


## When cloning from existing project branch

```bash
# Pull latest shared library
git clone <project-repo>
git submodule init
git submodule update
git submodule status

```


## Update Shared Library

```bash
# Pull latest shared library
git submodule update --remote libs/shared

# Test your application
ng serve

# If everything works, commit the update
git add libs/shared
git commit -m "chore: update shared library"
git push
```




## Pin to Specific Version

```bash
cd libs/shared
git fetch --tags
git checkout v1.0.0  # or desired version
cd ../..
git add libs/shared
git commit -m "chore: pin shared library to v1.0.0"
git push
```



## Available Commands

| Command | Description |
|---------|-------------|
| `ng serve` | Start development server |
| `ng build` | Build for production |
| `ng test` | Run unit tests |
| `git submodule update --remote` | Update shared library |
| `npm run create-new-app <name>` | Create new app from template |


## Sync Shared to Custom Override

Use the commands below to sync methods (including method argument changes) from DVM shared components to custom overrides.

```bash
# 1. Check override safety before writing
npm run override-safety:check

# 2. Write/update safe override files
npm run override-safety:write

# 3A. Sync one specific override component
npm run sync-override-component -- <component-name>

# 3B. Sync all override components
npm run sync-override-components
```



## Project Structure

```
dvm_visualization_tool/
├── custom/                     # Your component overrides
│   ├── index.ts               # Export all custom components
│   ├── chart-components/      # Custom chart components
│   └── shared-services/       # Custom services
├── libs/shared/               # Shared library (submodule)
├── projects/my-app/           # Your application
│   ├── public/assets/         # Dashboard configs
│   └── src/app/              # Application code
└── docs/                      # Documentation
```
