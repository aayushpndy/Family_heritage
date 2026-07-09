import { useState, useMemo, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { X, ArrowRight, Search, Users, Sparkles } from "lucide-react";
import { findRelationship } from "@/lib/relationship-finder";
import { FamilyMember } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface RelationshipFinderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: FamilyMember[];
}

export function RelationshipFinderModal({
  open,
  onOpenChange,
  members,
}: RelationshipFinderModalProps) {
  const [personASearch, setPersonASearch] = useState("");
  const [personBSearch, setPersonBSearch] = useState("");
  const [personA, setPersonA] = useState<FamilyMember | null>(null);
  const [personB, setPersonB] = useState<FamilyMember | null>(null);
  const [showDropdownA, setShowDropdownA] = useState(false);
  const [showDropdownB, setShowDropdownB] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const dropdownARef = useRef<HTMLDivElement>(null);
  const dropdownBRef = useRef<HTMLDivElement>(null);

  // Close dropdowns on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        dropdownARef.current &&
        !dropdownARef.current.contains(event.target as Node)
      ) {
        setShowDropdownA(false);
      }
      if (
        dropdownBRef.current &&
        !dropdownBRef.current.contains(event.target as Node)
      ) {
        setShowDropdownB(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Filter members for search
  const filteredMembersA = useMemo(() => {
    if (!personASearch.trim()) return members;
    const term = personASearch.toLowerCase();
    return members.filter(
      (m) =>
        m.firstName.toLowerCase().includes(term) ||
        m.lastName.toLowerCase().includes(term) ||
        `${m.firstName} ${m.lastName}`.toLowerCase().includes(term)
    );
  }, [members, personASearch]);

  const filteredMembersB = useMemo(() => {
    if (!personBSearch.trim()) return members;
    const term = personBSearch.toLowerCase();
    return members.filter(
      (m) =>
        m.firstName.toLowerCase().includes(term) ||
        m.lastName.toLowerCase().includes(term) ||
        `${m.firstName} ${m.lastName}`.toLowerCase().includes(term)
    );
  }, [members, personBSearch]);

  // Compute relationship
  const relationship = useMemo(() => {
    if (!personA || !personB) return null;
    return findRelationship(personA.id, personB.id, members);
  }, [personA, personB, members]);

  const handleFind = () => {
    setHasSearched(true);
  };

  const handleReset = () => {
    setPersonA(null);
    setPersonB(null);
    setPersonASearch("");
    setPersonBSearch("");
    setHasSearched(false);
  };

  const selectPersonA = (member: FamilyMember) => {
    setPersonA(member);
    setPersonASearch(`${member.firstName} ${member.lastName}`);
    setShowDropdownA(false);
    setHasSearched(false);
  };

  const selectPersonB = (member: FamilyMember) => {
    setPersonB(member);
    setPersonBSearch(`${member.firstName} ${member.lastName}`);
    setShowDropdownB(false);
    setHasSearched(false);
  };

  // Get avatar color based on gender
  const getAvatarBg = (gender: string) => {
    if (gender === "female") return "bg-rose-500/20 text-rose-500 border-rose-500/30";
    return "bg-sky-500/20 text-sky-500 border-sky-500/30";
  };

  const getBadgeColorClass = (type?: string) => {
    switch(type) {
      case 'sibling': return 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30';
      case 'cousin': return 'bg-blue-500/15 text-blue-600 border-blue-500/30';
      case 'parent/child': return 'bg-purple-500/15 text-purple-600 border-purple-500/30';
      case 'grandparent': return 'bg-amber-500/15 text-amber-600 border-amber-500/30';
      case 'self': return 'bg-gray-500/15 text-gray-600 border-gray-500/30';
      default: return 'bg-slate-500/15 text-slate-600 border-slate-500/30';
    }
  };

  const handleRandomPair = () => {
    if (members.length < 2) return;
    const a = members[Math.floor(Math.random() * members.length)];
    let b = members[Math.floor(Math.random() * members.length)];
    let attempts = 0;
    while (b.id === a.id && attempts < 10) {
      b = members[Math.floor(Math.random() * members.length)];
      attempts++;
    }
    selectPersonA(a);
    selectPersonB(b);
    setTimeout(() => setHasSearched(true), 150);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px] max-h-[90vh] overflow-y-auto p-0 gap-0 border-border/50 [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-primary/20 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-primary/40">
        {/* Header */}
        <div className="relative overflow-hidden p-6 pb-4">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-accent/5" />
          <DialogHeader className="relative z-10">
            <DialogTitle className="text-xl font-display flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-primary/10">
                <Users className="w-5 h-5 text-primary" />
              </div>
              Relationship Finder
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Select two family members to discover how they are related.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="px-6 pb-6 space-y-5">
          {/* Person A Input */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground/80 flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-bold">
                1
              </span>
              First Person
            </label>
            <div className="relative" ref={dropdownARef}>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                className="pl-9 bg-card border-border"
                placeholder="Type a name..."
                value={personASearch}
                onChange={(e) => {
                  setPersonASearch(e.target.value);
                  setShowDropdownA(true);
                  setPersonA(null);
                  setHasSearched(false);
                }}
                onFocus={() => setShowDropdownA(true)}
                data-testid="input-person-a"
              />
              <AnimatePresence>
                {showDropdownA && filteredMembersA.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15 }}
                    className="absolute z-[100] w-full mt-1 bg-background border border-border rounded-lg shadow-xl max-h-[160px] overflow-y-auto"
                  >
                    {filteredMembersA.map((m) => (
                      <button
                        key={m.id}
                        className="w-full text-left px-3 py-2 hover:bg-accent/50 transition-colors flex items-center gap-2 text-sm"
                        onClick={() => selectPersonA(m)}
                        data-testid={`select-person-a-${m.id}`}
                      >
                        <span className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-bold flex-shrink-0 ${getAvatarBg(m.gender)}`}>
                          {m.firstName[0]}
                        </span>
                        <span className="truncate">
                          {m.firstName} {m.lastName}
                        </span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Connection Arrow */}
          <div className="flex justify-center">
            <motion.div
              animate={{ y: [0, 3, 0] }}
              transition={{ duration: 1.5, repeat: Infinity, ease: "easeInOut" }}
              className="p-2 rounded-full bg-muted/50"
            >
              <ArrowRight className="w-4 h-4 text-muted-foreground rotate-90" />
            </motion.div>
          </div>

          {/* Person B Input */}
          <div className="space-y-2">
            <label className="text-sm font-semibold text-foreground/80 flex items-center gap-1.5">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-primary/10 text-primary text-xs font-bold">
                2
              </span>
              Second Person
            </label>
            <div className="relative" ref={dropdownBRef}>
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4" />
              <Input
                className="pl-9 bg-card border-border"
                placeholder="Type a name..."
                value={personBSearch}
                onChange={(e) => {
                  setPersonBSearch(e.target.value);
                  setShowDropdownB(true);
                  setPersonB(null);
                  setHasSearched(false);
                }}
                onFocus={() => setShowDropdownB(true)}
                data-testid="input-person-b"
              />
              <AnimatePresence>
                {showDropdownB && filteredMembersB.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.15 }}
                    className="absolute z-[100] w-full mt-1 bg-background border border-border rounded-lg shadow-xl max-h-[160px] overflow-y-auto"
                  >
                    {filteredMembersB.map((m) => (
                      <button
                        key={m.id}
                        className="w-full text-left px-3 py-2 hover:bg-accent/50 transition-colors flex items-center gap-2 text-sm"
                        onClick={() => selectPersonB(m)}
                        data-testid={`select-person-b-${m.id}`}
                      >
                        <span className={`w-7 h-7 rounded-full border flex items-center justify-center text-xs font-bold flex-shrink-0 ${getAvatarBg(m.gender)}`}>
                          {m.firstName[0]}
                        </span>
                        <span className="truncate">
                          {m.firstName} {m.lastName}
                        </span>
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Quick Examples */}
          <div className="flex gap-2 justify-center pb-2">
            <span className="text-xs font-semibold text-muted-foreground flex items-center mr-2">Quick try:</span>
            <Button variant="secondary" size="sm" onClick={handleRandomPair} className="h-7 text-xs rounded-full px-3">
              Random Pair
            </Button>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 pt-1 border-t border-border/50">
            <Button
              className="flex-1 rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all font-semibold"
              disabled={!personA || !personB}
              onClick={handleFind}
              data-testid="button-find-relationship"
            >
              <Sparkles className="w-4 h-4 mr-2" />
              Find Relationship
            </Button>
            <Button
              variant="outline"
              className="rounded-xl font-semibold"
              onClick={handleReset}
              data-testid="button-reset-relationship"
            >
              Reset
            </Button>
          </div>

          {/* Result */}
          <AnimatePresence>
            {hasSearched && (
              <motion.div
                initial={{ opacity: 0, y: 10, height: 0 }}
                animate={{ opacity: 1, y: 0, height: "auto" }}
                exit={{ opacity: 0, y: 10, height: 0 }}
                transition={{ duration: 0.3, ease: "easeOut" }}
              >
                {relationship ? (
                  <div className="relative overflow-hidden rounded-xl border border-border bg-gradient-to-br from-primary/5 via-card to-accent/5 p-5">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-primary/5 rounded-full -translate-y-1/2 translate-x-1/2" />
                    
                    <div className="relative z-10 flex flex-col items-center">
                      <motion.div
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ delay: 0.1, type: "spring", stiffness: 200 }}
                        className="mb-3"
                      >
                        <span className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-full font-bold text-lg border shadow-sm ${getBadgeColorClass(relationship.relationshipType)}`}>
                          <Sparkles className="w-4 h-4" />
                          {relationship.relationship}
                        </span>
                      </motion.div>

                      <motion.p
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.2 }}
                        className="text-sm text-center text-muted-foreground leading-relaxed font-medium mb-6 px-4"
                      >
                        {relationship.sentence}
                      </motion.p>

                      <div className="grid grid-cols-2 gap-3 w-full mb-6">
                        <div className="bg-background/80 backdrop-blur border rounded-xl p-3 text-center shadow-sm">
                          <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold block mb-1">Gap</span>
                          <div className="font-semibold text-sm">{relationship.generationGap} {Math.abs(relationship.generationGap) === 1 ? 'Gen' : 'Gens'}</div>
                        </div>
                        <div className="bg-background/80 backdrop-blur border rounded-xl p-3 text-center shadow-sm">
                          <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold block mb-1">Type</span>
                          <div className="font-semibold text-sm capitalize">{relationship.relationshipType.replace('/', ' ')}</div>
                        </div>
                      </div>

                      {/* Path Strip */}
                      {relationship.pathMembers && relationship.pathMembers.length > 0 && (
                        <div className="w-full">
                          <span className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold block mb-2 text-center">Connection Path</span>
                          <div className="p-4 bg-background/80 backdrop-blur rounded-xl border flex flex-col gap-0 items-center overflow-y-auto overflow-x-hidden w-full shadow-inner max-h-[220px] relative [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-primary/20 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-primary/40">
                            {relationship.pathMembers.map((m: any, i: number) => (
                              <div key={`${m.id}-${i}`} className="flex flex-col items-center w-full max-w-[200px]">
                                <div className="flex items-center gap-4 w-full p-2 rounded-xl bg-card border shadow-sm relative z-10 transition-transform hover:scale-105">
                                  <div className={`w-10 h-10 rounded-full border-2 shadow-sm flex items-center justify-center flex-shrink-0 ${
                                      i === 0 || i === relationship.pathMembers.length - 1 
                                        ? getAvatarBg(m.gender) + ' ring-2 ring-primary ring-offset-1 dark:ring-offset-background'
                                        : getAvatarBg(m.gender)
                                  }`}>
                                    <span className="text-base font-bold">{m.firstName[0]}</span>
                                  </div>
                                  <div className="flex flex-col text-left overflow-hidden">
                                     <span className="text-sm font-semibold truncate w-[110px]">{m.firstName} {m.lastName}</span>
                                     <span className="text-[10px] text-muted-foreground capitalize">
                                        {i === 0 ? "Initial Person" : relationship.path[i-1]}
                                     </span>
                                  </div>
                                </div>
                                
                                {i < relationship.pathMembers.length - 1 && (
                                  <div className="flex flex-col items-center justify-center h-8 w-full relative -my-1 z-0 relative group">
                                     <div className="w-[3px] h-full bg-border" />
                                     <ArrowRight className="w-4 h-4 text-primary bg-background absolute rotate-90 rounded-full p-[1px] shadow-sm border border-border" />
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="text-center p-5 rounded-xl border border-border bg-muted/30">
                    <p className="text-muted-foreground text-sm font-medium">
                      No relationship found between these two members. They may not be connected in your family tree.
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </DialogContent>
    </Dialog>
  );
}
