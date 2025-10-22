import { Rule, SchematicContext, Tree, chain } from '@angular-devkit/schematics';
import { Schema } from './schema';
import { execSync } from 'child_process';
import * as path from 'path';
import * as fs from 'fs';
import { cp } from 'fs/promises';

/**
 * Create a new Angular application using CLI
 */
function createNewApp(options: Schema): Rule {
  return (tree: Tree, _context: SchematicContext) => {
    const appName = options.name;
    _context.logger.info(` Creating new Angular app: ${appName}`);

    if (fs.existsSync(`projects/${appName}`)) {
      _context.logger.warn(` Project "${appName}" already exists. Skipping app creation.`);
    } else {
      try {
        execSync(`ng generate application ${appName}`, { stdio: 'inherit' });
      } catch (error) {
        _context.logger.error(` Failed to create app: ${error}`);
      }
    }

    return tree;
  };
}

/**
 * Recursively copy folders and files
 */
async function copyAllRecursively(source: string, target: string, context: SchematicContext): Promise<void> {
  try {
    await cp(source, target, { recursive: true });
    context.logger.info(` Recursively copied: ${source} -> ${target}`);
  } catch (err) {
    context.logger.warn(` fs.cp failed for ${source} -> ${target}, falling back: ${err}`);
    const entries = fs.readdirSync(source, { withFileTypes: true });

    for (const entry of entries) {
      const srcPath = path.join(source, entry.name);
      const destPath = path.join(target, entry.name);

      if (entry.isDirectory()) {
        fs.mkdirSync(destPath, { recursive: true });
        await copyAllRecursively(srcPath, destPath, context);
      } else if (entry.isFile()) {
        fs.copyFileSync(srcPath, destPath);
        context.logger.info(` Copied file: ${srcPath} -> ${destPath}`);
      }
    }
  }
}

/**
 * Copy everything from my-dvm-app to new app
 */
function integrateFullApp(options: Schema): Rule {
  return (tree: Tree, _context: SchematicContext) => {
    return (async () => {
      const appName = options.name;
      const newAppPath = `projects/${appName}`;

      const pathsToCopy = [
        {
          source: 'projects/my-dvm-app/src/app',
          target: `${newAppPath}/src/app`,
        },
        {
          source: 'projects/my-dvm-app/src/environments',
          target: `${newAppPath}/src/environments`,
        },
        {
          source: 'projects/my-dvm-app/public',
          target: `${newAppPath}/public`,
        },
        // Single files
        {
          source: 'projects/my-dvm-app/src/index.html',
          target: `${newAppPath}/src/index.html`,
        },
        {
          source: 'projects/my-dvm-app/src/styles.scss',
          target: `${newAppPath}/src/styles.scss`,
        }
      ];

      for (const { source, target } of pathsToCopy) {
        if (fs.existsSync(source)) {
          fs.mkdirSync(target, { recursive: true });
          await copyAllRecursively(source, target, _context);
        } else {
          _context.logger.warn(` Source not found: ${source}`);
        }
      }

      _context.logger.info(` Integration complete for app: ${appName}`);
      return tree;
    })() as unknown as Tree;
  };
}

export default function(options: Schema): Rule {
  return chain([
    createNewApp(options),
    integrateFullApp(options),
  ]);
}
