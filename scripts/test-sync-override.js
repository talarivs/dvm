#!/usr/bin/env node

/**
 * Integration tests for sync-override-component.js
 *
 * Each test creates a temp project structure with a parent class and a child
 * override, runs the sync script as a subprocess, and asserts on the output
 * and resulting child file content. No real codebase is touched.
 *
 * Run: node scripts/test-sync-override.js
 *  or: npm run test:sync-override
 */

const fs = require('fs');
const path = require('path');
const os = require('os');
const { spawnSync } = require('child_process');

const SCRIPT_PATH = path.resolve(__dirname, 'sync-override-component.js');

let passCount = 0;
let failCount = 0;
const failures = [];
const createdTmpRoots = [];

function makeTempProject(componentName, parentSrc, childSrc) {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'sync-test-'));
  createdTmpRoots.push(tmpRoot);
  const sharedDir = path.join(
    tmpRoot,
    'libs', 'shared', 'libraries', 'generic-shared-library', 'src', 'lib', 'chart-components',
    componentName,
  );
  const customDir = path.join(tmpRoot, 'custom', 'chart-components', componentName);
  fs.mkdirSync(sharedDir, { recursive: true });
  fs.mkdirSync(customDir, { recursive: true });
  fs.writeFileSync(path.join(sharedDir, `${componentName}.component.ts`), parentSrc);
  fs.writeFileSync(path.join(customDir, `${componentName}.component.ts`), childSrc);
  // Minimal tsconfig so the sync script's TS validation pass can run.
  fs.writeFileSync(path.join(tmpRoot, 'tsconfig.json'), JSON.stringify({
    compilerOptions: {
      target: 'ES2020',
      module: 'commonjs',
      strict: false,
      skipLibCheck: true,
      noEmit: true,
      experimentalDecorators: true,
      emitDecoratorMetadata: true,
    },
    include: ['custom/**/*.ts', 'libs/**/*.ts'],
  }, null, 2));
  return { tmpRoot, customFile: path.join(customDir, `${componentName}.component.ts`) };
}

function runSync(tmpRoot, args) {
  const result = spawnSync(process.execPath, [SCRIPT_PATH, ...args], {
    cwd: tmpRoot,
    encoding: 'utf8',
  });
  return {
    code: result.status,
    stdout: result.stdout || '',
    stderr: result.stderr || '',
    combined: `${result.stdout || ''}\n${result.stderr || ''}`,
  };
}

function cleanupAll() {
  for (const root of createdTmpRoots) {
    try { fs.rmSync(root, { recursive: true, force: true }); } catch { /* ignore */ }
  }
}

function test(name, fn) {
  try {
    fn();
    passCount += 1;
    console.log(`\x1b[32m  PASS\x1b[0m  ${name}`);
  } catch (err) {
    failCount += 1;
    failures.push({ name, error: err });
    console.log(`\x1b[31m  FAIL\x1b[0m  ${name}`);
    const msg = err.message || String(err);
    msg.split('\n').forEach((line) => console.log(`        ${line}`));
  }
}

function assertIncludes(haystack, needle, label = 'output') {
  if (!haystack.includes(needle)) {
    throw new Error(`Expected ${label} to include:\n  >>> ${needle}\nActual:\n${haystack}`);
  }
}

function assertNotIncludes(haystack, needle, label = 'output') {
  if (haystack.includes(needle)) {
    throw new Error(`Expected ${label} NOT to include:\n  >>> ${needle}\nActual:\n${haystack}`);
  }
}

console.log('\nRunning sync-override-component integration tests...\n');

// ---------------------------------------------------------------------------
test('Scenario 1: adds missing override stubs for new parent methods', () => {
  const parent = `
import { Component } from '@angular/core';
@Component({ selector: 'a', template: '' })
export class WidgetAlphaComponent {
  protected loadAndRenderChart(filters?: any): void {}
  protected renderChart(data: any): void {}
}
`;
  const child = `
import { Component } from '@angular/core';
import { WidgetAlphaComponent as Parent } from '@shared-lib/chart-components/widget-alpha/widget-alpha.component';
@Component({ selector: 'b', template: '' })
export class WidgetAlphaComponent extends Parent {}
`;
  const { tmpRoot, customFile } = makeTempProject('widget-alpha', parent, child);
  const result = runSync(tmpRoot, ['widget-alpha']);
  const content = fs.readFileSync(customFile, 'utf8');
  assertIncludes(result.combined, 'added 2 missing', 'sync output');
  assertIncludes(content, 'override loadAndRenderChart', 'child file');
  assertIncludes(content, 'override renderChart', 'child file');
});

