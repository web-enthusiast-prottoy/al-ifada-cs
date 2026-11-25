import { useEffect, useState } from "react";
import { Platform } from "react-native";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as Updates from "expo-updates";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "@/context/AuthContext";
import { colors } from "@/theme/tokens";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [updateCheckDone, setUpdateCheckDone] = useState(
    __DEV__ || Platform.OS === "web" || !Updates.isEnabled
  );

  const [fontsLoaded, fontError] = useFonts({
    Kalpurush: require("@/assets/fonts/kalpurush.ttf"),
    ShohidShafkatSamir: require("@/assets/fonts/shohid-shafkat-samir.ttf"),
    ShohidShafkatSamirItalic: require("@/assets/fonts/shohid-shafkat-samir-italic.ttf"),
    InterRegular: require("@/assets/fonts/Inter-Regular.ttf"),
    InterMedium: require("@/assets/fonts/Inter-Medium.ttf"),
    InterSemiBold: require("@/assets/fonts/Inter-SemiBold.ttf"),
    InterBold: require("@/assets/fonts/Inter-Bold.ttf"),
  });

  useEffect(() => {
    if (__DEV__ || Platform.OS === "web" || !Updates.isEnabled) {
      return;
    }

    let cancelled = false;

    const checkAndApplyUpdate = async () => {
      try {
        const timeout = new Promise<null>((resolve) =>
          setTimeout(() => resolve(null), 4000)
        );
        const result = await Promise.race([
          Updates.checkForUpdateAsync(),
          timeout,
        ]);

        if (result && result.isAvailable) {
          await Updates.fetchUpdateAsync();
          await Updates.reloadAsync();
          return;
        }
      } catch {
        // Proceed with cached bundle if offline or update server unreachable
      } finally {
        if (!cancelled) {
          setUpdateCheckDone(true);
        }
      }
    };

    void checkAndApplyUpdate();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if ((fontsLoaded || fontError) && updateCheckDone) {
      void SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError, updateCheckDone]);

  if ((!fontsLoaded && !fontError) || !updateCheckDone) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.paper },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen
            name="profile"
            options={{
              presentation: "modal",
            }}
          />
        </Stack>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
