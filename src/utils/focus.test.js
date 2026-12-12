import test from "node:test";
import assert from "node:assert/strict";
import {
  SAMPLE_FOCUS_RESULT,
  getCanvasFocusState,
  isTableDimmed,
  isRelationshipDimmed,
} from "./focus.js";

const campusCheckoutDiagram = {
  tables: [
    { id: "tbl_loans", name: "loans" },
    { id: "tbl_students", name: "students" },
    { id: "tbl_equipment", name: "equipment" },
    { id: "tbl_clubs", name: "clubs" },
    { id: "tbl_categories", name: "categories" },
  ],
  relationships: [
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
  ],
};

test("canvas starts in normal full view when focus is off", () => {
  const focusState = getCanvasFocusState({
    isFocused: false,
    selectedTableId: "tbl_loans",
  });

  assert.equal(focusState.active, false);
  for (const table of campusCheckoutDiagram.tables) {
    assert.equal(isTableDimmed(table.id, focusState), false);
  }
  for (const rel of campusCheckoutDiagram.relationships) {
    assert.equal(isRelationshipDimmed(rel.id, focusState), false);
  }
});

test("turning focus on with loans selected keeps loans, students, equipment and their two connecting lines prominent and dims others", () => {
  const focusState = getCanvasFocusState({
    isFocused: true,
    selectedTableId: "tbl_loans",
    directConnections: SAMPLE_FOCUS_RESULT,
  });

  assert.equal(focusState.active, true);

  // Prominent tables
  assert.equal(isTableDimmed("tbl_loans", focusState), false);
  assert.equal(isTableDimmed("tbl_students", focusState), false);
  assert.equal(isTableDimmed("tbl_equipment", focusState), false);

  // Dimmed tables
  assert.equal(isTableDimmed("tbl_clubs", focusState), true);
  assert.equal(isTableDimmed("tbl_categories", focusState), true);

  // Prominent relationship lines
  assert.equal(isRelationshipDimmed("rel_loans_students", focusState), false);
  assert.equal(isRelationshipDimmed("rel_loans_equipment", focusState), false);

  // Dimmed relationship lines
  assert.equal(isRelationshipDimmed("rel_students_clubs", focusState), true);
  assert.equal(
    isRelationshipDimmed("rel_equipment_categories", focusState),
    true,
  );
});

test("turning focus off restores full canvas and leaves diagram data untouched", () => {
  const snapshotBefore = structuredClone(campusCheckoutDiagram);

  const focused = getCanvasFocusState({
    isFocused: true,
    selectedTableId: "tbl_loans",
  });
  assert.equal(focused.active, true);

  const restored = getCanvasFocusState({
    isFocused: false,
    selectedTableId: "tbl_loans",
  });
  assert.equal(restored.active, false);

  for (const table of campusCheckoutDiagram.tables) {
    assert.equal(isTableDimmed(table.id, restored), false);
  }
  for (const rel of campusCheckoutDiagram.relationships) {
    assert.equal(isRelationshipDimmed(rel.id, restored), false);
  }

  assert.deepEqual(campusCheckoutDiagram, snapshotBefore);
});

test("focus stays inactive when no table is selected", () => {
  for (const missingId of [null, undefined, -1]) {
    const focusState = getCanvasFocusState({
      isFocused: true,
      selectedTableId: missingId,
    });
    assert.equal(focusState.active, false);
    assert.equal(isTableDimmed("tbl_loans", focusState), false);
    assert.equal(isRelationshipDimmed("rel_loans_students", focusState), false);
  }
});
