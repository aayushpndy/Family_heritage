# MemberProfilePage Component Documentation

## Overview

The `MemberProfilePage` component is a full-screen sliding panel that displays detailed information about a family member. It's designed to be triggered when users click on a node in the React Flow family tree visualization.

## Features

### ✅ Included Features

1. **Top Navigation Bar**
   - "← Tree view" back button
   - Close button (X)
   - Sticky positioning with backdrop blur

2. **Missing Data Warning Banner**
   - Amber-colored alert
   - Lists which fields are empty (birth year, photo, etc.)
   - "Fill gaps" CTA button that triggers edit action

3. **Profile Header**
   - Large avatar circle (96px) with gender-based color coding
   - Initials fallback if no photo
   - Full name display
   - Generation label (Gen 1, Gen 2, etc.)
   - Status badges (Living/Deceased, Gender)
   - Action buttons:
     - Edit profile
     - Add relation
     - Share member

4. **Metric Cards** (3 columns)
   - Age (calculated from birth/death dates)
   - Total relations count
   - Generation number

5. **Two-Column Section**
   - **Left: Personal Details Table**
     - Full Name
     - Birth Year
     - Birth Date
     - Gender
     - Status (Living/Deceased)
     - Death Date (if applicable)
     - Description
   - **Right: Family Relations List**
     - Avatar + Name for each relation
     - Relationship badge
     - Hover states
     - Empty state message

6. **Life Timeline**
   - Vertical timeline with colored dots
   - Event year displayed
   - Event title and description
   - Gradient line connecting events
   - Automatically populated from birth/death dates

7. **Photo Grid**
   - 4-column responsive grid
   - Displays profile photo if available
   - "+ Add photo" placeholder tile
   - Hover effects

## Component Props

```typescript
interface MemberProfilePageProps {
  // Required: The family member object to display
  member: FamilyMember | null;

  // Required: Callback when panel is closed
  onClose: () => void;

  // Optional: Callback when Edit button is clicked
  onEdit?: () => void;

  // Optional: Callback when Add relation button is clicked
  onAddRelation?: () => void;

  // Optional: Callback when Share button is clicked
  onShare?: () => void;

  // Optional: Array of related family members
  relations?: FamilyMember[];

  // Optional: Generation number (e.g., 1, 2, 3)
  generationNumber?: number;
}
```

## Data Model

The component expects a `FamilyMember` object matching your schema:

```typescript
interface FamilyMember {
  id: number;
  userId: number;
  firstName: string;
  lastName: string;
  gender: "male" | "female" | "other";
  birthDate: Date | string | null;
  deathDate: Date | string | null;
  photoUrl: string | null;
  description: string | null;
  fatherId: number | null;
  motherId: number | null;
  spouseId: number | null;
  createdAt: Date;
}
```

## Basic Usage

### 1. In Your Dashboard Component

```tsx
import { useState } from "react";
import MemberProfilePage from "@/components/MemberProfilePage";
import { FamilyMember } from "@shared/schema";

export function Dashboard() {
  const [selectedMember, setSelectedMember] = useState<FamilyMember | null>(
    null,
  );

  return (
    <>
      {/* Your existing React Flow tree component */}

      {selectedMember && (
        <MemberProfilePage
          member={selectedMember}
          onClose={() => setSelectedMember(null)}
          onEdit={() => console.log("Edit clicked")}
          onAddRelation={() => console.log("Add relation clicked")}
          onShare={() => console.log("Share clicked")}
          relations={[]} // Pass related members here
          generationNumber={3}
        />
      )}
    </>
  );
}
```

### 2. With the useMemberProfile Hook

```tsx
import { useMemberProfile } from "@/hooks/use-member-profile";
import MemberProfilePage from "@/components/MemberProfilePage";

export function Dashboard() {
  const { state, actions } = useMemberProfile();

  const handleNodeClick = (member: FamilyMember, relations: FamilyMember[]) => {
    actions.openProfile(member, relations, 3);
  };

  return (
    <>
      {state.isOpen && (
        <MemberProfilePage
          member={state.selectedMember}
          onClose={actions.closeProfile}
          relations={state.relations}
          generationNumber={state.generationNumber}
          onEdit={() => {
            /* ... */
          }}
          onAddRelation={() => {
            /* ... */
          }}
          onShare={() => {
            /* ... */
          }}
        />
      )}
    </>
  );
}
```

### 3. Integration with React Flow

```tsx
import { useCallback } from "react";
import ReactFlow, { useNodesState, useEdgesState } from "reactflow";
import { FamilyMemberNode } from "./FamilyMemberNode";
import MemberProfilePage from "./MemberProfilePage";

export function FamilyTreeView() {
  const [selectedMember, setSelectedMember] = useState(null);

  const handleNodeClick = useCallback((event, node) => {
    setSelectedMember(node.data);
  }, []);

  return (
    <>
      <ReactFlow
        nodes={nodes}
        edges={edges}
        onNodeClick={handleNodeClick}
        // ... other props
      >
        {/* ... */}
      </ReactFlow>

      {selectedMember && (
        <MemberProfilePage
          member={selectedMember}
          onClose={() => setSelectedMember(null)}
        />
      )}
    </>
  );
}
```

## Styling & Colors

The component uses gender-based color coding:

- **Female**: Rose/Pink tones
  - Avatar background: `bg-rose-50`
  - Text: `text-rose-600`
  - Badge: `variant="destructive"`

- **Male**: Sky/Blue tones
  - Avatar background: `bg-sky-50`
  - Text: `text-sky-600`
  - Badge: `variant="secondary"`

