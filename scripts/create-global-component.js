const fs = require('fs-extra');
const path = require('path');

// Get the component name from the command line arguments
const componentName = process.argv[2];

if (!componentName) {
  console.error('Please provide a component name.');
  process.exit(1);
}

// Define paths
const sharedLibPath = path.join(__dirname, '../libs/shared/libraries/generic-shared-library/src/lib/global-components');
const customLibPath = path.join(__dirname, '../custom/global-components');

// Function to find the component directory in the shared library
function findComponentDir(startPath, filter) {
  if (!fs.existsSync(startPath)) {
    return null;
  }

  const files = fs.readdirSync(startPath);
  for (const file of files) {
    const filename = path.join(startPath, file);
    const stat = fs.lstatSync(filename);
    if (stat.isDirectory()) {
      if (file === filter) {
        return filename;
      }
      const found = findComponentDir(filename, filter);
      if (found) {
        return found;
      }
    }
  }
  return null;
}

// Check if the component exists in the shared library
const sourceDir = findComponentDir(sharedLibPath, componentName);

// Define the target directory in the custom library
const targetDir = path.join(customLibPath, componentName);

if (fs.existsSync(targetDir)) {
    // If it exists, clear it to regenerate (during dev/testing this is useful, strict check can be re-enabled)
    console.warn(`Warning: Component '${componentName}' already exists. Overwriting...`);
    fs.emptyDirSync(targetDir); 
}

// Convert component name to PascalCase for class name
function toPascalCase(str) {
  return str
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1))
    .join('');
}

const componentClassName = toPascalCase(componentName) + 'Component';

const ts = require('typescript');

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
  function transformTsFile(content, componentName, componentClassName) {
    const parentImportPath = `@shared-lib/global-components/${componentName}/${componentName}.component`;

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

if (sourceDir) {
  // OVERRIDE MODE
  console.log(`Found component '${componentName}' in shared library. Creating override (Inheritance)...`);
  
  // Create the target directory
  fs.ensureDirSync(targetDir);

  const files = fs.readdirSync(sourceDir);
  
  files.forEach(file => {
    // Skip spec files
    if (file.endsWith('.spec.ts')) return;

    const sourceFile = path.join(sourceDir, file);
    const targetFile = path.join(targetDir, file);

    if (file.endsWith('.ts')) {
       // TRANSFORM TS
       const content = fs.readFileSync(sourceFile, 'utf8');
       const transformed = transformTsFile(content, componentName, componentClassName);
       fs.writeFileSync(targetFile, transformed);
       console.log(`✓ Created override: ${file}`);
    } else {
       // COPY HTML/SCSS/ASSETS
       fs.copySync(sourceFile, targetFile);
       console.log(`✓ Copied: ${file}`);
    }
  });

  console.log(`Global component '${componentName}' override created successfully in '${targetDir}'.`);

} else {
  // NEW COMPONENT MODE
  console.log(`Component '${componentName}' not found in shared library. Creating new component...`);

  fs.ensureDirSync(targetDir);

  // Generate TS
  const tsContent = `import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-${componentName}',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './${componentName}.component.html',
  styleUrls: ['./${componentName}.component.scss']
})
export class ${componentClassName} {

}
`;
  fs.writeFileSync(path.join(targetDir, `${componentName}.component.ts`), tsContent);

  // Generate HTML
  const htmlContent = `<p>${componentName} works!</p>`;
  fs.writeFileSync(path.join(targetDir, `${componentName}.component.html`), htmlContent);

  // Generate SCSS
  const scssContent = `/* Styles for ${componentName} */`;
  fs.writeFileSync(path.join(targetDir, `${componentName}.component.scss`), scssContent);

  console.log(`New global component '${componentName}' created successfully in '${targetDir}'.`);
}


console.log('\n\x1b[36mNext steps:\x1b[0m');
console.log(`1. Edit custom/global-components/${componentName}/${componentName}.component.ts to add your customizations`);
console.log(`2. Update custom/global-components/${componentName}/${componentName}.component.html if needed`);
console.log(`3. Register the component in custom/shared-services/chart-renderer.service.ts`);
console.log(`4. Export the component in custom/index.ts`);
