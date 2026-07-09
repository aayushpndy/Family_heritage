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
  pathMembers: FamilyMember[];
  sentence: string;
  targetGender: string;
  generationGap: number;
  relationshipType: "parent/child" | "grandparent" | "sibling" | "cousin" | "other" | "self";
}

// ============================================================================
// DYNAMIC RELATIONSHIP LOGIC
// ============================================================================

function computeDynamicRelationship(
  path: RelationshipPath,
  targetGender: string
): { label: string; sentence: string; type: RelationshipResult["relationshipType"]; generationGap: number } {
  // Return Self if empty path
  if (path.length === 0) {
    return { label: "Self", sentence: "is you", type: "self", generationGap: 0 };
  }

  const isInLaw = path[0] === 'spouse' || path[path.length - 1] === 'spouse';
  const bloodPath = path.filter(p => p !== 'spouse');
  
  let up = 0;
  let down = 0;
  let invalid = false;
  
  let i = 0;
  while (i < bloodPath.length && (bloodPath[i] === 'father' || bloodPath[i] === 'mother')) {
    up++;
    i++;
  }
  while (i < bloodPath.length && bloodPath[i] === 'child') {
    down++;
    i++;
  }
  
  if (i < bloodPath.length) {
    // Path goes up then down then up again, etc. Not a standard direct relative path.
    invalid = true;
  }

  let baseLabel = "";
  let type: RelationshipResult["relationshipType"] = "other";
  
  if (bloodPath.length === 0) {
    baseLabel = targetGender === 'female' ? "Wife" : targetGender === "male" ? "Husband" : "Spouse";
    type = "other";
  } else if (!invalid) {
    if (up === 1 && down === 0) {
      baseLabel = targetGender === 'female' ? "Mother" : targetGender === "male" ? "Father" : "Parent";
      type = "parent/child";
    } else if (up === 0 && down === 1) {
      baseLabel = targetGender === 'female' ? "Daughter" : targetGender === "male" ? "Son" : "Child";
      type = "parent/child";
    } else if (up >= 2 && down === 0) {
      const greatCount = up - 2;
      const prefix = greatCount > 0 ? "Great-".repeat(greatCount) : "";
      const labelType = targetGender === 'female' ? "Grandmother" : targetGender === "male" ? "Grandfather" : "Grandparent";
      baseLabel = prefix + labelType;
      type = "grandparent";
    } else if (up === 0 && down >= 2) {
      const greatCount = down - 2;
      const prefix = greatCount > 0 ? "Great-".repeat(greatCount) : "";
      const labelType = targetGender === 'female' ? "Granddaughter" : targetGender === "male" ? "Grandson" : "Grandchild";
      baseLabel = prefix + labelType;
      type = "grandparent";
    } else if (up === 1 && down === 1) {
      baseLabel = targetGender === 'female' ? "Sister" : targetGender === "male" ? "Brother" : "Sibling";
      type = "sibling";
    } else if (up >= 2 && down === 1) {
      const greatCount = up - 2;
      const prefix = greatCount > 0 ? "Great-".repeat(greatCount) : "";
      const labelType = targetGender === 'female' ? "Aunt" : targetGender === "male" ? "Uncle" : "Aunt/Uncle";
      baseLabel = prefix + labelType;
      type = "other";
    } else if (up === 1 && down >= 2) {
      const greatCount = down - 2;
      const prefix = greatCount > 0 ? "Great-".repeat(greatCount) : "";
      const labelType = targetGender === 'female' ? "Niece" : targetGender === "male" ? "Nephew" : "Niece/Nephew";
      baseLabel = prefix + labelType;
      type = "other";
    } else if (up >= 2 && down >= 2) {
      const cousinDegree = Math.min(up, down) - 1;
      const removed = Math.abs(up - down);
      
      const ordinals = ["", "1st", "2nd", "3rd", "4th", "5th", "6th", "7th", "8th", "9th"];
      const degreeStr = cousinDegree < ordinals.length ? ordinals[cousinDegree] : `${cousinDegree}th`;
      
      if (removed === 0) {
         baseLabel = `${degreeStr} Cousin`;
      } else {
         baseLabel = `${degreeStr} Cousin ${removed}x removed`;
      }
      type = "cousin";
    }
  }

  if (!baseLabel) {
    baseLabel = `Relative (${path.length} steps)`;
  }

  if (isInLaw && bloodPath.length > 0) {
    baseLabel += "-in-law";
  }
  
  let sentence = `is your ${baseLabel.toLowerCase()}`;
  if (baseLabel.startsWith("Relative")) sentence = `is distantly related to you`;
  if (baseLabel === "Self") sentence = `is you`;

  return { label: baseLabel, type, generationGap: up - down, sentence };
}

// ============================================================================
// BFS ALGORITHM
// ============================================================================

interface BFSQueueItem {
  memberId: number;
  path: RelationshipPath;
  pathMembers: FamilyMember[];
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
  const personA = members.find((m) => m.id === personAId);
  const personB = members.find((m) => m.id === personBId);
  if (!personA || !personB) return null;

  if (personAId === personBId) {
    return {
      relationship: "Self",
      path: [],
      pathMembers: [personA],
      sentence: `${personB.firstName} ${personB.lastName} is you`,
      targetGender: personB.gender || "unknown",
      generationGap: 0,
      relationshipType: "self",
    };
  }

  const memberMap = new Map<number, FamilyMember>();
  members.forEach((m) => memberMap.set(m.id, m));

  const visited = new Set<number>();
  const queue: BFSQueueItem[] = [{ memberId: personAId, path: [], pathMembers: [personA] }];
  visited.add(personAId);

  while (queue.length > 0) {
    const current = queue.shift()!;
    const currentMember = memberMap.get(current.memberId);
    if (!currentMember) continue;

    const neighbors: { id: number; step: RelationshipStep }[] = [];

    if (currentMember.fatherId) neighbors.push({ id: currentMember.fatherId, step: "father" });
    if (currentMember.motherId) neighbors.push({ id: currentMember.motherId, step: "mother" });
    if (currentMember.spouseId) neighbors.push({ id: currentMember.spouseId, step: "spouse" });

    members.forEach((m) => {
      if (m.fatherId === currentMember.id || m.motherId === currentMember.id) {
        neighbors.push({ id: m.id, step: "child" });
      }
      if (m.spouseId === currentMember.id && m.id !== currentMember.spouseId) {
        neighbors.push({ id: m.id, step: "spouse" });
      }
    });

    for (const neighbor of neighbors) {
      if (visited.has(neighbor.id)) continue;

      const newPath: RelationshipPath = [...current.path, neighbor.step];
      const neighborMember = memberMap.get(neighbor.id)!;
      const newPathMembers = [...current.pathMembers, neighborMember];

      if (neighbor.id === personBId) {
        const targetGender = neighborMember.gender || "unknown";
        const result = computeDynamicRelationship(newPath, targetGender);

        return {
          relationship: result.label,
          path: newPath,
          pathMembers: newPathMembers,
          sentence: `${neighborMember.firstName} ${neighborMember.lastName} ${result.sentence}`,
          targetGender,
          generationGap: Math.abs(result.generationGap), // Use absolute for easy display, or let UI handle it
          relationshipType: result.type,
        };
      }

      visited.add(neighbor.id);
      queue.push({ memberId: neighbor.id, path: newPath, pathMembers: newPathMembers });
    }
  }

  return null;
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
