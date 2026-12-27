import { useEffect } from "react";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as Updates from "expo-updates";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "../auth-context";
import { theme } from "../theme";

export default function RootLayout() {
  useEffect(() => {
    if (__DEV__ || !Updates.isEnabled) return;
    let active = true;
    (async () => {
      try {
        const res = await Updates.checkForUpdateAsync();
        if (active && res.isAvailable) {
          await Updates.fetchUpdateAsync();
          if (active) await Updates.reloadAsync();
        }
      } catch {
        // Ignore offline / transient OTA errors
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" backgroundColor={theme.colors.bg} />
        <Stack
          screenOptions={{
            headerStyle: { backgroundColor: theme.colors.card },
            headerTintColor: theme.colors.text,
            headerTitleStyle: { fontWeight: "700" },
            headerShadowVisible: false,
            contentStyle: { backgroundColor: theme.colors.bg },
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen
            name="post/[id]"
            options={{ title: "Trip Story", headerBackTitle: "Back" }}
          />
          <Stack.Screen
            name="package/[slug]"
            options={{ title: "Package Details", headerBackTitle: "Back" }}
          />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
