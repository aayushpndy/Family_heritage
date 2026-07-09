/**
 * Quick Integration Guide - Add to your Dashboard.tsx
 * 
 * This file shows the minimal code changes needed to integrate
 * MemberProfilePage into your existing Dashboard component.
 */

import { FamilyMember } from '@shared/schema';

/**
 * STEP 1: Add these imports at the top of Dashboard.tsx
 */
// import { useState } from 'react';
// import MemberProfilePage from '@/components/MemberProfilePage';
// import { useMemberProfile } from '@/hooks/use-member-profile';
// import { FamilyMember } from '@shared/schema';

/**
 * STEP 2: Add state management in your Dashboard component
 */
// Option A: Using the custom hook (RECOMMENDED)
// const { state, actions } = useMemberProfile();

// Option B: Manual state management
// const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);

/**
 * STEP 3: Add click handler to your React Flow nodes
 */
// In your ReactFlow onNodeClick or in FamilyMemberNode:
// const handleNodeClick = (nodeData: FamilyMember) => {
//   // Get related members (you'll need to implement this based on your data)
//   const relatedMembers = getRelatedMembers(nodeData);
//   const generation = calculateGeneration(nodeData);
//   
//   // Option A: Using hook
//   actions.openProfile(nodeData, relatedMembers, generation);
//   
//   // Option B: Using state
//   setSelectedMember(nodeData);
// };

/**
 * STEP 4: Add the component to your render
 */
// In your JSX return statement:
// {state.isOpen && (
//   <MemberProfilePage
//     member={state.selectedMember}
//     onClose={actions.closeProfile}
//     relations={state.relations}
//     generationNumber={state.generationNumber}
//     onEdit={() => {
//       // Navigate to edit member page or open edit modal
//       console.log('Edit:', state.selectedMember);
//     }}
//     onAddRelation={() => {
//       // Open add relation modal
//       console.log('Add relation to:', state.selectedMember);
//     }}
//     onShare={() => {
//       // Open share dialog
//       console.log('Share:', state.selectedMember);
//     }}
//   />
// )}

/**
 * HELPER FUNCTIONS
 * Add these to your Dashboard or a utilities file
 */

export function getRelatedMembers(member: FamilyMember, allMembers: FamilyMember[]): FamilyMember[] {
  const related: FamilyMember[] = [];

  // Add spouse
  if (member.spouseId) {
    const spouse = allMembers.find((m) => m.id === member.spouseId);
    if (spouse) related.push(spouse);
  }

  // Add parents
  if (member.fatherId) {
    const father = allMembers.find((m) => m.id === member.fatherId);
    if (father) related.push(father);
  }
  if (member.motherId) {
    const mother = allMembers.find((m) => m.id === member.motherId);
    if (mother) related.push(mother);
  }

  // Add children
  const children = allMembers.filter(
    (m) => m.fatherId === member.id || m.motherId === member.id
  );
  related.push(...children);

  // Remove duplicates
  return Array.from(new Map(related.map((m) => [m.id, m])).values());
}

export function calculateGeneration(member: FamilyMember, allMembers: FamilyMember[]): number {
  // Simple generation counter based on parent relationships
  let generation = 1;
  let currentMember: FamilyMember | undefined = member;

  while (currentMember) {
    const parent: FamilyMember | undefined = currentMember.fatherId
      ? allMembers.find((m) => m.id === currentMember!.fatherId)
      : currentMember.motherId
        ? allMembers.find((m) => m.id === currentMember!.motherId)
        : undefined;

    if (!parent) break;
    generation++;
    currentMember = parent;
  }

  return generation;
}

export function getRelationshipLabel(member1: FamilyMember, member2: FamilyMember): string {
  // Helper to determine relationship type
  if (member1.spouseId === member2.id) return 'Spouse';
  if (member1.fatherId === member2.id) return 'Father';
  if (member1.motherId === member2.id) return 'Mother';
  if (member1.fatherId === member2.fatherId || member1.motherId === member2.motherId) {
    return member1.gender === 'female' ? 'Sister' : 'Brother';
  }
  return 'Relative';
}

/**
 * COMPLETE EXAMPLE - Add this to Dashboard.tsx
 */
export const DashboardIntegrationExample = `
import { useState, useCallback } from 'react';
import ReactFlow, { useNodesState, useEdgesState } from 'reactflow';
import { useFamilyMembers } from '@/hooks/use-family-members';
import { useMemberProfile } from '@/hooks/use-member-profile';
import MemberProfilePage from '@/components/MemberProfilePage';
import { FamilyMember } from '@shared/schema';

export function Dashboard() {
  const { data: allMembers = [] } = useFamilyMembers();
  const { state, actions } = useMemberProfile();
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);

  const handleNodeClick = useCallback(
    (event: any, node: any) => {
      const nodeData = node.data as FamilyMember;
      const relatedMembers = getRelatedMembers(nodeData, allMembers);
      const generation = calculateGeneration(nodeData, allMembers);

      actions.openProfile(nodeData, relatedMembers, generation);
    },
    [allMembers, actions]
  );

  return (
    <div className="w-full h-screen flex">
      {/* React Flow Canvas */}
      <div className="flex-1">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={handleNodeClick}
          fitView
        >
          {/* Your flow controls and components */}
        </ReactFlow>
      </div>

      {/* Member Profile Panel */}
      {state.isOpen && (
        <MemberProfilePage
          member={state.selectedMember}
          onClose={actions.closeProfile}
          relations={state.relations}
          generationNumber={state.generationNumber}
          onEdit={() => {
            // TODO: Navigate to edit page or open edit modal
            console.log('Edit member:', state.selectedMember?.firstName);
          }}
          onAddRelation={() => {
            // TODO: Open add relation modal
            console.log('Add relation to:', state.selectedMember?.firstName);
          }}
          onShare={() => {
            // TODO: Open share dialog
            const name = \`\${state.selectedMember?.firstName} \${state.selectedMember?.lastName}\`;
            console.log('Share:', name);
          }}
        />
      )}
    </div>
  );
}
`;

/**
 * FILES TO UPDATE IN YOUR PROJECT
 * 
 * 1. Dashboard.tsx
 *    - Add imports
 *    - Add state management
 *    - Add node click handler
 *    - Add MemberProfilePage component
 * 
 * 2. FamilyMemberNode.tsx (if using custom nodes)
 *    - Add onClick handler
 *    - Pass node data upward or use context
 * 
 * 3. Optional: Create EditMemberModal.tsx
 *    - Triggered by onEdit callback
 * 
 * 4. Optional: Create AddRelationModal.tsx
 *    - Triggered by onAddRelation callback
 * 
 * 5. Optional: Create ShareDialog.tsx
 *    - Triggered by onShare callback
 */