- **Other/Unknown**: Slate/Gray tones
  - Avatar background: `bg-slate-50`
  - Text: `text-slate-600`
  - Badge: `variant="default"`

All styling uses Tailwind CSS and respects your dark/light mode settings through CSS custom properties.

## Empty States

The component handles all empty fields gracefully:

- **No photo**: Shows initials fallback avatar
- **No relations**: Displays "No relations added yet" with CTA button
- **No timeline events**: Timeline section hidden if no birth/death dates
- **Missing fields**: Missing data banner lists them in the warning

## Accessibility

- Semantic HTML structure
- ARIA labels on interactive elements
- Keyboard navigable buttons
- Proper color contrast ratios
- Focus states for all interactive elements

## Performance Considerations

1. **Lazy Rendering**: Only renders when `member` is not null
2. **Memoization**: Consider wrapping with `memo()` if props don't change frequently
3. **Image Optimization**: Photo URLs should be properly optimized
4. **Virtual Scrolling**: For large content, consider adding react-window if needed

## Advanced Integration Examples

### With Edit Modal

```tsx
const [editingMember, setEditingMember] = useState(null);

<>
  <MemberProfilePage
    member={selectedMember}
    onClose={() => setSelectedMember(null)}
    onEdit={() => setEditingMember(selectedMember)}
  />

  {editingMember && (
    <MemberFormModal
      member={editingMember}
      onSave={(updated) => {
        setSelectedMember(updated);
        setEditingMember(null);
      }}
      onClose={() => setEditingMember(null)}
    />
  )}
</>;
```

### With Add Relation Modal

```tsx
const [showAddRelation, setShowAddRelation] = useState(false);

<>
  <MemberProfilePage
    member={selectedMember}
    onClose={() => setSelectedMember(null)}
    onAddRelation={() => setShowAddRelation(true)}
  />

  {showAddRelation && (
    <AddRelationModal
      fromMember={selectedMember}
      onClose={() => setShowAddRelation(false)}
      onAdd={(relation) => {
        setRelations([...relations, relation]);
      }}
    />
  )}
</>;
```

### With Share Dialog

```tsx
const [shareDialogOpen, setShareDialogOpen] = useState(false);

<>
  <MemberProfilePage
    member={selectedMember}
    onClose={() => setSelectedMember(null)}
    onShare={() => setShareDialogOpen(true)}
  />

  {shareDialogOpen && (
    <ShareDialog
      member={selectedMember}
      onClose={() => setShareDialogOpen(false)}
    />
  )}
</>;
```

## Extending the Component

### Adding Custom Fields

To display additional fields from your schema, extend the `DetailRow` section:

```tsx
// In Personal Details section:
<DetailRow
  label="Birthplace"
  value={member.birthplace || '—'}
/>
<DetailRow
  label="Occupation"
  value={member.occupation || '—'}
/>
```

### Adding More Timeline Events

To add more event types, modify the `timelineEvents` array:

```tsx
const timelineEvents: TimelineEvent[] = [
  // ... existing events
  {
    year: 1985,
    title: "Education",
    description: "Graduated from University",
  },
  {
    year: 2005,
    title: "Career",
    description: "Started working at Company X",
  },
];
```

### Customizing Colors

Modify the `getGenderColor()` and related functions to use different color schemes:

```tsx
function getGenderColor(gender?: string): string {
  if (!gender) return "bg-gray-100";
  const g = gender.toLowerCase();
  return g === "female"
    ? "bg-purple-50" // Changed from rose
    : g === "male"
      ? "bg-blue-50" // Changed from sky
      : "bg-slate-50";
}
```

## Browser Support

- Chrome/Edge 90+
- Firefox 88+
- Safari 14+
- Mobile browsers (iOS Safari 14+, Chrome Android)

## Dependencies

The component requires:

- **React 18+**: For hooks and state management
- **Tailwind CSS 3+**: For styling
- **lucide-react**: For icons
- **date-fns**: For date formatting
- Your custom UI component library:
  - `@/components/ui/avatar`
  - `@/components/ui/button`
  - `@/components/ui/card`
  - `@/components/ui/badge`
  - `@/components/ui/alert`

## Troubleshooting

### Panel not showing

- Ensure `member` prop is not null
- Check z-index values if other elements are overlapping

### Photos not displaying

- Verify photo URLs are valid and accessible
- Check if CORS is properly configured
- Ensure photoUrl starts with 'http' or 'data:'

### Timeline not showing

- Add birthDate to member object
- Timeline only appears if there are events

### Styling issues

- Ensure Tailwind CSS is properly configured
- Check that custom color tokens are defined in tailwind.config.ts
- Verify dark mode is working in your app

## Future Enhancement Ideas

1. **Photo Management**
   - Upload new photos
   - Photo carousel
   - Timeline-based photo gallery

2. **Events Enhancement**
   - Add custom timeline events
   - Education history
   - Career history
   - Travel records

3. **Documentation**
   - Notes/stories section
   - Audio/video interviews
   - Documents and artifacts

4. **Analytics**
   - View tracking
   - Most viewed members
   - Engagement metrics

5. **Sharing Features**
   - Generate sharable links
   - PDF export
   - Social media sharing

6. **Relationships**
   - Visual relationship diagram
   - DNA connections
   - Descendant counter

## Files Created

- `/client/src/components/MemberProfilePage.tsx` - Main component
- `/client/src/components/MemberProfilePage.examples.tsx` - Usage examples
- `/client/src/hooks/use-member-profile.ts` - State management hook
- `/client/src/documentation/MEMBER_PROFILE_README.md` - This file

## Support

For issues or questions:

1. Check the examples file
2. Review the component props documentation
3. Ensure all dependencies are installed
4. Verify schema matches expected structure
