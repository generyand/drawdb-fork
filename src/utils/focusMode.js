import { ObjectType } from "../data/constants.js";

const INACTIVE_FOCUS_STATE = Object.freeze({
  isFocusActive: false,
  visibleTableIds: null,
  visibleRelationshipIds: null,
});

/**
 * Integration seam for DRA-1 (`src/utils/getDirectConnections.js`).
 *
 * Once DRA-1 lands, import `getDirectConnections` from `./getDirectConnections`
 * and use it as the default resolver here.
 *
 * Agreed signature:
 *   getDirectConnections(selectedTableId, relationships) => {
 *     tableIds: Array<string | number>,
 *     relationshipIds: Array<string | number>,
 *   }
 */
export function placeholderDirectConnectionsResolver() {
  return { tableIds: [], relationshipIds: [] };
}

/**
 * Returns the active direct-connections resolver.
 * Production always uses `placeholderDirectConnectionsResolver` until DRA-1 is wired in.
 * In Vite dev mode, a runtime sample resolver may be supplied via
 * `globalThis.__DRAWDB_FOCUS_RESOLVER__` to exercise the UI without baking fixture data
 * into production code.
 */
export function getDefaultFocusResolver() {
  if (
    import.meta.env?.DEV &&
    typeof globalThis.__DRAWDB_FOCUS_RESOLVER__ === "function"
  ) {
    return globalThis.__DRAWDB_FOCUS_RESOLVER__;
  }
  return placeholderDirectConnectionsResolver;
}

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
  resolveConnections = placeholderDirectConnectionsResolver,
}) {
  if (
    !focusEnabled ||
    selectedTableId === null ||
    selectedTableId === undefined ||
    selectedTableId === -1
  ) {
    return INACTIVE_FOCUS_STATE;
  }

  const result = resolveConnections(selectedTableId, relationships) ?? {};
  const connectedTableIds = Array.isArray(result.tableIds)
    ? result.tableIds
    : [];
  const connectedRelationshipIds = Array.isArray(result.relationshipIds)
    ? result.relationshipIds
    : [];

  return {
    isFocusActive: true,
    visibleTableIds: new Set([selectedTableId, ...connectedTableIds]),
    visibleRelationshipIds: new Set(connectedRelationshipIds),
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
