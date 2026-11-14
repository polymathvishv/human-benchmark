import { supabase } from '../lib/supabase';
import type { UserProfile } from '../types/auth';

export const PENDING_REFERRAL_KEY = 'pending_referral_code';
export const KNOWN_DEVICE_ACCOUNTS_KEY = 'known_device_accounts';

/**
 * Generates an 8-character uppercase alphanumeric referral code.
 * Excludes easily confusable characters (0/O, 1/I).
 */
export function generateReferralCode(): string {
  const chars = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  let code = '';
  for (let i = 0; i < 8; i++) {
    const randomIndex = Math.floor(Math.random() * chars.length);
    code += chars.charAt(randomIndex);
  }
  return code;
}

/**
 * Capture ?ref=CODE from the current URL if present,
 * and persist it to localStorage as pending_referral_code.
 */
export function captureReferralParam(): string | null {
  if (typeof window === 'undefined') return null;

  try {
    const searchParams = new URLSearchParams(window.location.search);
    const refParam = searchParams.get('ref');
    if (refParam && refParam.trim()) {
      const sanitized = refParam.trim().toUpperCase();
      localStorage.setItem(PENDING_REFERRAL_KEY, sanitized);
      return sanitized;
    }
  } catch (err) {
    console.debug('Error checking referral URL param:', err);
  }
  return null;
}

/**
 * Retrieve the pending referral code stored on this device.
 */
export function getPendingReferralCode(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(PENDING_REFERRAL_KEY) || null;
}

/**
 * Clear the pending referral code after it has been used or rejected.
 */
export function clearPendingReferralCode(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(PENDING_REFERRAL_KEY);
}

/**
 * Get the list of user IDs / referral codes known to have been logged in on this browser.
 */
