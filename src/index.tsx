import { definePlugin } from "@decky/api";
import { ButtonItem, PanelSection, PanelSectionRow, showModal, staticClasses, TextField } from "@decky/ui";
import { useState } from "react";
import { FaPen } from "react-icons/fa";
import { EditModal } from "./EditModal";
import { t } from "./i18n";
import { listShortcuts } from "./steam";

function Content() {
  const [shortcuts] = useState(listShortcuts);
  const [filter, setFilter] = useState("");
  const visible = shortcuts.filter(({ name }) => name.toLowerCase().includes(filter.trim().toLowerCase()));

  return (
    <PanelSection title={t.shortcuts}>
      {shortcuts.length > 8 && (
        <PanelSectionRow>
          <TextField label={t.filter} value={filter} onChange={(event) => setFilter(event.target.value)} />
        </PanelSectionRow>
      )}
      {visible.length === 0 && <PanelSectionRow>{t.none}</PanelSectionRow>}
      {visible.map((shortcut) => (
        <PanelSectionRow key={shortcut.appId}>
          <ButtonItem layout="below" onClick={() => showModal(<EditModal shortcut={shortcut} />)}>
            {shortcut.name}
          </ButtonItem>
        </PanelSectionRow>
      ))}
    </PanelSection>
  );
}

export default definePlugin(() => ({
  name: "Shortcut Editor",
  titleView: <div className={staticClasses.Title}>Shortcut Editor</div>,
  content: <Content />,
  icon: <FaPen />,
}));
