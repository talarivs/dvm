#!/usr/bin/env node

/**
 * Script to create override component in custom folder or new simple component
 * Usage: node scripts/create-override-component.js <component-name>
 * Example: node scripts/create-override-component.js bubble-chart
 */

const fs = require('fs');
const path = require('path');

// Configuration
const SHARED_LIB_PATH = 'libs/shared/libraries/generic-shared-library/src/lib/chart-components';
const CUSTOM_PATH = 'custom/chart-components';

// Get component name from command line
const componentName = process.argv[2];

if (!componentName) {
  console.error('\x1b[31mError: Please provide a component name\x1b[0m');
  console.log('\nUsage: node scripts/create-override-component.js <component-name>');
  console.log('Example: node scripts/create-override-component.js bubble-chart');
  process.exit(1);
}

// Convert component name to PascalCase for class name
function toPascalCase(str) {
  return str
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
}

const componentClassName = toPascalCase(componentName) + 'Component';
const sourcePath = path.join(process.cwd(), SHARED_LIB_PATH, componentName);
const targetPath = path.join(process.cwd(), CUSTOM_PATH, componentName);

// Check if target already exists
if (fs.existsSync(targetPath)) {
  console.error(`\x1b[31mError: Component "${componentName}" already exists in custom folder\x1b[0m`);
  console.log(`\nPath: ${targetPath}`);
  process.exit(1);
}

// Check if source component exists (OVERRIDE vs NEW)
if (!fs.existsSync(sourcePath)) {
  // NEW COMPONENT MODE
  console.log(`\x1b[33mComponent "${componentName}" not found in shared library. Creating NEW custom component...\x1b[0m`);
  
  fs.mkdirSync(targetPath, { recursive: true });
  
  // TS File
  const tsContent = `import { Component, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ConfigService } from '@shared-lib/shared-services/config.service';
import { GlobalFilterService } from '@shared-lib/shared-services/global-filter-service';

@Component({
  selector: 'app-${componentName}',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './${componentName}.component.html',
  styleUrls: ['./${componentName}.component.scss']
})
export class ${componentClassName} implements AfterViewInit, OnDestroy {

  constructor(
    private configService: ConfigService,
    private globalFilterService: GlobalFilterService
  ) {}

  ngAfterViewInit(): void {
    // Initialization logic
  }

  ngOnDestroy(): void {
    // Cleanup logic
  }
}
`;
  fs.writeFileSync(path.join(targetPath, `${componentName}.component.ts`), tsContent);

  // HTML File
  const htmlContent = `<div class="${componentName}-container">
  <p>${componentName} works!</p>
</div>`;
  fs.writeFileSync(path.join(targetPath, `${componentName}.component.html`), htmlContent);

  // SCSS File
  const scssContent = `.${componentName}-container {
  display: block;
}`;
  fs.writeFileSync(path.join(targetPath, `${componentName}.component.scss`), scssContent);

  console.log(`\x1b[32m✓\x1b[0m Created new component: ${CUSTOM_PATH}/${componentName}`);

} else {
  // OVERRIDE MODE
  console.log(`\x1b[32mFound component "${componentName}" in shared library. Creating OVERRIDE...\x1b[0m`);

  // Create target directory
  fs.mkdirSync(targetPath, { recursive: true });
  console.log(`\x1b[32m✓\x1b[0m Created folder: ${CUSTOM_PATH}/${componentName}`);

  // Get all files from source
  const files = fs.readdirSync(sourcePath);

  files.forEach(file => {
    const sourceFile = path.join(sourcePath, file);
    const targetFile = path.join(targetPath, file);

    // Skip spec files
    if (file.endsWith('.spec.ts')) {
      console.log(`\x1b[33m⊘\x1b[0m Skipped: ${file} (test file)`);
      return;
    }

    if (file.endsWith('.ts')) {
      // Read and transform the TypeScript file
      const content = fs.readFileSync(sourceFile, 'utf8');
      const transformedContent = transformTsFile(content, componentName, componentClassName);
      fs.writeFileSync(targetFile, transformedContent);
      console.log(`\x1b[32m✓\x1b[0m Created: ${file} (with parent extension)`);
    } else {
      // Copy other files (html, scss) as-is
      fs.copyFileSync(sourceFile, targetFile);
      console.log(`\x1b[32m✓\x1b[0m Copied: ${file}`);
    }
  });
}

function transformTsFile(content, componentName, componentClassName) {
  const parentImportPath = `@shared-lib/chart-components/${componentName}/${componentName}.component`;

  const template = `/**
 * Custom ${componentClassName} - Override Component
 * Extends parent from shared library
 */
import { Component, AfterViewInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ${componentClassName} as Parent${componentClassName} } from '${parentImportPath}';
import { ConfigService } from '@shared-lib/shared-services/config.service';
import { GlobalFilterService } from '@shared-lib/shared-services/global-filter-service';

@Component({
  selector: 'app-${componentName}',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './${componentName}.component.html',
  styleUrls: ['./${componentName}.component.scss']
})
export class ${componentClassName} extends Parent${componentClassName} implements AfterViewInit, OnDestroy {

  constructor(
    private customConfigService: ConfigService,
    private customGlobalFilterService: GlobalFilterService
  ) {
    super(customConfigService, customGlobalFilterService);
  }

  override ngAfterViewInit(): void {
    super.ngAfterViewInit();
    // Add your custom initialization here
  }

  // Add your custom overrides below
  // Example:
  // override someMethod(): void {
  //   // Custom implementation
  // }

  override ngOnDestroy(): void {
    super.ngOnDestroy();
  }
}
`;

  return template;
}

console.log('\n\x1b[32m✓ Component processing complete!\x1b[0m');
console.log('\n\x1b[36mNext steps:\x1b[0m');
console.log(`1. Edit ${CUSTOM_PATH}/${componentName}/${componentName}.component.ts to add your customizations`);
console.log(`2. Update ${CUSTOM_PATH}/${componentName}/${componentName}.component.html if needed`);
console.log(`3. Update ${CUSTOM_PATH}/${componentName}/${componentName}.component.scss for custom styles`);
console.log(`4. Register the component in chart-renderer.service.ts`);
