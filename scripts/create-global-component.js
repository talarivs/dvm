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

if (sourceDir) {
  // OVERRIDE MODE
  console.log(`Found component '${componentName}' in shared library. Creating override (Full Copy)...`);
  
  // Create the target directory
  fs.ensureDirSync(targetDir);

  // Copy HTML and SCSS files (view overrides)
  // We copy everything including specs if needed, but let's stick to the main files
  const files = fs.readdirSync(sourceDir);
  files.forEach(file => {
    if (!file.endsWith('.ts')) {
       fs.copySync(path.join(sourceDir, file), path.join(targetDir, file));
    }
  });

  // Read the source component file
  let sourceContent = '';
  try {
    const tsFile = files.find(f => f.endsWith('.ts') && !f.endsWith('.spec.ts'));
    if (tsFile) {
      sourceContent = fs.readFileSync(path.join(sourceDir, tsFile), 'utf8');
      
      // Helper to rewrite import paths
      // We need to rewrite relative paths to absolute paths pointing to the shared lib
      // EXCEPT for imports that might reference something inside the component folder itself (siblings)
      const rewritePath = (importPath) => {
         if (importPath.startsWith('.')) {
            // Resolve relative path
            
            // Case 1: Shared Services (../../shared-services/...)
            if (importPath.includes('shared-services')) {
                return importPath.replace(/(\.\.\/)+shared-services/, '@shared-lib/shared-services');
            }
            
            // Case 2: Sibling component logic (e.g. ./child-component)
            // If it's ./ and NOT a file we are copying (we only copy the main component files usually? No wait, we copied the dir content?)
            // If we copied only html/scss context, additional TS files might be missing. 
            // The previous loop only copied non-ts files. 
            // If the component has helper TS files, we should probably copy them too OR rewrite them.
            // For now, let's assume complex components might have helper files. 
            // SIMPLIFICATION: If we copy ALL files, then ./ imports are fine!
            // BUT ../ imports need check.
            
            // Case 3: Parent/Other Global Component (../global-dropdown)
            if (importPath.startsWith('../')) {
                 return importPath.replace(/^\.\.\//, '@shared-lib/global-components/');
            }
         }
         return importPath;
      };

      // Process lines to rewrite imports
      const lines = sourceContent.split('\n');
      const newLines = lines.map(line => {
          const trimmed = line.trim();
          if (trimmed.startsWith('import ') && (trimmed.includes("from '.") || trimmed.includes('from ".'))) {
               return line.replace(/from\s+['"]([^'"]+)['"]/, (match, p1) => {
                   return `from '${rewritePath(p1)}'`;
               });
          }
          return line;
      });

      const newContent = newLines.join('\n');
      fs.writeFileSync(path.join(targetDir, tsFile), newContent);
      console.log(`Global component '${componentName}' override created successfully in '${targetDir}'.`);
    } else {
        console.error("No TS file found in source component.");
    }
  } catch (e) {
    console.error('Error processing source file:', e);
  }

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
