import { api } from "@shared/routes";
import { QueryClient, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

function invalidateMemberQueries(queryClient: QueryClient) {
  queryClient.invalidateQueries({
    predicate: (query) =>
      Array.isArray(query.queryKey) &&
      (query.queryKey[0] === api.members.list.path || query.queryKey[0] === api.members.get.path),
  });
}

export interface AuthUser {
  id: number;
  email: string;
}

export function useAuth() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const authQuery = useQuery({
    queryKey: ["/api/auth/me"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me", { credentials: "include" });
      if (!res.ok) return null;
      return (await res.json()) as AuthUser;
    },
    retry: false,
  });

  const login = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        credentials: "include",
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Login failed");
      }

      return (await res.json()) as AuthUser;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["/api/auth/me"], user);
      invalidateMemberQueries(queryClient);
      toast({ title: "Welcome back!", description: `Logged in as ${user.email}` });
    },
    onError: () => {
      toast({ title: "Login Failed", description: "Incorrect email or password", variant: "destructive" });
    },
  });

  const register = useMutation({
    mutationFn: async ({ email, password }: { email: string; password: string }) => {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
        credentials: "include",
      });

      if (!res.ok) {
        const error = await res.json();
        throw new Error(error.message || "Registration failed");
      }

      return (await res.json()) as AuthUser;
    },
    onSuccess: (user) => {
      queryClient.setQueryData(["/api/auth/me"], user);
      invalidateMemberQueries(queryClient);
      toast({ title: "Account created!", description: `Welcome ${user.email}` });
    },
    onError: (error: Error) => {
      toast({ title: "Registration failed", description: error.message, variant: "destructive" });
    },
  });

  const logout = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
      if (!res.ok) throw new Error("Logout failed");
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/auth/me"], null);
      invalidateMemberQueries(queryClient);
      toast({ title: "Logged out", description: "See you soon!" });
    },
  });

  return {
    user: authQuery.data,
    isLoading: authQuery.isLoading,
    isAuthenticated: !!authQuery.data,
    login,
    register,
    logout,
  };
}
