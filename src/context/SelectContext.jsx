import { createContext, useEffect, useMemo, useState } from "react";
import { ObjectType, Tab } from "../data/constants";

export const SelectContext = createContext(null);
export const SelectActionsContext = createContext(null);

export default function SelectContextProvider({ children }) {
  const [selectedElement, setSelectedElement] = useState({
    element: ObjectType.NONE,
    id: -1,
    openDialogue: false,
    openCollapse: false,
    currentTab: Tab.TABLES,
    open: false, // open popover or sidesheet when sidebar is disabled
    openFromToolbar: false, // this is to handle triggering onClickOutside when sidebar is disabled
  });
  const [bulkSelectedElements, setBulkSelectedElements] = useState([]);
  const [focusMode, setFocusMode] = useState(false);

  useEffect(() => {
    if (
      selectedElement.element !== ObjectType.TABLE ||
      selectedElement.id == null ||
      selectedElement.id === -1
    ) {
      setFocusMode(false);
    }
  }, [selectedElement.element, selectedElement.id]);

  const actions = useMemo(
    () => ({ setSelectedElement, setBulkSelectedElements, setFocusMode }),
    [],
  );

  const value = useMemo(
    () => ({ ...actions, selectedElement, bulkSelectedElements, focusMode }),
    [actions, selectedElement, bulkSelectedElements, focusMode],
  );

  return (
    <SelectActionsContext.Provider value={actions}>
      <SelectContext.Provider value={value}>{children}</SelectContext.Provider>
    </SelectActionsContext.Provider>
  );
}
