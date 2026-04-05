/**
 * RELATIONSHIP FINDER - Core Implementation
 * BFS algorithm to find the shortest path and relationship label
 * between any two family members in a family tree.
 */

import { FamilyMember } from "@shared/schema";

// ============================================================================
// TYPES
// ============================================================================

export type RelationshipStep = "father" | "mother" | "spouse" | "child";
export type RelationshipPath = RelationshipStep[];

export interface RelationshipResult {
  relationship: string;
  path: RelationshipPath;
  sentence: string;
  targetGender: string;
}

// ============================================================================
// RELATIONSHIP MAP
// ============================================================================

/**
 * Maps a path signature to a relationship label.
 * Key format: comma-separated steps, e.g. "father" or "father,father"
 * Value: [maleLabel, femaleLabel, neutralLabel]
 */
const relationshipMap: Record<string, [string, string, string]> = {
  // ==========================================
  // SELF
  // ==========================================
  "": ["Self", "Self", "Self"],

  // ==========================================
  // DIRECT PARENTS
  // ==========================================
  father: ["Father", "Father", "Parent"],
  mother: ["Mother", "Mother", "Parent"],

  // ==========================================
  // DIRECT CHILDREN
  // ==========================================
  child: ["Son", "Daughter", "Child"],

  // ==========================================
  // SPOUSE
  // ==========================================
  spouse: ["Husband", "Wife", "Spouse"],

  // ==========================================
  // GRANDPARENTS
  // ==========================================
  "father,father": ["Grandfather", "Grandfather", "Grandparent"],
  "father,mother": ["Grandmother", "Grandmother", "Grandparent"],
  "mother,father": ["Grandfather", "Grandfather", "Grandparent"],
  "mother,mother": ["Grandmother", "Grandmother", "Grandparent"],

  // ==========================================
  // GRANDCHILDREN
  // ==========================================
  "child,child": ["Grandson", "Granddaughter", "Grandchild"],

  // ==========================================
  // SIBLINGS
  // ==========================================
  "father,child": ["Brother", "Sister", "Sibling"],
  "mother,child": ["Brother", "Sister", "Sibling"],

  // ==========================================
  // UNCLE / AUNT (parent's sibling)
  // ==========================================
  "father,father,child": ["Uncle", "Aunt", "Uncle/Aunt"],
  "father,mother,child": ["Uncle", "Aunt", "Uncle/Aunt"],
  "mother,father,child": ["Uncle", "Aunt", "Uncle/Aunt"],
  "mother,mother,child": ["Uncle", "Aunt", "Uncle/Aunt"],

  // ==========================================
  // UNCLE / AUNT BY MARRIAGE (parent's sibling's spouse)
  // ==========================================
  "father,father,child,spouse": ["Uncle", "Aunt", "Uncle/Aunt"],
  "father,mother,child,spouse": ["Uncle", "Aunt", "Uncle/Aunt"],
  "mother,father,child,spouse": ["Uncle", "Aunt", "Uncle/Aunt"],
  "mother,mother,child,spouse": ["Uncle", "Aunt", "Uncle/Aunt"],

  // ==========================================
  // NEPHEW / NIECE (sibling's child)
  // ==========================================
  "father,child,child": ["Nephew", "Niece", "Nephew/Niece"],
  "mother,child,child": ["Nephew", "Niece", "Nephew/Niece"],

  // ==========================================
  // COUSIN (parent's sibling's child)
  // ==========================================
  "father,father,child,child": ["Cousin", "Cousin", "Cousin"],
  "father,mother,child,child": ["Cousin", "Cousin", "Cousin"],
  "mother,father,child,child": ["Cousin", "Cousin", "Cousin"],
  "mother,mother,child,child": ["Cousin", "Cousin", "Cousin"],

  // ==========================================
  // GREAT-GRANDPARENTS
  // ==========================================
  "father,father,father": [
    "Great-grandfather",
    "Great-grandfather",
    "Great-grandparent",
  ],
  "father,father,mother": [
    "Great-grandmother",
    "Great-grandmother",
    "Great-grandparent",
  ],
  "father,mother,father": [
    "Great-grandfather",
    "Great-grandfather",
    "Great-grandparent",
  ],
  "father,mother,mother": [
    "Great-grandmother",
    "Great-grandmother",
    "Great-grandparent",
  ],
  "mother,father,father": [
    "Great-grandfather",
    "Great-grandfather",
    "Great-grandparent",
  ],
  "mother,father,mother": [
    "Great-grandmother",
    "Great-grandmother",
    "Great-grandparent",
  ],
  "mother,mother,father": [
    "Great-grandfather",
    "Great-grandfather",
    "Great-grandparent",
  ],
  "mother,mother,mother": [
    "Great-grandmother",
    "Great-grandmother",
    "Great-grandparent",
  ],

  // ==========================================
  // GREAT-GRANDCHILDREN
  // ==========================================
  "child,child,child": [
    "Great-grandson",
    "Great-granddaughter",
    "Great-grandchild",
  ],

  // ==========================================
  // IN-LAWS: PARENT-IN-LAW (spouse's parents)
  // ==========================================
  "spouse,father": ["Father-in-law", "Father-in-law", "Parent-in-law"],
  "spouse,mother": ["Mother-in-law", "Mother-in-law", "Parent-in-law"],

  // ==========================================
  // IN-LAWS: CHILD-IN-LAW (child's spouse)
  // ==========================================
  "child,spouse": ["Son-in-law", "Daughter-in-law", "Child-in-law"],

  // ==========================================
  // IN-LAWS: SIBLING-IN-LAW
  // (spouse's siblings OR sibling's spouse)
  // ==========================================
  // Spouse's brother/sister (via spouse's parent)
  "spouse,father,child": [
    "Brother-in-law",
    "Sister-in-law",
    "Sibling-in-law",
  ],
  "spouse,mother,child": [
    "Brother-in-law",
    "Sister-in-law",
    "Sibling-in-law",
  ],
  // Sibling's spouse (via parent's child)
  "father,child,spouse": [
    "Brother-in-law",
    "Sister-in-law",
    "Sibling-in-law",
  ],
  "mother,child,spouse": [
    "Brother-in-law",
    "Sister-in-law",
    "Sibling-in-law",
  ],

  // ==========================================
  // IN-LAWS: GRANDPARENT-IN-LAW (spouse's grandparents)
  // ==========================================
  "spouse,father,father": [
    "Grandfather-in-law",
    "Grandfather-in-law",
    "Grandparent-in-law",
  ],
  "spouse,father,mother": [
    "Grandmother-in-law",
    "Grandmother-in-law",
    "Grandparent-in-law",
  ],
  "spouse,mother,father": [
    "Grandfather-in-law",
    "Grandfather-in-law",
    "Grandparent-in-law",
  ],
  "spouse,mother,mother": [
    "Grandmother-in-law",
    "Grandmother-in-law",
    "Grandparent-in-law",
  ],

  // ==========================================
  // IN-LAWS: GRANDCHILD-IN-LAW (grandchild's spouse)
  // ==========================================
  "child,child,spouse": [
    "Grandson-in-law",
    "Granddaughter-in-law",
    "Grandchild-in-law",
  ],

  // ==========================================
  // IN-LAWS: NEPHEW/NIECE-IN-LAW (nephew/niece's spouse)
  // ==========================================
  "father,child,child,spouse": [
    "Nephew-in-law",
    "Niece-in-law",
    "Nephew/Niece-in-law",
  ],
  "mother,child,child,spouse": [
    "Nephew-in-law",
    "Niece-in-law",
    "Nephew/Niece-in-law",
  ],

  // ==========================================
  // IN-LAWS: UNCLE/AUNT-IN-LAW (spouse's uncle/aunt)
  // ==========================================
  "spouse,father,father,child": [
    "Uncle-in-law",
    "Aunt-in-law",
    "Uncle/Aunt-in-law",
  ],
  "spouse,father,mother,child": [
    "Uncle-in-law",
    "Aunt-in-law",
    "Uncle/Aunt-in-law",
  ],
  "spouse,mother,father,child": [
    "Uncle-in-law",
    "Aunt-in-law",
    "Uncle/Aunt-in-law",
  ],
  "spouse,mother,mother,child": [
    "Uncle-in-law",
    "Aunt-in-law",
    "Uncle/Aunt-in-law",
  ],

  // ==========================================
  // IN-LAWS: COUSIN-IN-LAW (cousin's spouse OR spouse's cousin)
  // ==========================================
  // Cousin's spouse
  "father,father,child,child,spouse": [
    "Cousin-in-law",
    "Cousin-in-law",
    "Cousin-in-law",
  ],
  "father,mother,child,child,spouse": [
    "Cousin-in-law",
    "Cousin-in-law",
    "Cousin-in-law",
  ],
  "mother,father,child,child,spouse": [
    "Cousin-in-law",
    "Cousin-in-law",
    "Cousin-in-law",
  ],
  "mother,mother,child,child,spouse": [
    "Cousin-in-law",
    "Cousin-in-law",
    "Cousin-in-law",
  ],
  // Spouse's cousin
  "spouse,father,father,child,child": [
    "Cousin-in-law",
    "Cousin-in-law",
    "Cousin-in-law",
  ],
  "spouse,father,mother,child,child": [
    "Cousin-in-law",
    "Cousin-in-law",
    "Cousin-in-law",
  ],
  "spouse,mother,father,child,child": [
    "Cousin-in-law",
    "Cousin-in-law",
    "Cousin-in-law",
  ],
  "spouse,mother,mother,child,child": [
    "Cousin-in-law",
    "Cousin-in-law",
    "Cousin-in-law",
  ],

  // ==========================================
  // GREAT-UNCLE / GREAT-AUNT (grandparent's sibling)
  // ==========================================
  "father,father,father,child": [
    "Great-uncle",
    "Great-aunt",
    "Great-uncle/aunt",
  ],
  "father,father,mother,child": [
    "Great-uncle",
    "Great-aunt",
    "Great-uncle/aunt",
  ],
  "father,mother,father,child": [
    "Great-uncle",
    "Great-aunt",
    "Great-uncle/aunt",
  ],
  "father,mother,mother,child": [
    "Great-uncle",
    "Great-aunt",
    "Great-uncle/aunt",
  ],
  "mother,father,father,child": [
    "Great-uncle",
    "Great-aunt",
    "Great-uncle/aunt",
  ],
  "mother,father,mother,child": [
    "Great-uncle",
    "Great-aunt",
    "Great-uncle/aunt",
  ],
  "mother,mother,father,child": [
    "Great-uncle",
    "Great-aunt",
    "Great-uncle/aunt",
  ],
  "mother,mother,mother,child": [
    "Great-uncle",
    "Great-aunt",
    "Great-uncle/aunt",
  ],

  // ==========================================
  // GREAT-NEPHEW / GREAT-NIECE (sibling's grandchild)
  // ==========================================
  "father,child,child,child": [
    "Great-nephew",
    "Great-niece",
    "Great-nephew/niece",
  ],
  "mother,child,child,child": [
    "Great-nephew",
    "Great-niece",
    "Great-nephew/niece",
  ],

  // ==========================================
  // SECOND COUSIN (parent's cousin's child)
  // ==========================================
  "father,father,father,child,child,child": [
    "Second Cousin",
    "Second Cousin",
    "Second Cousin",
  ],
  "father,father,mother,child,child,child": [
    "Second Cousin",
    "Second Cousin",
    "Second Cousin",
  ],
  "father,mother,father,child,child,child": [
    "Second Cousin",
    "Second Cousin",
    "Second Cousin",
  ],
  "father,mother,mother,child,child,child": [
    "Second Cousin",
    "Second Cousin",
    "Second Cousin",
  ],
  "mother,father,father,child,child,child": [
    "Second Cousin",
    "Second Cousin",
    "Second Cousin",
  ],
  "mother,father,mother,child,child,child": [
    "Second Cousin",
    "Second Cousin",
    "Second Cousin",
  ],
  "mother,mother,father,child,child,child": [
    "Second Cousin",
    "Second Cousin",
    "Second Cousin",
  ],
  "mother,mother,mother,child,child,child": [
    "Second Cousin",
    "Second Cousin",
    "Second Cousin",
  ],

  // ==========================================
  // STEP-RELATIONSHIPS (via parent's new spouse)
  // ==========================================
  // Step-parent (parent's spouse who isn't your other parent)
  "father,spouse": ["Step-father", "Step-mother", "Step-parent"],
  "mother,spouse": ["Step-father", "Step-mother", "Step-parent"],

  // Step-child (spouse's child from another relationship)
  "spouse,child": ["Step-son", "Step-daughter", "Step-child"],

  // Step-sibling (parent's spouse's child)
  "father,spouse,child": ["Step-brother", "Step-sister", "Step-sibling"],
  "mother,spouse,child": ["Step-brother", "Step-sister", "Step-sibling"],

  // ==========================================
  // CO-IN-LAWS (child's spouse's parents)
  // ==========================================
  "child,spouse,father": ["Co-father-in-law", "Co-father-in-law", "Co-parent-in-law"],
  "child,spouse,mother": ["Co-mother-in-law", "Co-mother-in-law", "Co-parent-in-law"],

  // ==========================================
  // GREAT-GREAT-GRANDPARENTS
  // ==========================================
  "father,father,father,father": [
    "Great-great-grandfather",
    "Great-great-grandfather",
    "Great-great-grandparent",
  ],
  "father,father,father,mother": [
    "Great-great-grandmother",
    "Great-great-grandmother",
    "Great-great-grandparent",
  ],
  "mother,mother,mother,mother": [
    "Great-great-grandmother",
    "Great-great-grandmother",
    "Great-great-grandparent",
  ],
  "mother,mother,mother,father": [
    "Great-great-grandfather",
    "Great-great-grandfather",
    "Great-great-grandparent",
  ],

  // ==========================================
  // GREAT-GREAT-GRANDCHILDREN
  // ==========================================
  "child,child,child,child": [
    "Great-great-grandson",
    "Great-great-granddaughter",
    "Great-great-grandchild",
  ],
};

