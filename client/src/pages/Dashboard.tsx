import { useCallback, useMemo, useState, useEffect } from "react";
import { useLocation } from "wouter";
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Edge,
  Node,
  Panel,
  useReactFlow,
  ReactFlowProvider,
} from "reactflow";
import "reactflow/dist/style.css";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Plus, Search, ZoomIn, ZoomOut, Download, 
  Trash2, Edit2, Share2, Info, LogOut, Moon, Sun, GitCompareArrows, BarChart3, Bell
} from "lucide-react";

import { differenceInDays, startOfDay, addYears } from "date-fns";

import { useFamilyMembers, useCreateFamilyMember, useUpdateFamilyMember, useDeleteFamilyMember } from "@/hooks/use-family-members";
import { useAuth } from "@/hooks/use-auth";
import { useTheme } from "@/hooks/use-theme";
import { useMemberProfile } from "@/hooks/use-member-profile";
import FamilyMemberNode from "@/components/FamilyMemberNode";
import { MemberForm } from "@/components/MemberForm";
import { RelationshipFinderModal } from "@/components/RelationshipFinderModal";
import { UpcomingEventsModal } from "@/components/UpcomingEventsModal";
import MemberProfilePage from "@/components/MemberProfilePage";
import FamilyStatsDashboard from "@/components/FamilyStatsDashboard";
import { transformMembersToGraph, getLayoutedElements } from "@/lib/graph-utils";
import { findRelationship } from "@/lib/relationship-finder";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { FamilyMember } from "@shared/schema";

const nodeTypes = {
  familyMember: FamilyMemberNode,
};

// Wrapper to provide ReactFlow context
export default function DashboardWrapper() {
  return (
    <ReactFlowProvider>
      <Dashboard />
    </ReactFlowProvider>
  );
}

