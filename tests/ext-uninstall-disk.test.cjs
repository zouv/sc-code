'use strict';
// 回归防护：真实扩展宿主模式下，卸载必须通过 Tauri uninstall_extension 删除磁盘目录。
// 只移除 profile 记录时，下次启动 _registerDiskExtensions 会按磁盘 list_installed_extensions
// 把扩展重新登记回来（表现为“卸载后重启又出现”）。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const contrib = fs.readFileSync(
  path.join(root, 'src/vs/workbench/contrib/extensions/browser/tauriExtensionHost.contribution.ts'),
  'utf8'
);
const service = fs.readFileSync(
  path.join(root, 'src/vs/workbench/services/extensions/browser/extensionService.ts'),
  'utf8'
);
const rust = fs.readFileSync(path.join(root, 'src-tauri/src/commands/extensions.rs'), 'utf8');

test('disk uninstall listener is registered before real-host early return', () => {
  const initStart = contrib.indexOf('private async _init()');
  assert.ok(initStart >= 0, 'TauriExtensionHostContribution._init must exist');
  const initEnd = contrib.indexOf('\n\t}\n', initStart);
  const initBody = contrib.slice(initStart, initEnd);
  const uninstallIdx = initBody.indexOf('onDidUninstallExtension');
  const realHostIdx = initBody.indexOf('isRealExtensionHostEnabled()');
  assert.ok(uninstallIdx >= 0, 'must listen for extension uninstall events');
  assert.ok(realHostIdx >= 0, 'must check real-host mode');
  assert.ok(
    uninstallIdx < realHostIdx,
    'uninstall cleanup must be registered before the real-host early return'
  );
  assert.match(contrib, /invoke\('uninstall_extension'/, 'must call native uninstall_extension');
});

test('disk registration source is still list_installed_extensions', () => {
  assert.match(service, /list_installed_extensions/);
  assert.match(service, /installFromLocation\(localUri/);
});

test('native uninstall falls back to manifest id matching', () => {
  assert.match(rust, /fn uninstall_extension\(app: AppHandle/);
  assert.match(rust, /eq_ignore_ascii_case/);
});