// ---------------------------------------------------------------------------
test('Scenario 2: removes obsolete auto-generated stubs when parent member is gone', () => {
  const parent = `
import { Component } from '@angular/core';
@Component({ selector: 'a', template: '' })
export class WidgetBetaComponent {
  protected loadAndRenderChart(filters?: any): void {}
}
`;
  // Child has a stub for removedMethod() that no longer exists on parent.
  const child = `
import { Component } from '@angular/core';
import { WidgetBetaComponent as Parent } from '@shared-lib/chart-components/widget-beta/widget-beta.component';
@Component({ selector: 'b', template: '' })
export class WidgetBetaComponent extends Parent {
  protected override loadAndRenderChart(filters?: any): any {
    return super.loadAndRenderChart(filters);
  }

  protected override removedMethod(arg: any): any {
    return super.removedMethod(arg);
  }
}
`;
  const { tmpRoot, customFile } = makeTempProject('widget-beta', parent, child);
  const result = runSync(tmpRoot, ['widget-beta']);
  const content = fs.readFileSync(customFile, 'utf8');
  assertIncludes(result.combined, 'removed 1 obsolete stubs', 'sync output');
  assertNotIncludes(content, 'removedMethod', 'child file');
});

// ---------------------------------------------------------------------------
test('Scenario 3: preserves obsolete override with custom logic and warns', () => {
  const parent = `
import { Component } from '@angular/core';
@Component({ selector: 'a', template: '' })
export class WidgetGammaComponent {
  protected loadAndRenderChart(filters?: any): void {}
}
`;
  const child = `
import { Component } from '@angular/core';
import { WidgetGammaComponent as Parent } from '@shared-lib/chart-components/widget-gamma/widget-gamma.component';
@Component({ selector: 'b', template: '' })
export class WidgetGammaComponent extends Parent {
  protected override removedMethod(arg: any): any {
    console.log('custom logic that should not be discarded silently', arg);
    return super.removedMethod(arg);
  }
}
`;
  const { tmpRoot, customFile } = makeTempProject('widget-gamma', parent, child);
  const result = runSync(tmpRoot, ['widget-gamma']);
  const content = fs.readFileSync(customFile, 'utf8');
  assertIncludes(result.combined, 'Skipped 1 obsolete override', 'sync output');
  assertIncludes(content, 'removedMethod', 'child file (preserved)');
});

// ---------------------------------------------------------------------------
test('Scenario 4: dangling reference scanner reports super.X() to removed parent member', () => {
  const parent = `
import { Component } from '@angular/core';
@Component({ selector: 'a', template: '' })
export class WidgetDeltaComponent {
  protected newMethodName(arg: any): void {}
}
`;
  // Child overrides a renamed method (super.oldMethodName no longer exists).
  const child = `
import { Component } from '@angular/core';
import { WidgetDeltaComponent as Parent } from '@shared-lib/chart-components/widget-delta/widget-delta.component';
@Component({ selector: 'b', template: '' })
export class WidgetDeltaComponent extends Parent {
  protected override oldMethodName(arg: any): any {
    console.log('custom thing');
    return super.oldMethodName(arg);
  }
}
`;
  const { tmpRoot } = makeTempProject('widget-delta', parent, child);
  const result = runSync(tmpRoot, ['widget-delta']);
  assertIncludes(result.combined, 'dangling reference', 'sync output');
  assertIncludes(result.combined, 'super.oldMethodName', 'sync output');
  // Rename detection should suggest the new name.
  assertIncludes(result.combined, 'newMethodName', 'sync output (rename suggestion)');
});

// ---------------------------------------------------------------------------
test('Scenario 5: signature change updates child override header', () => {
  const parent = `
import { Component } from '@angular/core';
@Component({ selector: 'a', template: '' })
export class WidgetEpsilonComponent {
  protected renderChart(data: any, options: any): void {}
}
`;
  // Child has the OLD single-arg signature; parent now requires two args.
  const child = `
import { Component } from '@angular/core';
import { WidgetEpsilonComponent as Parent } from '@shared-lib/chart-components/widget-epsilon/widget-epsilon.component';
@Component({ selector: 'b', template: '' })
export class WidgetEpsilonComponent extends Parent {
  protected override renderChart(data: any): any {
    return super.renderChart(data);
  }
}
`;
  const { tmpRoot, customFile } = makeTempProject('widget-epsilon', parent, child);
  const result = runSync(tmpRoot, ['widget-epsilon']);
  const content = fs.readFileSync(customFile, 'utf8');
  assertIncludes(result.combined, 'updated 1 signatures', 'sync output');
  assertIncludes(content, 'renderChart(data: any, options: any)', 'child file');
});