// ============================================================================
// BFS ALGORITHM
// ============================================================================

interface BFSQueueItem {
  memberId: number;
  path: RelationshipPath;
}

/**
 * Find the relationship between two family members using BFS.
 * Returns the shortest path and a human-readable relationship label.
 */
export function findRelationship(
  personAId: number,
  personBId: number,
  members: FamilyMember[]
): RelationshipResult | null {
  // Validate inputs
  const personA = members.find((m) => m.id === personAId);
  const personB = members.find((m) => m.id === personBId);
  if (!personA || !personB) return null;

  // Self-check
  if (personAId === personBId) {
    return {
      relationship: "Self",
      path: [],
      sentence: `${personB.firstName} ${personB.lastName} is you`,
      targetGender: personB.gender || "unknown",
    };
  }

  // Build lookup map
  const memberMap = new Map<number, FamilyMember>();
  members.forEach((m) => memberMap.set(m.id, m));

  // BFS
  const visited = new Set<number>();
  const queue: BFSQueueItem[] = [{ memberId: personAId, path: [] }];
  visited.add(personAId);

  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentMember = memberMap.get(current.memberId);
    if (!currentMember) continue;

    // Get all neighbors with their step type
    const neighbors: { id: number; step: RelationshipStep }[] = [];

    if (currentMember.fatherId) {
      neighbors.push({ id: currentMember.fatherId, step: "father" });
    }
    if (currentMember.motherId) {
      neighbors.push({ id: currentMember.motherId, step: "mother" });
    }
    if (currentMember.spouseId) {
      neighbors.push({ id: currentMember.spouseId, step: "spouse" });
    }

    // Find children AND reverse spouse links
    members.forEach((m) => {
      // Children: members who have this person as father or mother
      if (m.fatherId === currentMember.id || m.motherId === currentMember.id) {
        neighbors.push({ id: m.id, step: "child" });
      }
      // Reverse spouse: someone whose spouseId points to this member
      // (handles cases where the spouse link is only stored on one side)
      if (m.spouseId === currentMember.id && m.id !== currentMember.spouseId) {
        neighbors.push({ id: m.id, step: "spouse" });
      }
    });

    for (const neighbor of neighbors) {
      if (visited.has(neighbor.id)) continue;

      const newPath: RelationshipPath = [...current.path, neighbor.step];

      // Found the target
      if (neighbor.id === personBId) {
        const pathKey = newPath.join(",");
        const targetMember = memberMap.get(personBId)!;
        const targetGender = targetMember.gender || "unknown";

        let relationship: string;
        const mapping = relationshipMap[pathKey];
        if (mapping) {
          if (targetGender === "male") relationship = mapping[0];
          else if (targetGender === "female") relationship = mapping[1];
          else relationship = mapping[2];
        } else {
          // Fallback for unmapped relationships
          relationship = `Relative (${newPath.length} steps)`;
        }

        const sentence = `${targetMember.firstName} ${targetMember.lastName} is your ${relationship}`;

        return {
          relationship,
          path: newPath,
          sentence,
          targetGender,
        };
      }

      visited.add(neighbor.id);
      queue.push({ memberId: neighbor.id, path: newPath });
    }
  }

  return null; // No relationship found
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Find all relationships from one person to every other member.
 */
