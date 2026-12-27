// Access to Steam's shortcut data. This file has no imports, so that the tests
// can run it directly in Node.

export interface Shortcut {
  appId: number;
  name: string;
}

export interface ShortcutPaths {
  exe: string;
  startDir: string;
}

const APP_TYPE_SHORTCUT = 1073741824;
const TIMEOUT_MS = 5000;

export function listShortcuts(): Shortcut[] {
  return Array.from(appStore.allApps)
    .filter((app) => app.app_type === APP_TYPE_SHORTCUT)
    .map((app) => ({ appId: app.appid, name: app.display_name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** Remove one pair of enclosing quotes, if they enclose the whole value. */
export function unquote(value: string): string {
  const match = /^"([^"]*)"$/.exec(value.trim());
  return match ? match[1] : value.trim();
}

export function quote(path: string): string {
  return `"${path}"`;
}

/** Quote a path only if the value it replaces was quoted, or was empty. */
export function quoteLike(path: string, previous: string): string {
  return previous.trim() === "" || previous.trim().startsWith('"') || /\s/.test(path) ? quote(path) : path;
}

export function parentDir(path: string): string {
  const index = path.lastIndexOf("/");
  return index > 0 ? path.slice(0, index) : "/";
}

function withoutTrailingSlash(path: string): string {
  return path.length > 1 ? path.replace(/\/+$/, "") : path;
}

/**
 * Whether the start directory should move along with the program: only if it is
 * unset, or was the old program's own directory.
 */
export function startDirFollowsExe(startDir: string, oldExePath: string): boolean {
  const current = withoutTrailingSlash(unquote(startDir));
  return current === "" || (oldExePath.includes("/") && current === parentDir(oldExePath));
}

/** Resolve once Steam reports paths accepted by the predicate, or reject on timeout. */
function waitForPaths(
  appId: number,
  accept: (paths: ShortcutPaths) => boolean,
  timeoutMs: number,
): Promise<ShortcutPaths> {
  return new Promise((resolve, reject) => {
    let done = false;
    let registration: { unregister: () => void } | undefined;
    const finish = (action: () => void) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      registration?.unregister();
      action();
    };
    const timer = setTimeout(() => finish(() => reject(new Error("Steam did not report the expected values"))), timeoutMs);
    registration = SteamClient.Apps.RegisterForAppDetails(appId, (details) => {
      // Early callbacks can arrive before the shortcut fields are filled in.
      if (typeof details?.strShortcutExe !== "string") return;
      const paths = { exe: details.strShortcutExe, startDir: details.strShortcutStartDir ?? "" };
      if (accept(paths)) finish(() => resolve(paths));
    });
    // The callback may have fired before the registration was assigned.
    if (done) registration.unregister();
  });
}

export function readPaths(appId: number, timeoutMs = TIMEOUT_MS): Promise<ShortcutPaths> {
  return waitForPaths(appId, () => true, timeoutMs);
}

async function writeField(
  appId: number,
  field: keyof ShortcutPaths,
  value: string,
  timeoutMs: number,
): Promise<void> {
  const set = (next: string) =>
    field === "exe"
      ? SteamClient.Apps.SetShortcutExe(appId, next)
      : SteamClient.Apps.SetShortcutStartDir(appId, next);
  // Reports differ on whether Steam adds quotes itself. Accept either result,
  // but detect a value that ended up quoted twice.
  const isDoubled = (stored: string) => value.startsWith('"') && stored === quote(value);

  set(value);
  const stored = await waitForPaths(
    appId,
    (paths) => unquote(paths[field]) === unquote(value) || isDoubled(paths[field]),
    timeoutMs,
  );
  if (isDoubled(stored[field])) {
    set(unquote(value));
    await waitForPaths(appId, (paths) => unquote(paths[field]) === unquote(value), timeoutMs);
  }
}

/** Write the changed fields and wait until Steam reports them back. */
export async function writePaths(
  appId: number,
  before: ShortcutPaths,
  after: ShortcutPaths,
  timeoutMs = TIMEOUT_MS,
): Promise<void> {
  if (after.exe !== before.exe) await writeField(appId, "exe", after.exe, timeoutMs);
  if (after.startDir !== before.startDir) await writeField(appId, "startDir", after.startDir, timeoutMs);
}
