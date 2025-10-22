# MyWorkspace

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 19.2.5.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.



<!-- run schematics  -->
npx schematics ./dist/tools/collection.json:create-new-app --name=my-dvm-app --dry-run=false

## Create new application from base project named my-dvm-app
Run this command on terminal:

`npm run create-new-app {APP-NAME}`

After running this command you will get new app created with from base app  name specified on the commmand. And folder structure will be like this:

```text
APP-NAME
├───public
│   └───assets
│       ├───chart-listeners-configs
│       ├───chart-mock-data
│       ├───charts-config
│       ├───customer-sales-dropdown-config
│       ├───dashboard-config
│       ├───dropdown-filtering-configs
│       ├───pagination-config
│       ├───quad-axis-chart-data
│       ├───side-navbar-config
│       ├───stats-config
│       └───table-config
└───src
    ├───app
    │   ├───dashboard
    │   ├───interceptors
    │   ├───number-stats
    │   ├───shared
    │   │   ├───auth-services
    │   │   ├───dashboard-payload-services
    │   │   └───guards
    │   └───widget-renderer
    └───environments




    It is  configurable for the developers  to choose from which project he wants to create a new project
    for this 
   