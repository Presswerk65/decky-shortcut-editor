import assert from "node:assert/strict";
import { test } from "node:test";
import { listShortcuts, quoteLike, readPaths, startDirFollowsExe, unquote, writePaths } from "../src/steam.ts";

// Minimal stand-in for Steam: stores values through `store` and notifies listeners.
function fakeSteam(store: (value: string) => string) {
  const details = { strShortcutExe: '"/old/app"', strShortcutStartDir: '"/old"' };
  const listeners = new Set<(data: typeof details) => void>();
  const calls: string[] = [];
  const set = (key: keyof typeof details) => (_id: number, value: string) => {
    calls.push(value);
    details[key] = store(value);
    setTimeout(() => listeners.forEach((listener) => listener({ ...details })), 1);
  };
  (globalThis as any).SteamClient = {
    Apps: {
      RegisterForAppDetails(_id: number, callback: (data: typeof details) => void) {
        listeners.add(callback);
        callback({ ...details });
        return { unregister: () => listeners.delete(callback) };
      },
      SetShortcutExe: set("strShortcutExe"),
      SetShortcutStartDir: set("strShortcutStartDir"),
    },
  };
  return { details, listeners, calls };
}

const before = { exe: '"/old/app"', startDir: '"/old"' };
const after = { exe: '"/new dir/app"', startDir: '"/new dir"' };

test("writes both fields and cleans up its listeners", async () => {
  const steam = fakeSteam((value) => value);
  assert.deepEqual(await readPaths(1), before);
  await writePaths(1, before, after, 100);
  assert.deepEqual(steam.details, { strShortcutExe: after.exe, strShortcutStartDir: after.startDir });
  assert.equal(steam.listeners.size, 0);
});

test("only writes changed fields", async () => {
  const steam = fakeSteam((value) => value);
  await writePaths(1, before, { ...before, startDir: "/x" }, 100);
  assert.deepEqual(steam.calls, ["/x"]);
});

test("repairs values that Steam quoted a second time", async () => {
  const steam = fakeSteam((value) => `"${value}"`);
  await writePaths(1, before, after, 100);
  assert.deepEqual(steam.details, { strShortcutExe: after.exe, strShortcutStartDir: after.startDir });
});

test("fails if Steam ignores the change", async () => {
  const steam = fakeSteam(() => '"/old/app"');
  await assert.rejects(writePaths(1, before, after, 20));
  assert.equal(steam.listeners.size, 0);
});

test("quotes and follows paths", () => {
  assert.equal(unquote('"/a b"'), "/a b");
  assert.equal(unquote('"/a" --x "b"'), '"/a" --x "b"');
  assert.equal(quoteLike("/a", "/b"), "/a");
  assert.equal(quoteLike("/a b", "/b"), '"/a b"');
  assert.equal(quoteLike("/a", '"/b"'), '"/a"');
  assert.equal(startDirFollowsExe('"/games/x/"', "/games/x/run"), true);
  assert.equal(startDirFollowsExe("", "/games/x/run"), true);
  assert.equal(startDirFollowsExe("/data", "/games/x/run"), false);
});

test("lists only non-Steam apps by name", () => {
  (globalThis as any).appStore = {
    allApps: [
      { appid: 1, app_type: 1, display_name: "Steam game" },
      { appid: 3, app_type: 1073741824, display_name: "Zeta" },
      { appid: 2, app_type: 1073741824, display_name: "Alpha" },
    ],
  };
  assert.deepEqual(listShortcuts().map(({ appId }) => appId), [2, 3]);
});
