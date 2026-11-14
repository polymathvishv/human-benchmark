import type { User, Session } from '@supabase/supabase-js';

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  avatar_color: string;
  country_code: string | null;
  country_name: string | null;
  created_at: string;
  updated_at: string;
  // Referral Program & Ad-Free fields
  referral_code?: string | null;
  referred_by?: string | null;
  referral_reward_processed?: boolean;
  referral_count?: number;
  ad_free_until?: string | null;
}

export interface AuthState {
  user: User | null;
  session: Session | null;
  profile: UserProfile | null;
  isLoading: boolean;
}
