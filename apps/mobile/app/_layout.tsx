import { useEffect } from "react";
import { Linking } from "react-native";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import * as Updates from "expo-updates";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { auth } from "../api";
import { AuthProvider } from "../auth-context";
import { theme } from "../theme";

async function handleAuthUrl(url: string | null) {
  if (!url || !url.includes("auth/callback")) return;
  try {
    const parsed = new URL(url);
    const code = parsed.searchParams.get("code");
    if (code) {
      await auth.exchangeCodeForSession(code);
      return;
    }
    const tokenHash = parsed.searchParams.get("token_hash");
    const type = parsed.searchParams.get("type");
    if (tokenHash && type) {
      await auth.verifyOtp({
        token_hash: tokenHash,
        type: type as "email" | "magiclink" | "signup",
      });
      return;
    }
    const hash = url.split("#")[1];
    if (hash) {
      const hashParams = new URLSearchParams(hash);
      const access_token = hashParams.get("access_token");
      const refresh_token = hashParams.get("refresh_token");
      if (access_token && refresh_token) {
        await auth.setSession({ access_token, refresh_token });
      }
    }
  } catch {
    // Ignore malformed or expired deep links
  }
}

export default function RootLayout() {
  useEffect(() => {
    void Linking.getInitialURL().then(handleAuthUrl);
    const sub = Linking.addEventListener("url", ({ url }) => {
      void handleAuthUrl(url);
    });
    return () => sub.remove();
  }, []);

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
