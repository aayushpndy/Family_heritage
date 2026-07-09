import { useMemo } from 'react';
import { Calendar, Users, BookOpen, TrendingUp, Heart } from 'lucide-react';
import { format, differenceInDays, parse } from 'date-fns';
import { FamilyMember } from '@shared/schema';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';

interface FamilyStatsDashboardProps {
  members: FamilyMember[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

// Helper to get relationship label between two members
function getRelationshipLabel(member1: FamilyMember, member2: FamilyMember, allMembers: FamilyMember[]): string {
  // Spouse/Wife
  if (member1.spouseId === member2.id) {
    return member2.gender === 'female' ? 'Wife' : 'Husband';
  }
  // Father/Mother
  if (member1.fatherId === member2.id) return 'Father';
  if (member1.motherId === member2.id) return 'Mother';
  // Son/Daughter
  if (member2.fatherId === member1.id || member2.motherId === member1.id) {
    return member2.gender === 'female' ? 'Daughter' : 'Son';
  }
  // Grandfather/Grandmother
  const parent = allMembers.find((m) => m.id === member1.fatherId || m.id === member1.motherId);
  if (parent) {
    if (member2.id === parent.fatherId) return 'Grandfather';
    if (member2.id === parent.motherId) return 'Grandmother';
  }
  // Grandson/Granddaughter
  const grandparent = allMembers.find((m) => m.id === member1.fatherId || m.id === member1.motherId);
  if (grandparent) {
    const isDescendant = member2.fatherId === grandparent.id || member2.motherId === grandparent.id;
    if (isDescendant) {
      return member2.gender === 'female' ? 'Granddaughter' : 'Grandson';
    }
  }
  // Brother/Sister
  if ((member1.fatherId === member2.fatherId || member1.motherId === member2.motherId) && member1.id !== member2.id) {
    return member2.gender === 'female' ? 'Sister' : 'Brother';
  }
  return 'Relative';
}

export default function FamilyStatsDashboard({
  members,
  open,
  onOpenChange,
}: FamilyStatsDashboardProps) {
  // Compute all statistics
  const stats = useMemo(() => {
    const stats = {
      totalMembers: members.length,
      generations: 0,
      uniqueSurnames: 0,
      marriedCouples: 0,
      generationBreakdown: new Map<number, number>(),
      genderCounts: { male: 0, female: 0, unknown: 0 },
      dataCompletion: {
        name: 0,
        photo: 0,
        birthYear: 0,
        birthplace: 0,
        occupation: 0,
      },
      upcomingBirthdays: [] as Array<{
        id: number;
        name: string;
        birthDate: string;
        daysAway: number;
      }>,
      insights: [] as string[],
    };

    if (members.length === 0) return stats;

    // Calculate generations and generation breakdown
    const generationMap = new Map<number, number>();
    members.forEach((member) => {
      let generation = 1;
      let current: FamilyMember | undefined = member;
      const visited = new Set<number>();

      while (current && !visited.has(current.id)) {
        visited.add(current.id);
        const parent: FamilyMember | undefined = current.fatherId
          ? members.find((m) => m.id === current!.fatherId)
          : current.motherId
            ? members.find((m) => m.id === current!.motherId)
            : undefined;

        if (!parent) break;
        generation++;
        current = parent;
      }

      generationMap.set(generation, (generationMap.get(generation) || 0) + 1);
    });

    stats.generations = generationMap.size;
    stats.generationBreakdown = generationMap;

    // Count unique surnames
    const surnames = new Set(members.map((m) => m.lastName));
    stats.uniqueSurnames = surnames.size;

    // Count married couples
    const spouseIds = members.map((m) => m.spouseId).filter(Boolean);
    stats.marriedCouples = spouseIds.length / 2;

    // Gender distribution
    members.forEach((member) => {
      const gender = member.gender?.toLowerCase();
      if (gender === 'male') stats.genderCounts.male++;
      else if (gender === 'female') stats.genderCounts.female++;
      else stats.genderCounts.unknown++;
    });

    // Data completion
    stats.dataCompletion.name = members.filter((m) => m.firstName && m.lastName).length;
    stats.dataCompletion.photo = members.filter((m) => m.photoUrl).length;
    stats.dataCompletion.birthYear = members.filter((m) => m.birthDate).length;
    // Add more as schema expands
    stats.dataCompletion.birthplace = members.filter((m) => m.description?.includes('birthplace')).length;
    stats.dataCompletion.occupation = members.filter((m) => m.description?.includes('occupation')).length;

    // Upcoming birthdays (within next 365 days)
    const today = new Date();
    members
      .filter((m) => m.birthDate)
      .forEach((member) => {
        const birthDate = new Date(member.birthDate!);
        const thisYear = new Date(today.getFullYear(), birthDate.getMonth(), birthDate.getDate());
        let nextBirthday = thisYear;

        if (nextBirthday < today) {
          nextBirthday = new Date(today.getFullYear() + 1, birthDate.getMonth(), birthDate.getDate());
        }

        const daysAway = differenceInDays(nextBirthday, today);
        if (daysAway >= 0 && daysAway <= 365) {
          stats.upcomingBirthdays.push({
            id: member.id,
            name: `${member.firstName} ${member.lastName}`,
            birthDate: format(birthDate, 'MMM d'),
            daysAway,
          });
        }
      });

    stats.upcomingBirthdays.sort((a, b) => a.daysAway - b.daysAway);

    // Generate insights
    // Insight 1: Members without spouse
    const withoutSpouse = members.filter(
      (m) => m.birthDate && !m.spouseId && m.gender !== 'unknown'
    );
    if (withoutSpouse.length > 0 && withoutSpouse.length <= 3) {
      withoutSpouse.forEach((m) => {
        const children = members.filter((c) => c.fatherId === m.id || c.motherId === m.id);
        if (children.length > 0) {
          stats.insights.push(
            `👤 ${m.firstName} has ${children.length} ${children.length === 1 ? 'child' : 'children'} but no recorded spouse`
          );
        }
      });
    }

    // Insight 2: Photo coverage
    if (stats.dataCompletion.photo === 0) {
      stats.insights.push('📸 No members have photos yet. Start by adding photos to important ancestors!');
    } else if (stats.dataCompletion.photo === 1) {
      stats.insights.push(`📸 Only 1 member has a photo. Consider adding more for a complete family album.`);
    } else if (stats.dataCompletion.photo < members.length * 0.3) {
      stats.insights.push(
        `📸 ${Math.round((stats.dataCompletion.photo / members.length) * 100)}% of members have photos. Keep building your family gallery!`
      );
    }

    // Insight 3: Generation progress
    if (stats.generations < 4) {
      const needed = 4 - stats.generations;
      stats.insights.push(
        `🌳 You are ${needed} generation${needed > 1 ? 's' : ''} away from reaching 4 generations. Keep expanding!`
      );
    } else if (stats.generations >= 5) {
      stats.insights.push(
        `🌳 Impressive! Your family tree spans ${stats.generations} generations. You've built a substantial lineage.`
      );
    }

    // Insight 4: Data completeness
    const birthdatesPercent = Math.round((stats.dataCompletion.birthYear / stats.totalMembers) * 100);
    if (birthdatesPercent < 50) {
      stats.insights.push(
        `📅 Only ${birthdatesPercent}% of members have birth dates recorded. Add more to complete your timeline.`
      );
    }

    // Insight 5: Gender balance
    const femalePercent = Math.round((stats.genderCounts.female / stats.totalMembers) * 100);
    const malePercent = Math.round((stats.genderCounts.male / stats.totalMembers) * 100);
    if (Math.abs(femalePercent - malePercent) > 30) {
      const overrepresented = femalePercent > malePercent ? 'Female' : 'Male';
      stats.insights.push(
        `⚖️ Your tree is ${Math.abs(femalePercent - malePercent)}% skewed toward ${overrepresented} members.`
      );
    }

    // Insight 6: Surname diversity
    if (stats.uniqueSurnames === 1) {
      stats.insights.push(`🏠 All members share the same surname, indicating a tight lineage.`);
    } else if (stats.uniqueSurnames > stats.totalMembers * 0.5) {
      stats.insights.push(`🌍 Your family has ${stats.uniqueSurnames} different surnames - quite diverse!`);
    }

    return stats;
  }, [members]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto [&::-webkit-scrollbar]:w-2 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-primary/20 hover:[&::-webkit-scrollbar-thumb]:bg-primary/40 [&::-webkit-scrollbar-thumb]:rounded-full">
        <DialogHeader>
          <DialogTitle className="text-2xl font-display flex items-center gap-2">
            <TrendingUp className="w-6 h-6" />
            Family Statistics
          </DialogTitle>
          <DialogDescription>
            Real-time analytics for your {stats.totalMembers} family members
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* 1. Overview Metrics */}
          <div className="grid grid-cols-4 gap-3">
            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-blue-600">{stats.totalMembers}</div>
                  <div className="text-xs text-muted-foreground mt-1">Total Members</div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-purple-600">{stats.generations}</div>
                  <div className="text-xs text-muted-foreground mt-1">Generations</div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">{stats.uniqueSurnames}</div>
                  <div className="text-xs text-muted-foreground mt-1">Unique Surnames</div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="pt-6">
                <div className="text-center">
                  <div className="text-3xl font-bold text-pink-600">{Math.floor(stats.marriedCouples)}</div>
                  <div className="text-xs text-muted-foreground mt-1">Married Couples</div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 2. Generation Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <BookOpen className="w-5 h-5" />
                Generation Breakdown
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2">
                {Array.from(stats.generationBreakdown.entries())
                  .sort((a, b) => a[0] - b[0])
                  .map(([gen, count]) => (
                    <div key={gen} className="flex items-center gap-3">
                      <div className="w-16 text-sm font-medium">Gen {gen}</div>
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 rounded-full bg-gradient-to-r from-blue-500 to-purple-500" />
                        <span className="text-sm">{count} member{count !== 1 ? 's' : ''}</span>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>

          {/* 3. Gender Split */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Gender Distribution</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[
                  {
                    label: 'Male',
                    count: stats.genderCounts.male,
                    color: 'bg-sky-500',
                    textColor: 'text-sky-600',
                  },
                  {
                    label: 'Female',
                    count: stats.genderCounts.female,
                    color: 'bg-rose-500',
                    textColor: 'text-rose-600',
                  },
                  {
                    label: 'Unknown',
                    count: stats.genderCounts.unknown,
                    color: 'bg-slate-500',
                    textColor: 'text-slate-600',
                  },
                ].map((gender) => {
                  const percentage = Math.round((gender.count / stats.totalMembers) * 100);
                  return (
                    <div key={gender.label}>
                      <div className="flex justify-between text-sm mb-2">
                        <span className="font-medium">{gender.label}</span>
                        <span className={`${gender.textColor} font-semibold`}>
                          {gender.count} ({percentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-full ${gender.color}`}
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* 4. Data Completeness */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Data Completeness</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {Object.entries(stats.dataCompletion).map(([field, count]) => {
                  const percentage = Math.round((count / stats.totalMembers) * 100);
                  let color = 'bg-red-500';
                  if (percentage >= 75) color = 'bg-green-500';
                  else if (percentage >= 25) color = 'bg-amber-500';

                  return (
                    <div key={field}>
                      <div className="flex justify-between text-sm mb-2">
                        <span className="font-medium capitalize">{field}</span>
                        <span className="text-muted-foreground">
                          {count}/{stats.totalMembers} ({percentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                        <div className={`h-full ${color}`} style={{ width: `${percentage}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* 5. Upcoming Birthdays */}
          {stats.upcomingBirthdays.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Upcoming Birthdays
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-48 overflow-y-auto [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-primary/20 hover:[&::-webkit-scrollbar-thumb]:bg-primary/40 [&::-webkit-scrollbar-thumb]:rounded-full pr-2">
                  {stats.upcomingBirthdays.slice(0, 10).map((birthday) => (
                    <div
                      key={birthday.id}
                      className="flex items-center justify-between p-2 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                    >
                      <div>
                        <span className="font-medium text-sm">{birthday.name}</span>
                        <span className="text-xs text-muted-foreground ml-2">{birthday.birthDate}</span>
                      </div>
                      <Badge variant="outline">
                        {birthday.daysAway === 0 ? '🎂 Today!' : `${birthday.daysAway}d`}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* 6. Smart Insights */}
          {stats.insights.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Heart className="w-5 h-5" />
                  Insights
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.insights.map((insight, i) => (
                    <div key={i} className="p-3 rounded-lg bg-muted/30 border border-muted text-sm leading-relaxed">
                      {insight}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
