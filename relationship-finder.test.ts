/**
 * RELATIONSHIP FINDER - TEST SUITE
 * Unit tests and integration tests for the relationship finder module
 */

import {
  findRelationship,
  findAllRelationships,
  getSiblings,
  getCousins,
  areRelated,
  getRelationshipDistance,
  pathToNaturalLanguage,
} from "./relationship-finder";
import { type FamilyMember } from "@shared/schema";

// ============================================================================
// TEST DATA
// ============================================================================

/**
 * Create a test family structure
 * Structure:
 *
 *              Ram (1)  ─── Sita (2)
 *               │
 *    ┌──────────┼──────────┐
 *    │          │          │
 * Ashok(3)    Rajesh(7)  Others...
 *   ⊗─Priya(4) ⊗─Anjali(8)
 *    │          │
 * ┌──┼──┐       │
 * │  │  │       │
 * John Jane   Ravi
 * (5) (6)    (9)
 */
function createTestFamily(): FamilyMember[] {
  return [
    // Generation 1: Grandparents
    {
      id: 1,
      firstName: "Ram",
      lastName: "Pandey",
      gender: "male",
      fatherId: null,
      motherId: null,
      spouseId: 2,
      userId: 1,
      birthDate: null,
      deathDate: null,
      photoUrl: null,
      description: null,
      createdAt: new Date(),
    },
    {
      id: 2,
      firstName: "Sita",
      lastName: "Pandey",
      gender: "female",
      fatherId: null,
      motherId: null,
      spouseId: 1,
      userId: 1,
      birthDate: null,
      deathDate: null,
      photoUrl: null,
      description: null,
      createdAt: new Date(),
    },

    // Generation 2: Parents
    {
      id: 3,
      firstName: "Ashok",
      lastName: "Pandey",
      gender: "male",
      fatherId: 1,
      motherId: 2,
      spouseId: 4,
      userId: 1,
      birthDate: null,
      deathDate: null,
      photoUrl: null,
      description: null,
      createdAt: new Date(),
    },
    {
      id: 4,
      firstName: "Priya",
      lastName: "Pandey",
      gender: "female",
      fatherId: null,
      motherId: null,
      spouseId: 3,
      userId: 1,
      birthDate: null,
      deathDate: null,
      photoUrl: null,
      description: null,
      createdAt: new Date(),
    },

    // Generation 2: Uncle
    {
      id: 7,
      firstName: "Rajesh",
      lastName: "Pandey",
      gender: "male",
      fatherId: 1,
      motherId: 2,
      spouseId: 8,
      userId: 1,
      birthDate: null,
      deathDate: null,
      photoUrl: null,
      description: null,
      createdAt: new Date(),
    },
    {
      id: 8,
      firstName: "Anjali",
      lastName: "Pandey",
      gender: "female",
      fatherId: null,
      motherId: null,
      spouseId: 7,
      userId: 1,
      birthDate: null,
      deathDate: null,
      photoUrl: null,
      description: null,
      createdAt: new Date(),
    },

    // Generation 3: Current
    {
      id: 5,
      firstName: "John",
      lastName: "Pandey",
      gender: "male",
      fatherId: 3,
      motherId: 4,
      spouseId: null,
      userId: 1,
      birthDate: null,
      deathDate: null,
      photoUrl: null,
      description: null,
      createdAt: new Date(),
    },
    {
      id: 6,
      firstName: "Jane",
      lastName: "Pandey",
      gender: "female",
      fatherId: 3,
      motherId: 4,
      spouseId: null,
      userId: 1,
      birthDate: null,
      deathDate: null,
      photoUrl: null,
      description: null,
      createdAt: new Date(),
    },

    // Generation 3: Cousin (Rajesh's child)
    {
      id: 9,
      firstName: "Ravi",
      lastName: "Pandey",
      gender: "male",
      fatherId: 7,
      motherId: 8,
      spouseId: null,
      userId: 1,
      birthDate: null,
      deathDate: null,
      photoUrl: null,
      description: null,
      createdAt: new Date(),
    },
  ];
}

// ============================================================================
// TEST SUITE
// ============================================================================

interface TestResult {
  name: string;
  passed: boolean;
  error?: string;
  actual?: any;
  expected?: any;
}

const results: TestResult[] = [];

function test(name: string, fn: () => boolean | void): void {
  try {
    const passed = fn() !== false;
    results.push({ name, passed });
    console.log(`${passed ? "✓" : "✗"} ${name}`);
  } catch (error) {
    results.push({
      name,
      passed: false,
      error: String(error),
    });
    console.log(`✗ ${name}: ${error}`);
  }
}

