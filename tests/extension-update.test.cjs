'use strict';
// 回归防护：ScCode 的扩展来自 Open VSX 且由原生 Node 宿主加载，更新链路必须：
// 1. 默认开启自动检查/自动更新；
// 2. 使用真实平台（win32-x64 等）查询画廊，避免平台限定扩展被 WEB 过滤；
// 3. 在 Tauri 下把画廊 VSIX 下载并落到本地扩展目录（而不是只写画廊 URL 记录）；
// 4. 让磁盘/VSIX 安装的扩展参与画廊更新匹配。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const main = fs.readFileSync(path.join(root, 'src/main.ts'), 'utf8');
const webService = fs.readFileSync(
  path.join(root, 'src/vs/workbench/services/extensionManagement/common/webExtensionManagementService.ts'),
  'utf8'
);
const legacyHost = fs.readFileSync(
  path.join(root, 'src/vs/workbench/contrib/extensions/browser/tauriExtensionHost.contribution.ts'),
  'utf8'
);
const rustExtensions = fs.readFileSync(path.join(root, 'src-tauri/src/commands/extensions.rs'), 'utf8');
const rustProxy = fs.readFileSync(path.join(root, 'src-tauri/src/commands/proxy.rs'), 'utf8');
const installer = fs.readFileSync(path.join(root, 'crates/sc-code-extensions/src/installer.rs'), 'utf8');

test('extension auto check and auto update default to enabled', () => {
  assert.match(main, /'extensions\.autoUpdate': true/);
  assert.match(main, /'extensions\.autoCheckUpdates': true/);
  assert.doesNotMatch(main, /'extensions\.autoUpdate': false/);
});

test('gallery queries use the real target platform in Tauri', () => {
  assert.match(webService, /getTargetPlatform as getRuntimeTargetPlatform/);
  assert.match(webService, /__SC_CODE_TAURI__[\s\S]{0,200}getRuntimeTargetPlatform\(platform, arch\)/);
});

test('gallery installs download VSIX to disk and stay update-eligible', () => {
  assert.match(webService, /install_extension_from_url/);
  assert.match(webService, /addExtension\(URI\.file\(installed\.path\)/);
  assert.match(webService, /metadata\.source = 'vsix'/);
  assert.match(webService, /source === 'resource' \? 'vsix' : source/);
});

test('legacy host reuses disk install without downloading twice', () => {
  const localIndex = legacyHost.indexOf('result.local?.location.scheme === \'file\'');
  const downloadIndex = legacyHost.indexOf("'install_extension_from_url'");
  assert.ok(localIndex >= 0 && downloadIndex >= 0);
  assert.ok(localIndex < downloadIndex, 'local disk location must be preferred before gallery re-download');
});

test('native gallery download is streamed, allowlisted and replaces old versions', () => {
  assert.match(rustProxy, /pub\(crate\) fn validate_allowed_url/);
  assert.match(rustProxy, /pub\(crate\) fn gallery_download_client/);
  assert.match(rustExtensions, /validate_allowed_url\(&url\)/);
  assert.match(rustExtensions, /gallery_download_client\(\)/);
  assert.match(rustExtensions, /MAX_VSIX_DOWNLOAD_BYTES/);
  assert.doesNotMatch(rustExtensions, /resp\.bytes\(\)\.await/);
  assert.match(installer, /failed to remove existing extension dir/);
});