function Dashboard() {
  const [, navigate] = useLocation();
  const { logout, user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  
  // Data Fetching
  const { data: members = [], isLoading } = useFamilyMembers();
  const createMember = useCreateFamilyMember();
  const updateMember = useUpdateFamilyMember();
  const deleteMember = useDeleteFamilyMember();

  // Graph State
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const reactFlowInstance = useReactFlow();

  // UI State
  const [selectedNode, setSelectedNode] = useState<Node | null>(null);
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isRelationshipFinderOpen, setIsRelationshipFinderOpen] = useState(false);
  const [isStatsDashboardOpen, setIsStatsDashboardOpen] = useState(false);
  const [isEventsModalOpen, setIsEventsModalOpen] = useState(false);
  const [relationshipLabels, setRelationshipLabels] = useState<Map<number, string>>(new Map());
  const [totalRelationsCount, setTotalRelationsCount] = useState(0);

  // Compute if we have any upcoming events strictly within 30 days
  const hasUpcomingEvents = useMemo(() => {
    if (!members.length) return false;
    const today = startOfDay(new Date());
    return members.some((m) => {
      if (m.deathDate) return false;
      if (m.birthDate) {
        const bdate = new Date(m.birthDate);
        let nextBday = new Date(today.getFullYear(), bdate.getMonth(), bdate.getDate());
        if (nextBday < today) nextBday = addYears(nextBday, 1);
        if (differenceInDays(nextBday, today) <= 30) return true;
      }
      if (m.marriageDate && m.spouseId) {
        const mdate = new Date(m.marriageDate);
        let nextAnniv = new Date(today.getFullYear(), mdate.getMonth(), mdate.getDate());
        if (nextAnniv < today) nextAnniv = addYears(nextAnniv, 1);
        if (differenceInDays(nextAnniv, today) <= 30) return true;
      }
      return false;
    });
  }, [members]);
  
  // Member Profile Page State
  const { state: profileState, actions: profileActions } = useMemberProfile();

  // Helper function: Get ONLY direct related members (spouse, parents, children) for profile display
  const getDirectRelations = (member: FamilyMember): FamilyMember[] => {
    const related = new Map<number, FamilyMember>();

    // Spouse only
    if (member.spouseId) {
      const spouse = members.find((m) => m.id === member.spouseId);
      if (spouse) related.set(spouse.id, spouse);
    }

    // Parents only
    if (member.fatherId) {
      const father = members.find((m) => m.id === member.fatherId);
      if (father) related.set(father.id, father);
    }
    if (member.motherId) {
      const mother = members.find((m) => m.id === member.motherId);
      if (mother) related.set(mother.id, mother);
    }

    // Children only
    const children = members.filter(
      (m) => m.fatherId === member.id || m.motherId === member.id
    );
    children.forEach((c) => related.set(c.id, c));

    return Array.from(related.values());
  };

  // Helper function: Get ALL related members for relation count (includes siblings, grandchildren, etc.)
  const getAllRelatedMembers = (member: FamilyMember): FamilyMember[] => {
    const related = new Map<number, FamilyMember>();

    // 1. Spouse
    if (member.spouseId) {
      const spouse = members.find((m) => m.id === member.spouseId);
      if (spouse) related.set(spouse.id, spouse);
    }

    // 2. Parents
    if (member.fatherId) {
      const father = members.find((m) => m.id === member.fatherId);
      if (father) related.set(father.id, father);
    }
    if (member.motherId) {
      const mother = members.find((m) => m.id === member.motherId);
      if (mother) related.set(mother.id, mother);
    }

    // 3. Children
    const children = members.filter(
      (m) => m.fatherId === member.id || m.motherId === member.id
    );
    children.forEach((c) => related.set(c.id, c));

    // 4. Siblings (same father or mother)
    const siblings = members.filter((m) => {
      if (m.id === member.id) return false;
      if (member.fatherId && m.fatherId === member.fatherId) return true;
      if (member.motherId && m.motherId === member.motherId) return true;
      return false;
    });
    siblings.forEach((s) => related.set(s.id, s));

    // 5. Grandparents
    const parents = [member.fatherId, member.motherId].filter(Boolean);
    parents.forEach((parentId) => {
      const parent = members.find((m) => m.id === parentId);
      if (parent) {
        if (parent.fatherId) {
          const grandpa = members.find((m) => m.id === parent.fatherId);
          if (grandpa) related.set(grandpa.id, grandpa);
        }
        if (parent.motherId) {
          const grandma = members.find((m) => m.id === parent.motherId);
          if (grandma) related.set(grandma.id, grandma);
        }
      }
    });

    // 6. Grandchildren
    children.forEach((child) => {
      const grandchildren = members.filter(
        (m) => m.fatherId === child.id || m.motherId === child.id
      );
      grandchildren.forEach((gc) => related.set(gc.id, gc));
    });

    // 7. Aunts/Uncles (siblings of parents)
    parents.forEach((parentId) => {
      const parent = members.find((m) => m.id === parentId);
      if (parent) {
        // Get aunts/uncles from paternal side
        if (parent.fatherId) {
          const patGrandpa = members.find((m) => m.id === parent.fatherId);
          if (patGrandpa) {
            const auntsUncles = members.filter(
              (m) => (m.fatherId === patGrandpa.id || m.motherId === patGrandpa.id) && m.id !== parent.id
            );
            auntsUncles.forEach((au) => related.set(au.id, au));
          }
        }
        // Get aunts/uncles from maternal side
        if (parent.motherId) {
          const matGrandma = members.find((m) => m.id === parent.motherId);
          if (matGrandma) {
            const auntsUncles = members.filter(
              (m) => (m.fatherId === matGrandma.id || m.motherId === matGrandma.id) && m.id !== parent.id
            );
            auntsUncles.forEach((au) => related.set(au.id, au));
          }
        }
      }
    });

    // 8. Cousins (children of aunts/uncles)
    const auntsUncles = Array.from(related.values()).filter((m) => {
      // Check if this person is an aunt/uncle (sibling of parent)
      const isAuntUncle = parents.some((parentId) => {
        const parent = members.find((p) => p.id === parentId);
        if (!parent) return false;
        if (parent.fatherId && m.fatherId === parent.fatherId) return true;
        if (parent.motherId && m.motherId === parent.motherId) return true;
        return false;
      });
      return isAuntUncle;
    });

    auntsUncles.forEach((au) => {
      const cousins = members.filter(
        (m) => m.fatherId === au.id || m.motherId === au.id
      );
      cousins.forEach((c) => related.set(c.id, c));
    });

    // Remove self from map
    related.delete(member.id);

    return Array.from(related.values());
  };

  // Helper function: Calculate generation number
  const calculateGeneration = (member: FamilyMember): number => {
    let generation = 1;
    let currentMember: FamilyMember | undefined = member;

    while (currentMember) {
      const parent: FamilyMember | undefined = currentMember.fatherId
        ? members.find((m) => m.id === currentMember!.fatherId)
        : currentMember.motherId
          ? members.find((m) => m.id === currentMember!.motherId)
          : undefined;

      if (!parent) break;
      generation++;
      currentMember = parent;
    }

    return generation;
  };

  // Helper function: Get relationship label for a member from main member
  const getRelationshipLabel = (mainMember: FamilyMember, relatedMember: FamilyMember): string => {
    // Spouse/Wife/Husband
    if (mainMember.spouseId === relatedMember.id) {
      return relatedMember.gender === 'female' ? 'Wife' : 'Husband';
    }
    // Father/Mother
    if (mainMember.fatherId === relatedMember.id) return 'Father';
    if (mainMember.motherId === relatedMember.id) return 'Mother';
    // Son/Daughter
    if (relatedMember.fatherId === mainMember.id || relatedMember.motherId === mainMember.id) {
      return relatedMember.gender === 'female' ? 'Daughter' : 'Son';
    }
    // Grandfather/Grandmother
    const parent = members.find((m) => m.id === mainMember.fatherId || m.id === mainMember.motherId);
    if (parent) {
      if (relatedMember.id === parent.fatherId) return 'Grandfather';
      if (relatedMember.id === parent.motherId) return 'Grandmother';
    }
    // Grandson/Granddaughter
    const parentOfRelated = members.find((m) => m.id === relatedMember.fatherId || m.id === relatedMember.motherId);
    if (parentOfRelated) {
      const grandparent = members.find((m) => m.id === mainMember.fatherId || m.id === mainMember.motherId);
      if (grandparent && parentOfRelated.id === grandparent.id) {
        return relatedMember.gender === 'female' ? 'Granddaughter' : 'Grandson';
      }
    }
    // Brother/Sister
    if ((mainMember.fatherId === relatedMember.fatherId || mainMember.motherId === relatedMember.motherId) && mainMember.id !== relatedMember.id) {
      return relatedMember.gender === 'female' ? 'Sister' : 'Brother';
    }
    // In-laws (spouse's family)
    if (mainMember.spouseId) {
      const spouse = members.find((m) => m.id === mainMember.spouseId);
      if (spouse && relatedMember.id === spouse.fatherId) return 'Father-in-law';
      if (spouse && relatedMember.id === spouse.motherId) return 'Mother-in-law';
    }
    return 'Relative';
  };

  // Update graph when data changes
  useEffect(() => {
    if (members.length > 0) {
      const { initialNodes, initialEdges } = transformMembersToGraph(members);
      const { nodes: layoutedNodes, edges: layoutedEdges } = getLayoutedElements(initialNodes, initialEdges);
      
      setNodes(layoutedNodes);
      setEdges(layoutedEdges);
    } else {
        setNodes([]);
        setEdges([]);
    }
  }, [members]);

  // Handle Node Selection - Only open MemberProfilePage
  const onNodeClick = useCallback((_: React.MouseEvent, node: Node) => {
    const memberData = node.data as FamilyMember;
    const allRelations = getAllRelatedMembers(memberData);
    const generation = calculateGeneration(memberData);
    
    // Compute relationship labels for each relation
    const labels = new Map<number, string>();
    allRelations.forEach((relation) => {
      const relResult = findRelationship(memberData.id, relation.id, members);
      labels.set(relation.id, relResult ? relResult.relationship : 'Relative');
    });
    setRelationshipLabels(labels);
    setTotalRelationsCount(allRelations.length);

    // Open profile with all relations so they are shown in the sidebar
    profileActions.openProfile(memberData, allRelations, generation);
  }, [members, profileActions]);

  // Handle Search
  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const term = e.target.value.toLowerCase();
    setSearchTerm(term);
    
    if (term === "") return;

    const foundNode = nodes.find(node => 
      node.data.firstName.toLowerCase().includes(term) || 
      node.data.lastName.toLowerCase().includes(term)
    );

    if (foundNode) {
      reactFlowInstance.setCenter(foundNode.position.x, foundNode.position.y, { zoom: 1.5, duration: 1000 });
      // Optionally highlight the node
      setNodes(nodes.map(n => ({
        ...n,
        selected: n.id === foundNode.id
      })));
    }
  };

  // CRUD Operations Wrappers
  const handleCreate = async (data: any) => {
    await createMember.mutateAsync(data);
    setIsAddDialogOpen(false);
  };

  const handleUpdate = async (data: any) => {
    if (!selectedNode) return;
    await updateMember.mutateAsync({ id: selectedNode.data.id, ...data });
    setIsEditing(false);
  };

  const handleDelete = async () => {
    if (!selectedNode) return;
    await deleteMember.mutateAsync(selectedNode.data.id);
    setIsDeleteDialogOpen(false);
    setIsSheetOpen(false);
    setSelectedNode(null);
  };

  if (isLoading) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          <p className="text-muted-foreground animate-pulse">Loading lineage...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-background relative overflow-hidden flex flex-col">
      {/* Header / Toolbar */}
      <header className="absolute top-0 left-0 right-0 z-10 p-2 md:p-4 pointer-events-none">
        <div className="max-w-7xl mx-auto flex items-start justify-between gap-2 md:gap-4">
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-card/80 backdrop-blur-md p-3 md:p-4 rounded-xl md:rounded-2xl shadow-lg border border-border pointer-events-auto"
          >
            <h1 className="text-lg md:text-2xl font-display font-bold text-primary flex items-center gap-2">
              <span className="bg-primary text-primary-foreground p-1 rounded-md">
                 <Share2 className="w-4 md:w-5 h-4 md:h-5" />
              </span>
              <span className="hidden sm:inline">Heritage Tree</span>
              <span className="sm:hidden">Tree</span>
            </h1>
            <p className="text-xs text-muted-foreground mt-1 font-medium">
              {user?.email} • {members.length} members
            </p>
          </motion.div>

          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex items-center gap-1 md:gap-2 pointer-events-auto flex-wrap justify-end"
          >
             {/* Desktop Search */}
             <div className="hidden md:block relative group">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
                <Input 
                  className="pl-9 w-[200px] md:w-[300px] bg-card/80 backdrop-blur-md border-border shadow-sm transition-all focus:w-[350px]" 
                  placeholder="Search ancestors..." 
                  value={searchTerm}
                  onChange={handleSearch}
                  data-testid="input-search"
                />
             </div>

             {/* Mobile Search Icon */}
             <Button 
               size="icon" 
               variant="ghost"
               className="md:hidden rounded-lg"
               onClick={() => setIsSearchOpen(!isSearchOpen)}
               data-testid="button-search-toggle"
             >
               <Search className="w-5 h-5" />
             </Button>

             {/* Mobile Search Input */}
             <AnimatePresence>
               {isSearchOpen && (
                 <motion.div
                   initial={{ opacity: 0, width: 0 }}
                   animate={{ opacity: 1, width: "auto" }}
                   exit={{ opacity: 0, width: 0 }}
                   className="md:hidden relative"
                 >
                   <Input 
                     className="pl-3 w-[140px] sm:w-[200px] bg-card/80 backdrop-blur-md border-border shadow-sm" 
                     placeholder="Search..." 
                     value={searchTerm}
                     onChange={handleSearch}
                     autoFocus
                     data-testid="input-search-mobile"
                   />
                 </motion.div>
               )}
             </AnimatePresence>
             
             {/* Relationship Finder Button */}
             <Button 
               size="icon" 
               variant="ghost"
               className="rounded-lg"
               onClick={() => setIsRelationshipFinderOpen(true)}
               title="Find relationship between members"
               data-testid="button-relationship-finder"
             >
               <GitCompareArrows className="w-5 h-5" />
             </Button>
             {/* Events Notification Button */}
             <Button
               size="icon"
               variant="ghost"
               className="rounded-lg relative"
               onClick={() => setIsEventsModalOpen(true)}
               title="Upcoming Events"
               data-testid="button-events-modal"
             >
               <Bell className="w-5 h-5" />
               {hasUpcomingEvents && (
                 <span className="absolute top-2 right-2.5 w-2 h-2 bg-red-500 rounded-full border-1 border-background">
                   <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                 </span>
               )}
             </Button>

             {/* Family Stats Button */}
             <Button 
               size="icon" 
               variant="ghost"
               className="rounded-lg"
               onClick={() => setIsStatsDashboardOpen(true)}
               title="View family statistics"
               data-testid="button-stats-dashboard"
             >
               <BarChart3 className="w-5 h-5" />
             </Button>

             {/* Desktop Add Button */}
             <Button 
               size="lg" 
               className="hidden sm:flex rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all"
               onClick={() => setIsAddDialogOpen(true)}
               data-testid="button-add-member"
             >
               <Plus className="w-5 h-5 mr-2" />
               Add Member
             </Button>

             {/* Mobile Add Button */}
             <Button 
               size="icon" 
               className="sm:hidden rounded-lg shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all"
               onClick={() => setIsAddDialogOpen(true)}
               data-testid="button-add-member-mobile"
             >
               <Plus className="w-5 h-5" />
             </Button>

             {/* Theme Toggle Button */}
             <Button 
               size="icon" 
               variant="ghost"
               className="rounded-lg"
               onClick={toggleTheme}
               title={theme === "light" ? "Switch to dark mode" : "Switch to light mode"}
               data-testid="button-theme-toggle"
             >
               {theme === "light" ? (
                 <Moon className="w-5 h-5" />
               ) : (
                 <Sun className="w-5 h-5" />
               )}
             </Button>

             {/* Logout Button */}
             <Button 
               size="icon" 
               variant="ghost"
               className="rounded-lg"
               onClick={async () => {
                 await logout.mutateAsync();
                 navigate("/login");
               }}
               data-testid="button-logout"
             >
               <LogOut className="w-5 h-5" />
             </Button>
          </motion.div>
        </div>
      </header>

      {/* Main Canvas */}
      <div className="flex-1 w-full h-full">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={nodeTypes}
          onNodeClick={onNodeClick}
          fitView
          minZoom={0.1}
          maxZoom={2}
          attributionPosition="bottom-right"
          className="bg-neutral-50 dark:bg-neutral-950"
        >
          <Background color="#94a3b8" gap={24} size={1} />
          <Controls className="!bg-card !border-border !shadow-xl !rounded-lg md:!rounded-xl overflow-hidden" />
          <MiniMap 
            style={{
              backgroundColor: 'var(--card)',
              border: '2px solid var(--border)',
              borderRadius: '8px',
              boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
            }}
            nodeColor={(n) => n.data.gender === 'female' ? '#fb7185' : '#38bdf8'}
            maskColor="rgba(0,0,0, 0.3)"
          />
        </ReactFlow>
      </div>

      {/* Add Member Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-display">Add Family Member</DialogTitle>
            <DialogDescription>
              Create a new node in your family tree. Fill in the details below.
            </DialogDescription>
          </DialogHeader>
          <MemberForm 
            onSubmit={handleCreate} 
            isSubmitting={createMember.isPending} 
            onCancel={() => setIsAddDialogOpen(false)} 
          />
        </DialogContent>
      </Dialog>

      {/* Member Details Sidebar / Sheet */}
      <Sheet open={isSheetOpen} onOpenChange={setIsSheetOpen}>
        <SheetContent className="w-full sm:max-w-[500px] overflow-y-auto">
          {selectedNode && (
            <AnimatePresence mode="wait">
              {isEditing ? (
                <motion.div
                  key="edit-form"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="mt-6"
                >
                  <div className="mb-6 flex items-center justify-between">
                     <h2 className="text-xl font-display font-bold">Edit Profile</h2>
                     <Button variant="ghost" size="sm" onClick={() => setIsEditing(false)}>Cancel</Button>
                  </div>
                  <MemberForm 
                    initialData={selectedNode.data} 
                    onSubmit={handleUpdate} 
                    isSubmitting={updateMember.isPending}
                    onCancel={() => setIsEditing(false)}
                  />
                </motion.div>
              ) : (
                <motion.div
                  key="view-details"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                >
                  <SheetHeader className="pb-6 border-b">
                    <div className="flex justify-center mb-6">
                      <div className="relative">
                        <div className={`absolute -inset-2 rounded-full opacity-20 blur-lg ${selectedNode.data.gender === 'female' ? 'bg-rose-500' : 'bg-sky-500'}`} />
                        <img 
                          src={selectedNode.data.photoUrl || "https://upload.wikimedia.org/wikipedia/commons/7/7c/Profile_avatar_placeholder_large.png"} 
                          alt={selectedNode.data.firstName}
                          className="w-32 h-32 rounded-full object-cover border-4 border-background shadow-xl relative z-10" 
                        />
                      </div>
                    </div>
                    
                    <SheetTitle className="text-3xl font-display text-center">
                      {selectedNode.data.firstName} {selectedNode.data.lastName}
                    </SheetTitle>
                    <SheetDescription className="text-center text-base">
                      {selectedNode.data.birthDate && new Date(selectedNode.data.birthDate).toLocaleDateString()}
                      {selectedNode.data.deathDate && ` - ${new Date(selectedNode.data.deathDate).toLocaleDateString()}`}
                    </SheetDescription>
                  </SheetHeader>

                  <div className="py-6 space-y-6">
                    {/* Actions */}
                    <div className="flex gap-3 justify-center">
                      <Button onClick={() => setIsEditing(true)} variant="outline" className="flex-1">
                        <Edit2 className="w-4 h-4 mr-2" /> Edit
                      </Button>
                      <Button onClick={() => setIsDeleteDialogOpen(true)} variant="destructive" className="flex-1 bg-red-50 text-red-600 hover:bg-red-100 border-red-200">
                        <Trash2 className="w-4 h-4 mr-2" /> Delete
                      </Button>
                    </div>

                    {/* Bio Section */}
                    <div className="bg-muted/50 p-4 rounded-xl">
                      <h4 className="font-semibold mb-2 flex items-center gap-2">
                        <Info className="w-4 h-4" /> Biography
                      </h4>
                      <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap">
                        {selectedNode.data.description || "No description added yet."}
                      </p>
                    </div>

                    {/* Info Grid */}
                    <div className="grid grid-cols-2 gap-4">
                       <div className="p-3 bg-card border rounded-lg">
                          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Gender</span>
                          <p className="capitalize font-medium">{selectedNode.data.gender}</p>
                       </div>
                       <div className="p-3 bg-card border rounded-lg">
                          <span className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">Status</span>
                          <p className="font-medium">{selectedNode.data.deathDate ? "Deceased" : "Living"}</p>
                       </div>
                    </div>

                    {/* Spouse Section */}
                    {(() => {
                      const spouse = members.find(m => 
                        m.id === selectedNode.data.spouseId || 
                        m.spouseId === selectedNode.data.id
                      );
                      if (!spouse) return null;
                      return (
                        <div className="bg-muted/50 p-4 rounded-xl">
                          <h4 className="font-semibold mb-3 flex items-center gap-2 text-sm">
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-pink-500/10 text-pink-500">
                              💍
                            </span>
                            Spouse
                          </h4>
                          <button
                            onClick={() => {
                              const spouseNode = nodes.find(n => n.data.id === spouse.id);
                              if (spouseNode) {
                                setSelectedNode(spouseNode);
                                reactFlowInstance.setCenter(spouseNode.position.x, spouseNode.position.y, { zoom: 1.5, duration: 800 });
                              }
                            }}
                            className="w-full flex items-center gap-3 p-3 bg-card border rounded-lg hover:border-primary/50 hover:shadow-sm transition-all text-left"
                          >
                            <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center text-sm font-bold flex-shrink-0 ${spouse.gender === 'female' ? 'bg-rose-500/20 text-rose-500 border-rose-500/30' : 'bg-sky-500/20 text-sky-500 border-sky-500/30'}`}>
                              {spouse.firstName[0]}
                            </div>
                            <div>
                              <p className="font-medium text-sm">{spouse.firstName} {spouse.lastName}</p>
                              <p className="text-xs text-muted-foreground capitalize">{spouse.gender === 'male' ? 'Husband' : spouse.gender === 'female' ? 'Wife' : 'Spouse'}</p>
                            </div>
                          </button>
                        </div>
                      );
                    })()}

                    {/* Siblings Section */}
                    {(() => {
                      const currentMember = selectedNode.data as FamilyMember;
                      const siblings = members.filter(m => {
                        if (m.id === currentMember.id) return false;
                        if (currentMember.fatherId && m.fatherId === currentMember.fatherId) return true;
                        if (currentMember.motherId && m.motherId === currentMember.motherId) return true;
                        return false;
                      });
                      if (siblings.length === 0) return null;
                      return (
                        <div className="bg-muted/50 p-4 rounded-xl">
                          <h4 className="font-semibold mb-3 flex items-center gap-2 text-sm">
                            <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-violet-500/10 text-violet-500">
                              👫
                            </span>
                            Siblings
                            <span className="ml-auto text-xs font-normal text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                              {siblings.length}
                            </span>
                          </h4>
                          <div className="space-y-2">
                            {siblings.map(sibling => (
                              <button
                                key={sibling.id}
                                onClick={() => {
                                  const siblingNode = nodes.find(n => n.data.id === sibling.id);
                                  if (siblingNode) {
                                    setSelectedNode(siblingNode);
                                    reactFlowInstance.setCenter(siblingNode.position.x, siblingNode.position.y, { zoom: 1.5, duration: 800 });
                                  }
                                }}
                                className="w-full flex items-center gap-3 p-3 bg-card border rounded-lg hover:border-primary/50 hover:shadow-sm transition-all text-left"
                              >
                                <div className={`w-9 h-9 rounded-full border-2 flex items-center justify-center text-sm font-bold flex-shrink-0 ${sibling.gender === 'female' ? 'bg-rose-500/20 text-rose-500 border-rose-500/30' : 'bg-sky-500/20 text-sky-500 border-sky-500/30'}`}>
                                  {sibling.firstName[0]}
                                </div>
                                <div>
                                  <p className="font-medium text-sm">{sibling.firstName} {sibling.lastName}</p>
                                  <p className="text-xs text-muted-foreground capitalize">{sibling.gender === 'male' ? 'Brother' : sibling.gender === 'female' ? 'Sister' : 'Sibling'}</p>
                                </div>
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </SheetContent>
      </Sheet>

      {/* Relationship Finder Modal */}
      <RelationshipFinderModal
        open={isRelationshipFinderOpen}
        onOpenChange={setIsRelationshipFinderOpen}
        members={members}
      />

      {/* Member Profile Page */}
      {profileState.isOpen && (
        <MemberProfilePage
          member={profileState.selectedMember}
          onClose={profileActions.closeProfile}
          relations={profileState.relations}
          relationshipLabels={relationshipLabels}
          totalRelationsCount={totalRelationsCount}
          generationNumber={profileState.generationNumber}
          onEdit={() => {
            // Close profile page and open sheet for editing
            profileActions.closeProfile();
            if (profileState.selectedMember) {
              const nodeData = profileState.selectedMember;
              setSelectedNode({
                id: nodeData.id.toString(),
                data: nodeData,
                position: { x: 0, y: 0 },
              } as Node);
              setIsEditing(true);
              setIsSheetOpen(true);
            }
          }}
          onAddRelation={() => {
            // TODO: Open add relation modal
            console.log('Add relation to:', profileState.selectedMember?.firstName);
          }}
          onShare={() => {
            // TODO: Open share dialog
            const name = `${profileState.selectedMember?.firstName} ${profileState.selectedMember?.lastName}`;
            console.log('Share profile:', name);
          }}
        />
      )}

      {/* Delete Confirmation Alert */}
      <AlertDialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete 
              <span className="font-bold text-foreground mx-1">
                {selectedNode?.data.firstName} {selectedNode?.data.lastName}
              </span> 
              and remove them from the family tree.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete Member
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Family Statistics Dashboard */}
      <FamilyStatsDashboard
        members={members}
        open={isStatsDashboardOpen}
        onOpenChange={setIsStatsDashboardOpen}
      />

      <UpcomingEventsModal
         open={isEventsModalOpen}
         onOpenChange={setIsEventsModalOpen}
         members={members}
      />
    </div>
  );
}
