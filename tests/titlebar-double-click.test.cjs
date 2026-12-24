'use strict';
// 回归防护：
// 1. titlebar 本身位于 `.split-view-view` 内，不能拿整条祖先链做 no-drag 判断，
//    否则所有标题栏区域都会被判成“不可拖动”。
// 2. Tauri 在 mousedown 立即 startDragging，双击要靠第二次 mousedown 的 detail === 2
//    （与 Tauri 内置 drag.js 一致），不能只等 dblclick。
// 3. 窗口按钮与图标状态同步要覆盖 auxiliary 窗口权限并合并 resize 风暴。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const main = fs.readFileSync(path.join(root, 'src/main.ts'), 'utf8');
const titlebar = fs.readFileSync(
  path.join(root, 'src/vs/workbench/browser/parts/titlebar/titlebarPart.ts'),
  'utf8'
);
const capabilities = JSON.parse(
  fs.readFileSync(path.join(root, 'src-tauri/capabilities/default.json'), 'utf8')
);

test('titlebar drag target check ignores layout ancestors outside titlebar', () => {
  const start = main.indexOf('const TITLEBAR_NO_DRAG_SELECTOR');
  const end = main.indexOf('function setupNativeWindowDragging()', start);
  const selector = main.slice(start, end);
  assert.doesNotMatch(selector, /\.split-view-view/, 'layout ancestors must not disable titlebar dragging');
  assert.match(main, /titlebar\.contains\(excluded\)/);
  assert.match(main, /const titlebar = target\.closest\('\.part\.titlebar'\)/);
});

test('mousedown starts dragging on click 1 and toggles maximize on click 2', () => {
  const start = main.indexOf("document.addEventListener('mousedown'");
  assert.ok(start >= 0);
  const body = main.slice(start, main.indexOf('\n\t});', start));
  assert.match(body, /e\.detail === 2/);
  assert.match(body, /toggleMaximize\(/);
  assert.match(body, /e\.detail === 1/);
  assert.match(body, /startDragging\(/);
  assert.doesNotMatch(main, /TITLEBAR_DRAG_THRESHOLD/);
});

test('window control buttons use explicit maximize/unmaximize and coalesced icon sync', () => {
  assert.doesNotMatch(titlebar, /getCurrentWindow\(\)\.startDragging/);
  assert.doesNotMatch(titlebar, /EventType\.DBLCLICK/);
  assert.match(titlebar, /win\.maximize\(\) : win\.unmaximize\(\)/);
  assert.match(titlebar, /scheduleUpdateMaxIcon/);
  assert.match(titlebar, /seq === syncSeq/);
});

test('capabilities cover auxiliary windows and maximize/unmaximize permissions', () => {
  assert.ok(capabilities.windows.includes('main'));
  assert.ok(capabilities.windows.includes('workspace-*'));
  assert.ok(capabilities.windows.includes('auxiliary-*'));
  for (const permission of [
    'core:window:allow-start-dragging',
    'core:window:allow-minimize',
    'core:window:allow-maximize',
    'core:window:allow-unmaximize',
    'core:window:allow-is-maximized'
  ]) {
    assert.ok(capabilities.permissions.includes(permission), `missing ${permission}`);
  }
});
