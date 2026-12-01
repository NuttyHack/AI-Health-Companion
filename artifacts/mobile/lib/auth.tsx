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
  age: string | null;
  gender: string | null;
  accountType: "patient" | "professional";
  organizationName: string | null;
  professionalType: string | null;
}

export type SignupDetails = {
  accountType: "patient" | "professional";
  fullName: string;
  age?: number;
  gender?: string;
  professionalType?: "doctor" | "nurse" | "pharmacist" | "clinic" | "pharmacy" | "other";
  organizationName?: string;
  registrationBody?: string;
  registrationNumber?: string;
  workEmail?: string;
  country?: string;
};

export type ProfessionalStatus = "not_applicable" | "checking" | "pending" | "approved" | "rejected" | "error";
export type EmailAuthFlow = "signin" | "signup";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  professionalStatus: ProfessionalStatus;
  professionalStatusError: string | null;
  refreshProfessionalStatus: () => void;
  savePatientBasics: (age: number, gender: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  requestEmailCode: (
    email: string,
    flow: EmailAuthFlow,
    details?: SignupDetails,
  ) => Promise<void>;
  verifyEmailCode: (
    email: string,
    code: string,
    details?: SignupDetails,
  ) => Promise<void>;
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

function signupMetadata(details: SignupDetails): Record<string, unknown> {
  const fullName = details.fullName.trim();
  if (!fullName) throw new Error("Enter your full name.");

  if (details.accountType === "professional" &&
    (!details.professionalType || !details.organizationName?.trim() ||
      !details.registrationBody?.trim() || !details.registrationNumber?.trim() ||
      !details.workEmail?.trim())) {
    throw new Error("Complete the professional and organization details.");
  }

  return {
    account_type: details.accountType,
    full_name: fullName,
    ...(details.accountType === "patient"
      ? { age: details.age, gender: details.gender || null }
      : {
          professional_type: details.professionalType,
          organization_name: details.organizationName?.trim(),
          registration_body: details.registrationBody?.trim(),
          registration_number: details.registrationNumber?.trim(),
          work_email: cleanEmail(details.workEmail ?? ""),
          country: details.country?.trim() || "South Africa",
        }),
  };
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
    age: metadata["age"] != null ? String(metadata["age"]) : null,
    gender: metadataString(metadata["gender"]),
    accountType: metadata["account_type"] === "professional" ? "professional" : "patient",
    organizationName: metadataString(metadata["organization_name"]),
    professionalType: metadataString(metadata["professional_type"]),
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
  const [professionalStatus, setProfessionalStatus] = useState<ProfessionalStatus>("not_applicable");
  const [professionalStatusError, setProfessionalStatusError] = useState<string | null>(null);
  const [statusVersion, setStatusVersion] = useState(0);

  const refreshProfessionalStatus = useCallback(() => {
    setStatusVersion((version) => version + 1);
  }, []);

  const savePatientBasics = useCallback(async (age: number, gender: string) => {
    if (!Number.isInteger(age) || age < 1 || age > 120) {
      throw new Error("Enter a valid age.");
    }
    if (!gender.trim()) throw new Error("Choose an option for gender.");

    const { data, error } = await supabase.auth.updateUser({
      data: { age, gender: gender.trim() },
    });
    if (error) throw error;
    setUser(toUser(data.user));
  }, []);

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

  useEffect(() => {
    let active = true;

    async function loadProfessionalApplication() {
      if (!user || user.accountType !== "professional") {
        setProfessionalStatus("not_applicable");
        setProfessionalStatusError(null);
        return;
      }

      setProfessionalStatus("checking");
      setProfessionalStatusError(null);

      const { data: existing, error: lookupError } = await supabase
        .from("professional_applications")
        .select("status")
        .eq("user_id", user.id)
        .maybeSingle();

      if (!active) return;

      if (lookupError) {
        console.error("Unable to check professional application:", lookupError.message);
        setProfessionalStatus("error");
        setProfessionalStatusError(lookupError.message);
        return;
      }

      if (existing) {
        setProfessionalStatus(existing.status as ProfessionalStatus);
        return;
      }

      const { data: authData, error: userError } = await supabase.auth.getUser();
      if (!active) return;
      if (userError || !authData.user) {
        setProfessionalStatus("error");
        setProfessionalStatusError(userError?.message ?? "Your session could not be verified.");
        return;
      }

      const metadata = authData.user.user_metadata ?? {};
      const application = {
        user_id: user.id,
        professional_type: metadataString(metadata["professional_type"]),
        full_name: metadataString(metadata["full_name"]),
        organization_name: metadataString(metadata["organization_name"]),
        registration_body: metadataString(metadata["registration_body"]),
        registration_number: metadataString(metadata["registration_number"]),
        work_email: metadataString(metadata["work_email"]),
        country: metadataString(metadata["country"]) ?? "South Africa",
      };

      const { data: created, error: insertError } = await supabase
        .from("professional_applications")
        .insert(application)
        .select("status")
        .single();

      if (!active) return;
      if (insertError) {
        console.error("Unable to submit professional application:", insertError.message);
        setProfessionalStatus("error");
        setProfessionalStatusError(insertError.message);
        return;
      }

      setProfessionalStatus(created.status as ProfessionalStatus);
    }

    void loadProfessionalApplication();
    return () => {
      active = false;
    };
  }, [user?.id, user?.accountType, statusVersion]);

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

  const requestEmailCode = useCallback(
    async (email: string, flow: EmailAuthFlow, details?: SignupDetails) => {
      const normalizedEmail = cleanEmail(email);
      if (!normalizedEmail) throw new Error("Enter your email address.");

      const data = flow === "signup" && details ? signupMetadata(details) : undefined;
      const { error } = await supabase.auth.signInWithOtp({
        email: normalizedEmail,
        options: {
          shouldCreateUser: flow === "signup",
          ...(data ? { data } : {}),
        },
      });

      if (error) throw error;
    },
    [],
  );

  const verifyEmailCode = useCallback(
    async (email: string, code: string, details?: SignupDetails) => {
      const normalizedEmail = cleanEmail(email);
      const normalizedCode = code.replace(/\s/g, "");
      if (!normalizedEmail) throw new Error("Enter your email address.");
      if (!/^\d{6}$/.test(normalizedCode)) throw new Error("Enter the 6-digit code from your email.");

      const { data, error } = await supabase.auth.verifyOtp({
        email: normalizedEmail,
        token: normalizedCode,
        type: "email",
      });
      if (error) throw error;

      let verifiedUser = data.user;
      if (details && verifiedUser) {
        const metadata = {
          ...(verifiedUser.user_metadata ?? {}),
          ...signupMetadata(details),
        };
        const { data: updateData, error: updateError } = await supabase.auth.updateUser({ data: metadata });
        if (updateError) throw updateError;
        verifiedUser = updateData.user;
      }

      setUser(toUser(verifiedUser));
    },
    [],
  );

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
      professionalStatus,
      professionalStatusError,
      refreshProfessionalStatus,
      savePatientBasics,
      loginWithGoogle,
      requestEmailCode,
      verifyEmailCode,
      logout,
    }),
    [
      user,
      isLoading,
      professionalStatus,
      professionalStatusError,
      refreshProfessionalStatus,
      savePatientBasics,
      loginWithGoogle,
      requestEmailCode,
      verifyEmailCode,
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
