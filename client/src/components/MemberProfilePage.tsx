import { useState } from 'react';
import { ArrowLeft, Edit2, Share2, Plus, AlertCircle, X } from 'lucide-react';
import { format, differenceInYears } from 'date-fns';
import { FamilyMember } from '@shared/schema';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface MemberProfilePageProps {
  member: FamilyMember | null;
  onClose: () => void;
  onEdit?: () => void;
  onAddRelation?: () => void;
  onShare?: () => void;
  relations?: FamilyMember[];
  relationshipLabels?: Map<number, string>; // Map of member ID to relationship label (e.g., "Father", "Wife", "Son")
  totalRelationsCount?: number; // Total count including all relations (for metric card)
  generationNumber?: number;
}

interface TimelineEvent {
  year?: number;
  title: string;
  description?: string;
}

// Helper to calculate age
function calculateAge(birthDate: Date | string | null, deathDate: Date | string | null): number | null {
  if (!birthDate) return null;
  const end = deathDate ? new Date(deathDate) : new Date();
  return differenceInYears(end, new Date(birthDate));
}

// Helper to get initials
function getInitials(firstName?: string, lastName?: string): string {
  const first = (firstName || 'F').charAt(0).toUpperCase();
  const last = (lastName || 'L').charAt(0).toUpperCase();
  return `${first}${last}`;
}

// Helper to get gender label
function getGenderLabel(gender?: string): string {
  if (!gender) return 'Unknown';
  return gender.charAt(0).toUpperCase() + gender.slice(1).toLowerCase();
}

// Helper to get life status
function getLifeStatus(deathDate?: string | null): 'Deceased' | 'Living' {
  return deathDate ? 'Deceased' : 'Living';
}

// Helper to get gender color
function getGenderColor(gender?: string): string {
  if (!gender) return 'bg-gray-100';
  const g = gender.toLowerCase();
  return g === 'female' ? 'bg-rose-50' : g === 'male' ? 'bg-sky-50' : 'bg-slate-50';
}

// Helper to get gender text color
function getGenderTextColor(gender?: string): string {
  if (!gender) return 'text-gray-600';
  const g = gender.toLowerCase();
  return g === 'female' ? 'text-rose-600' : g === 'male' ? 'text-sky-600' : 'text-slate-600';
}

// Helper to get gender badge color
function getGenderBadgeColor(gender?: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (!gender) return 'outline';
  const g = gender.toLowerCase();
  return g === 'female' ? 'destructive' : g === 'male' ? 'secondary' : 'default';
}

// Detect empty fields for the warning banner
function getEmptyFields(member: FamilyMember): string[] {
  const empty: string[] = [];
  if (!member.birthDate) empty.push('birth year');
  if (!member.photoUrl) empty.push('photo');
  // Add other optional fields as they're added to schema
  // if (!member.birthplace) empty.push('birthplace');
  // if (!member.occupation) empty.push('occupation');
  return empty;
}