function assertEquals<T>(actual: T, expected: T): boolean {
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error(`Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
  return true;
}

function assertTrue(value: any): boolean {
  if (!value) throw new Error("Expected true");
  return true;
}

function assertFalse(value: any): boolean {
  if (value) throw new Error("Expected false");
  return true;
}

function assertNull(value: any): boolean {
  if (value !== null && value !== undefined) throw new Error("Expected null");
  return true;
}

function assertNotNull(value: any): boolean {
  if (value === null || value === undefined) throw new Error("Expected not null");
  return true;
}

// ============================================================================
// TEST CASES
// ============================================================================

export function runTests(): boolean {
  const members = createTestFamily();

  console.log("\n========== RELATIONSHIP FINDER TEST SUITE ==========\n");

  // ─────────────────────────────────────────────────────────────────────────
  // BASIC RELATIONSHIPS
  // ─────────────────────────────────────────────────────────────────────────

  console.log("\n--- Basic Relationships ---");

  test("Father relationship", () => {
    const result = findRelationship(5, 3, members); // John → Ashok
    return (
      result?.relationship === "Father" &&
      assertEquals(result?.path, ["father"])
    );
  });

  test("Mother relationship", () => {
    const result = findRelationship(5, 4, members); // John → Priya
    return (
      result?.relationship === "Mother" &&
      assertEquals(result?.path, ["mother"])
    );
  });

  test("Grandfather relationship", () => {
    const result = findRelationship(5, 1, members); // John → Ram
    return (
      result?.relationship === "Grandfather" &&
      assertEquals(result?.path, ["father", "father"])
    );
  });

  test("Grandmother relationship", () => {
    const result = findRelationship(5, 2, members); // John → Sita
    return (
      result?.relationship === "Grandmother" &&
      assertEquals(result?.path, ["father", "mother"])
    );
  });

  test("Sister relationship", () => {
    const result = findRelationship(5, 6, members); // John → Jane
    return (
      result?.relationship === "Sister" &&
      assertEquals(result?.path, ["father", "child"])
    );
  });

  test("Uncle relationship", () => {
    const result = findRelationship(5, 7, members); // John → Rajesh
    return (
      result?.relationship === "Uncle" &&
      assertEquals(result?.path, ["father", "father", "child"])
    );
  });

  test("Cousin relationship", () => {
    const result = findRelationship(5, 9, members); // John → Ravi
    return (
      result?.relationship === "Cousin" &&
      assertEquals(result?.path, ["father", "father", "child", "child"])
    );
  });

  // ─────────────────────────────────────────────────────────────────────────
  // GENDER HANDLING
  // ─────────────────────────────────────────────────────────────────────────

  console.log("\n--- Gender Handling ---");

  test("Son label for male child", () => {
    const result = findRelationship(3, 5, members); // Ashok → John
    return result?.relationship === "Son";
  });

  test("Daughter label for female child", () => {
    const result = findRelationship(3, 6, members); // Ashok → Jane
    return result?.relationship === "Daughter";
  });

  test("Brother label for male sibling", () => {
    const result = findRelationship(6, 5, members); // Jane → John
    return result?.relationship === "Brother";
  });

  // ─────────────────────────────────────────────────────────────────────────
  // EDGE CASES
  // ─────────────────────────────────────────────────────────────────────────

  console.log("\n--- Edge Cases ---");

  test("Self relationship", () => {
    const result = findRelationship(5, 5, members); // John → John
    return (
      result?.relationship === "Self" &&
      assertEquals(result?.path, [])
    );
  });

  test("Non-existent person returns null", () => {
    const result = findRelationship(5, 999, members); // John → Nobody
    return assertNull(result);
  });

  test("Unrelated people return null", () => {
    // Create two separate family trees
    const twoTrees: FamilyMember[] = [
      ...members,
      {
        id: 100,
        firstName: "Unrelated",
        lastName: "Person",
        gender: "male",
        fatherId: null,
        motherId: null,
        spouseId: null,
        userId: 1,
        birthDate: null,
        deathDate: null,
        photoUrl: null,
        description: null,
        createdAt: new Date(),
      },
    ];

    const result = findRelationship(5, 100, twoTrees); // John → Unrelated
    return assertNull(result);
  });

  // ─────────────────────────────────────────────────────────────────────────
  // HELPER FUNCTIONS
  // ─────────────────────────────────────────────────────────────────────────

  console.log("\n--- Helper Functions ---");

  test("getSiblings finds all siblings", () => {
    const siblings = getSiblings(5, members); // John's siblings
    return (
      siblings.length === 1 &&
      siblings[0].id === 6 // Jane
    );
  });

  test("getSiblings for only child returns empty", () => {
    const siblings = getSiblings(9, members); // Ravi (only child)
    return siblings.length === 0;
  });

  test("getCousins finds all cousins", () => {
    const cousins = getCousins(5, members); // John's cousins
    return (
      cousins.length === 1 &&
      cousins[0].id === 9 // Ravi
    );
  });

  test("areRelated returns true for related people", () => {
    return assertTrue(areRelated(5, 1, members)); // John related to Ram
  });

  test("areRelated returns false for unrelated people", () => {
    const unrelated: FamilyMember[] = [...members, {
      id: 100,
      firstName: "X",
      lastName: "Y",
      gender: "male",
      fatherId: null,
      motherId: null,
      spouseId: null,
      userId: 1,
      birthDate: null,
      deathDate: null,
      photoUrl: null,
      description: null,
      createdAt: new Date(),
    }];
    return assertFalse(areRelated(5, 100, unrelated)); // John not related to X
  });

  test("getRelationshipDistance returns correct value", () => {
    const distance = getRelationshipDistance(5, 1, members); // John to Ram
    return distance === 2; // father, father
  });

  test("getRelationshipDistance returns -1 for no relationship", () => {
    const unrelated: FamilyMember[] = [...members, {
      id: 100,
      firstName: "X",
      lastName: "Y",
      gender: "male",
      fatherId: null,
      motherId: null,
      spouseId: null,
      userId: 1,
      birthDate: null,
      deathDate: null,
      photoUrl: null,
      description: null,
      createdAt: new Date(),
    }];
    const distance = getRelationshipDistance(5, 100, unrelated);
    return distance === -1;
  });

  // ─────────────────────────────────────────────────────────────────────────
  // NATURAL LANGUAGE
  // ─────────────────────────────────────────────────────────────────────────

  console.log("\n--- Natural Language Conversion ---");

  test("Convert single step path", () => {
    const sentence = pathToNaturalLanguage(["father"]);
    return sentence === "Your father";
  });

  test("Convert multi-step path", () => {
    const sentence = pathToNaturalLanguage(["father", "father"]);
    return sentence === "Your father's father";
  });

  test("Convert complex path", () => {
    const sentence = pathToNaturalLanguage(["father", "father", "child"]);
    return sentence === "Your father's father's child";
  });

  // ─────────────────────────────────────────────────────────────────────────
  // BATCH OPERATIONS
  // ─────────────────────────────────────────────────────────────────────────

  console.log("\n--- Batch Operations ---");

  test("findAllRelationships returns all relatives", () => {
    const allRels = findAllRelationships(5, members); // John's all relationships
    // Should have relationships with everyone except himself
    return allRels.size === members.length - 1;
  });

  test("findAllRelationships has correct labels", () => {
    const allRels = findAllRelationships(5, members);
    const grandfather = Array.from(allRels.values()).find(
      (r) => r.relationship === "Grandfather"
    );
    return assertNotNull(grandfather);
  });

  // ─────────────────────────────────────────────────────────────────────────
  // OUTPUT FORMAT
  // ─────────────────────────────────────────────────────────────────────────

  console.log("\n--- Output Format ---");

  test("Result includes all required fields", () => {
    const result = findRelationship(5, 3, members);
    return (
      assertNotNull(result) &&
      "relationship" in result! &&
      "path" in result! &&
      "sentence" in result! &&
      "targetGender" in result!
    );
  });

  test("Sentence format is correct", () => {
    const result = findRelationship(5, 3, members);
    return result?.sentence.includes("Ashok Pandey is your");
  });

  test("Target gender is preserved", () => {
    const result = findRelationship(5, 3, members); // John → Ashok (male)
    return result?.targetGender === "male";
  });

  // ─────────────────────────────────────────────────────────────────────────
  // PRINT SUMMARY
  // ─────────────────────────────────────────────────────────────────────────

  console.log("\n========== TEST SUMMARY ==========\n");

  const passed = results.filter((r) => r.passed).length;
  const total = results.length;
  const percentage = ((passed / total) * 100).toFixed(1);

  console.log(`Passed: ${passed}/${total} (${percentage}%)`);

  if (passed === total) {
    console.log("✓ All tests passed!");
  } else {
    console.log("\nFailed tests:");
    results
      .filter((r) => !r.passed)
      .forEach((r) => {
        console.log(`  ✗ ${r.name}`);
        if (r.error) console.log(`    Error: ${r.error}`);
      });
  }

  console.log("\n");

  return passed === total;
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests();
}
