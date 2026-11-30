import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import {
  createClient,
  type Session,
  type User as SupabaseUser,
} from "@supabase/supabase-js";

WebBrowser.maybeCompleteAuthSession();

export interface User {
  id: string;
  email: string | null;
  firstName: string | null;
  lastName: string | null;
  profileImageUrl: string | null;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  loginWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (
    email: string,
    password: string,
    name?: string,
  ) => Promise<{ emailConfirmationRequired: boolean }>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    "Missing EXPO_PUBLIC_SUPABASE_URL or EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
  );
}

const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    // The browser uses its built-in local storage. Native apps use AsyncStorage.
    storage: Platform.OS === "web" ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === "web",
    flowType: "pkce",
  },
});

/**
 * Use this as the API client's bearer token getter.
 * Supabase stores and refreshes the session; it does not use the old
 * "auth_session_token" SecureStore entry.
 */
export async function getSupabaseAccessToken(): Promise<string | null> {
  const { data, error } = await supabase.auth.getSession();

  if (error) {
    console.error("Unable to read Supabase session:", error.message);
    return null;
  }

  return data.session?.access_token ?? null;
}

function getRedirectUrl(): string {
  if (Platform.OS === "web") {
    return window.location.origin;
  }

  return Linking.createURL("/");
}

function cleanEmail(email: string): string {
  return email.trim().toLowerCase();
}

function metadataString(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0
    ? value.trim()
    : null;
}

function toUser(user: SupabaseUser | null): User | null {
  if (!user) return null;

  const metadata = user.user_metadata ?? {};
  const fullName =
    metadataString(metadata["full_name"]) ??
    metadataString(metadata["name"]);
  const nameParts = fullName?.split(/\s+/) ?? [];

  return {
    id: user.id,
    email: user.email ?? null,
    firstName:
      metadataString(metadata["given_name"]) ??
      metadataString(metadata["first_name"]) ??
      nameParts[0] ??
      null,
    lastName:
      metadataString(metadata["family_name"]) ??
      metadataString(metadata["last_name"]) ??
      (nameParts.length > 1 ? nameParts.slice(1).join(" ") : null),
    profileImageUrl:
      metadataString(metadata["avatar_url"]) ??
      metadataString(metadata["picture"]),
  };
}

function getCallbackError(callbackUrl: URL): string | null {
  const queryError =
    callbackUrl.searchParams.get("error_description") ??
    callbackUrl.searchParams.get("error");

  if (queryError) return queryError;

  const hashParams = new URLSearchParams(callbackUrl.hash.replace(/^#/, ""));
  return (
    hashParams.get("error_description") ??
    hashParams.get("error") ??
    null
  );
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session: Session | null) => {
      if (!mounted) return;
      setUser(toUser(session?.user ?? null));
      setIsLoading(false);
    });

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;

      if (error) {
        console.error("Unable to restore Supabase session:", error.message);
      }

      setUser(toUser(data.session?.user ?? null));
      setIsLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const loginWithGoogle = useCallback(async () => {
    const redirectTo = getRedirectUrl();

    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo,
        // Web navigates directly. Native apps open the provider in a browser.
        skipBrowserRedirect: Platform.OS !== "web",
      },
    });

    if (error) throw error;

    if (Platform.OS === "web") return;

    if (!data.url) {
      throw new Error("Supabase did not return a Google sign-in URL.");
    }

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

    if (result.type !== "success" || !result.url) return;

    const callbackUrl = new URL(result.url);
    const callbackError = getCallbackError(callbackUrl);

    if (callbackError) {
      throw new Error(callbackError);
    }

    const code = callbackUrl.searchParams.get("code");

    if (code) {
      const { error: exchangeError } =
        await supabase.auth.exchangeCodeForSession(code);

      if (exchangeError) throw exchangeError;
    }
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      const normalizedEmail = cleanEmail(email);

      if (!normalizedEmail) throw new Error("Enter your email address.");
      if (!password) throw new Error("Enter your password.");

      const { error } = await supabase.auth.signInWithPassword({
        email: normalizedEmail,
        password,
      });

      if (error) throw error;
    },
    [],
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string, name?: string) => {
      const normalizedEmail = cleanEmail(email);

      if (!normalizedEmail) throw new Error("Enter your email address.");
      if (password.length < 8) {
        throw new Error("Your password must be at least 8 characters.");
      }

      const cleanName = name?.trim();

      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          emailRedirectTo: getRedirectUrl(),
          data: cleanName ? { full_name: cleanName } : undefined,
        },
      });

      if (error) throw error;

      return {
        // Supabase returns no session when email confirmation is required.
        emailConfirmationRequired: data.session === null,
      };
    },
    [],
  );

  const resetPassword = useCallback(async (email: string) => {
    const normalizedEmail = cleanEmail(email);

    if (!normalizedEmail) throw new Error("Enter your email address first.");

    const { error } = await supabase.auth.resetPasswordForEmail(
      normalizedEmail,
      { redirectTo: getRedirectUrl() },
    );

    if (error) throw error;
  }, []);

  const logout = useCallback(async () => {
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
    setUser(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: user !== null,
      loginWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resetPassword,
      logout,
    }),
    [
      user,
      isLoading,
      loginWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      resetPassword,
      logout,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider.");
  }

  return context;
}