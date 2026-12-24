'use strict';
// 回归防护：通过 VSIX / 磁盘登记安装的扩展，记录里没有画廊提供的 readmeUri/changelogUri。
// 详情页必须直接从扩展目录读取 README/CHANGELOG，否则会出现“No README available.”或空白面板。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const scannerSource = fs.readFileSync(
  path.join(root, 'src/vs/workbench/services/extensionManagement/browser/webExtensionsScannerService.ts'),
  'utf8'
);
const workbench = fs.readFileSync(
  path.join(root, 'src/vs/workbench/contrib/extensions/browser/extensionsWorkbenchService.ts'),
  'utf8'
);

function loadScanner() {
  const js = ts.transpileModule(scannerSource, {
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.CommonJS }
  }).outputText;
  const exports = {};
  const fallback = new Proxy({}, { get: () => function () {} });
  new Function('exports', 'require', js)(exports, id => {
    if (id.endsWith('/common/network.js')) {
      return { Schemas: { file: 'file' } };
    }
    if (id.endsWith('/common/errors.js')) {
      return { getErrorMessage: e => String(e) };
    }
    if (id.endsWith('/common/platform.js')) {
      return { isWeb: false, Language: { value: () => 'en' } };
    }
    if (id.endsWith('/common/lifecycle.js')) {
      return { Disposable: class {} };
    }
    return fallback;
  });
  return exports;
}

test('scanner locates README and CHANGELOG in a local extension directory', async () => {
  const { WebExtensionsScannerService } = loadScanner();
  const instance = Object.create(WebExtensionsScannerService.prototype);
  const resources = {
    'readme.MD': { scheme: 'file', path: '/ext/readme.MD' },
    'CHANGELOG.md': { scheme: 'file', path: '/ext/CHANGELOG.md' },
    'package.json': { scheme: 'file', path: '/ext/package.json' }
  };
  instance.fileService = {
    async resolve() {
      return { children: Object.entries(resources).map(([name, resource]) => ({ name, resource })) };
    }
  };
  instance.logService = { trace() {} };

  const location = { scheme: 'file', toString: () => 'file:///ext' };
  const docs = await instance.findLocalExtensionDocs(location);
  assert.equal(docs.readmeUrl, resources['readme.MD']);
  assert.equal(docs.changelogUrl, resources['CHANGELOG.md']);
});

test('scanner skips non-file locations and handles missing docs or resolve errors', async () => {
  const { WebExtensionsScannerService } = loadScanner();
  const instance = Object.create(WebExtensionsScannerService.prototype);
  instance.logService = { trace() {} };
  let resolved = 0;
  instance.fileService = {
    async resolve() {
      resolved++;
      throw new Error('not found');
    }
  };

  assert.deepEqual(await instance.findLocalExtensionDocs({ scheme: 'https', toString: () => 'https://x' }), {});
  assert.equal(resolved, 0, 'remote locations must not be resolved on disk');
  assert.deepEqual(await instance.findLocalExtensionDocs({ scheme: 'file', toString: () => 'file:///missing' }), {});
  assert.equal(resolved, 1);

  instance.fileService = { async resolve() { return { children: [{ name: 'package.json', resource: 'pkg' }] }; } };
  assert.deepEqual(await instance.findLocalExtensionDocs({ scheme: 'file', toString: () => 'file:///ext' }), {
    readmeUrl: undefined,
    changelogUrl: undefined
  });
});

test('local docs are wired into scanned extensions and read/preferred by the workbench service', () => {
  assert.match(scannerSource, /findLocalExtensionDocs\(webExtension\.location\)/);
  assert.match(scannerSource, /readmeUrl = localDocs\.readmeUrl \?\? readmeUrl/);
  assert.match(scannerSource, /changelogUrl = localDocs\.changelogUrl \?\? changelogUrl/);

  const readmeFallback = workbench.indexOf('this.local?.readmeUrl');
  const changelogFallback = workbench.indexOf('this.local?.changelogUrl');
  assert.ok(readmeFallback >= 0, 'getReadme must fall back to installed local README');
  assert.ok(changelogFallback >= 0, 'getChangelog must fall back to installed local CHANGELOG');
  assert.match(workbench, /if \(content\) \{\s*return content;\s*\}/, 'empty gallery asset must not short-circuit local fallback');
});
