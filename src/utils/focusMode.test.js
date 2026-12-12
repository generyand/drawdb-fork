import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { ObjectType } from "../data/constants.js";
import {
  computeFocusVisibility,
  isRelationshipDimmed,
  isTableDimmed,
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

// Expanded campus equipment diagram: 16 tables, 25 relationships.
// - loans: 6 direct neighbors, 6 direct relationships
// - courses: 2 direct neighbors, 2 direct relationships
const expandedCampusTables = [
  { id: "tbl_loans", name: "loans" },
  { id: "tbl_students", name: "students" },
  { id: "tbl_equipment", name: "equipment" },
  { id: "tbl_staff", name: "staff" },
  { id: "tbl_locations", name: "locations" },
  { id: "tbl_reservations", name: "reservations" },
  { id: "tbl_fines", name: "fines" },
  { id: "tbl_courses", name: "courses" },
  { id: "tbl_departments", name: "departments" },
  { id: "tbl_enrollments", name: "enrollments" },
  { id: "tbl_clubs", name: "clubs" },
  { id: "tbl_categories", name: "categories" },
  { id: "tbl_vendors", name: "vendors" },
  { id: "tbl_maintenance_logs", name: "maintenance_logs" },
  { id: "tbl_buildings", name: "buildings" },
  { id: "tbl_announcements", name: "announcements" },
];

const expandedCampusRelationships = [
  // 6 direct relationships touching loans (6 distinct neighbors)
  { id: "rel_01", startTableId: "tbl_loans", endTableId: "tbl_students" },
  { id: "rel_02", startTableId: "tbl_loans", endTableId: "tbl_equipment" },
  { id: "rel_03", startTableId: "tbl_loans", endTableId: "tbl_staff" },
  { id: "rel_04", startTableId: "tbl_loans", endTableId: "tbl_locations" },
  { id: "rel_05", startTableId: "tbl_reservations", endTableId: "tbl_loans" },
  { id: "rel_06", startTableId: "tbl_fines", endTableId: "tbl_loans" },
  // 2 direct relationships touching courses (2 distinct neighbors)
  { id: "rel_07", startTableId: "tbl_courses", endTableId: "tbl_departments" },
  { id: "rel_08", startTableId: "tbl_enrollments", endTableId: "tbl_courses" },
  // 17 other relationships (none touching loans or courses)
  { id: "rel_09", startTableId: "tbl_students", endTableId: "tbl_clubs" },
  { id: "rel_10", startTableId: "tbl_students", endTableId: "tbl_departments" },
  { id: "rel_11", startTableId: "tbl_enrollments", endTableId: "tbl_students" },
  {
    id: "rel_12",
    startTableId: "tbl_reservations",
    endTableId: "tbl_students",
  },
  {
    id: "rel_13",
    startTableId: "tbl_reservations",
    endTableId: "tbl_equipment",
  },
  { id: "rel_14", startTableId: "tbl_fines", endTableId: "tbl_students" },
  { id: "rel_15", startTableId: "tbl_equipment", endTableId: "tbl_categories" },
  { id: "rel_16", startTableId: "tbl_equipment", endTableId: "tbl_vendors" },
  { id: "rel_17", startTableId: "tbl_equipment", endTableId: "tbl_locations" },
  {
    id: "rel_18",
    startTableId: "tbl_maintenance_logs",
    endTableId: "tbl_equipment",
  },
  {
    id: "rel_19",
    startTableId: "tbl_maintenance_logs",
    endTableId: "tbl_staff",
  },
  {
    id: "rel_20",
    startTableId: "tbl_maintenance_logs",
    endTableId: "tbl_vendors",
  },
  { id: "rel_21", startTableId: "tbl_staff", endTableId: "tbl_departments" },
  { id: "rel_22", startTableId: "tbl_staff", endTableId: "tbl_locations" },
  { id: "rel_23", startTableId: "tbl_locations", endTableId: "tbl_buildings" },
  {
    id: "rel_24",
    startTableId: "tbl_departments",
    endTableId: "tbl_buildings",
  },
  { id: "rel_25", startTableId: "tbl_clubs", endTableId: "tbl_departments" },
];

describe("DRA-2 focus mode visibility", () => {
  it("AC1: starts in normal full view with nothing dimmed when focus is off", () => {
    const focusState = computeFocusVisibility({
      focusEnabled: false,
      selectedTableId: "tbl_loans",
      relationships: campusRelationships,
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
    });
    assert.equal(focused.isFocusActive, true);
    assert.equal(isTableDimmed("tbl_clubs", focused), true);

    const restored = computeFocusVisibility({
      focusEnabled: false,
      selectedTableId: "tbl_loans",
      relationships: campusRelationships,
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

  it("uses the real lookup when switching focus to students", () => {
    const focusState = computeFocusVisibility({
      focusEnabled: true,
      selectedTableId: "tbl_students",
      relationships: campusRelationships,
    });

    assert.deepEqual(
      focusState.visibleTableIds,
      new Set(["tbl_students", "tbl_loans", "tbl_clubs"]),
    );
    assert.deepEqual(
      focusState.visibleRelationshipIds,
      new Set(["rel_loans_students", "rel_students_clubs"]),
    );
  });

  it("DRA-3 expanded fixture: focusing loans keeps loans, 6 direct neighbors, and 6 lines prominent", () => {
    const focusState = computeFocusVisibility({
      focusEnabled: true,
      selectedTableId: "tbl_loans",
      relationships: expandedCampusRelationships,
    });

    assert.equal(focusState.isFocusActive, true);
    const prominentTables = expandedCampusTables.filter(
      (table) => !isTableDimmed(table.id, focusState),
    );
    const prominentRels = expandedCampusRelationships.filter(
      (rel) => !isRelationshipDimmed(rel.id, focusState),
    );

    assert.equal(prominentTables.length, 7);
    assert.equal(prominentRels.length, 6);
    assert.deepEqual(
      new Set(prominentTables.map((t) => t.name)),
      new Set([
        "loans",
        "students",
        "equipment",
        "staff",
        "locations",
        "reservations",
        "fines",
      ]),
    );
  });

  it("DRA-3 expanded fixture: focusing courses keeps courses, 2 direct neighbors, and 2 lines prominent", () => {
    const focusState = computeFocusVisibility({
      focusEnabled: true,
      selectedTableId: "tbl_courses",
      relationships: expandedCampusRelationships,
    });

    assert.equal(focusState.isFocusActive, true);
    const prominentTables = expandedCampusTables.filter(
      (table) => !isTableDimmed(table.id, focusState),
    );
    const prominentRels = expandedCampusRelationships.filter(
      (rel) => !isRelationshipDimmed(rel.id, focusState),
    );

    assert.equal(prominentTables.length, 3);
    assert.equal(prominentRels.length, 2);
    assert.deepEqual(
      new Set(prominentTables.map((t) => t.name)),
      new Set(["courses", "departments", "enrollments"]),
    );
  });

  it("DRA-3 expanded fixture: turning focus off restores all 16 tables and 25 relationships without mutating data", () => {
    const tablesSnapshot = structuredClone(expandedCampusTables);
    const relationshipsSnapshot = structuredClone(expandedCampusRelationships);

    const focused = computeFocusVisibility({
      focusEnabled: true,
      selectedTableId: "tbl_loans",
      relationships: expandedCampusRelationships,
    });
    assert.equal(focused.isFocusActive, true);

    const restored = computeFocusVisibility({
      focusEnabled: false,
      selectedTableId: "tbl_loans",
      relationships: expandedCampusRelationships,
    });
    assert.equal(restored.isFocusActive, false);

    const visibleTables = expandedCampusTables.filter(
      (table) => !isTableDimmed(table.id, restored),
    );
    const visibleRels = expandedCampusRelationships.filter(
      (rel) => !isRelationshipDimmed(rel.id, restored),
    );

    assert.equal(visibleTables.length, 16);
    assert.equal(visibleRels.length, 25);
    assert.deepEqual(expandedCampusTables, tablesSnapshot);
    assert.deepEqual(expandedCampusRelationships, relationshipsSnapshot);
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
