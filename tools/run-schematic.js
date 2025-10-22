const { execSync } = require('child_process');

const appName = process.argv[2];

if (!appName) {
  console.error(' Please provide an app name.\n Example: npm run create-new-app my-dvm-app');
  process.exit(1);
}

const command = `npx schematics ./dist/tools/collection.json:create-new-app --name=${appName} --dry-run=false`;

console.log(` Running: ${command}`);
execSync(command, { stdio: 'inherit' });
