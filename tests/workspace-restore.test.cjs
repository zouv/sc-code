'use strict';
// 回归防护：直接启动（无 folder/workspace/file 参数）时，应恢复上次打开的本地目录或工作区。
// 工作台的最近列表保存在应用存储的 `app/recently.opened`（workspaces 在前，files 在后）。
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const main = fs.readFileSync(path.join(root, 'src/main.ts'), 'utf8');

test('boot restores last opened folder/workspace from recent storage', () => {
  assert.match(main, /storage_get', \{ key: 'app\/recently\.opened' \}/);
  assert.match(main, /record\.folderUri/);
  assert.match(main, /record\.workspace\.configPath/);
  assert.match(main, /invoke<boolean>\('exists', \{ path: parsedUri\.fsPath \}\)/);
  assert.match(main, /if \(!activeWorkspaceParam && !fileParam && urlParams\.get\('empty'\) !== '1' && \(globalThis as any\)\.__SC_CODE_TAURI__\)/);
});

test('explicit empty workspace skips restore and close-folder navigates there', () => {
  assert.match(main, /function navigateToEmptyWorkspace\(\)/);
  assert.match(main, /url\.search = '\?empty=1'/);
  assert.match(main, /navigateToEmptyWorkspace\(\)/);
});

test('restored target replaces URL query so reloads keep the workspace', () => {
  assert.match(main, /url\.searchParams\.set\(restored\.kind, restored\.uri\)/);
  assert.match(main, /window\.history\.replaceState\(null, '', url\.toString\(\)\)/);
  assert.match(main, /activeWorkspaceKind === 'workspace' \? \{ workspaceUri: parsed \} : \{ folderUri: parsed \}/);
});

test('missing recent targets are skipped instead of forcing an invalid workspace', () => {
  assert.match(main, /if \(await invoke<boolean>\('exists', \{ path: parsedUri\.fsPath \}\)\) \{\s*return \{ kind, uri \};/);
  assert.match(main, /parsedUri\.scheme !== 'file'/);
});
