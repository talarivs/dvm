#!/usr/bin/env node

/**
 * Script to create override component in custom folder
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

// Check if source component exists
if (!fs.existsSync(sourcePath)) {
  console.error(`\x1b[31mError: Component "${componentName}" not found in shared library\x1b[0m`);
  console.log(`\nLooked in: ${sourcePath}`);
  console.log('\nAvailable components:');

  const availableComponents = fs.readdirSync(path.join(process.cwd(), SHARED_LIB_PATH));
  availableComponents.forEach(comp => console.log(`  - ${comp}`));
  process.exit(1);
}

// Check if target already exists
if (fs.existsSync(targetPath)) {
  console.error(`\x1b[31mError: Override component "${componentName}" already exists in custom folder\x1b[0m`);
  console.log(`\nPath: ${targetPath}`);
  process.exit(1);
}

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

console.log('\n\x1b[32m✓ Override component created successfully!\x1b[0m');
console.log('\n\x1b[36mNext steps:\x1b[0m');
console.log(`1. Edit ${CUSTOM_PATH}/${componentName}/${componentName}.component.ts to add your customizations`);
console.log(`2. Update ${CUSTOM_PATH}/${componentName}/${componentName}.component.html if needed`);
console.log(`3. Update ${CUSTOM_PATH}/${componentName}/${componentName}.component.scss for custom styles`);
console.log(`4. Register the component in chart-renderer.service.ts`);
