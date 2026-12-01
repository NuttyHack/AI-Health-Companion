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
  type TextInputProps,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth, type SignupDetails } from "@/lib/auth";

type AuthMode = "signin" | "signup";
type SignupAccountType = "patient" | "professional";
type ProfessionalType = "doctor" | "nurse" | "pharmacist" | "clinic" | "pharmacy" | "other";

const PROFESSIONAL_TYPES: Array<{ value: ProfessionalType; label: string }> = [
  { value: "doctor", label: "Doctor" }, { value: "nurse", label: "Nurse" },
  { value: "pharmacist", label: "Pharmacist" }, { value: "clinic", label: "Clinic" },
  { value: "pharmacy", label: "Pharmacy" }, { value: "other", label: "Other" },
];

export default function LoginScreen() {
  const { loginWithGoogle, requestEmailCode, verifyEmailCode } = useAuth();
  const [mode, setMode] = useState<AuthMode>("signin");
  const [step, setStep] = useState<"details" | "code">("details");
  const [accountType, setAccountType] = useState<SignupAccountType>("patient");
  const [name, setName] = useState("");
  const [age, setAge] = useState("");
  const [gender, setGender] = useState("");
  const [professionalType, setProfessionalType] = useState<ProfessionalType>("doctor");
  const [organizationName, setOrganizationName] = useState("");
  const [registrationBody, setRegistrationBody] = useState("");
  const [registrationNumber, setRegistrationNumber] = useState("");
  const [country, setCountry] = useState("South Africa");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const isSignUp = mode === "signup";

  function changeMode(next: AuthMode) {
    setMode(next); setStep("details"); setCode(""); setError(""); setMessage("");
  }

  function getSignupDetails(): SignupDetails {
    if (!name.trim()) throw new Error("Enter your full name.");
    if (accountType === "patient" && age && (!/^\d{1,3}$/.test(age) || Number(age) < 1 || Number(age) > 120)) {
      throw new Error("Enter an age between 1 and 120, or leave it blank.");
    }
    if (accountType === "professional" && (!organizationName.trim() || !registrationBody.trim() || !registrationNumber.trim())) {
      throw new Error("Complete the organization and professional registration details.");
    }
    return {
      accountType, fullName: name.trim(),
      ...(accountType === "patient" ? { age: age ? Number(age) : undefined, gender: gender || undefined } : {
        professionalType, organizationName: organizationName.trim(), registrationBody: registrationBody.trim(),
        registrationNumber: registrationNumber.trim(), workEmail: email.trim().toLowerCase(), country: country.trim() || "South Africa",
      }),
    };
  }

  async function handleRequestCode() {
    setError(""); setMessage("");
    const cleanEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) { setError("Enter a valid email address."); return; }
    let details: SignupDetails | undefined;
    try { if (isSignUp) details = getSignupDetails(); }
    catch (err) { setError(err instanceof Error ? err.message : "Check the information you entered."); return; }
    setBusy(true);
    try {
      await requestEmailCode(cleanEmail, mode, details);
      setEmail(cleanEmail); setStep("code");
      setMessage(`We sent a 6-digit verification code to ${cleanEmail}. It may take a minute to arrive.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "We couldn’t send your code. Please try again.");
    } finally { setBusy(false); }
  }

  async function handleVerifyCode() {
    setError(""); setMessage(""); setBusy(true);
    try {
      await verifyEmailCode(email.trim().toLowerCase(), code, isSignUp ? getSignupDetails() : undefined);
      // AuthProvider observes the verified session and routes patients/professionals accordingly.
    } catch (err) {
      setError(err instanceof Error ? err.message : "That code could not be verified. Check it and try again.");
    } finally { setBusy(false); }
  }

  async function handleGoogle() {
    setError(""); setMessage(""); setBusy(true);
    try { await loginWithGoogle(); }
    catch (err) { setError(err instanceof Error ? err.message : "Google sign-in didn’t work. Please try again."); }
    finally { setBusy(false); }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.scrollContent} keyboardShouldPersistTaps="handled">
          <View style={styles.page}>
            <View style={styles.brand}>
              <View style={styles.logo}><View style={styles.logoVertical} /><View style={styles.logoHorizontal} /></View>
              <Text style={styles.brandName}>Health Companion</Text>
              <Text style={styles.tagline}>Thoughtful support for every step of your health journey</Text>
            </View>
            <View style={styles.card}>
              <Text style={styles.heading}>{step === "code" ? "Check your email" : isSignUp ? "Create your account" : "Welcome back"}</Text>
              <Text style={styles.subheading}>{step === "code" ? "Enter the secure 6-digit code we sent to your inbox." : isSignUp ? (accountType === "professional" ? "Apply for a verified healthcare workspace." : "Your health information, organized around you.") : "Sign in securely with a one-time email code or Google."}</Text>

              {step === "details" ? <>
                <View style={styles.modeSwitch}>
                  {(["signin", "signup"] as const).map((item) => <Pressable key={item} accessibilityRole="button" accessibilityState={{ selected: mode === item }} onPress={() => changeMode(item)} style={[styles.modeButton, mode === item && styles.modeButtonActive]}><Text style={[styles.modeText, mode === item && styles.modeTextActive]}>{item === "signin" ? "Sign in" : "Create account"}</Text></Pressable>)}
                </View>
                {isSignUp ? <View style={styles.accountTypeSection}>
                  <Text style={styles.label}>I’m joining as</Text>
                  <View style={styles.accountTypeRow}>
                    {(["patient", "professional"] as const).map((type) => <Pressable key={type} accessibilityRole="button" accessibilityState={{ selected: accountType === type }} onPress={() => setAccountType(type)} style={[styles.accountTypeCard, accountType === type && styles.accountTypeCardActive]}><Text style={styles.accountTypeIcon}>{type === "patient" ? "✚" : "＋"}</Text><Text style={[styles.accountTypeTitle, accountType === type && styles.accountTypeTitleActive]}>{type === "patient" ? "Personal" : "Professional"}</Text><Text style={styles.accountTypeDescription}>{type === "patient" ? "For patients and families" : "For care teams and practices"}</Text></Pressable>)}
                  </View>
                  {accountType === "professional" ? <Text style={styles.reviewNote}>Professional access is reviewed before activation. We’ll show your application status in the app.</Text> : null}
                </View> : null}

                {isSignUp ? <Field label="Full name" value={name} onChangeText={setName} placeholder="Your full name" autoComplete="name" textContentType="name" editable={!busy} /> : null}
                {isSignUp && accountType === "patient" ? <>
                  <Field label="Age (optional)" value={age} onChangeText={setAge} placeholder="Your age" keyboardType="numeric" editable={!busy} />
                  <Text style={[styles.label, styles.genderLabel]}>Gender (optional)</Text>
                  <View style={styles.chipRow}>{["Woman", "Man", "Non-binary", "Prefer not to say"].map((option) => <Pressable key={option} accessibilityRole="button" accessibilityState={{ selected: gender === option }} onPress={() => setGender(gender === option ? "" : option)} style={[styles.chip, gender === option && styles.chipActive]}><Text style={[styles.chipText, gender === option && styles.chipTextActive]}>{option}</Text></Pressable>)}</View>
                  <View style={styles.avatarNote}><Text style={styles.avatarInitial}>{name.trim().charAt(0).toUpperCase() || "Y"}</Text><Text style={styles.avatarNoteText}>A simple profile avatar is ready for you. Add a photo later if you’d like.</Text></View>
                </> : null}
                {isSignUp && accountType === "professional" ? <>
                  <Text style={styles.label}>Professional or organization type</Text>
                  <View style={styles.chipRow}>{PROFESSIONAL_TYPES.map((item) => <Pressable key={item.value} accessibilityRole="button" accessibilityState={{ selected: professionalType === item.value }} onPress={() => setProfessionalType(item.value)} style={[styles.chip, professionalType === item.value && styles.chipActive]}><Text style={[styles.chipText, professionalType === item.value && styles.chipTextActive]}>{item.label}</Text></Pressable>)}</View>
                  <Field label="Organization or practice name" value={organizationName} onChangeText={setOrganizationName} placeholder="Clinic, pharmacy, or practice" editable={!busy} />
                  <Field label="Registration council or authority" value={registrationBody} onChangeText={setRegistrationBody} placeholder="Professional council or authority" editable={!busy} />
                  <Field label="Registration number" value={registrationNumber} onChangeText={setRegistrationNumber} placeholder="Professional / organization number" autoCapitalize="none" editable={!busy} />
                  <Field label="Country" value={country} onChangeText={setCountry} placeholder="Country" editable={!busy} />
                  <Text style={styles.reviewNote}>Use your professional work email. We’ll verify access to it by email code before reviewing the application.</Text>
                </> : null}
                <Field label="Email address" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" editable={!busy} />
              </> : <>
                <Field label="Email address" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" editable={false} />
                <Field label="6-digit code" value={code} onChangeText={(value) => setCode(value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" keyboardType="numeric" autoCapitalize="none" editable={!busy} />
                <Pressable onPress={() => { setStep("details"); setCode(""); setError(""); setMessage(""); }} disabled={busy} style={styles.forgotButton}><Text style={styles.forgotText}>Use a different email</Text></Pressable>
              </>}

              {error ? <View accessibilityRole="alert" style={styles.errorBox}><Text style={styles.errorText}>{error}</Text></View> : null}
              {message ? <View accessibilityRole="alert" style={styles.messageBox}><Text style={styles.messageText}>{message}</Text></View> : null}
              <Pressable accessibilityRole="button" onPress={step === "code" ? handleVerifyCode : handleRequestCode} disabled={busy} style={({ pressed }) => [styles.primaryButton, pressed && !busy && styles.pressed, busy && styles.disabled]}>
                {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.primaryButtonText}>{step === "code" ? "Verify code and continue" : isSignUp ? "Continue with email code" : "Email me a sign-in code"}</Text>}
              </Pressable>
              {step === "code" ? <Pressable onPress={handleRequestCode} disabled={busy} style={styles.resendButton}><Text style={styles.forgotText}>Send a new code</Text></Pressable> : null}
              {step === "details" && !(isSignUp && accountType === "professional") ? <>
                <View style={styles.divider}><View style={styles.dividerLine} /><Text style={styles.dividerLabel}>OR</Text><View style={styles.dividerLine} /></View>
                <Pressable accessibilityRole="button" onPress={handleGoogle} disabled={busy} style={({ pressed }) => [styles.googleButton, pressed && !busy && styles.pressed, busy && styles.disabled]}><Text style={styles.googleMark}>G</Text><Text style={styles.googleButtonText}>Continue with Google</Text></Pressable>
              </> : null}
              <Text style={styles.privacyNote}>Your health information is private. Only share it with a clinician when you choose.</Text>
            </View>
            <Text style={styles.footer}>For urgent or emergency symptoms, contact local emergency services.</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

type FieldProps = { label: string; value: string; onChangeText: (value: string) => void; placeholder: string; editable: boolean; keyboardType?: TextInputProps["keyboardType"]; autoCapitalize?: TextInputProps["autoCapitalize"]; autoComplete?: TextInputProps["autoComplete"]; textContentType?: TextInputProps["textContentType"]; };
function Field({ label, value, onChangeText, placeholder, editable, keyboardType = "default", autoCapitalize = "sentences", autoComplete, textContentType }: FieldProps) {
  return <View style={styles.field}><Text style={styles.label}>{label}</Text><TextInput value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor="#8994A8" editable={editable} keyboardType={keyboardType} autoCapitalize={autoCapitalize} autoComplete={autoComplete} textContentType={textContentType} style={styles.input} /></View>;
}

const styles = StyleSheet.create({
  flex: { flex: 1 }, safeArea: { flex: 1, backgroundColor: "#F3F7FA" },
  scrollContent: { flexGrow: 1, justifyContent: "center", paddingHorizontal: 20, paddingVertical: 36 }, page: { width: "100%", maxWidth: 460, alignSelf: "center" },
  brand: { alignItems: "center", marginBottom: 28 }, logo: { width: 54, height: 54, borderRadius: 17, backgroundColor: "#0E7490", alignItems: "center", justifyContent: "center", marginBottom: 14, position: "relative" },
  logoVertical: { position: "absolute", width: 6, height: 25, borderRadius: 3, backgroundColor: "#FFFFFF" }, logoHorizontal: { position: "absolute", width: 25, height: 6, borderRadius: 3, backgroundColor: "#FFFFFF" },
  brandName: { color: "#102A43", fontSize: 24, fontWeight: "700", letterSpacing: -0.5 }, tagline: { marginTop: 6, color: "#62748A", fontSize: 14, textAlign: "center" },
  card: { backgroundColor: "#FFFFFF", borderColor: "#E1E8EF", borderWidth: 1, borderRadius: 24, padding: 24, shadowColor: "#102A43", shadowOpacity: 0.08, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 3 },
  heading: { color: "#102A43", fontSize: 25, fontWeight: "700", letterSpacing: -0.6 }, subheading: { color: "#62748A", fontSize: 14, lineHeight: 21, marginTop: 7, marginBottom: 21 },
  modeSwitch: { flexDirection: "row", backgroundColor: "#F0F4F7", borderRadius: 13, padding: 4, marginBottom: 20 }, modeButton: { flex: 1, minHeight: 42, alignItems: "center", justifyContent: "center", borderRadius: 10 }, modeButtonActive: { backgroundColor: "#FFFFFF", shadowColor: "#102A43", shadowOpacity: 0.08, shadowRadius: 5, shadowOffset: { width: 0, height: 2 }, elevation: 1 }, modeText: { color: "#62748A", fontSize: 14, fontWeight: "600" }, modeTextActive: { color: "#102A43" },
  accountTypeSection: { marginBottom: 18 }, accountTypeRow: { flexDirection: "row", gap: 10 }, accountTypeCard: { flex: 1, minHeight: 102, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: "#D8E1E8", backgroundColor: "#FFFFFF" }, accountTypeCardActive: { borderColor: "#0E7490", backgroundColor: "#F0FAFC" }, accountTypeIcon: { color: "#0E7490", fontSize: 20, fontWeight: "700", marginBottom: 5 }, accountTypeTitle: { color: "#243B53", fontSize: 13, fontWeight: "700" }, accountTypeTitleActive: { color: "#0E7490" }, accountTypeDescription: { color: "#718096", fontSize: 11, lineHeight: 15, marginTop: 4 }, reviewNote: { color: "#62748A", fontSize: 12, lineHeight: 18, marginTop: 10 },
  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginBottom: 15 }, chip: { borderWidth: 1, borderColor: "#D8E1E8", borderRadius: 20, paddingVertical: 8, paddingHorizontal: 11, backgroundColor: "#FFFFFF" }, chipActive: { borderColor: "#0E7490", backgroundColor: "#E8F6F8" }, chipText: { color: "#62748A", fontSize: 12, fontWeight: "600" }, chipTextActive: { color: "#0E7490" }, genderLabel: { marginTop: 0 }, avatarNote: { flexDirection: "row", alignItems: "center", gap: 11, padding: 12, backgroundColor: "#F3F7FA", borderRadius: 12, marginBottom: 15 }, avatarInitial: { width: 36, height: 36, borderRadius: 18, overflow: "hidden", textAlign: "center", textAlignVertical: "center", backgroundColor: "#D8F1F4", color: "#0E7490", fontSize: 17, fontWeight: "700", paddingTop: 7 }, avatarNoteText: { flex: 1, color: "#62748A", fontSize: 12, lineHeight: 17 },
  field: { marginBottom: 15 }, label: { color: "#243B53", fontSize: 13, fontWeight: "600", marginBottom: 7 }, input: { height: 50, borderRadius: 12, borderWidth: 1, borderColor: "#D8E1E8", backgroundColor: "#FFFFFF", color: "#102A43", fontSize: 15, paddingHorizontal: 14, outlineStyle: "none" } as any,
  forgotButton: { alignSelf: "flex-end", marginTop: -3, marginBottom: 17 }, resendButton: { alignSelf: "center", paddingVertical: 14 }, forgotText: { color: "#0E7490", fontSize: 13, fontWeight: "600" },
  primaryButton: { minHeight: 52, paddingHorizontal: 12, alignItems: "center", justifyContent: "center", backgroundColor: "#0E7490", borderRadius: 13, marginTop: 2 }, primaryButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700", textAlign: "center" }, pressed: { opacity: 0.88 }, disabled: { opacity: 0.65 },
  divider: { flexDirection: "row", alignItems: "center", gap: 12, marginVertical: 20 }, dividerLine: { flex: 1, height: 1, backgroundColor: "#E5EBF0" }, dividerLabel: { color: "#8994A8", fontSize: 11, fontWeight: "700", letterSpacing: 1 },
  googleButton: { height: 50, flexDirection: "row", alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "#D8E1E8", borderRadius: 13, backgroundColor: "#FFFFFF", gap: 10 }, googleMark: { color: "#4285F4", fontSize: 18, fontWeight: "800" }, googleButtonText: { color: "#243B53", fontSize: 14, fontWeight: "600" },
  errorBox: { backgroundColor: "#FEF2F2", borderColor: "#FECACA", borderWidth: 1, borderRadius: 10, padding: 11, marginBottom: 15 }, errorText: { color: "#B42318", fontSize: 13, lineHeight: 19 }, messageBox: { backgroundColor: "#ECFDF3", borderColor: "#ABEFC6", borderWidth: 1, borderRadius: 10, padding: 11, marginBottom: 15 }, messageText: { color: "#067647", fontSize: 13, lineHeight: 19 },
  privacyNote: { color: "#718096", fontSize: 12, lineHeight: 18, textAlign: "center", marginTop: 17 }, footer: { color: "#718096", fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 18, paddingHorizontal: 10 },
});
