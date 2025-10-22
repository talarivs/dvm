import { Rule, SchematicContext, Tree } from '@angular-devkit/schematics';
import { join } from 'path';

export function customIntegrator(_options: any): Rule {
  return (tree: Tree, context: SchematicContext) => {
    context.logger.info('Running custom-integrator...');

    const sourceBasePath = 'projects/my-app/src/app';
    const targetBasePath = 'projects/my-dvm-framework-app/src/app';

    // List all directories under source
    tree.getDir(sourceBasePath).subdirs.forEach((dirName) => {
      const fullDirPath = join(sourceBasePath, dirName);
      context.logger.info(`Processing component: ${dirName}`);

      // Read all files in the component folder
      tree.getDir(fullDirPath).subfiles.forEach((fileName) => {
        const sourceFilePath = join(fullDirPath, fileName);
        const targetFilePath = join(targetBasePath, dirName, fileName);

        const fileContent = tree.read(sourceFilePath);
        if (fileContent) {
          tree.create(targetFilePath, fileContent);
          context.logger.info(`Copied: ${sourceFilePath} -> ${targetFilePath}`);
        } else {
          context.logger.warn(`Could not read file: ${sourceFilePath}`);
        }
      });
    });

    context.logger.info(' Integration complete!');
    return tree;
  };
}

