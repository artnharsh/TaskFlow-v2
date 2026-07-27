// ============================================
// User & Auth Types
// ============================================

export interface UserPreferences {
  theme?: "light" | "dark" | "system";
  reduce_motion?: boolean;
  locale?: string;
  notification_settings?: {
    email?: boolean;
    push?: boolean;
    in_app?: boolean;
  };
}

export interface User {
  id: string;
  name: string;
  email: string;
  avatar_url: string | null;
  is_email_verified: boolean;
  preferences: UserPreferences;
  created_at: string;
  updated_at: string;
}

/** Safe user projection — no password hash, no internal fields */
export type UserPublic = Pick<User, "id" | "name" | "email" | "avatar_url">;

export interface RefreshToken {
  id: string;
  user_id: string;
  token_hash: string;
  family: string;
  is_revoked: boolean;
  expires_at: string;
  created_at: string;
}

export type OAuthProvider = "google" | "github";

export interface OAuthAccount {
  id: string;
  user_id: string;
  provider: OAuthProvider;
  provider_account_id: string;
  access_token: string | null;
  refresh_token: string | null;
  expires_at: string | null;
  created_at: string;
}

export interface EmailVerification {
  id: string;
  user_id: string;
  token_hash: string;
  expires_at: string;
  used_at: string | null;
  created_at: string;
}
