import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setBaseUrl, setAuthTokenGetter } from "@workspace/api-client-react";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect } from "react";
import { ActivityIndicator, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { PatientProfileSetupScreen } from "@/components/PatientProfileSetupScreen";
import { ProfessionalAccessScreen } from "@/components/ProfessionalAccessScreen";
import { HealthProvider } from "@/context/HealthContext";
import {
  AuthProvider,
  getSupabaseAccessToken,
  useAuth,
} from "@/lib/auth";
import { useColors } from "@/hooks/useColors";
import LoginScreen from "@/app/login";

if (process.env.EXPO_PUBLIC_DOMAIN) {
  setBaseUrl(`https://${process.env.EXPO_PUBLIC_DOMAIN}`);
}
setAuthTokenGetter(getSupabaseAccessToken);

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

/**
 * Auth gate rendered INLINE — no expo-router navigation redirect.
 * This prevents the "redirect to /login" race condition where expo-router
 * fires a navigation before the auth state resolves.
 */
function AuthGatedApp() {
  const {
    isAuthenticated,
    isLoading,
    user,
    professionalStatus,
    professionalStatusError,
    refreshProfessionalStatus,
  } = useAuth();
  const colors = useColors();

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.background,
        }}
      >
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!isAuthenticated) {
    return <LoginScreen />;
  }

  if (user?.accountType === "professional") {
    if (professionalStatus !== "approved") {
      return (
        <ProfessionalAccessScreen
          status={professionalStatus}
          error={professionalStatusError}
          onRefresh={refreshProfessionalStatus}
        />
      );
    }

    return (
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(professional)" />
      </Stack>
    );
  }

  if (user && (!user.age || !user.gender)) {
    return <PatientProfileSetupScreen />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });

  useEffect(() => {
    if (fontsLoaded || fontError) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <GestureHandlerRootView>
            <KeyboardProvider>
              <AuthProvider>
                <HealthProvider>
                  <AuthGatedApp />
                </HealthProvider>
              </AuthProvider>
            </KeyboardProvider>
          </GestureHandlerRootView>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
