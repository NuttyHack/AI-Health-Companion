import React, { useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";

const GENDER_OPTIONS = ["Woman", "Man", "Non-binary", "Prefer not to say"];

export function PatientProfileSetupScreen() {
  const { user, savePatientBasics } = useAuth();
  const [age, setAge] = useState(user?.age ?? "");
  const [gender, setGender] = useState(user?.gender ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function handleContinue() {
    setError("");
    const ageNumber = Number(age);
    if (!Number.isInteger(ageNumber) || ageNumber < 1 || ageNumber > 120) {
      setError("Enter an age between 1 and 120.");
      return;
    }
    if (!gender) {
      setError("Choose an option, including ‘Prefer not to say’.");
      return;
    }

    setBusy(true);
    try {
      await savePatientBasics(ageNumber, gender);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save your profile. Try again.");
    } finally {
      setBusy(false);
    }
  }

  const initials = `${user?.firstName?.[0] ?? ""}${user?.lastName?.[0] ?? user?.firstName?.[1] ?? ""}` || "Y";

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.card}>
          <View style={styles.avatar}>
            {user?.profileImageUrl ? (
              <Image source={{ uri: user.profileImageUrl }} style={styles.photo} accessibilityLabel="Profile photo" />
            ) : (
              <Text style={styles.initials}>{initials}</Text>
            )}
          </View>
          <Text style={styles.eyebrow}>YOUR PERSONAL PROFILE</Text>
          <Text style={styles.title}>Let’s set up your profile</Text>
          <Text style={styles.body}>
            Add a little information so your health companion can personalize your experience. You can use the initials avatar or your Google profile photo.
          </Text>

          {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}

          <Text style={styles.label}>Age</Text>
          <TextInput
            value={age}
            onChangeText={setAge}
            placeholder="Your age"
            placeholderTextColor="#8994A8"
            keyboardType="number-pad"
            maxLength={3}
            style={styles.input}
          />

          <Text style={[styles.label, styles.genderLabel]}>Gender</Text>
          <View style={styles.options}>
            {GENDER_OPTIONS.map((option) => (
              <Pressable
                key={option}
                accessibilityRole="button"
                accessibilityState={{ selected: gender === option }}
                onPress={() => setGender(option)}
                style={[styles.option, gender === option && styles.optionSelected]}
              >
                <Text style={[styles.optionText, gender === option && styles.optionTextSelected]}>{option}</Text>
              </Pressable>
            ))}
          </View>

          <Pressable
            accessibilityRole="button"
            onPress={() => void handleContinue()}
            disabled={busy}
            style={({ pressed }) => [styles.button, pressed && !busy && styles.pressed, busy && styles.disabled]}
          >
            {busy ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Save and continue</Text>}
          </Pressable>
          <Text style={styles.privacy}>You can review and update this information in your profile.</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F3F7FA" },
  content: { flexGrow: 1, justifyContent: "center", padding: 20 },
  card: { width: "100%", maxWidth: 460, alignSelf: "center", padding: 26, borderRadius: 24, borderWidth: 1, borderColor: "#E1E8EF", backgroundColor: "#FFFFFF", shadowColor: "#102A43", shadowOpacity: 0.08, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 3 },
  avatar: { width: 68, height: 68, borderRadius: 22, alignSelf: "center", alignItems: "center", justifyContent: "center", backgroundColor: "#0E7490", overflow: "hidden", marginBottom: 18 },
  photo: { width: "100%", height: "100%" },
  initials: { color: "#FFFFFF", fontSize: 24, fontWeight: "700" },
  eyebrow: { color: "#0E7490", fontSize: 10, fontWeight: "800", letterSpacing: 1, textAlign: "center" },
  title: { color: "#102A43", fontSize: 25, fontWeight: "700", textAlign: "center", marginTop: 9 },
  body: { color: "#62748A", fontSize: 14, lineHeight: 21, textAlign: "center", marginTop: 8, marginBottom: 22 },
  label: { color: "#243B53", fontSize: 13, fontWeight: "600", marginBottom: 7 },
  input: { height: 50, borderRadius: 12, borderWidth: 1, borderColor: "#D8E1E8", color: "#102A43", paddingHorizontal: 14, fontSize: 15 },
  genderLabel: { marginTop: 17 },
  options: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  option: { borderWidth: 1, borderColor: "#D8E1E8", borderRadius: 20, paddingVertical: 9, paddingHorizontal: 12 },
  optionSelected: { borderColor: "#0E7490", backgroundColor: "#E8F6F8" },
  optionText: { color: "#62748A", fontSize: 12, fontWeight: "600" },
  optionTextSelected: { color: "#0E7490" },
  error: { backgroundColor: "#FEF2F2", borderColor: "#FECACA", borderWidth: 1, borderRadius: 10, color: "#B42318", fontSize: 13, lineHeight: 19, padding: 11, marginBottom: 15 },
  button: { height: 52, alignItems: "center", justifyContent: "center", backgroundColor: "#0E7490", borderRadius: 13, marginTop: 23 },
  buttonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "700" },
  pressed: { opacity: 0.88 },
  disabled: { opacity: 0.65 },
  privacy: { color: "#718096", fontSize: 12, textAlign: "center", lineHeight: 18, marginTop: 15 },
});
