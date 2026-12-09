/**
 * useMyProfile — perfil do usuário autenticado (inclui `role`).
 *
 * O AuthContext guarda a sessão (user/session), mas o `role` vem de
 * `profiles` no SQLite. Este hook busca GET /api/app/profile uma vez por
 * sessão e memoriza no módulo, para o menu de perfil e o AdminRoute saberem
 * se devem exibir a entrada "Painel Admin".
 */
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/contexts/auth-context";
import { getProfile } from "@/services/libras-service";
import type { Profile } from "@/types/libras";

let cachedProfile: Profile | null = null;
let cachedForUserId: string | null = null;

export function clearMyProfileCache() {
  cachedProfile = null;
  cachedForUserId = null;
}

export function useMyProfile() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(
    user && cachedForUserId === user.id ? cachedProfile : null,
  );
  const [loading, setLoading] = useState(!profile);

  const load = useCallback(async () => {
    if (!user) {
      setProfile(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const result = await getProfile();
      cachedProfile = result;
      cachedForUserId = result.id;
      setProfile(result);
    } catch {
      setProfile(cachedForUserId === user.id ? cachedProfile : null);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      clearMyProfileCache();
      setProfile(null);
      setLoading(false);
      return;
    }
    if (cachedForUserId === user.id && cachedProfile) {
      setProfile(cachedProfile);
      setLoading(false);
      return;
    }
    void load();
  }, [user, load]);

  const isAdmin = profile?.role === "admin";

  return { profile, loading, isAdmin, refresh: load };
}
