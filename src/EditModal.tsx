import { callable, FileSelectionType, openFilePicker, toaster } from "@decky/api";
import { DialogButton, Focusable, ModalRoot, Spinner, TextField } from "@decky/ui";
import { useEffect, useState } from "react";
import { t } from "./i18n";
import {
  parentDir,
  quote,
  quoteLike,
  readPaths,
  Shortcut,
  ShortcutPaths,
  startDirFollowsExe,
  writePaths,
} from "./steam";

interface PathInfo {
  path: string;
  is_file: boolean;
  is_dir: boolean;
  needs_quotes: boolean;
}

const inspectPath = callable<[value: string], PathInfo>("inspect_path");
const browseStart = callable<[value: string], string>("browse_start");

/** Check a path in the backend shortly after the user stops typing. */
function usePathInfo(value: string | undefined): PathInfo | undefined {
  const [info, setInfo] = useState<PathInfo>();
  useEffect(() => {
    setInfo(undefined);
    if (!value?.trim()) return;
    let active = true;
    const timer = setTimeout(() => {
      inspectPath(value).then(
        (result) => active && setInfo(result),
        (error) => console.error("[Shortcut Editor] Path check failed", error),
      );
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [value]);
  return info;
}

async function pick(type: FileSelectionType, current: string): Promise<string | undefined> {
  const start = await browseStart(current);
  try {
    const result = await openFilePicker(type, start, type === FileSelectionType.FILE, true);
    return result.path;
  } catch {
    // The picker rejects when the user cancels.
    return undefined;
  }
}

interface PathFieldProps {
  label: string;
  value: string;
  warning?: string;
  disabled: boolean;
  onChange: (value: string) => void;
  onBrowse: () => void;
}

function PathField({ label, value, warning, disabled, onChange, onBrowse }: PathFieldProps) {
  return (
    <div style={{ marginBottom: "16px" }}>
      <div style={{ marginBottom: "4px" }}>{label}</div>
      <Focusable flow-children="right" style={{ display: "flex", gap: "8px" }}>
        <div style={{ flexGrow: 1 }}>
          <TextField value={value} disabled={disabled} onChange={(event) => onChange(event.target.value)} />
        </div>
        <DialogButton style={{ width: "auto", minWidth: "140px" }} disabled={disabled} onClick={onBrowse}>
          {t.browse}
        </DialogButton>
      </Focusable>
      <div style={{ minHeight: "1.4em", fontSize: "0.8em", color: "#ffc82c" }}>{warning}</div>
    </div>
  );
}

export function EditModal({ shortcut, closeModal }: { shortcut: Shortcut; closeModal?: () => void }) {
  const [original, setOriginal] = useState<ShortcutPaths>();
  const [paths, setPaths] = useState<ShortcutPaths>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string>();
  const exeInfo = usePathInfo(paths?.exe);
  const dirInfo = usePathInfo(paths?.startDir);

  useEffect(() => {
    readPaths(shortcut.appId).then(
      (loaded) => {
        setOriginal(loaded);
        setPaths(loaded);
      },
      () => setError(t.loadFailed),
    );
  }, [shortcut.appId]);

  const update = (change: Partial<ShortcutPaths>) => {
    setError(undefined);
    setPaths((current) => current && { ...current, ...change });
  };

  const browseExe = async () => {
    if (!paths) return;
    const selected = await pick(FileSelectionType.FILE, paths.exe);
    if (!selected) return;
    const [oldInfo, newInfo] = await Promise.all([inspectPath(paths.exe), inspectPath(quote(selected))]);
    // Decky's file picker can also return the directory that is open.
    if (!newInfo.is_file) {
      setError(t.pickFile);
      return;
    }
    const change: Partial<ShortcutPaths> = { exe: quoteLike(selected, paths.exe) };
    if (startDirFollowsExe(paths.startDir, oldInfo.path)) {
      change.startDir = quoteLike(parentDir(selected), paths.startDir);
    }
    update(change);
  };

  const browseDir = async () => {
    if (!paths) return;
    const selected = await pick(FileSelectionType.FOLDER, paths.startDir.trim() || paths.exe);
    if (selected) update({ startDir: quoteLike(selected, paths.startDir) });
  };

  const save = async () => {
    if (!original || !paths) return;
    setSaving(true);
    setError(undefined);
    try {
      const exe = paths.exe.trim();
      const startDir = paths.startDir.trim();
      const [exeCheck, dirCheck] = await Promise.all([inspectPath(exe), inspectPath(startDir)]);
      await writePaths(shortcut.appId, original, {
        exe: exeCheck.needs_quotes ? quote(exe) : exe,
        startDir: dirCheck.needs_quotes ? quote(startDir) : startDir,
      });
      toaster.toast({ title: shortcut.name, body: t.saved });
      closeModal?.();
    } catch (reason) {
      console.error("[Shortcut Editor] Saving failed", reason);
      setError(t.saveFailed);
      setSaving(false);
    }
  };

  const changed = !!original && !!paths && (paths.exe !== original.exe || paths.startDir !== original.startDir);
  const exeWarning = exeInfo && !exeInfo.is_file ? (exeInfo.is_dir ? t.programIsDir : t.programMissing) : undefined;
  const dirWarning = dirInfo && !dirInfo.is_dir ? t.dirMissing : undefined;

  return (
    <ModalRoot closeModal={closeModal} onCancel={closeModal}>
      <div style={{ fontSize: "1.4em", fontWeight: "bold", marginBottom: "16px" }}>{shortcut.name}</div>
      {paths && (
        <>
          <PathField
            label={t.program}
            value={paths.exe}
            warning={exeWarning}
            disabled={saving}
            onChange={(exe) => update({ exe })}
            onBrowse={browseExe}
          />
          <PathField
            label={t.startDir}
            value={paths.startDir}
            warning={dirWarning}
            disabled={saving}
            onChange={(startDir) => update({ startDir })}
            onBrowse={browseDir}
          />
        </>
      )}
      {!paths && !error && <Spinner style={{ width: "32px", height: "32px" }} />}
      {error && <div style={{ color: "#ff6b6b", marginBottom: "16px" }}>{error}</div>}
      <Focusable flow-children="right" style={{ display: "flex", gap: "8px" }}>
        <DialogButton disabled={!changed || saving || !paths?.exe.trim()} onClick={save}>
          {t.save}
        </DialogButton>
        <DialogButton disabled={saving} onClick={() => closeModal?.()}>
          {t.cancel}
        </DialogButton>
      </Focusable>
    </ModalRoot>
  );
}