// ---------------------------------------------------------------------------
test('Scenario 6: parent param with default value generates optional stub param', () => {
  const parent = `
import { Component } from '@angular/core';
@Component({ selector: 'a', template: '' })
export class WidgetZetaComponent {
  formatValue(value: any, includePlus: boolean = true): string { return ''; }
}
`;
  const child = `
import { Component } from '@angular/core';
import { WidgetZetaComponent as Parent } from '@shared-lib/chart-components/widget-zeta/widget-zeta.component';
@Component({ selector: 'b', template: '' })
export class WidgetZetaComponent extends Parent {}
`;
  const { tmpRoot, customFile } = makeTempProject('widget-zeta', parent, child);
  runSync(tmpRoot, ['widget-zeta']);
  const content = fs.readFileSync(customFile, 'utf8');
  // The new stub must mark includePlus optional, otherwise template callers
  // that pass only `value` will fail compilation.
  assertIncludes(content, 'includePlus?: any', 'child file (optional default-valued param)');
});

// ---------------------------------------------------------------------------
test('Scenario 7: child class without `extends` is skipped with a clear warning', () => {
  const parent = `
import { Component } from '@angular/core';
@Component({ selector: 'a', template: '' })
export class WidgetEtaComponent {
  protected render(): void {}
}
`;
  // Child reuses the class name but does NOT extend.
  const child = `
import { Component } from '@angular/core';
@Component({ selector: 'b', template: '' })
export class WidgetEtaComponent {
  // standalone reimplementation
  hello() { return 'world'; }
}
`;
  const { tmpRoot, customFile } = makeTempProject('widget-eta', parent, child);
  const before = fs.readFileSync(customFile, 'utf8');
  const result = runSync(tmpRoot, ['widget-eta']);
  const after = fs.readFileSync(customFile, 'utf8');
  assertIncludes(result.combined, 'does not extend a parent', 'sync output');
  if (before !== after) {
    throw new Error('Child file should NOT be modified when class does not extend a parent');
  }
});

// ---------------------------------------------------------------------------
test('Scenario 8: child override with extra optional param is preserved (not rewritten)', () => {
  const parent = `
import { Component } from '@angular/core';
@Component({ selector: 'a', template: '' })
export class WidgetThetaComponent {
  protected zoomToRegion(regionName: string): void {}
}
`;
  // Child legitimately adds an extra optional param the body uses.
  const child = `
import { Component } from '@angular/core';
import { WidgetThetaComponent as Parent } from '@shared-lib/chart-components/widget-theta/widget-theta.component';
@Component({ selector: 'b', template: '' })
export class WidgetThetaComponent extends Parent {
  protected override zoomToRegion(regionName: string, extra?: any[]): any {
    return super.zoomToRegion(regionName);
  }
}
`;
  const { tmpRoot, customFile } = makeTempProject('widget-theta', parent, child);
  runSync(tmpRoot, ['widget-theta']);
  const content = fs.readFileSync(customFile, 'utf8');
  assertIncludes(content, 'zoomToRegion(regionName: string, extra?: any[])', 'child file');
});

// ---------------------------------------------------------------------------
test('Scenario 9: --fix-constructor rewrites super(args) when parent moved to inject()', () => {
  // Parent now uses inject() and has zero-arg constructor.
  const parent = `
import { Component, inject } from '@angular/core';
import { ConfigService } from '@shared-lib/shared-services/config.service';
import { GlobalFilterService } from '@shared-lib/shared-services/global-filter-service';
@Component({ selector: 'a', template: '' })
export class WidgetIotaComponent {
  protected configService = inject(ConfigService);
  protected globalFilterService = inject(GlobalFilterService);
}
`;
  // Child still has the OLD multi-arg constructor with field-style params.
  const child = `
import { Component } from '@angular/core';
import { WidgetIotaComponent as Parent } from '@shared-lib/chart-components/widget-iota/widget-iota.component';
import { ConfigService } from '@shared-lib/shared-services/config.service';
import { GlobalFilterService } from '@shared-lib/shared-services/global-filter-service';
@Component({ selector: 'b', template: '' })
export class WidgetIotaComponent extends Parent {
  constructor(
    private customConfigService: ConfigService,
    private customGlobalFilterService: GlobalFilterService
  ) {
    super(customConfigService, customGlobalFilterService);
    this.customGlobalFilterService.filter$.subscribe(() => {});
  }
}
`;
  const { tmpRoot, customFile } = makeTempProject('widget-iota', parent, child);
  const result = runSync(tmpRoot, ['widget-iota', '--fix-constructor']);
  const content = fs.readFileSync(customFile, 'utf8');
  assertIncludes(result.combined, 'rewrote constructor', 'sync output');
  assertIncludes(content, 'super()', 'child file');
  assertIncludes(content, 'inject(ConfigService)', 'child file');
  assertIncludes(content, 'inject(GlobalFilterService)', 'child file');
  assertNotIncludes(content, 'super(customConfigService', 'child file');
  assertIncludes(content, 'private customGlobalFilterService = inject', 'child file (field with inject)');
});

