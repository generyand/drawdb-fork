/**
 * Find the IDs of tables directly connected (one hop, incoming or outgoing) to
 * the selected table and the IDs of the relationships connecting them.
 *
 * Read-only: does not mutate the input relationships array or its items.
 * The selected table ID itself is excluded from `tableIds` because the caller
 * already knows it and includes it when rendering.
 *
 * @param {string|number|null|undefined} selectedTableId
 * @param {Array<{ id?: string|number, startTableId?: string|number, endTableId?: string|number }>} [relationships=[]]
 * @returns {{ tableIds: Set<string|number>, relationshipIds: Set<string|number> }}
 */
export function findDirectConnections(selectedTableId, relationships = []) {
  const tableIds = new Set();
  const relationshipIds = new Set();

  if (selectedTableId == null || !Array.isArray(relationships)) {
    return { tableIds, relationshipIds };
  }

  for (const relationship of relationships) {
    if (!relationship) continue;

    const isOutgoing = relationship.startTableId === selectedTableId;
    const isIncoming = relationship.endTableId === selectedTableId;

    if (!isOutgoing && !isIncoming) continue;

    if (relationship.id != null) {
      relationshipIds.add(relationship.id);
    }

    if (
      isOutgoing &&
      relationship.endTableId != null &&
      relationship.endTableId !== selectedTableId
    ) {
      tableIds.add(relationship.endTableId);
    }

    if (
      isIncoming &&
      relationship.startTableId != null &&
      relationship.startTableId !== selectedTableId
    ) {
      tableIds.add(relationship.startTableId);
    }
  }

  return { tableIds, relationshipIds };
}