export function findAllRelationships(
  personId: number,
  members: FamilyMember[]
): Map<number, RelationshipResult> {
  const results = new Map<number, RelationshipResult>();
  for (const member of members) {
    if (member.id === personId) continue;
    const result = findRelationship(personId, member.id, members);
    if (result) {
      results.set(member.id, result);
    }
  }
  return results;
}

/**
 * Get all siblings of a person.
 */
export function getSiblings(
  personId: number,
  members: FamilyMember[]
): FamilyMember[] {
  const person = members.find((m) => m.id === personId);
  if (!person) return [];

  return members.filter((m) => {
    if (m.id === personId) return false;
    // Share at least one parent
    if (person.fatherId && m.fatherId === person.fatherId) return true;
    if (person.motherId && m.motherId === person.motherId) return true;
    return false;
  });
}

/**
 * Get all cousins of a person.
 */
export function getCousins(
  personId: number,
  members: FamilyMember[]
): FamilyMember[] {
  const person = members.find((m) => m.id === personId);
  if (!person) return [];

  // Get parent IDs
  const parentIds = [person.fatherId, person.motherId].filter(
    Boolean
  ) as number[];

  // Get grandparent IDs
  const grandparentIds: number[] = [];
  for (const pid of parentIds) {
    const parent = members.find((m) => m.id === pid);
    if (parent?.fatherId) grandparentIds.push(parent.fatherId);
    if (parent?.motherId) grandparentIds.push(parent.motherId);
  }

  // Get uncle/aunt IDs (grandparent's children who are not the person's parents)
  const uncleAuntIds = members
    .filter((m) => {
      if (parentIds.includes(m.id)) return false;
      if (m.fatherId && grandparentIds.includes(m.fatherId)) return true;
      if (m.motherId && grandparentIds.includes(m.motherId)) return true;
      return false;
    })
    .map((m) => m.id);

  // Get cousins (children of uncles/aunts)
  return members.filter((m) => {
    if (m.id === personId) return false;
    if (m.fatherId && uncleAuntIds.includes(m.fatherId)) return true;
    if (m.motherId && uncleAuntIds.includes(m.motherId)) return true;
    return false;
  });
}

/**
 * Check if two people are related.
 */
export function areRelated(
  personAId: number,
  personBId: number,
  members: FamilyMember[]
): boolean {
  return findRelationship(personAId, personBId, members) !== null;
}

/**
 * Get the relationship distance (number of steps) between two people.
 * Returns -1 if not related.
 */
export function getRelationshipDistance(
  personAId: number,
  personBId: number,
  members: FamilyMember[]
): number {
  const result = findRelationship(personAId, personBId, members);
  return result ? result.path.length : -1;
}

/**
 * Convert a relationship path to a natural language sentence.
 * e.g. ["father", "father"] → "Your father's father"
 */
export function pathToNaturalLanguage(path: RelationshipPath): string {
  if (path.length === 0) return "You";
  return "Your " + path.join("'s ");
}
