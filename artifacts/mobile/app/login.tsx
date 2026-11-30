import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useColors } from "@/hooks/useColors";
import { useAuth } from "@/lib/auth";

export default function LoginScreen() {
  const colors = useColors();
  const { loginWithGoogle, signInWithEmail } = useAuth();
  const pulseAnim = useRef(new Animated.Value(1)).current;

  const [email, setEmail] = useState("");
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isEmailLoading, setIsEmailLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 1500,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1500,
          useNativeDriver: true,
        }),
      ]),
    );

    animation.start();
    return () => animation.stop();
  }, [pulseAnim]);

  const handleGoogleSignIn = async () => {
    setIsGoogleLoading(true);
    try {
      await loginWithGoogle();
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Please try again.";
      Alert.alert("Google sign-in failed", message);
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleEmailSignIn = async () => {
    const cleanedEmail = email.trim().toLowerCase();

    if (!cleanedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
      Alert.alert("Check your email", "Enter a valid email address to continue.");
      return;
    }

    setIsEmailLoading(true);
    setEmailSent(false);

    try {
      await signInWithEmail(cleanedEmail);
      setEmailSent(true);

      const message = `We sent a secure sign-in link to ${cleanedEmail}. Open it on this device to continue.`;
      if (Platform.OS === "web") {
        window.alert(message);
      } else {
        Alert.alert("Check your email", message);
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Please try again.";
      Alert.alert("Could not send the email", message);
    } finally {
      setIsEmailLoading(false);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.hero}>
        <Animated.View
          style={[
            styles.logoContainer,
            {
              backgroundColor: `${colors.primary}20`,
              transform: [{ scale: pulseAnim }],
            },
          ]}
        >
          <Ionicons name="pulse" size={58} color={colors.primary} />
        </Animated.View>

        <Text style={[styles.title, { color: colors.foreground }]}>
          Health Companion
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Your AI-powered health partner
        </Text>
      </View>

      <View style={styles.features}>
        {[
          {
            icon: "chatbubble-ellipses",
            title: "AI Health Chat",
            desc: "Health information and guidance",
          },
          {
            icon: "analytics",
            title: "Health Insights",
            desc: "Track symptoms and discover patterns",
          },
          {
            icon: "medkit",
            title: "Medical Copilot",
            desc: "Understand health information",
          },
          {
            icon: "warning",
            title: "Emergency SOS",
            desc: "Quick access to emergency information",
          },
        ].map((feature) => (
          <View
            key={feature.title}
            style={[
              styles.featureCard,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
              },
            ]}
          >
            <View
              style={[
                styles.featureIcon,
                { backgroundColor: colors.secondary },
              ]}
            >
              <Ionicons
                name={feature.icon as never}
                size={22}
                color={colors.primary}
              />
            </View>
            <View style={styles.featureText}>
              <Text
                style={[styles.featureTitle, { color: colors.foreground }]}
              >
                {feature.title}
              </Text>
              <Text
                style={[
                  styles.featureDesc,
                  { color: colors.mutedForeground },
                ]}
              >
                {feature.desc}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.actions}>
        <Pressable
          accessibilityRole="button"
          disabled={isGoogleLoading || isEmailLoading}
          style={[
            styles.googleButton,
            { borderColor: colors.border, backgroundColor: colors.card },
            (isGoogleLoading || isEmailLoading) && styles.disabledButton,
          ]}
          onPress={() => void handleGoogleSignIn()}
        >
          {isGoogleLoading ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <>
              <Ionicons name="logo-google" size={20} color={colors.primary} />
              <Text style={[styles.googleButtonText, { color: colors.foreground }]}>
                Continue with Google
              </Text>
            </>
          )}
        </Pressable>

        <View style={styles.dividerRow}>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <Text style={[styles.orText, { color: colors.mutedForeground }]}>
            or use email
          </Text>
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
        </View>

        <TextInput
          accessibilityLabel="Email address"
          autoCapitalize="none"
          autoComplete="email"
          autoCorrect={false}
          keyboardType="email-address"
          placeholder="you@example.com"
          placeholderTextColor={colors.mutedForeground}
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            setEmailSent(false);
          }}
          returnKeyType="send"
          onSubmitEditing={() => void handleEmailSignIn()}
          style={[
            styles.emailInput,
            {
              color: colors.foreground,
              backgroundColor: colors.card,
              borderColor: colors.border,
            },
          ]}
        />

        <Pressable
          accessibilityRole="button"
          disabled={isGoogleLoading || isEmailLoading}
          style={[
            styles.emailButton,
            { backgroundColor: colors.primary },
            (isGoogleLoading || isEmailLoading) && styles.disabledButton,
          ]}
          onPress={() => void handleEmailSignIn()}
        >
          {isEmailLoading ? (
            <ActivityIndicator color={colors.primaryForeground} />
          ) : (
            <Text
              style={[
                styles.emailButtonText,
                { color: colors.primaryForeground },
              ]}
            >
              Email me a sign-in link
            </Text>
          )}
        </Pressable>

        <Text style={[styles.footnote, { color: colors.mutedForeground }]}>
          New here? Supabase will create your account when you sign in.
        </Text>

        {emailSent && (
          <Text style={[styles.sentMessage, { color: colors.primary }]}>
            Sign-in link sent. Check your inbox.
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 24,
    justifyContent: "center",
  },
  hero: {
    alignItems: "center",
    marginTop: 28,
    marginBottom: 28,
  },
  logoContainer: {
    width: 108,
    height: 108,
    borderRadius: 54,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 20,
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    marginBottom: 8,
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 16,
    textAlign: "center",
  },
  features: {
    gap: 10,
    marginBottom: 26,
  },
  featureCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
    gap: 14,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: "center",
    alignItems: "center",
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    marginBottom: 3,
  },
  featureDesc: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
  },
  actions: {
    gap: 14,
  },
  googleButton: {
    minHeight: 52,
    borderRadius: 24,
    borderWidth: 1,
    paddingHorizontal: 16,
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  googleButtonText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  divider: {
    height: 1,
    flex: 1,
  },
  orText: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
  },
  emailInput: {
    minHeight: 52,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
  },
  emailButton: {
    minHeight: 52,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 16,
  },
  emailButtonText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
  },
  footnote: {
    textAlign: "center",
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    lineHeight: 18,
  },
  sentMessage: {
    textAlign: "center",
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
  },
  disabledButton: {
    opacity: 0.65,
  },
});