export function getKnownDeviceAccounts(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(KNOWN_DEVICE_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Save a user ID or referral code in localStorage under known_device_accounts.
 */
export function recordKnownDeviceAccount(identifier: string | null | undefined): void {
  if (typeof window === 'undefined' || !identifier || !identifier.trim()) return;

  try {
    const cleanId = identifier.trim().toUpperCase();
    const current = getKnownDeviceAccounts();
    if (!current.includes(cleanId)) {
      current.push(cleanId);
      localStorage.setItem(KNOWN_DEVICE_ACCOUNTS_KEY, JSON.stringify(current));
    }
  } catch (err) {
    console.warn('Could not record known device account:', err);
  }
}

/**
 * Check if a referral code belongs to an account previously logged in on this browser.
 */
export function isDeviceSelfReferral(referralCode: string | null | undefined): boolean {
  if (!referralCode) return false;
  const cleanCode = referralCode.trim().toUpperCase();
  const known = getKnownDeviceAccounts();
  return known.includes(cleanCode);
}

/**
 * Determines whether a pending referral code should be applied at signup.
 * Rejects self-referrals on the same device.
 */
export function resolveReferredByForSignup(): string | null {
  const pendingCode = getPendingReferralCode();
  if (!pendingCode) return null;

  // Prevent self-referral on the same device
  if (isDeviceSelfReferral(pendingCode)) {
    console.warn('Self-referral detected on same device. Ignoring pending referral code.');
    clearPendingReferralCode();
    return null;
  }

  return pendingCode;
}

/**
 * Checks whether the user's ad-free period is currently active.
 */
export function isUserAdFree(profile: UserProfile | null | undefined): boolean {
  if (!profile || !profile.ad_free_until) return false;
  try {
    const expiry = new Date(profile.ad_free_until).getTime();
    return !isNaN(expiry) && expiry > Date.now();
  } catch {
    return false;
  }
}

/**
 * Returns remaining ad-free days for a profile.
 */
export function getRemainingAdFreeDays(profile: UserProfile | null | undefined): number {
  if (!profile || !profile.ad_free_until) return 0;
  try {
    const expiry = new Date(profile.ad_free_until).getTime();
    const diffMs = expiry - Date.now();
    if (diffMs <= 0) return 0;
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  } catch {
    return 0;
  }
}

/**
 * Formats the ad-free expiry timestamp into a readable date string.
 */
export function formatAdFreeExpiry(profile: UserProfile | null | undefined): string {
  if (!profile || !profile.ad_free_until) return 'Inactive';
  try {
    const date = new Date(profile.ad_free_until);
    return date.toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return 'Invalid Date';
  }
}

/**
 * Ensures an existing user has a referral code assigned.
 * If not, generates one and updates the profiles table in Supabase.
 */
export async function ensureUserReferralCode(userId: string, currentProfile: UserProfile | null): Promise<string | null> {
  if (!userId) return null;

  // Record userId in known device accounts
  recordKnownDeviceAccount(userId);

  if (currentProfile?.referral_code) {
    recordKnownDeviceAccount(currentProfile.referral_code);
    return currentProfile.referral_code;
  }

  try {
    const newCode = generateReferralCode();
    const { error } = await supabase
      .from('profiles')
      .update({
        referral_code: newCode,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (error) {
      console.warn('Note: Could not auto-assign referral code in Supabase (check schema migration):', error.message);
      return null;
    }

    recordKnownDeviceAccount(newCode);
    return newCode;
  } catch (err) {
    console.warn('Error in ensureUserReferralCode:', err);
    return null;
  }
}

/**
 * Triggered when a logged-in user completes their first benchmark test.
 * If they were referred by someone and the reward hasn't been processed yet:
 *  - Sets referral_reward_processed = true
 *  - Finds the referrer by referral_code
 *  - Increments referrer's referral_count by 1
 *  - Extends referrer's ad_free_until by +30 days (stackable)
 */
export async function checkAndProcessReferralReward(userId: string): Promise<boolean> {
  if (!userId) return false;

  try {
    // 1. Fetch current user's profile to inspect referral status
    const { data: userProfile, error: profileErr } = await supabase
      .from('profiles')
      .select('id, referred_by, referral_reward_processed')
      .eq('id', userId)
      .single();

    if (profileErr || !userProfile) {
      return false;
    }

    // Only process if user was referred and reward hasn't been given yet
    if (!userProfile.referred_by || userProfile.referral_reward_processed) {
      return false;
    }

    const referredByCode = userProfile.referred_by.trim().toUpperCase();

    // 2. Try the PostgreSQL RPC function first (SECURITY DEFINER allows updating referrer's row)
    const { data: rpcData, error: rpcErr } = await supabase.rpc('claim_referral_reward', {
      new_user_id: userId,
    });

    if (!rpcErr && rpcData?.success) {
      console.log('✅ Referral reward successfully processed via RPC for referrer:', rpcData.referrer_id);
      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('hb-ad-free-updated'));
      }
      return true;
    }

    // 3. Fallback: Direct client-side update if RPC is not yet created in Supabase
    // A. Mark current user's reward as processed first to avoid race conditions
    const { error: markErr } = await supabase
      .from('profiles')
      .update({
        referral_reward_processed: true,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (markErr) {
      console.warn('Could not mark referral_reward_processed on user:', markErr.message);
      return false;
    }

    // B. Find the referrer
    const { data: referrer, error: refErr } = await supabase
      .from('profiles')
      .select('id, referral_count, ad_free_until')
      .eq('referral_code', referredByCode)
      .single();

    if (refErr || !referrer) {
      console.warn('Referrer profile not found for code:', referredByCode);
      return false;
    }

    // Safety check: do not reward self
    if (referrer.id === userId) {
      return false;
    }

    // C. Calculate new ad_free_until (+30 days)
    const now = new Date();
    const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
    let newAdFreeUntil: Date;

    if (!referrer.ad_free_until || new Date(referrer.ad_free_until) <= now) {
      newAdFreeUntil = new Date(now.getTime() + THIRTY_DAYS_MS);
    } else {
      newAdFreeUntil = new Date(new Date(referrer.ad_free_until).getTime() + THIRTY_DAYS_MS);
    }

    const newReferralCount = (referrer.referral_count || 0) + 1;

    // D. Update referrer
    const { error: updateRefErr } = await supabase
      .from('profiles')
      .update({
        referral_count: newReferralCount,
        ad_free_until: newAdFreeUntil.toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', referrer.id);

    if (updateRefErr) {
      console.warn('Note: Could not update referrer row directly (check RLS / run RPC migration):', updateRefErr.message);
      return false;
    }

    console.log(`✅ Referral reward applied! Referrer ${referrer.id} now has +30 days ad-free.`);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('hb-ad-free-updated'));
    }
    return true;
  } catch (err) {
    console.error('Error processing referral reward:', err);
    return false;
  }
}

