/**
 * Sample direct-connections contract for parallel development with DRA-1.
 * Shape: { tableIds: Array<string | number>, relationshipIds: Array<string | number> }
 *
 * Represents the campus equipment checkout diagram when `loans` is selected:
 * `loans`, `students`, `equipment`, and the two lines directly connecting them.
 */
export const SAMPLE_FOCUS_RESULT = {
  tableIds: ["tbl_loans", "tbl_students", "tbl_equipment"],
  relationshipIds: ["rel_loans_students", "rel_loans_equipment"],
};

export function getCanvasFocusState({
  isFocused,
  selectedTableId,
  directConnections = SAMPLE_FOCUS_RESULT,
}) {
  if (!isFocused || selectedTableId == null || selectedTableId === -1) {
    return {
      active: false,
      prominentTableIds: null,
      prominentRelationshipIds: null,
    };
  }

  const prominentTableIds = new Set(directConnections?.tableIds ?? []);
  prominentTableIds.add(selectedTableId);

  const prominentRelationshipIds = new Set(
    directConnections?.relationshipIds ?? [],
  );

  return {
    active: true,
    prominentTableIds,
    prominentRelationshipIds,
  };
}

export function isTableDimmed(tableId, focusState) {
  if (!focusState?.active) return false;
  return !focusState.prominentTableIds.has(tableId);
}

export function isRelationshipDimmed(relationshipId, focusState) {
  if (!focusState?.active) return false;
  return !focusState.prominentRelationshipIds.has(relationshipId);
}
