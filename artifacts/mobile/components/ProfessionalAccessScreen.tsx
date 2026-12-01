import React from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import type { ProfessionalStatus } from "@/lib/auth";

type Props = {
  status: ProfessionalStatus;
  error: string | null;
  onRefresh: () => void;
};

export function ProfessionalAccessScreen({ status, error, onRefresh }: Props) {
  const isChecking = status === "checking" || status === "not_applicable";
  const isApproved = status === "approved";
  const isRejected = status === "rejected";

  return (
    <View style={styles.page}>
      <View style={styles.card}>
        <View style={[styles.mark, isApproved && styles.approvedMark]}>
          <Text style={styles.markText}>{isApproved ? "✓" : "HC"}</Text>
        </View>

        {isChecking ? (
          <>
            <ActivityIndicator color="#0E7490" size="large" />
            <Text style={styles.title}>Checking your application</Text>
            <Text style={styles.body}>Please wait while we load your professional access status.</Text>
          </>
        ) : status === "error" ? (
          <>
            <Text style={styles.eyebrow}>Professional access</Text>
            <Text style={styles.title}>We couldn’t load your application</Text>
            <Text style={styles.body}>
              Your details are safe. The application database may need setup. Please try again, or contact the team if this keeps happening.
            </Text>
            {error ? <Text style={styles.technical}>{error}</Text> : null}
            <ActionButton label="Try again" onPress={onRefresh} />
          </>
        ) : isApproved ? (
          <>
            <Text style={styles.eyebrow}>Professional access</Text>
            <Text style={styles.title}>Your account is approved</Text>
            <Text style={styles.body}>Opening your professional workspace…</Text>
          </>
        ) : isRejected ? (
          <>
            <Text style={styles.eyebrow}>Professional access</Text>
            <Text style={styles.title}>More information is needed</Text>
            <Text style={styles.body}>
              Your application hasn’t been approved yet. Please contact the Health Companion team to review the next steps.
            </Text>
            <ActionButton label="Check status again" onPress={onRefresh} secondary />
          </>
        ) : (
          <>
            <View style={styles.pendingBadge}>
              <View style={styles.pendingDot} />
              <Text style={styles.pendingLabel}>APPLICATION UNDER REVIEW</Text>
            </View>
            <Text style={styles.title}>Thanks for applying</Text>
            <Text style={styles.body}>
              We’re validating your professional and organization details. Access to the professional workspace stays locked until your application is approved.
            </Text>
            <View style={styles.etaBox}>
              <Text style={styles.etaTitle}>What happens next</Text>
              <Text style={styles.etaBody}>
                We aim to review applications within about an hour. Check your status here for updates.
              </Text>
            </View>
            <ActionButton label="Refresh application status" onPress={onRefresh} secondary />
          </>
        )}

        <Text style={styles.footer}>Health Companion · Secure professional access</Text>
      </View>
    </View>
  );
}

function ActionButton({ label, onPress, secondary = false }: { label: string; onPress: () => void; secondary?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, secondary && styles.secondaryButton, pressed && styles.pressed]}
    >
      <Text style={[styles.buttonText, secondary && styles.secondaryButtonText]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, minHeight: "100%", backgroundColor: "#F3F7FA", alignItems: "center", justifyContent: "center", padding: 22 },
  card: { width: "100%", maxWidth: 480, borderRadius: 24, borderWidth: 1, borderColor: "#E1E8EF", backgroundColor: "#FFFFFF", padding: 28, alignItems: "center", shadowColor: "#102A43", shadowOpacity: 0.08, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 3 },
  mark: { width: 58, height: 58, borderRadius: 18, backgroundColor: "#0E7490", alignItems: "center", justifyContent: "center", marginBottom: 22 },
  approvedMark: { backgroundColor: "#15803D" },
  markText: { color: "#FFFFFF", fontSize: 20, fontWeight: "800" },
  eyebrow: { color: "#0E7490", fontSize: 11, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase", marginBottom: 10 },
  title: { color: "#102A43", fontSize: 25, lineHeight: 32, fontWeight: "700", textAlign: "center", marginTop: 15 },
  body: { color: "#62748A", fontSize: 14, lineHeight: 22, textAlign: "center", marginTop: 10 },
  pendingBadge: { flexDirection: "row", alignItems: "center", gap: 8, borderRadius: 20, backgroundColor: "#FFF7E6", paddingVertical: 8, paddingHorizontal: 12 },
  pendingDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: "#D97706" },
  pendingLabel: { color: "#9A5B00", fontSize: 10, fontWeight: "800", letterSpacing: 0.7 },
  etaBox: { width: "100%", marginTop: 22, borderRadius: 14, backgroundColor: "#F3F7FA", padding: 16 },
  etaTitle: { color: "#243B53", fontSize: 13, fontWeight: "700", marginBottom: 5 },
  etaBody: { color: "#62748A", fontSize: 12, lineHeight: 18 },
  technical: { width: "100%", color: "#B42318", fontSize: 11, marginTop: 12 },
  button: { minHeight: 48, width: "100%", borderRadius: 12, backgroundColor: "#0E7490", alignItems: "center", justifyContent: "center", paddingHorizontal: 16, marginTop: 22 },
  secondaryButton: { borderWidth: 1, borderColor: "#B8CDD5", backgroundColor: "#FFFFFF" },
  buttonText: { color: "#FFFFFF", fontSize: 14, fontWeight: "700" },
  secondaryButtonText: { color: "#0E7490" },
  pressed: { opacity: 0.85 },
  footer: { color: "#8994A8", fontSize: 11, textAlign: "center", marginTop: 24 },
});
