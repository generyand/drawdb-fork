import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { findDirectConnections } from "./directConnections.js";

function deepFreeze(value) {
  if (value && typeof value === "object") {
    Object.freeze(value);
    for (const prop of Object.values(value)) {
      deepFreeze(prop);
    }
  }
  return value;
}

function createCampusCheckoutDiagram() {
  return {
    tables: [
      { id: "clubs", name: "clubs" },
      { id: "students", name: "students" },
      { id: "loans", name: "loans" },
      { id: "equipment", name: "equipment" },
      { id: "categories", name: "categories" },
      { id: "announcements", name: "announcements" },
    ],
    relationships: [
      {
        id: "rel_students_clubs",
        name: "students_club_id_fk",
        startTableId: "students",
        endTableId: "clubs",
      },
      {
        id: "rel_loans_students",
        name: "loans_student_id_fk",
        startTableId: "loans",
        endTableId: "students",
      },
      {
        id: "rel_loans_equipment",
        name: "loans_equipment_id_fk",
        startTableId: "loans",
        endTableId: "equipment",
      },
      {
        id: "rel_equipment_categories",
        name: "equipment_category_id_fk",
        startTableId: "equipment",
        endTableId: "categories",
      },
    ],
  };
}

describe("findDirectConnections", () => {
  it("returns direct neighbors and connecting relationships for loans in campus checkout diagram, excluding two-hop tables", () => {
    const diagram = createCampusCheckoutDiagram();

    const result = findDirectConnections("loans", diagram.relationships);

    assert.deepEqual(result.tableIds, new Set(["students", "equipment"]));
    assert.deepEqual(
      result.relationshipIds,
      new Set(["rel_loans_students", "rel_loans_equipment"]),
    );
    assert.equal(result.tableIds.has("clubs"), false);
    assert.equal(result.tableIds.has("categories"), false);
    assert.equal(result.tableIds.has("loans"), false);
  });

  it("includes both incoming and outgoing one-hop relationships", () => {
    const diagram = createCampusCheckoutDiagram();

    const result = findDirectConnections("students", diagram.relationships);

    assert.deepEqual(result.tableIds, new Set(["loans", "clubs"]));
    assert.deepEqual(
      result.relationshipIds,
      new Set(["rel_loans_students", "rel_students_clubs"]),
    );
    assert.equal(result.tableIds.has("equipment"), false);
    assert.equal(result.tableIds.has("categories"), false);
  });

  it("returns empty collections for an isolated table without relationships", () => {
    const diagram = createCampusCheckoutDiagram();

    const result = findDirectConnections(
      "announcements",
      diagram.relationships,
    );

    assert.deepEqual(result.tableIds, new Set());
    assert.deepEqual(result.relationshipIds, new Set());
  });

  it("leaves the saved diagram untouched (read-only)", () => {
    const diagram = deepFreeze(createCampusCheckoutDiagram());
    const before = JSON.stringify(diagram);

    const result = findDirectConnections("loans", diagram.relationships);
    result.tableIds.add("mutated");
    result.relationshipIds.add("mutated_rel");

    assert.equal(JSON.stringify(diagram), before);
  });

  it("handles numeric ID 0 without treating it as missing", () => {
    const relationships = [
      { id: 0, startTableId: 1, endTableId: 0 },
      { id: 1, startTableId: 0, endTableId: 2 },
      { id: 2, startTableId: 2, endTableId: 3 },
    ];

    const result = findDirectConnections(0, relationships);

    assert.deepEqual(result.tableIds, new Set([1, 2]));
    assert.deepEqual(result.relationshipIds, new Set([0, 1]));
  });

  it("deduplicates table IDs when multiple relationships connect the same pair", () => {
    const relationships = [
      { id: "r1", startTableId: "loans", endTableId: "students" },
      { id: "r2", startTableId: "students", endTableId: "loans" },
    ];

    const result = findDirectConnections("loans", relationships);

    assert.deepEqual(result.tableIds, new Set(["students"]));
    assert.deepEqual(result.relationshipIds, new Set(["r1", "r2"]));
  });

  it("includes a self-referencing relationship without adding the selected table ID to tableIds", () => {
    const relationships = [
      { id: "r_self", startTableId: "categories", endTableId: "categories" },
    ];

    const result = findDirectConnections("categories", relationships);

    assert.deepEqual(result.tableIds, new Set());
    assert.deepEqual(result.relationshipIds, new Set(["r_self"]));
  });

  it("returns empty collections for nullish inputs", () => {
    assert.deepEqual(findDirectConnections(null, []), {
      tableIds: new Set(),
      relationshipIds: new Set(),
    });
    assert.deepEqual(findDirectConnections(undefined, null), {
      tableIds: new Set(),
      relationshipIds: new Set(),
    });
    assert.deepEqual(findDirectConnections("loans", undefined), {
      tableIds: new Set(),
      relationshipIds: new Set(),
    });
  });
});
