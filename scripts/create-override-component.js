#!/usr/bin/env node

/**
 * Script to create override component in custom folder or new simple component
 * Usage: node scripts/create-override-component.js <component-name>
 * Example: node scripts/create-override-component.js bubble-chart
 */

const fs = require('fs');
const path = require('path');
const ts = require('typescript');

// Configuration
const SHARED_LIB_PATH = 'libs/shared/libraries/generic-shared-library/src/lib/chart-components';
const CUSTOM_PATH = 'custom/chart-components';

// Get component name from command line
const componentName = process.argv[2];

if (!componentName) {
  console.error('\x1b[31mError: Please provide a component name\x1b[0m');
  console.log('\nUsage: node scripts/create-override-component.js <component-name>');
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

// ---------------- METHOD EXTRACTOR ----------------
function extractMethodsFromParent(tsContent, className) {
  const sourceFile = ts.createSourceFile('temp.ts', tsContent, ts.ScriptTarget.Latest, true);
  const methods = [];

  function visit(node) {
    if (ts.isClassDeclaration(node) && node.name?.text === className) {
      node.members.forEach(member => {
        if (ts.isMethodDeclaration(member) && member.name) {
          const methodName = member.name.getText(sourceFile);
          
          // Skip lifecycle methods and constructor
          if (['constructor', 'ngOnInit', 'ngOnChanges', 'ngDoCheck', 'ngAfterContentInit', 
               'ngAfterContentChecked', 'ngAfterViewInit', 'ngAfterViewChecked', 'ngOnDestroy'].includes(methodName)) {
            return;
          }

          const isPrivate = member.modifiers?.some(m => m.kind === ts.SyntaxKind.PrivateKeyword);
          if (isPrivate) return;

          const isProtected = member.modifiers?.some(m => m.kind === ts.SyntaxKind.ProtectedKeyword);

          // Extract parameter names only
          const params = member.parameters.map(p => {
            const name = p.name.getText(sourceFile);
            const isOptional = p.questionToken ? '?' : '';
            return { name, isOptional };
          });

          // We will use 'any' for all types to avoid import hell
          const returnType = 'any';

          methods.push({
            name: methodName,
            params,
            returnType,
            isProtected
          });
        }
      });
    }
    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return methods;
}

// ------------- GENERATE OVERRIDE METHODS -------------
function generateOverrideMethods(methods) {
  return methods.map(m => {
    // Generate params string: arg1: any, arg2?: any
    const paramsDecl = m.params
      .map(p => `${p.name}${p.isOptional}: any`)
      .join(', ');

    // Generate call args: arg1, arg2
    const callArgs = m.params
      .map(p => p.name)
      .join(', ');

    const access = m.isProtected ? 'protected override ' : 'override ';

    return `
  ${access}${m.name}(${paramsDecl}): ${m.returnType} {
    // TODO: Add your custom logic here
    return super.${m.name}(${callArgs});
  }`;
  }).join('\n');
}

// ------------- TRANSFORM FILE -------------
// ------------- TRANSFORM FILE -------------
function transformTsFile(content, componentName, componentClassName) {
  const parentImportPath = `@shared-lib/chart-components/${componentName}/${componentName}.component`;

  const methods = extractMethodsFromParent(content, componentClassName);
  const overrides = generateOverrideMethods(methods);

  const template = `/**
 * Custom ${componentClassName} - Override Component
 * Auto generated overrides from shared library
 */
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ${componentClassName} as Parent${componentClassName} } from '${parentImportPath}';

@Component({
  selector: 'app-${componentName}',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './${componentName}.component.html',
  styleUrls: ['./${componentName}.component.scss']
})
export class ${componentClassName} extends Parent${componentClassName} {
  // Constructor is inherited from parent to avoid dependency injection issues
${overrides}
}
`;

  return template;
}

// ---------------- MAIN LOGIC ----------------

// Check if target already exists
if (fs.existsSync(targetPath)) {
  console.error(`\x1b[31mError: Component "${componentName}" already exists in custom folder\x1b[0m`);
  process.exit(1);
}

// Check if source component exists (OVERRIDE vs NEW)
if (!fs.existsSync(sourcePath)) {

  // NEW COMPONENT MODE
  console.log(`\x1b[33mComponent not found in shared library. Creating NEW custom component...\x1b[0m`);

  fs.mkdirSync(targetPath, { recursive: true });

  const tsContent = `import { Component } from '@angular/core';

@Component({
  selector: 'app-${componentName}',
  standalone: true,
  template: '<p>${componentName} works!</p>'
})
export class ${componentClassName} {}
`;

  fs.writeFileSync(path.join(targetPath, `${componentName}.component.ts`), tsContent);

} else {

  // OVERRIDE MODE
  console.log(`\x1b[32mFound component in shared library. Creating OVERRIDE...\x1b[0m`);

  fs.mkdirSync(targetPath, { recursive: true });

  const files = fs.readdirSync(sourcePath);

  files.forEach(file => {
    if (file.endsWith('.spec.ts')) return;

    const sourceFile = path.join(sourcePath, file);
    const targetFile = path.join(targetPath, file);

    if (file.endsWith('.ts')) {
      const content = fs.readFileSync(sourceFile, 'utf8');
      const transformed = transformTsFile(content, componentName, componentClassName);
      fs.writeFileSync(targetFile, transformed);
      console.log(`✓ Created override: ${file}`);
    } else {
      fs.copyFileSync(sourceFile, targetFile);
      console.log(`✓ Copied: ${file}`);
    }
  });
}

console.log('\n✓ Component generation complete!');
