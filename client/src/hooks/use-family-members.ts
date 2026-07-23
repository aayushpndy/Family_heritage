import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type CreateMemberRequest, type UpdateMemberRequest } from "@shared/routes";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";

const membersListQueryKey = (userId: number | null) => [api.members.list.path, userId] as const;
const memberQueryKey = (userId: number | null, id: number | null) => [api.members.get.path, userId, id] as const;

const invalidateMemberQueries = (queryClient: ReturnType<typeof useQueryClient>) => {
  queryClient.invalidateQueries({
    predicate: (query) =>
      Array.isArray(query.queryKey) &&
      [api.members.list.path, api.members.get.path].includes(query.queryKey[0] as string),
  });
};

// Fetch all members
export function useFamilyMembers() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const userId = user?.id ?? null;

  return useQuery({
    queryKey: membersListQueryKey(userId),
    enabled: !!userId && !isAuthLoading,
    queryFn: async () => {
      const res = await fetch(api.members.list.path, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch family members");
      return api.members.list.responses[200].parse(await res.json());
    },
  });
}

// Fetch single member
export function useFamilyMember(id: number | null) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const userId = user?.id ?? null;

  return useQuery({
    queryKey: memberQueryKey(userId, id),
    enabled: !!id && !!userId && !isAuthLoading,
    queryFn: async () => {
      if (!id) return null;
      const url = buildUrl(api.members.get.path, { id });
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch family member");
      return api.members.get.responses[200].parse(await res.json());
    },
  });
}

// Create member
export function useCreateFamilyMember() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateMemberRequest) => {
      const res = await fetch(api.members.create.path, {
        method: api.members.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to create member");
      }
      return api.members.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      invalidateMemberQueries(queryClient);
      toast({
        title: "Member Added",
        description: "New family member has been successfully added to the tree.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

// Update member
export function useUpdateFamilyMember() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, ...data }: UpdateMemberRequest & { id: number }) => {
      const url = buildUrl(api.members.update.path, { id });
      const res = await fetch(url, {
        method: api.members.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        credentials: "include",
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Failed to update member");
      }
      return api.members.update.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      invalidateMemberQueries(queryClient);
      toast({
        title: "Member Updated",
        description: "Family member details have been saved.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}

// Delete member
export function useDeleteFamilyMember() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.members.delete.path, { id });
      const res = await fetch(url, { method: api.members.delete.method, credentials: "include" });

      if (!res.ok) {
        throw new Error("Failed to delete member");
      }
    },
    onSuccess: () => {
      invalidateMemberQueries(queryClient);
      toast({
        title: "Member Removed",
        description: "The family member has been removed from the tree.",
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });
}
