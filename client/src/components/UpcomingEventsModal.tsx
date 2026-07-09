import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Cake, Heart, Users, Sparkles } from "lucide-react";
import { differenceInDays, addYears, startOfDay } from "date-fns";
import { FamilyMember } from "@shared/schema";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

interface UpcomingEventsModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  members: FamilyMember[];
  onMemberClick?: (memberId: number) => void;
}

interface EventItem {
  id: string;
  memberIds: number[];
  title: string;
  subtitle: string;
  date: Date;
  daysAway: number;
  type: "birthday" | "anniversary";
  initials: string[];
}

export function UpcomingEventsModal({ open, onOpenChange, members, onMemberClick }: UpcomingEventsModalProps) {
  const { birthdays, anniversaries } = useMemo(() => {
    const today = startOfDay(new Date());
    const bdays: EventItem[] = [];
    const annivs: EventItem[] = [];
    const aliveMembers = members.filter((m) => !m.deathDate);

    // Track processed couples to avoid duplicate anniversaries
    const processedCouples = new Set<string>();

    aliveMembers.forEach((member) => {
      // 1. Process Birthdays
      if (member.birthDate) {
        const bdate = new Date(member.birthDate);
        let nextBday = new Date(today.getFullYear(), bdate.getMonth(), bdate.getDate());
        if (nextBday < today) {
          nextBday = addYears(nextBday, 1);
        }
        const daysAway = differenceInDays(nextBday, today);
        bdays.push({
          id: `bday-${member.id}`,
          memberIds: [member.id],
          title: `${member.firstName}'s Birthday`,
          subtitle: `Turning ${nextBday.getFullYear() - bdate.getFullYear()}`,
          date: nextBday,
          daysAway,
          type: "birthday",
          initials: [member.firstName[0]],
        });
      }

      // 2. Process Anniversaries
      if (member.marriageDate && member.spouseId) {
        const spouseId = member.spouseId;
        const coupleKey = [member.id, spouseId].sort().join("-");

        if (!processedCouples.has(coupleKey)) {
          processedCouples.add(coupleKey);
          const spouse = aliveMembers.find((m) => m.id === spouseId);

          if (spouse) {
            const mdate = new Date(member.marriageDate);
            let nextAnniv = new Date(today.getFullYear(), mdate.getMonth(), mdate.getDate());
            if (nextAnniv < today) {
              nextAnniv = addYears(nextAnniv, 1);
            }
            const daysAway = differenceInDays(nextAnniv, today);

            annivs.push({
              id: `anniv-${coupleKey}`,
              memberIds: [member.id, spouse.id],
              title: `${member.firstName} & ${spouse.firstName}'s Anniversary`,
              subtitle: `Celebrating ${nextAnniv.getFullYear() - mdate.getFullYear()} years`,
              date: nextAnniv,
              daysAway,
              type: "anniversary",
              initials: [member.firstName[0], spouse.firstName[0]],
            });
          }
        }
      }
    });

    // Sort and limit to top 5
    return {
      birthdays: bdays.sort((a, b) => a.daysAway - b.daysAway).slice(0, 5),
      anniversaries: annivs.sort((a, b) => a.daysAway - b.daysAway).slice(0, 5),
    };
  }, [members]);

  const getEventWording = (daysAway: number) => {
    if (daysAway === 0) return "is today! 🎉";
    if (daysAway === 1) return "is tomorrow!";
    if (daysAway <= 3) return "is coming up soon ✨";
    if (daysAway <= 7) return "is next week";
    return `in ${daysAway} days`;
  };

  const getEventColor = (type: "birthday" | "anniversary", daysAway: number) => {
    if (daysAway === 0) return "bg-gradient-to-r from-amber-400 to-orange-500 text-white shadow-md shadow-orange-500/20";
    if (type === "birthday") return "bg-sky-500/10 text-sky-600 border border-sky-500/20";
    return "bg-rose-500/10 text-rose-600 border border-rose-500/20";
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring", stiffness: 300, damping: 24 } }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[480px] p-0 overflow-hidden bg-background/80 backdrop-blur-xl border border-border/50 shadow-2xl rounded-2xl [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-primary/20 [&::-webkit-scrollbar-thumb]:rounded-full hover:[&::-webkit-scrollbar-thumb]:bg-primary/40">
        {/* Header Ribbon */}
        <div className="relative overflow-hidden p-6 pb-4 border-b">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-accent/10" />
          <DialogHeader className="relative z-10">
            <DialogTitle className="text-xl font-display flex items-center gap-2">
              <div className="p-2 rounded-xl bg-primary/10">
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
              Upcoming Events
            </DialogTitle>
            <DialogDescription className="text-muted-foreground pt-1">
              Never miss a family milestone.
            </DialogDescription>
          </DialogHeader>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-6 space-y-8 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-primary/20 hover:[&::-webkit-scrollbar-thumb]:bg-primary/40 [&::-webkit-scrollbar-thumb]:rounded-full">
          {/* Birthdays Section */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
              <Cake className="w-4 h-4 text-sky-500" />
              Birthdays
            </h4>
            {birthdays.length === 0 ? (
              <p className="text-sm text-muted-foreground/60 italic">No upcoming birthdays.</p>
            ) : (
              <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-3">
                {birthdays.map((event) => (
                  <motion.div
                    key={event.id}
                    variants={itemVariants}
                    whileHover={{ scale: 1.02 }}
                    className="flex flex-col p-4 rounded-xl bg-card border shadow-sm transition-all cursor-pointer hover:border-sky-500/30 hover:shadow-sky-500/10 group"
                    onClick={() => {
                        onOpenChange(false);
                        if (onMemberClick) onMemberClick(event.memberIds[0]);
                    }}
                  >
                    <div className="flex items-center gap-4">
                      {/* Avatar */}
                      <div className="w-12 h-12 rounded-full bg-sky-500/10 text-sky-600 border border-sky-500/20 flex items-center justify-center font-bold text-lg flex-shrink-0 group-hover:scale-110 transition-transform">
                        {event.initials[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-foreground truncate">{event.title} <span className="font-normal opacity-80">{getEventWording(event.daysAway)}</span></div>
                        <div className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
                          <span className={event.daysAway === 0 ? 'text-orange-500 font-semibold' : ''}>{event.subtitle}</span>
                        </div>
                      </div>
                      <Badge className={getEventColor("birthday", event.daysAway)}>
                        {event.daysAway === 0 ? "Today" : `${event.daysAway}d`}
                      </Badge>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>

          {/* Anniversaries Section */}
          <div className="space-y-4">
            <h4 className="text-sm font-bold text-muted-foreground uppercase tracking-widest flex items-center gap-2">
              <Heart className="w-4 h-4 text-rose-500" />
              Anniversaries
            </h4>
            {anniversaries.length === 0 ? (
              <p className="text-sm text-muted-foreground/60 italic">No upcoming anniversaries.</p>
            ) : (
              <motion.div variants={containerVariants} initial="hidden" animate="show" className="space-y-3">
                {anniversaries.map((event) => (
                  <motion.div
                    key={event.id}
                    variants={itemVariants}
                    whileHover={{ scale: 1.02 }}
                    className="flex flex-col p-4 rounded-xl bg-card border shadow-sm transition-all cursor-pointer hover:border-rose-500/30 hover:shadow-rose-500/10 group"
                  >
                    <div className="flex items-center gap-4">
                      {/* Dual Avatars */}
                      <div className="relative w-12 h-12 flex-shrink-0 group-hover:scale-110 transition-transform">
                        <div className="absolute top-0 left-0 w-8 h-8 rounded-full bg-rose-500/10 text-rose-600 border border-rose-500/20 flex items-center justify-center font-bold text-xs z-10 shadow-sm backdrop-blur-md">
                          {event.initials[0]}
                        </div>
                        <div className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-rose-500/10 text-rose-600 border border-rose-500/20 flex items-center justify-center font-bold text-xs bg-card">
                          {event.initials[1]}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-semibold text-foreground truncate">{event.title} <span className="font-normal opacity-80">{getEventWording(event.daysAway)}</span></div>
                        <div className="text-xs text-muted-foreground mt-1">
                          <span className={event.daysAway === 0 ? 'text-orange-500 font-semibold' : ''}>{event.subtitle}</span>
                        </div>
                      </div>
                      <Badge className={getEventColor("anniversary", event.daysAway)}>
                        {event.daysAway === 0 ? "Today" : `${event.daysAway}d`}
                      </Badge>
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
