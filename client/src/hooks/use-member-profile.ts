import { useState, useCallback } from 'react';
import { FamilyMember } from '@shared/schema';

interface UseMemberProfileState {
  selectedMember: FamilyMember | null;
  isOpen: boolean;
  relations: FamilyMember[];
  generationNumber?: number;
}

interface UseMemberProfileActions {
  openProfile: (member: FamilyMember, relations?: FamilyMember[], generationNumber?: number) => void;
  closeProfile: () => void;
  updateRelations: (relations: FamilyMember[]) => void;
  setGenerationNumber: (generation: number) => void;
}

/**
 * Hook to manage member profile panel state and actions
 * 
 * Usage:
 * const { state, actions } = useMemberProfile();
 * 
 * // Open profile
 * actions.openProfile(member, relatedMembers, generationNumber);
 * 
 * // Use in component
 * {state.isOpen && (
 *   <MemberProfilePage
 *     member={state.selectedMember}
 *     onClose={actions.closeProfile}
 *     relations={state.relations}
 *     generationNumber={state.generationNumber}
 *   />
 * )}
 */
export function useMemberProfile() {
  const [state, setState] = useState<UseMemberProfileState>({
    selectedMember: null,
    isOpen: false,
    relations: [],
    generationNumber: undefined,
  });

  const openProfile = useCallback(
    (member: FamilyMember, relations: FamilyMember[] = [], generationNumber?: number) => {
      setState({
        selectedMember: member,
        isOpen: true,
        relations,
        generationNumber,
      });
    },
    []
  );

  const closeProfile = useCallback(() => {
    setState((prev) => ({
      ...prev,
      isOpen: false,
    }));
  }, []);

  const updateRelations = useCallback((relations: FamilyMember[]) => {
    setState((prev) => ({
      ...prev,
      relations,
    }));
  }, []);

  const setGenerationNumber = useCallback((generation: number) => {
    setState((prev) => ({
      ...prev,
      generationNumber: generation,
    }));
  }, []);

  const actions: UseMemberProfileActions = {
    openProfile,
    closeProfile,
    updateRelations,
    setGenerationNumber,
  };

  return { state, actions };
}

/**
 * Hook integration example with React Flow
 * 
 * In your Dashboard component:
 * 
 * export function Dashboard() {
 *   const { state, actions } = useMemberProfile();
 *   const { data: allMembers } = useFamilyMembers();
 * 
 *   const handleNodeClick = (nodeData: FamilyMember) => {
 *     // Find related members (family connections)
 *     const related = findRelatedMembers(nodeData, allMembers);
 *     const generation = calculateGeneration(nodeData, allMembers);
 *     
 *     actions.openProfile(nodeData, related, generation);
 *   };
 * 
 *   return (
 *     <>
 *       <ReactFlow
 *         nodes={nodes}
 *         edges={edges}
 *         onNodeClick={(event, node) => handleNodeClick(node.data)}
 *       />
 *       
 *       {state.isOpen && (
 *         <MemberProfilePage
 *           member={state.selectedMember}
 *           onClose={actions.closeProfile}
 *           relations={state.relations}
 *           generationNumber={state.generationNumber}
 *           onEdit={() => {
 *             // Navigate to edit page
 *           }}
 *           onAddRelation={() => {
 *             // Open add relation modal
 *           }}
 *           onShare={() => {
 *             // Open share dialog
 *           }}
 *         />
 *       )}
 *     </>
 *   );
 * }
 */
