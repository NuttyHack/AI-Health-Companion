import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";

type AuthMode = "signin" | "signup";

export default function LoginScreen() {
  const {
    loginWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    resetPassword,
  } = useAuth();

  const [mode, setMode] = useState<AuthMode>("signin");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const isSignUp = mode === "signup";

  function changeMode(nextMode: AuthMode) {
    setMode(nextMode);
    setError("");
    setMessage("");
  }

  async function handleSubmit() {
    setError("");
    setMessage("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError("Enter your email address.");
      return;
    }

    if (password.length < 8) {
      setError("Your password must be at least 8 characters.");
      return;
    }

    if (isSignUp && !name.trim()) {
      setError("Enter your name.");
      return;
    }

    if (isSignUp && password !== confirmPassword) {
      setError("Your passwords don’t match.");
      return;
    }

    setBusy(true);

    try {
      if (isSignUp) {
        const result = await signUpWithEmail(cleanEmail, password, name.trim());
        setMessage(
          result.emailConfirmationRequired
            ? "Your account is ready. Confirm your email from the message we sent, then sign in."
            : "Your account is ready. You can sign in now.",
        );
      } else {
        await signInWithEmail(cleanEmail, password);
      }
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : "We couldn’t complete that request.";
      const normalizedError = errorMessage.toLowerCase();

      if (normalizedError.includes("invalid login credentials")) {
        setError(
          "That email and password don’t match. If you first used an email sign-in link, choose Forgot password to set a password for your account.",
        );
      } else if (normalizedError.includes("email not confirmed")) {
        setError("Confirm your email using the link we sent, then sign in.");
      } else {
        setError(errorMessage);
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setError("");
    setMessage("");
    setBusy(true);

    try {
      await loginWithGoogle();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Google sign-in didn’t work. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function handleForgotPassword() {
    setError("");
    setMessage("");

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail) {
      setError("Enter your email first, then choose Forgot password.");
      return;
    }

    setBusy(true);

    try {
      await resetPassword(cleanEmail);
      setMessage("If an account exists for that email, a reset link is on its way.");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "We couldn’t send a reset link. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.page}>
            <View style={styles.brand}>
              <View style={styles.logo} accessibilityLabel="Health Companion">
                <View style={styles.logoVertical} />
                <View style={styles.logoHorizontal} />
              </View>

              <Text style={styles.brandName}>Health Companion</Text>
              <Text style={styles.tagline}>
                Better prepared for every step of your health journey.
              </Text>
            </View>

            <View style={styles.card}>
              <Text style={styles.heading}>
                {isSignUp ? "Create your account" : "Welcome back"}
              </Text>
              <Text style={styles.subheading}>
                {isSignUp
                  ? "Your health information, organized around you."
                  : "Sign in to continue to your health companion."}
              </Text>

              <View style={styles.modeSwitch}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: !isSignUp }}
                  onPress={() => changeMode("signin")}
                  style={[
                    styles.modeButton,
                    !isSignUp && styles.modeButtonActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.modeText,
                      !isSignUp && styles.modeTextActive,
                    ]}
                  >
                    Sign in
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSignUp }}
                  onPress={() => changeMode("signup")}
                  style={[
                    styles.modeButton,
                    isSignUp && styles.modeButtonActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.modeText,
                      isSignUp && styles.modeTextActive,
                    ]}
                  >
                    Create account
                  </Text>
                </Pressable>
              </View>

              {error ? (
                <View accessibilityRole="alert" style={styles.errorBox}>
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}

              {message ? (
                <View accessibilityRole="alert" style={styles.messageBox}>
                  <Text style={styles.messageText}>{message}</Text>
                </View>
              ) : null}

              {isSignUp ? (
                <Field
                  label="Full name"
                  value={name}
                  onChangeText={setName}
                  placeholder="Your name"
                  autoComplete="name"
                  textContentType="name"
                  editable={!busy}
                />
              ) : null}

              <Field
                label="Email address"
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
                editable={!busy}
              />

              <Field
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="At least 8 characters"
                secureTextEntry
                autoComplete={isSignUp ? "new-password" : "current-password"}
                textContentType={isSignUp ? "newPassword" : "password"}
                editable={!busy}
              />

              {isSignUp ? (
                <Field
                  label="Confirm password"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Enter your password again"
                  secureTextEntry
                  autoComplete="new-password"
                  textContentType="newPassword"
                  editable={!busy}
                />
              ) : (
                <Pressable
                  onPress={handleForgotPassword}
                  disabled={busy}
                  style={styles.forgotButton}
                >
                  <Text style={styles.forgotText}>Forgot password?</Text>
                </Pressable>
              )}

              <Pressable
                accessibilityRole="button"
                onPress={handleSubmit}
                disabled={busy}
                style={({ pressed }) => [
                  styles.primaryButton,
                  pressed && !busy && styles.pressed,
                  busy && styles.disabled,
                ]}
              >
                {busy ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Text style={styles.primaryButtonText}>
                    {isSignUp ? "Create account" : "Sign in"}
                  </Text>
                )}
              </Pressable>

              <View style={styles.divider}>
                <View style={styles.dividerLine} />
                <Text style={styles.dividerLabel}>OR</Text>
                <View style={styles.dividerLine} />
              </View>

              <Pressable
                accessibilityRole="button"
                onPress={handleGoogle}
                disabled={busy}
                style={({ pressed }) => [
                  styles.googleButton,
                  pressed && !busy && styles.pressed,
                  busy && styles.disabled,
                ]}
              >
                <Text style={styles.googleMark}>G</Text>
                <Text style={styles.googleButtonText}>Continue with Google</Text>
              </Pressable>

              <Text style={styles.privacyNote}>
                Your health information is private. Only share it with a
                clinician when you choose.
              </Text>
            </View>

            <Text style={styles.footer}>
              For urgent or emergency symptoms, contact local emergency services.
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  editable: boolean;
  secureTextEntry?: boolean;
  keyboardType?: "default" | "email-address";
  autoCapitalize?: "none" | "sentences";
  autoComplete?: string;
  textContentType?: string;
};

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  editable,
  secureTextEntry,
  keyboardType = "default",
  autoCapitalize = "sentences",
  autoComplete,
  textContentType,
}: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#8994A8"
        editable={editable}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoComplete={autoComplete}
        textContentType={textContentType as never}
        style={styles.input}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1, backgroundColor: "#F3F7FA" },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 20,
    paddingVertical: 36,
  },
  page: {
    width: "100%",
    maxWidth: 460,
    alignSelf: "center",
  },
  brand: {
    alignItems: "center",
    marginBottom: 28,
  },
  logo: {
    width: 54,
    height: 54,
    borderRadius: 17,
    backgroundColor: "#0E7490",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
    position: "relative",
  },
  logoVertical: {
    position: "absolute",
    width: 6,
    height: 25,
    borderRadius: 3,
    backgroundColor: "#FFFFFF",
  },
  logoHorizontal: {
    position: "absolute",
    width: 25,
    height: 6,
    borderRadius: 3,
    backgroundColor: "#FFFFFF",
  },
  brandName: {
    color: "#102A43",
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  tagline: {
    marginTop: 6,
    color: "#62748A",
    fontSize: 14,
    textAlign: "center",
  },
  card: {
    backgroundColor: "#FFFFFF",
    borderColor: "#E1E8EF",
    borderWidth: 1,
    borderRadius: 24,
    padding: 24,
    shadowColor: "#102A43",
    shadowOpacity: 0.08,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 10 },
    elevation: 3,
  },
  heading: {
    color: "#102A43",
    fontSize: 25,
    fontWeight: "700",
    letterSpacing: -0.6,
  },
  subheading: {
    color: "#62748A",
    fontSize: 14,
    lineHeight: 21,
    marginTop: 7,
    marginBottom: 21,
  },
  modeSwitch: {
    flexDirection: "row",
    backgroundColor: "#F0F4F7",
    borderRadius: 13,
    padding: 4,
    marginBottom: 20,
  },
  modeButton: {
    flex: 1,
    minHeight: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },
  modeButtonActive: {
    backgroundColor: "#FFFFFF",
    shadowColor: "#102A43",
    shadowOpacity: 0.08,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
    elevation: 1,
  },
  modeText: { color: "#62748A", fontSize: 14, fontWeight: "600" },
  modeTextActive: { color: "#102A43" },
  field: { marginBottom: 15 },
  label: {
    color: "#243B53",
    fontSize: 13,
    fontWeight: "600",
    marginBottom: 7,
  },
  input: {
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#D8E1E8",
    backgroundColor: "#FFFFFF",
    color: "#102A43",
    fontSize: 15,
    paddingHorizontal: 14,
    outlineStyle: "none",
  } as any,
  forgotButton: { alignSelf: "flex-end", marginTop: -3, marginBottom: 17 },
  forgotText: { color: "#0E7490", fontSize: 13, fontWeight: "600" },
  primaryButton: {
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#0E7490",
    borderRadius: 13,
    marginTop: 2,
  },
  primaryButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  pressed: { opacity: 0.88 },
  disabled: { opacity: 0.65 },
  divider: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginVertical: 20,
  },
  dividerLine: { flex: 1, height: 1, backgroundColor: "#E5EBF0" },
  dividerLabel: {
    color: "#8994A8",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
  },
  googleButton: {
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#D8E1E8",
    borderRadius: 13,
    backgroundColor: "#FFFFFF",
    gap: 10,
  },
  googleMark: { color: "#4285F4", fontSize: 18, fontWeight: "800" },
  googleButtonText: { color: "#243B53", fontSize: 14, fontWeight: "600" },
  errorBox: {
    backgroundColor: "#FEF2F2",
    borderColor: "#FECACA",
    borderWidth: 1,
    borderRadius: 10,
    padding: 11,
    marginBottom: 15,
  },
  errorText: { color: "#B42318", fontSize: 13, lineHeight: 19 },
  messageBox: {
    backgroundColor: "#ECFDF3",
    borderColor: "#ABEFC6",
    borderWidth: 1,
    borderRadius: 10,
    padding: 11,
    marginBottom: 15,
  },
  messageText: { color: "#067647", fontSize: 13, lineHeight: 19 },
  privacyNote: {
    color: "#718096",
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
    marginTop: 17,
  },
  footer: {
    color: "#718096",
    fontSize: 11,
    lineHeight: 17,
    textAlign: "center",
    marginTop: 18,
    paddingHorizontal: 10,
  },
});
