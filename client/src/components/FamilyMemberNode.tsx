import { memo } from 'react';
import { Handle, Position, NodeProps } from 'reactflow';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Card, CardContent } from '@/components/ui/card';
import { format } from 'date-fns';
import { FamilyMember } from '@shared/schema';
import { User, Heart } from 'lucide-react';

// Custom Node Component
const FamilyMemberNode = ({ data, selected }: NodeProps<FamilyMember>) => {
  const isFemale = data.gender.toLowerCase() === 'female';
  
  // Check if photoUrl is a valid image (either URL or base64)
  const hasPhoto = data.photoUrl && (data.photoUrl.startsWith('http') || data.photoUrl.startsWith('data:'));
  
  return (
    <div className="relative group">
      <Handle type="target" position={Position.Top} className="!bg-muted-foreground !w-3 !h-3" />
      
      <Card className={`
        w-[250px] overflow-hidden border-2 transition-all duration-300
        ${selected ? 'border-primary ring-4 ring-primary/10' : 'border-transparent hover:border-primary/50'}
        bg-card/95 backdrop-blur shadow-sm
      `}>
        <div className={`h-2 w-full ${isFemale ? 'bg-rose-400' : 'bg-sky-400'}`} />
        
        <CardContent className="p-4 flex items-center gap-4">
          <Avatar className="h-14 w-14 border-2 border-background shadow-md flex-shrink-0">
            {hasPhoto ? (
              <AvatarImage src={data.photoUrl} alt={data.firstName} className="object-cover" />
            ) : null}
            <AvatarFallback className={`${isFemale ? 'bg-rose-50' : 'bg-sky-50'}`}>
              <User className={`h-6 w-6 ${isFemale ? 'text-rose-300' : 'text-sky-300'}`} />
            </AvatarFallback>
          </Avatar>
          
          <div className="flex flex-col min-w-0">
            <h3 className="font-display font-bold text-lg truncate text-foreground leading-tight">
              {data.firstName} {data.lastName}
            </h3>
            
            <div className="text-xs text-muted-foreground font-medium mt-1">
              {data.birthDate ? format(new Date(data.birthDate), 'yyyy') : '?'} 
              {' - '}
              {data.deathDate ? format(new Date(data.deathDate), 'yyyy') : 'Present'}
            </div>
            
            {data.spouseId && (
               <div className="flex items-center gap-1 text-[10px] text-accent mt-1">
                 <Heart className="w-3 h-3 fill-accent" />
                 <span>Married</span>
               </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Handle type="source" position={Position.Bottom} className="!bg-muted-foreground !w-3 !h-3" />
    </div>
  );
};

export default memo(FamilyMemberNode);
