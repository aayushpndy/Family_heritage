/**
 * MemberProfilePage Component - Integration Guide
 * 
 * This file demonstrates how to integrate the MemberProfilePage component
 * into your React family tree application.
 */

import { useState } from 'react';
import { FamilyMember } from '@shared/schema';
import MemberProfilePage from './MemberProfilePage';

/**
 * Example 1: Basic Integration in Dashboard
 * 
 * This shows how to use the component in your main dashboard/tree view
 */
export function DashboardWithProfileExample() {
  const [selectedMemberId, setSelectedMemberId] = useState<number | null>(null);
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);

  // Example member data
  const exampleMember: FamilyMember = {
    id: 1,
    userId: 1,
    firstName: 'John',
    lastName: 'Doe',
    gender: 'male',
    birthDate: '1960-05-15',
    deathDate: null,
    photoUrl: 'https://via.placeholder.com/150',
    description: 'Family patriarch',
    fatherId: null,
    motherId: null,
    spouseId: 2,
    createdAt: new Date(),
  };

  const relatedMembers: FamilyMember[] = [
    {
      id: 2,
      userId: 1,
      firstName: 'Jane',
      lastName: 'Doe',
      gender: 'female',
      birthDate: '1962-08-20',
      deathDate: null,
      photoUrl: null,
      description: 'Spouse',
      fatherId: null,
      motherId: null,
      spouseId: 1,
      createdAt: new Date(),
    },
    {
      id: 3,
      userId: 1,
      firstName: 'Michael',
      lastName: 'Doe',
      gender: 'male',
      birthDate: '1985-03-10',
      deathDate: null,
      photoUrl: null,
      description: 'Son',
      fatherId: 1,
      motherId: 2,
      spouseId: null,
      createdAt: new Date(),
    },
  ];

  const handleNodeClick = (member: FamilyMember) => {
    setSelectedMember(member);
    setSelectedMemberId(member.id);
  };

  const handleCloseMemberProfile = () => {
    setSelectedMember(null);
    setSelectedMemberId(null);
  };

  return (
    <div className="w-full h-screen">
      {/* Your existing tree/dashboard content */}
      <div className="p-4">
        <h1>Family Tree Dashboard</h1>
        <button
          onClick={() => handleNodeClick(exampleMember)}
          className="mt-4 px-4 py-2 bg-blue-500 text-white rounded"
        >
          View Member Profile
        </button>
      </div>

      {/* Member Profile Panel */}
      {selectedMember && (
        <MemberProfilePage
          member={selectedMember}
          onClose={handleCloseMemberProfile}
          onEdit={() => {
            console.log('Edit profile clicked');
            // Navigate to edit page or open edit modal
          }}
          onAddRelation={() => {
            console.log('Add relation clicked');
            // Open add relation modal
          }}
          onShare={() => {
            console.log('Share clicked');
            // Open share dialog
          }}
          relations={relatedMembers}
          generationNumber={3}
        />
      )}
    </div>
  );
}

/**
 * Example 2: With React Query integration
 * 
 * This shows how to fetch relations and use with your API hooks
 */
export function DashboardWithReactQueryExample() {
  const [selectedMemberId, setSelectedMemberId] = useState<number | null>(null);
  // import { useFamilyMember } from '@/hooks/use-family-members';
  // const { data: selectedMember } = useFamilyMember(selectedMemberId);
  // const { data: relations } = useRelations(selectedMemberId);

  return (
    <div>
      {/* Profile panel would go here */}
      {/* <MemberProfilePage
        member={selectedMember}
        onClose={() => setSelectedMemberId(null)}
        relations={relations}
        generationNumber={3}
      /> */}
    </div>
  );
}

/**
 * Example 3: Integration with React Flow Nodes
 * 
 * This shows how to integrate with your existing FamilyMemberNode component
 */
export function NodeClickHandlerExample() {
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(null);

  // In your FamilyMemberNode component or parent flow container:
  const handleNodeClick = (nodeData: FamilyMember) => {
    setSelectedMember(nodeData);
  };

  return (
    <>
      {selectedMember && (
        <MemberProfilePage
          member={selectedMember}
          onClose={() => setSelectedMember(null)}
          onEdit={() => {
            // Emit event to open edit modal
            window.dispatchEvent(
              new CustomEvent('openEditMember', { detail: selectedMember })
            );
          }}
          onAddRelation={() => {
            window.dispatchEvent(
              new CustomEvent('openAddRelation', { detail: selectedMember })
            );
          }}
          onShare={() => {
            window.dispatchEvent(
              new CustomEvent('shareMember', { detail: selectedMember })
            );
          }}
        />
      )}
    </>
  );
}

/**
 * Component Props Documentation
 * 
 * interface MemberProfilePageProps {
 *   // Required: The family member to display
 *   member: FamilyMember | null;
 *   
 *   // Required: Callback when user closes the panel
 *   onClose: () => void;
 *   
 *   // Optional: Callback when Edit button is clicked
 *   onEdit?: () => void;
 *   
 *   // Optional: Callback when Add relation button is clicked
 *   onAddRelation?: () => void;
 *   
 *   // Optional: Callback when Share button is clicked
 *   onShare?: () => void;
 *   
 *   // Optional: Array of related family members to display
 *   relations?: FamilyMember[];
 *   
 *   // Optional: Generation number for this member (e.g., 1, 2, 3)
 *   generationNumber?: number;
 * }
 */

/**
 * Features Included
 * 
 * ✅ Top bar with back button and close button
 * ✅ Missing-data warning banner (amber) listing empty fields
 * ✅ Profile header with:
 *    - Avatar circle with initials fallback
 *    - Full name and generation label
 *    - Status badges (Living/Deceased, gender)
 *    - Action buttons (Edit, Add relation, Share)
 * ✅ Three metric cards (Age, Total relations, Generation)
 * ✅ Two-column section:
 *    - Left: Personal details table
 *    - Right: Family relations list with avatars
 * ✅ Vertical life timeline with events
 * ✅ Photo grid (4 columns) with Add photo placeholder
 * ✅ Responsive dark/light mode support via Tailwind
 * ✅ Smooth animations and hover states
 * ✅ Graceful empty state handling
 */

/**
 * Styling and Customization
 * 
 * Gender-based colors:
 * - Female: Rose/Pink tones
 * - Male: Sky/Blue tones
 * - Other: Slate/Gray tones
 * 
 * The component uses your existing UI component library:
 * - Avatar, AvatarFallback, AvatarImage
 * - Button (variants: default, outline)
 * - Card, CardContent, CardHeader, CardTitle
 * - Badge (variants: default, secondary, destructive, outline)
 * - Alert, AlertDescription
 * 
 * All Tailwind classes can be customized in your tailwind.config.ts
 */

/**
 * Future Enhancements
 * 
 * 1. Add expandable sections for additional details
 * 2. Photo carousel and upload functionality
 * 3. More timeline event types (education, career, etc.)
 * 4. Print/export functionality
 * 5. Comments/notes section
 * 6. Historical photos gallery
 * 7. Integration with external data sources
 * 8. Analytics (most viewed members, etc.)
 */
