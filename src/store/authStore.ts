import { create } from "zustand";
import { Session } from "@supabase/supabase-js";
import { supabase } from "../services/supabase/client";
import { Profile } from "../services/supabase/types";

type AuthState = {
  session: Session | null;
  profile: Profile | null;
  isBootstrapping: boolean;
  bootstrap: () => Promise<void>;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  profile: null,
  isBootstrapping: true,

  bootstrap: async () => {
    set({ isBootstrapping: true });
    const { data } = await supabase.auth.getSession();
    set({ session: data.session ?? null });

    if (data.session) {
      await get().refreshProfile();
    } else {
      set({ profile: null });
    }

    supabase.auth.onAuthStateChange(async (_event, newSession) => {
      set({ session: newSession ?? null, profile: null });
      if (newSession) await get().refreshProfile();
      else set({ profile: null });
    });

    set({ isBootstrapping: false });
  },

  refreshProfile: async () => {
    const session = get().session;
    if (!session) {
      set({ profile: null });
      return;
    }

    const { data, error } = await supabase
      .from("profiles")
      .select("user_id,role,full_name,matric_no,staff_no")
      .eq("user_id", session.user.id)
      .single();

    if (error) throw error;
    set({ profile: data as Profile });
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, profile: null });
  },
}));
