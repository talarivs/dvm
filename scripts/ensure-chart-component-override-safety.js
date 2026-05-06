#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const ts = require('typescript');

const CHART_COMPONENTS_ROOT = path.join(
  process.cwd(),
  'libs',
  'shared',
  'libraries',
  'generic-shared-library',
  'src',
  'lib',
  'chart-components'
);

const VALID_MODES = new Set(['--check', '--write']);
const mode = process.argv[2] || '--check';

if (!VALID_MODES.has(mode)) {
  console.error('Usage: node scripts/ensure-chart-component-override-safety.js [--check|--write]');
  process.exit(1);
}

function collectTsFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectTsFiles(fullPath));
      continue;
    }
    if (!entry.isFile()) continue;
    if (!entry.name.endsWith('.ts')) continue;
    if (entry.name.endsWith('.spec.ts')) continue;
    out.push(fullPath);
  }
  return out;
}

function getPrivateToken(node) {
  return node.modifiers?.find(
    (modifier) => modifier.kind === ts.SyntaxKind.PrivateKeyword
  ) || null;
}

function findMethodPrivateMembers(filePath) {
  const sourceText = fs.readFileSync(filePath, 'utf8');
  const sourceFile = ts.createSourceFile(
    filePath,
    sourceText,
    ts.ScriptTarget.Latest,
    true
  );

  const matches = [];

  function visit(node) {
    if (ts.isClassDeclaration(node)) {
      for (const member of node.members) {
        // ✅ ONLY target methods / getters / setters
        const isMethodLike =
          ts.isMethodDeclaration(member) ||
          ts.isGetAccessor(member) ||
          ts.isSetAccessor(member);

        if (!isMethodLike) continue;

        const privateToken = getPrivateToken(member);
        if (!privateToken) continue;

        const name =
          member.name && ts.isIdentifier(member.name)
            ? member.name.text
            : member.name
            ? member.name.getText(sourceFile)
            : '<anonymous>';

        matches.push({
          name,
          start: privateToken.getStart(sourceFile),
          end: privateToken.getEnd(),
        });
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);

  return { sourceText, matches };
}

function applyReplacements(sourceText, matches) {
  let output = sourceText;

  // Replace from bottom to top (avoid index shifting)
  const sorted = [...matches].sort((a, b) => b.start - a.start);

  for (const match of sorted) {
    output =
      output.slice(0, match.start) +
      'protected' +
      output.slice(match.end);
  }

  return output;
}

if (!fs.existsSync(CHART_COMPONENTS_ROOT)) {
  console.error(`Chart components path not found: ${CHART_COMPONENTS_ROOT}`);
  process.exit(1);
}

const files = collectTsFiles(CHART_COMPONENTS_ROOT);
const results = [];

for (const filePath of files) {
  const result = findMethodPrivateMembers(filePath);

  if (!result.matches.length) continue;

  results.push({
    filePath,
    sourceText: result.sourceText,
    matches: result.matches,
  });
}

if (!results.length) {
  console.log('No private methods found in shared chart components.');
  process.exit(0);
}

const totalMatches = results.reduce(
  (sum, result) => sum + result.matches.length,
  0
);

if (mode === '--check') {
  console.error(
    `Found ${totalMatches} private methods across ${results.length} files:\n`
  );

  for (const result of results) {
    const relativePath = path.relative(process.cwd(), result.filePath);
    const names = result.matches.map((m) => m.name).join(', ');
    console.error(`- ${relativePath}: ${names}`);
  }

  process.exit(2);
}

// WRITE MODE
for (const result of results) {
  const nextText = applyReplacements(result.sourceText, result.matches);
  fs.writeFileSync(result.filePath, nextText);
}

console.log(
  `✅ Updated ${totalMatches} private methods across ${results.length} files.`
);