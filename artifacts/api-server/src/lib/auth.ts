import { createClient } from "@supabase/supabase-js";
import type { AuthUser } from "@workspace/api-zod";

const supabaseUrl = process.env["SUPABASE_URL"];
const supabasePublishableKey = process.env["SUPABASE_PUBLISHABLE_KEY"];

if (!supabaseUrl) {
  throw new Error("SUPABASE_URL must be set.");
}

if (!supabasePublishableKey) {
  throw new Error("SUPABASE_PUBLISHABLE_KEY must be set.");
}

const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    autoRefreshToken: false,
    detectSessionInUrl: false,
    persistSession: false,
  },
});

function metadataString(
  metadata: Record<string, unknown>,
  ...keys: string[]
): string | null {
  for (const key of keys) {
    const value = metadata[key];
    if (typeof value === "string" && value.length > 0) {
      return value;
    }
  }
  return null;
}

export async function getSupabaseUser(
  accessToken: string,
): Promise<AuthUser | null> {
  try {
    const { data, error } = await supabase.auth.getUser(accessToken);

    if (error || !data.user) {
      return null;
    }

    const metadata = data.user.user_metadata ?? {};

    return {
      id: data.user.id,
      email: data.user.email ?? null,
      firstName: metadataString(metadata, "given_name", "first_name", "name"),
      lastName: metadataString(metadata, "family_name", "last_name"),
      profileImageUrl: metadataString(metadata, "avatar_url", "picture"),
    };
  } catch {
    return null;
  }
}