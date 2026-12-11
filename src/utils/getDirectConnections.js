export function getDirectConnections(selectedTableId, relationships) {
  if (selectedTableId == null || !Array.isArray(relationships)) {
    return { tableIds: [], relationshipIds: [] };
  }

  const tableIds = new Set();
  const relationshipIds = new Set();

  for (const relationship of relationships) {
    if (!relationship) continue;

    const isStart = relationship.startTableId === selectedTableId;
    const isEnd = relationship.endTableId === selectedTableId;

    if (!isStart && !isEnd) continue;

    if (relationship.id != null) {
      relationshipIds.add(relationship.id);
    }

    if (
      isStart &&
      relationship.endTableId != null &&
      relationship.endTableId !== selectedTableId
    ) {
      tableIds.add(relationship.endTableId);
    }

    if (
      isEnd &&
      relationship.startTableId != null &&
      relationship.startTableId !== selectedTableId
    ) {
      tableIds.add(relationship.startTableId);
    }
  }

  return {
    tableIds: Array.from(tableIds),
    relationshipIds: Array.from(relationshipIds),
  };
}
