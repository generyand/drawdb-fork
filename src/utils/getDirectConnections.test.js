import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getDirectConnections } from "./getDirectConnections.js";

const campusCheckoutRelationships = [
  {
    id: "rel-students-clubs",
    name: "fk_students_club_id",
    startTableId: "students",
    endTableId: "clubs",
  },
  {
    id: "rel-loans-students",
    name: "fk_loans_student_id",
    startTableId: "loans",
    endTableId: "students",
  },
  {
    id: "rel-loans-equipment",
    name: "fk_loans_equipment_id",
    startTableId: "loans",
    endTableId: "equipment",
  },
  {
    id: "rel-equipment-categories",
    name: "fk_equipment_category_id",
    startTableId: "equipment",
    endTableId: "categories",
  },
];

describe("getDirectConnections", () => {
  it("returns only 1-hop neighbors and connecting relationships for loans in the campus checkout topology", () => {
    const result = getDirectConnections("loans", campusCheckoutRelationships);

    assert.deepEqual(result, {
      tableIds: ["students", "equipment"],
      relationshipIds: ["rel-loans-students", "rel-loans-equipment"],
    });
    assert.equal(result.tableIds.includes("clubs"), false);
    assert.equal(result.tableIds.includes("categories"), false);
    assert.equal(result.tableIds.includes("loans"), false);
  });

  it("includes both incoming and outgoing direct relationships", () => {
    const result = getDirectConnections(
      "students",
      campusCheckoutRelationships,
    );

    assert.deepEqual(result, {
      tableIds: ["clubs", "loans"],
      relationshipIds: ["rel-students-clubs", "rel-loans-students"],
    });
  });

  it("returns empty collections for an isolated table or missing inputs", () => {
    assert.deepEqual(
      getDirectConnections("announcements", campusCheckoutRelationships),
      {
        tableIds: [],
        relationshipIds: [],
      },
    );
    assert.deepEqual(getDirectConnections("loans", []), {
      tableIds: [],
      relationshipIds: [],
    });
    assert.deepEqual(getDirectConnections(null, campusCheckoutRelationships), {
      tableIds: [],
      relationshipIds: [],
    });
    assert.deepEqual(getDirectConnections("loans", null), {
      tableIds: [],
      relationshipIds: [],
    });
  });

  it("excludes the selected table ID from tableIds even for self-relationships while keeping the relationship ID", () => {
    const relationships = [
      {
        id: "rel-self",
        startTableId: "employees",
        endTableId: "employees",
      },
      {
        id: "rel-dept",
        startTableId: "employees",
        endTableId: "departments",
      },
    ];

    assert.deepEqual(getDirectConnections("employees", relationships), {
      tableIds: ["departments"],
      relationshipIds: ["rel-self", "rel-dept"],
    });
  });

  it("returns unique tableIds and relationshipIds when multiple relationships connect the same neighbor", () => {
    const relationships = [
      {
        id: "rel-borrower",
        startTableId: "loans",
        endTableId: "students",
      },
      {
        id: "rel-approver",
        startTableId: "students",
        endTableId: "loans",
      },
      {
        id: "rel-borrower",
        startTableId: "loans",
        endTableId: "students",
      },
    ];

    assert.deepEqual(getDirectConnections("loans", relationships), {
      tableIds: ["students"],
      relationshipIds: ["rel-borrower", "rel-approver"],
    });
  });

  it("handles numeric ID 0 without treating it as missing", () => {
    const relationships = [
      { id: 0, startTableId: 0, endTableId: 1 },
      { id: 1, startTableId: 2, endTableId: 0 },
    ];

    assert.deepEqual(getDirectConnections(0, relationships), {
      tableIds: [1, 2],
      relationshipIds: [0, 1],
    });
  });

  it("does not mutate the relationships array or its items", () => {
    const relationships = campusCheckoutRelationships.map((rel) =>
      Object.freeze({ ...rel }),
    );
    Object.freeze(relationships);
    const snapshot = structuredClone(campusCheckoutRelationships);

    const result = getDirectConnections("loans", relationships);

    assert.deepEqual(relationships, snapshot);
    assert.deepEqual(result.tableIds, ["students", "equipment"]);
  });
});
