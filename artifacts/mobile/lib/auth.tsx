import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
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
  signInWithEmail: (email: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey =
  process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

if (!supabaseUrl || !supabasePublishableKey) {
  throw new Error(
    "Set EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY.",
  );
}

const supabase = createClient(supabaseUrl, supabasePublishableKey, {
  auth: {
    storage: Platform.OS === "web" ? undefined : AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: Platform.OS === "web",
  },
});

function toUser(user: SupabaseUser | null): User | null {
  if (!user) return null;

  const metadata = user.user_metadata ?? {};

  return {
    id: user.id,
    email: user.email ?? null,
    firstName:
      metadata["given_name"] ??
      metadata["first_name"] ??
      metadata["name"]?.split(" ")[0] ??
      null,
    lastName:
      metadata["family_name"] ??
      metadata["last_name"] ??
      metadata["name"]?.split(" ").slice(1).join(" ") ??
      null,
    profileImageUrl:
      metadata["avatar_url"] ?? metadata["picture"] ?? null,
  };
}

function getRedirectUrl(): string {
  if (Platform.OS === "web") {
    return window.location.origin;
  }

  return Linking.createURL("/");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    void supabase.auth.getSession().then(({ data, error }) => {
      if (!mounted) return;
      if (error) console.error("Unable to restore Supabase session", error);
      setUser(toUser(data.session?.user ?? null));
      setIsLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session: Session | null) => {
      if (!mounted) return;
      setUser(toUser(session?.user ?? null));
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
        skipBrowserRedirect: Platform.OS !== "web",
      },
    });

    if (error) throw error;
    if (Platform.OS === "web") return;
    if (!data.url) throw new Error("Supabase did not return a Google sign-in URL.");

    const result = await WebBrowser.openAuthSessionAsync(data.url, redirectTo);

    if (result.type !== "success" || !result.url) return;

    const callbackUrl = new URL(result.url);
    const code = callbackUrl.searchParams.get("code");

    if (code) {
      const { error: exchangeError } =
        await supabase.auth.exchangeCodeForSession(code);
      if (exchangeError) throw exchangeError;
      return;
    }

    // Handle an OAuth error returned to the app.
    const errorDescription = callbackUrl.searchParams.get("error_description");
    if (errorDescription) throw new Error(errorDescription);
  }, []);

  const signInWithEmail = useCallback(async (email: string) => {
    const cleanedEmail = email.trim().toLowerCase();
    if (!cleanedEmail) throw new Error("Enter your email address.");

    const { error } = await supabase.auth.signInWithOtp({
      email: cleanedEmail,
      options: {
        emailRedirectTo: getRedirectUrl(),
      },
    });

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
      logout,
    }),
    [user, isLoading, loginWithGoogle, signInWithEmail, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
}