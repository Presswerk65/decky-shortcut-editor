const en = {
  shortcuts: "Non-Steam apps",
  filter: "Filter",
  none: "No non-Steam apps found",
  program: "Program",
  startDir: "Start directory",
  browse: "Browse",
  save: "Save",
  cancel: "Cancel",
  saved: "Shortcut updated",
  programMissing: "This program was not found.",
  programIsDir: "This is a directory, not a program.",
  dirMissing: "This directory was not found.",
  pickFile: "Please select a file, not a directory.",
  loadFailed: "Could not read the shortcut from Steam.",
  saveFailed: "Steam did not confirm the change. Please reopen the shortcut and check its values.",
};

const de: typeof en = {
  shortcuts: "Steam-fremde Apps",
  filter: "Filtern",
  none: "Keine Steam-fremden Apps gefunden",
  program: "Programm",
  startDir: "Startverzeichnis",
  browse: "Durchsuchen",
  save: "Speichern",
  cancel: "Abbrechen",
  saved: "Verknüpfung aktualisiert",
  programMissing: "Dieses Programm wurde nicht gefunden.",
  programIsDir: "Dies ist ein Verzeichnis, kein Programm.",
  dirMissing: "Dieses Verzeichnis wurde nicht gefunden.",
  pickFile: "Bitte eine Datei auswählen, kein Verzeichnis.",
  loadFailed: "Die Verknüpfung konnte nicht aus Steam gelesen werden.",
  saveFailed: "Steam hat die Änderung nicht bestätigt. Bitte die Verknüpfung erneut öffnen und die Werte prüfen.",
};

const locale = window.LocalizationManager?.m_rgLocalesToUse?.[0] ?? navigator.language;

export const t = locale.toLowerCase().startsWith("de") ? de : en;
