import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ObjectType } from "../data/constants.js";
import {
  computeFocusVisibility,
  isRelationshipDimmed,
  isTableDimmed,
  placeholderDirectConnectionsResolver,
  resolveSelectedTableId,
} from "./focusMode.js";

// Sample campus equipment checkout diagram topology for testing:
// loans -> students, loans -> equipment; clubs and categories are two hops away.
const campusTables = [
  { id: "tbl_loans", name: "loans" },
  { id: "tbl_students", name: "students" },
  { id: "tbl_equipment", name: "equipment" },
  { id: "tbl_clubs", name: "clubs" },
  { id: "tbl_categories", name: "categories" },
];

const campusRelationships = [
  {
    id: "rel_loans_students",
    name: "loans_student_id_fk",
    startTableId: "tbl_loans",
    endTableId: "tbl_students",
  },
  {
    id: "rel_loans_equipment",
    name: "loans_equipment_id_fk",
    startTableId: "tbl_loans",
    endTableId: "tbl_equipment",
  },
  {
    id: "rel_students_clubs",
    name: "students_club_id_fk",
    startTableId: "tbl_students",
    endTableId: "tbl_clubs",
  },
  {
    id: "rel_equipment_categories",
    name: "equipment_category_id_fk",
    startTableId: "tbl_equipment",
    endTableId: "tbl_categories",
  },
];

// Sample resolver matching DRA-1's agreed signature:
// getDirectConnections(selectedTableId, relationships) => { tableIds, relationshipIds }
// Note: Does not include selectedTableId in tableIds; the UI adds it to the visible set.
function sampleCampusDirectConnections(selectedTableId) {
  if (selectedTableId === "tbl_loans") {
    return {
      tableIds: ["tbl_students", "tbl_equipment"],
      relationshipIds: ["rel_loans_students", "rel_loans_equipment"],
    };
  }
  if (selectedTableId === "tbl_students") {
    return {
      tableIds: ["tbl_loans", "tbl_clubs"],
      relationshipIds: ["rel_loans_students", "rel_students_clubs"],
    };
  }
  return { tableIds: [], relationshipIds: [] };
}

describe("DRA-2 focus mode visibility", () => {
  it("AC1: starts in normal full view with nothing dimmed when focus is off", () => {
    const focusState = computeFocusVisibility({
      focusEnabled: false,
      selectedTableId: "tbl_loans",
      relationships: campusRelationships,
      resolveConnections: sampleCampusDirectConnections,
    });

    assert.equal(focusState.isFocusActive, false);
    for (const table of campusTables) {
      assert.equal(isTableDimmed(table.id, focusState), false);
    }
    for (const rel of campusRelationships) {
      assert.equal(isRelationshipDimmed(rel.id, focusState), false);
    }
  });

  it("AC1 edge case: stays in full view when focus is on but no table is selected", () => {
    const focusState = computeFocusVisibility({
      focusEnabled: true,
      selectedTableId: null,
      relationships: campusRelationships,
      resolveConnections: sampleCampusDirectConnections,
    });

    assert.equal(focusState.isFocusActive, false);
    assert.equal(isTableDimmed("tbl_loans", focusState), false);
    assert.equal(isRelationshipDimmed("rel_loans_students", focusState), false);
  });

  it("AC2: focusing loans keeps loans, students, equipment and their two links prominent and dims clubs, categories, and two-hop links", () => {
    const focusState = computeFocusVisibility({
      focusEnabled: true,
      selectedTableId: "tbl_loans",
      relationships: campusRelationships,
      resolveConnections: sampleCampusDirectConnections,
    });

    assert.equal(focusState.isFocusActive, true);

    // Prominent tables (selectedTableId added by UI + resolver tableIds)
    assert.equal(isTableDimmed("tbl_loans", focusState), false);
    assert.equal(isTableDimmed("tbl_students", focusState), false);
    assert.equal(isTableDimmed("tbl_equipment", focusState), false);

    // Dimmed tables (two hops away)
    assert.equal(isTableDimmed("tbl_clubs", focusState), true);
    assert.equal(isTableDimmed("tbl_categories", focusState), true);

    // Prominent direct relationships
    assert.equal(isRelationshipDimmed("rel_loans_students", focusState), false);
    assert.equal(
      isRelationshipDimmed("rel_loans_equipment", focusState),
      false,
    );

    // Dimmed non-direct relationships
    assert.equal(isRelationshipDimmed("rel_students_clubs", focusState), true);
    assert.equal(
      isRelationshipDimmed("rel_equipment_categories", focusState),
      true,
    );
  });

  it("AC3: turning focus off restores the full canvas and leaves diagram data untouched", () => {
    const tablesSnapshot = structuredClone(campusTables);
    const relationshipsSnapshot = structuredClone(campusRelationships);

    const focused = computeFocusVisibility({
      focusEnabled: true,
      selectedTableId: "tbl_loans",
      relationships: campusRelationships,
      resolveConnections: sampleCampusDirectConnections,
    });
    assert.equal(focused.isFocusActive, true);
    assert.equal(isTableDimmed("tbl_clubs", focused), true);

    const restored = computeFocusVisibility({
      focusEnabled: false,
      selectedTableId: "tbl_loans",
      relationships: campusRelationships,
      resolveConnections: sampleCampusDirectConnections,
    });
    assert.equal(restored.isFocusActive, false);
    for (const table of campusTables) {
      assert.equal(isTableDimmed(table.id, restored), false);
    }
    for (const rel of campusRelationships) {
      assert.equal(isRelationshipDimmed(rel.id, restored), false);
    }

    assert.deepEqual(campusTables, tablesSnapshot);
    assert.deepEqual(campusRelationships, relationshipsSnapshot);
  });

  it("production placeholder resolver contains no fixture data and keeps only selected table visible", () => {
    const raw = placeholderDirectConnectionsResolver(
      "tbl_loans",
      campusRelationships,
    );
    assert.deepEqual(raw, { tableIds: [], relationshipIds: [] });

    const focusState = computeFocusVisibility({
      focusEnabled: true,
      selectedTableId: "tbl_loans",
      relationships: campusRelationships,
    });
    assert.equal(focusState.isFocusActive, true);
    assert.equal(isTableDimmed("tbl_loans", focusState), false);
    assert.equal(isTableDimmed("tbl_students", focusState), true);
    assert.equal(isRelationshipDimmed("rel_loans_students", focusState), true);
  });

  it("resolveSelectedTableId resolves valid table selections and returns null otherwise", () => {
    assert.equal(
      resolveSelectedTableId(
        { element: ObjectType.TABLE, id: "tbl_loans" },
        campusTables,
      ),
      "tbl_loans",
    );
    assert.equal(
      resolveSelectedTableId(
        { element: ObjectType.TABLE, id: "missing_id" },
        campusTables,
      ),
      null,
    );
    assert.equal(
      resolveSelectedTableId(
        { element: ObjectType.NOTE, id: "tbl_loans" },
        campusTables,
      ),
      null,
    );
    assert.equal(
      resolveSelectedTableId(
        { element: ObjectType.NONE, id: -1 },
        campusTables,
      ),
      null,
    );

    const numericTables = [{ id: 42, name: "loans" }];
    assert.equal(
      resolveSelectedTableId(
        { element: ObjectType.TABLE, id: "42" },
        numericTables,
      ),
      42,
    );
  });
});
