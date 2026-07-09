import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertFamilyMemberSchema, type FamilyMember } from "@shared/schema";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useFamilyMembers } from "@/hooks/use-family-members";
import { Loader2, Upload } from "lucide-react";
import { useRef, useState } from "react";

// Extend schema for form validation
const formSchema = insertFamilyMemberSchema.extend({
  // Transform string inputs to dates for the API
  birthDate: z.coerce.date().optional().or(z.string().transform((val) => val === "" ? undefined : new Date(val))),
  deathDate: z.coerce.date().optional().or(z.string().transform((val) => val === "" ? undefined : new Date(val))),
  fatherId: z.coerce.number().optional(),
  motherId: z.coerce.number().optional(),
  spouseId: z.coerce.number().optional(),
  marriageDate: z.coerce.date().optional().or(z.string().transform((val) => val === "" ? undefined : new Date(val))),
});

type FormValues = z.infer<typeof formSchema>;

interface MemberFormProps {
  initialData?: FamilyMember;
  onSubmit: (data: FormValues) => Promise<void>;
  isSubmitting: boolean;
  onCancel: () => void;
}

export function MemberForm({ initialData, onSubmit, isSubmitting, onCancel }: MemberFormProps) {
  const { data: members = [] } = useFamilyMembers();
  const [photoPreview, setPhotoPreview] = useState<string | null>(initialData?.photoUrl || null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Filter out self from potential relations
  const potentialRelations = members.filter(m => m.id !== initialData?.id);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      firstName: initialData?.firstName || "",
      lastName: initialData?.lastName || "",
      gender: initialData?.gender || "male",
      photoUrl: initialData?.photoUrl || "",
      description: initialData?.description || "",
      birthDate: initialData?.birthDate ? new Date(initialData.birthDate).toISOString().split('T')[0] as any : "",
      deathDate: initialData?.deathDate ? new Date(initialData.deathDate).toISOString().split('T')[0] as any : "",
      fatherId: initialData?.fatherId || undefined,
      motherId: initialData?.motherId || undefined,
      spouseId: initialData?.spouseId || undefined,
      marriageDate: initialData?.marriageDate ? new Date(initialData.marriageDate).toISOString().split('T')[0] as any : "",
    },
  });

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Please select an image file');
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('File size must be less than 5MB');
      return;
    }

    setUploadingPhoto(true);
    try {
      const reader = new FileReader();
      reader.onload = (event) => {
        const base64 = event.target?.result as string;
        setPhotoPreview(base64);
        form.setValue('photoUrl', base64);
      };
      reader.readAsDataURL(file);
    } finally {
      setUploadingPhoto(false);
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="firstName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>First Name</FormLabel>
                <FormControl>
                  <Input placeholder="Jane" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="lastName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Last Name</FormLabel>
                <FormControl>
                  <Input placeholder="Doe" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="gender"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Gender</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select gender" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="male">Male</SelectItem>
                    <SelectItem value="female">Female</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="photoUrl"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Photo</FormLabel>
                <FormControl>
                  <div className="flex flex-col gap-3">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      disabled={uploadingPhoto}
                      className="hidden"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingPhoto}
                      className="w-full"
                    >
                      <Upload className="w-4 h-4 mr-2" />
                      {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                    </Button>
                    {photoPreview && (
                      <div className="relative w-full h-40 rounded-lg overflow-hidden border-2 border-dashed border-primary/30">
                        <img src={photoPreview} alt="Preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => {
                            setPhotoPreview(null);
                            form.setValue('photoUrl', '');
                            if (fileInputRef.current) {
                              fileInputRef.current.value = '';
                            }
                          }}
                          className="absolute top-1 right-1 bg-destructive hover:bg-destructive/90 text-white rounded-full w-6 h-6 flex items-center justify-center text-sm font-bold"
                        >
                          ×
                        </button>
                      </div>
                    )}
                  </div>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <FormField
            control={form.control}
            name="birthDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Birth Date</FormLabel>
                <FormControl>
                  <Input type="date" {...field} value={field.value ? String(field.value) : ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="deathDate"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Death Date (Optional)</FormLabel>
                <FormControl>
                  <Input type="date" {...field} value={field.value ? String(field.value) : ''} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes / Biography</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Tell their story..."
                  className="resize-none min-h-[100px]"
                  {...field}
                  value={field.value || ''}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="space-y-4 pt-4 border-t">
          <h4 className="font-medium text-sm text-muted-foreground">Family Relationships</h4>

          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="fatherId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Father</FormLabel>
                  <Select
                    onValueChange={(val) => field.onChange(val ? Number(val) : undefined)}
                    value={field.value ? String(field.value) : undefined}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select father..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-background z-[100]">
                      <SelectItem value="0">None</SelectItem>
                      {potentialRelations
                        .filter(m => m.gender === 'male')
                        .map(m => (
                          <SelectItem key={m.id} value={String(m.id)}>
                            {m.firstName} {m.lastName}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="motherId"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Mother</FormLabel>
                  <Select
                    onValueChange={(val) => field.onChange(val ? Number(val) : undefined)}
                    value={field.value ? String(field.value) : undefined}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select mother..." />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent className="bg-background z-[100]">
                      <SelectItem value="0">None</SelectItem>
                      {potentialRelations
                        .filter(m => m.gender === 'female')
                        .map(m => (
                          <SelectItem key={m.id} value={String(m.id)}>
                            {m.firstName} {m.lastName}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </FormItem>
              )}
            />
          </div>

          <FormField
            control={form.control}
            name="spouseId"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Spouse</FormLabel>
                <Select
                  onValueChange={(val) => field.onChange(val ? Number(val) : undefined)}
                  value={field.value ? String(field.value) : undefined}
                >
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select spouse..." />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent className="bg-background z-[100]">
                    <SelectItem value="0">None</SelectItem>
                    {potentialRelations.map(m => (
                      <SelectItem key={m.id} value={String(m.id)}>
                        {m.firstName} {m.lastName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </FormItem>
            )}
          />
          {form.watch("spouseId") && Number(form.watch("spouseId")) !== 0 ? (
            <FormField
              control={form.control}
              name="marriageDate"
              render={({ field }) => (
                <FormItem className="mt-4">
                  <FormLabel>Marriage Date</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} value={field.value ? String(field.value) : ''} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          ) : null}
        </div>

        <div className="flex gap-2 justify-end pt-4">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting} className="bg-primary hover:bg-primary/90">
            {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Member
          </Button>
        </div>
      </form>
    </Form>
  );
}