// ---------------------------------------------------------------------------
test('Scenario 10: --fix-constructor drops constructor entirely when only super(args) remained', () => {
  const parent = `
import { Component, inject } from '@angular/core';
import { ConfigService } from '@shared-lib/shared-services/config.service';
@Component({ selector: 'a', template: '' })
export class WidgetKappaComponent {
  protected configService = inject(ConfigService);
}
`;
  // Child constructor only forwarded — no body, no field usage outside super().
  const child = `
import { Component } from '@angular/core';
import { WidgetKappaComponent as Parent } from '@shared-lib/chart-components/widget-kappa/widget-kappa.component';
import { ConfigService } from '@shared-lib/shared-services/config.service';
@Component({ selector: 'b', template: '' })
export class WidgetKappaComponent extends Parent {
  constructor(configService: ConfigService) {
    super(configService);
  }
}
`;
  const { tmpRoot, customFile } = makeTempProject('widget-kappa', parent, child);
  const result = runSync(tmpRoot, ['widget-kappa', '--fix-constructor']);
  const content = fs.readFileSync(customFile, 'utf8');
  assertIncludes(result.combined, 'rewrote constructor', 'sync output');
  assertIncludes(result.combined, 'removed empty constructor', 'sync output');
  assertNotIncludes(content, 'constructor(', 'child file');
});

// ---------------------------------------------------------------------------
test('Scenario 11: --fix-constructor refuses to touch constructor with `override` parameter properties', () => {
  const parent = `
import { Component, inject } from '@angular/core';
@Component({ selector: 'a', template: '' })
export class WidgetLambdaComponent {
  // parent no longer declares chartFilterHandler as a field
}
`;
  const child = `
import { Component } from '@angular/core';
import { WidgetLambdaComponent as Parent } from '@shared-lib/chart-components/widget-lambda/widget-lambda.component';
import { ChartFilterHandlerService } from '@shared-lib/shared-services/chart-filter-handler.service';
@Component({ selector: 'b', template: '' })
export class WidgetLambdaComponent extends Parent {
  constructor(
    protected override chartFilterHandler: ChartFilterHandlerService
  ) {
    super(chartFilterHandler);
  }
}
`;
  const { tmpRoot, customFile } = makeTempProject('widget-lambda', parent, child);
  const before = fs.readFileSync(customFile, 'utf8');
  const result = runSync(tmpRoot, ['widget-lambda', '--fix-constructor']);
  const after = fs.readFileSync(customFile, 'utf8');
  assertIncludes(result.combined, 'auto-rewrite skipped', 'sync output');
  if (before !== after) {
    throw new Error('Constructor with `override` param should NOT be auto-rewritten');
  }
});

// ---------------------------------------------------------------------------
test('Scenario 12: dangling reference scan recognizes constructor parameter properties as child members', () => {
  const parent = `
import { Component } from '@angular/core';
@Component({ selector: 'a', template: '' })
export class WidgetMuComponent {}
`;
  // Child uses a parameter property (private foo: Service) and references it via this.foo.
  // Without parameter-property awareness, the scanner would report a false-positive dangling ref.
  const child = `
import { Component } from '@angular/core';
import { WidgetMuComponent as Parent } from '@shared-lib/chart-components/widget-mu/widget-mu.component';
class FakeService {}
@Component({ selector: 'b', template: '' })
export class WidgetMuComponent extends Parent {
  constructor(private fakeService: FakeService) {
    super();
    this.fakeService.toString();
  }

  doThing() {
    return this.fakeService;
  }
}
`;
  const { tmpRoot } = makeTempProject('widget-mu', parent, child);
  const result = runSync(tmpRoot, ['widget-mu']);
  assertNotIncludes(result.combined, 'dangling reference', 'sync output');
});

// ---------------------------------------------------------------------------
console.log('');
if (failCount === 0) {
  console.log(`\x1b[32m✔ All ${passCount} test(s) passed.\x1b[0m`);
} else {
  console.log(`\x1b[31m✘ ${failCount} test(s) failed, ${passCount} passed.\x1b[0m`);
}
cleanupAll();
process.exit(failCount === 0 ? 0 : 1);
