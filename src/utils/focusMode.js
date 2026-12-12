import { ObjectType } from "../data/constants.js";
import { getDirectConnections } from "./getDirectConnections.js";

const INACTIVE_FOCUS_STATE = Object.freeze({
  isFocusActive: false,
  visibleTableIds: null,
  visibleRelationshipIds: null,
});

/**
 * Resolves the canonical table ID from the current selection state if a live table is selected.
 */
export function resolveSelectedTableId(selectedElement, tables) {
  if (
    !selectedElement ||
    selectedElement.element !== ObjectType.TABLE ||
    selectedElement.id === null ||
    selectedElement.id === undefined ||
    selectedElement.id === -1
  ) {
    return null;
  }

  const matched = tables.find(
    (table) =>
      table.id === selectedElement.id ||
      `${table.id}` === `${selectedElement.id}`,
  );
  return matched ? matched.id : null;
}

/**
 * Computes which tables and relationships remain prominent in focus mode.
 * Always adds `selectedTableId` to `visibleTableIds` per the DRA-1/DRA-2 contract.
 */
export function computeFocusVisibility({
  focusEnabled,
  selectedTableId,
  relationships,
}) {
  if (
    !focusEnabled ||
    selectedTableId === null ||
    selectedTableId === undefined ||
    selectedTableId === -1
  ) {
    return INACTIVE_FOCUS_STATE;
  }

  const { tableIds, relationshipIds } = getDirectConnections(
    selectedTableId,
    relationships,
  );

  return {
    isFocusActive: true,
    visibleTableIds: new Set([selectedTableId, ...tableIds]),
    visibleRelationshipIds: new Set(relationshipIds),
  };
}

export function isTableDimmed(tableId, focusState) {
  return Boolean(
    focusState?.isFocusActive && !focusState.visibleTableIds?.has(tableId),
  );
}

export function isRelationshipDimmed(relationshipId, focusState) {
  return Boolean(
    focusState?.isFocusActive &&
      !focusState.visibleRelationshipIds?.has(relationshipId),
  );
}
