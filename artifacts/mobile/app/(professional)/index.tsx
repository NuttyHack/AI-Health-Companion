import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useAuth } from "@/lib/auth";

export default function ProfessionalHomeScreen() {
  const { user, logout } = useAuth();
  const displayName = user?.firstName ?? "Professional";

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.eyebrow}>HEALTH COMPANION · PROFESSIONAL</Text>
            <Text style={styles.title}>Welcome, {displayName}</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={() => void logout()} style={styles.logout}>
            <Text style={styles.logoutText}>Sign out</Text>
          </Pressable>
        </View>

        <View style={styles.verifiedCard}>
          <View style={styles.checkCircle}><Text style={styles.check}>✓</Text></View>
          <View style={styles.verifiedCopy}>
            <Text style={styles.verifiedTitle}>Professional account verified</Text>
            <Text style={styles.verifiedBody}>Your access has been approved.</Text>
          </View>
        </View>

        <View style={styles.orgCard}>
          <Text style={styles.sectionLabel}>YOUR ORGANIZATION</Text>
          <Text style={styles.orgName}>{user?.organizationName ?? "Organization"}</Text>
          <Text style={styles.orgType}>{formatProfessionalType(user?.professionalType)}</Text>
        </View>

        <Text style={styles.sectionHeading}>Professional workspace</Text>
        <Text style={styles.intro}>
          This secure workspace is for your approved care organization. Patient records and clinical tools will only appear here as they are configured for your organization.
        </Text>

        <View style={styles.emptyCard}>
          <View style={styles.emptyMark}><Text style={styles.emptyMarkText}>+</Text></View>
          <Text style={styles.emptyTitle}>Your workspace is ready</Text>
          <Text style={styles.emptyBody}>
            There are no patient records connected yet. Patient information will only be available after a patient chooses to share it with your organization.
          </Text>
        </View>

        <Text style={styles.privacyNote}>
          Keep patient information private. Share and access health information only with the patient’s permission and for an appropriate care purpose.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

function formatProfessionalType(value: string | null | undefined): string {
  if (!value) return "Healthcare professional";
  return value.charAt(0).toUpperCase() + value.slice(1);
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: "#F3F7FA" },
  content: { width: "100%", maxWidth: 920, alignSelf: "center", padding: 24, paddingBottom: 48 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 24, gap: 14 },
  eyebrow: { color: "#0E7490", fontSize: 10, fontWeight: "800", letterSpacing: 1.1 },
  title: { color: "#102A43", fontSize: 27, fontWeight: "700", marginTop: 7 },
  logout: { borderWidth: 1, borderColor: "#D8E1E8", borderRadius: 11, backgroundColor: "#FFFFFF", paddingVertical: 10, paddingHorizontal: 14 },
  logoutText: { color: "#243B53", fontSize: 13, fontWeight: "600" },
  verifiedCard: { flexDirection: "row", alignItems: "center", padding: 17, backgroundColor: "#ECFDF3", borderColor: "#ABEFC6", borderWidth: 1, borderRadius: 16, marginBottom: 16, gap: 12 },
  checkCircle: { width: 36, height: 36, borderRadius: 18, backgroundColor: "#15803D", alignItems: "center", justifyContent: "center" },
  check: { color: "#FFFFFF", fontSize: 19, fontWeight: "800" },
  verifiedCopy: { flex: 1 },
  verifiedTitle: { color: "#067647", fontSize: 14, fontWeight: "700" },
  verifiedBody: { color: "#3A7C5A", fontSize: 12, marginTop: 3 },
  orgCard: { padding: 20, borderRadius: 18, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E1E8EF", marginBottom: 30 },
  sectionLabel: { color: "#718096", fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  orgName: { color: "#102A43", fontSize: 21, fontWeight: "700", marginTop: 8 },
  orgType: { color: "#62748A", fontSize: 13, marginTop: 5, textTransform: "capitalize" },
  sectionHeading: { color: "#102A43", fontSize: 20, fontWeight: "700" },
  intro: { color: "#62748A", fontSize: 14, lineHeight: 21, marginTop: 8, marginBottom: 18 },
  emptyCard: { alignItems: "center", padding: 28, borderRadius: 18, backgroundColor: "#FFFFFF", borderWidth: 1, borderColor: "#E1E8EF" },
  emptyMark: { width: 48, height: 48, borderRadius: 16, backgroundColor: "#E8F6F8", alignItems: "center", justifyContent: "center" },
  emptyMarkText: { color: "#0E7490", fontSize: 28, fontWeight: "500", marginTop: -2 },
  emptyTitle: { color: "#243B53", fontSize: 16, fontWeight: "700", marginTop: 14 },
  emptyBody: { maxWidth: 560, color: "#718096", fontSize: 13, lineHeight: 20, textAlign: "center", marginTop: 7 },
  privacyNote: { color: "#718096", fontSize: 11, lineHeight: 17, textAlign: "center", marginTop: 22 },
});