export default function MemberProfilePage({
  member,
  onClose,
  onEdit,
  onAddRelation,
  onShare,
  relations = [],
  relationshipLabels,
  totalRelationsCount,
  generationNumber,
}: MemberProfilePageProps) {
  const [showPhotoGrid, setShowPhotoGrid] = useState(false);

  if (!member) return null;

  const age = member.birthDate ? calculateAge(member.birthDate, member.deathDate) : null;
  const lifeStatus = getLifeStatus(member.deathDate);
  const isDeceased = lifeStatus === 'Deceased';
  const emptyFields = getEmptyFields(member);
  const initials = getInitials(member.firstName, member.lastName);

  // Mock timeline events (in a real app, these would come from data)
  const timelineEvents: TimelineEvent[] = [];
  if (member.birthDate) {
    timelineEvents.push({
      year: new Date(member.birthDate).getFullYear(),
      title: 'Born',
      description: format(new Date(member.birthDate), 'MMMM d, yyyy'),
    });
  }
  if (member.deathDate) {
    timelineEvents.push({
      year: new Date(member.deathDate).getFullYear(),
      title: 'Passed away',
      description: format(new Date(member.deathDate), 'MMMM d, yyyy'),
    });
  }

  const hasPhoto = member.photoUrl && (member.photoUrl.startsWith('http') || member.photoUrl.startsWith('data:'));

  return (
    <div className="fixed inset-0 z-50">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/30 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="absolute right-0 top-0 bottom-0 w-full max-w-2xl bg-background shadow-2xl flex flex-col overflow-hidden">
        {/* Top Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
          <button
            onClick={onClose}
            className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Tree view
          </button>
          <button
            onClick={onClose}
            className="p-1 hover:bg-muted rounded-md transition-colors"
          >
            <X className="w-5 h-5 text-muted-foreground" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-6">
            {/* Missing Data Warning */}
            {emptyFields.length > 0 && (
              <Alert className="border-amber-200 bg-amber-50">
                <AlertCircle className="h-4 w-4 text-amber-600" />
                <AlertDescription className="text-amber-900">
                  <div className="font-medium mb-2">
                    Missing information: {emptyFields.join(', ')}
                  </div>
                  <Button
                    onClick={onEdit}
                    variant="outline"
                    size="sm"
                    className="text-amber-700 border-amber-200 hover:bg-amber-100"
                  >
                    Fill gaps
                  </Button>
                </AlertDescription>
              </Alert>
            )}

            {/* Profile Header */}
            <div className="flex items-start gap-6">
              <Avatar className={`h-24 w-24 border-4 border-background shadow-lg flex-shrink-0 ${getGenderColor(member.gender)}`}>
                {hasPhoto && <AvatarImage src={member.photoUrl || ''} alt={member.firstName} className="object-cover" />}
                <AvatarFallback className={getGenderTextColor(member.gender)}>
                  <span className="text-2xl font-bold">{initials}</span>
                </AvatarFallback>
              </Avatar>

              <div className="flex-1 pt-2">
                <div className="flex items-baseline gap-3 mb-2">
                  <h1 className="text-3xl font-bold">
                    {member.firstName} {member.lastName}
                  </h1>
                  {generationNumber && (
                    <span className="text-sm font-medium text-muted-foreground">
                      Gen {generationNumber}
                    </span>
                  )}
                </div>

                {/* Status Badges */}
                <div className="flex flex-wrap gap-2 mb-4">
                  <Badge
                    variant={isDeceased ? 'destructive' : 'default'}
                    className="bg-opacity-20"
                  >
                    {lifeStatus}
                  </Badge>
                  <Badge variant={getGenderBadgeColor(member.gender)}>
                    {getGenderLabel(member.gender)}
                  </Badge>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <Button
                    onClick={onEdit}
                    variant="outline"
                    size="sm"
                    className="gap-2"
                  >
                    <Edit2 className="w-4 h-4" />
                    Edit
                  </Button>
                  <Button
                    onClick={onAddRelation}
                    variant="outline"
                    size="sm"
                    className="gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    Add relation
                  </Button>
                  <Button
                    onClick={onShare}
                    variant="outline"
                    size="sm"
                    className="gap-2"
                  >
                    <Share2 className="w-4 h-4" />
                    Share
                  </Button>
                </div>
              </div>
            </div>

            {/* Metrics Cards */}
            <div className="grid grid-cols-3 gap-3">
              <Card>
                <CardContent className="pt-6">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-primary">
                      {age ?? '—'}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">Age</div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-primary">
                      {totalRelationsCount ?? relations.length}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">Relations</div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="pt-6">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-primary">
                      {generationNumber ?? '—'}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1">Generation</div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Two Column Section: Details & Relations */}
            <div className="grid grid-cols-2 gap-6">
              {/* Personal Details Table */}
              <div>
                <h2 className="font-semibold text-lg mb-4">Personal Details</h2>
                <div className="space-y-3">
                  <DetailRow label="Full Name" value={`${member.firstName} ${member.lastName}`} />
                  <DetailRow
                    label="Birth Year"
                    value={member.birthDate ? format(new Date(member.birthDate), 'yyyy') : '—'}
                  />
                  <DetailRow
                    label="Birth Date"
                    value={member.birthDate ? format(new Date(member.birthDate), 'MMM d, yyyy') : '—'}
                  />
                  <DetailRow label="Gender" value={getGenderLabel(member.gender)} />
                  <DetailRow
                    label="Status"
                    value={member.deathDate ? 'Deceased' : 'Living'}
                  />
                  {member.deathDate && (
                    <DetailRow
                      label="Death Date"
                      value={format(new Date(member.deathDate), 'MMM d, yyyy')}
                    />
                  )}
                  <DetailRow label="Description" value={member.description || '—'} multiline />
                </div>
              </div>

              {/* Family Relations List */}
              <div>
                <h2 className="font-semibold text-lg mb-4">Family Relations</h2>
                {relations.length > 0 ? (
                  <div className="space-y-3">
                    {relations.map((relation, idx) => {
                      const relationshipType = relationshipLabels?.get(relation.id) || 'Relative';
                      return (
                        <div key={idx} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                          <Avatar className="h-10 w-10 flex-shrink-0">
                            {relation.photoUrl && (
                              <AvatarImage src={relation.photoUrl} alt={relation.firstName} className="object-cover" />
                            )}
                            <AvatarFallback className={`text-xs font-bold ${getGenderTextColor(relation.gender)}`}>
                              {getInitials(relation.firstName, relation.lastName)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex-1 min-w-0">
                            <div className="font-medium text-sm truncate">
                              {relation.firstName} {relation.lastName}
                            </div>
                            <Badge variant="outline" className="text-xs mt-1 capitalize">
                              {relationshipType}
                            </Badge>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <div className="text-sm">No relations added yet</div>
                    <Button
                      onClick={onAddRelation}
                      variant="ghost"
                      size="sm"
                      className="mt-2 gap-1"
                    >
                      <Plus className="w-4 h-4" />
                      Add one
                    </Button>
                  </div>
                )}
              </div>
            </div>

            {/* Timeline Section */}
            {timelineEvents.length > 0 && (
              <div>
                <h2 className="font-semibold text-lg mb-6">Life Timeline</h2>
                <div className="space-y-6 relative">
                  {/* Vertical line */}
                  <div className="absolute left-5 top-0 bottom-0 w-0.5 bg-gradient-to-b from-primary via-primary to-muted" />

                  {timelineEvents.map((event, idx) => (
                    <div key={idx} className="flex gap-6">
                      {/* Dot */}
                      <div className="relative flex flex-col items-center">
                        <div className="w-12 h-12 rounded-full bg-primary/20 border-4 border-background flex items-center justify-center ring-4 ring-primary/10 flex-shrink-0">
                          <div className="w-3 h-3 rounded-full bg-primary" />
                        </div>
                      </div>

                      {/* Content */}
                      <div className="flex-1 pt-2 pb-4">
                        <div className="flex items-baseline gap-2 mb-1">
                          {event.year && (
                            <span className="text-sm font-bold text-primary">{event.year}</span>
                          )}
                          <h3 className="font-semibold">{event.title}</h3>
                        </div>
                        {event.description && (
                          <p className="text-sm text-muted-foreground">{event.description}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Photo Grid */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-semibold text-lg">Photos</h2>
              </div>

              <div className="grid grid-cols-4 gap-3">
                {/* Photo Grid - currently just one if available */}
                {hasPhoto && (
                  <div className="aspect-square rounded-lg overflow-hidden bg-muted border border-border hover:border-primary transition-colors group cursor-pointer">
                    <img
                      src={member.photoUrl || ''}
                      alt={member.firstName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    />
                  </div>
                )}

                {/* Add Photo Placeholder */}
                <button
                  onClick={() => setShowPhotoGrid(!showPhotoGrid)}
                  className="aspect-square rounded-lg border-2 border-dashed border-muted-foreground/30 hover:border-primary/50 bg-muted/30 hover:bg-muted/50 flex items-center justify-center transition-all group"
                >
                  <div className="text-center">
                    <Plus className="w-6 h-6 text-muted-foreground group-hover:text-primary mx-auto mb-1" />
                    <span className="text-xs text-muted-foreground group-hover:text-primary font-medium">
                      Add photo
                    </span>
                  </div>
                </button>

                {/* Empty slots */}
                {Array.from({ length: Math.max(0, 2) }).map((_, idx) => (
                  <div
                    key={`empty-${idx}`}
                    className="aspect-square rounded-lg border border-dashed border-muted-foreground/20 bg-muted/20"
                  />
                ))}
              </div>
            </div>

            {/* Bottom Padding */}
            <div className="h-4" />
          </div>
        </div>
      </div>
    </div>
  );
}

// Helper component for detail rows
function DetailRow({
  label,
  value,
  multiline = false,
}: {
  label: string;
  value: string;
  multiline?: boolean;
}) {
  return (
    <div className="flex gap-3 text-sm">
      <span className="font-medium text-muted-foreground w-24 flex-shrink-0">{label}:</span>
      <span className={`text-foreground ${multiline ? 'break-words' : ''}`}>{value}</span>
    </div>
  );
}
