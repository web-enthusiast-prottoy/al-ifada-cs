import { useEffect, useRef, useState } from "react";
import { AppState, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useFonts } from "expo-font";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as Updates from "expo-updates";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { AuthProvider } from "@/context/AuthContext";
import { colors, fonts, radius, spacing, typography } from "@/theme/tokens";

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const canUseUpdates = !__DEV__ && Platform.OS !== "web" && Updates.isEnabled;
  const [updateCheckDone, setUpdateCheckDone] = useState(!canUseUpdates);
  const [updateReady, setUpdateReady] = useState(false);
  const enteredAppRef = useRef(false);
  const checkingRef = useRef(false);
  const lastCheckedAtRef = useRef(0);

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
    if (!canUseUpdates) {
      return;
    }

    const runSync = async (isStartup: boolean) => {
      if (checkingRef.current) {
        return;
      }
      checkingRef.current = true;
      lastCheckedAtRef.current = Date.now();

      let splashTimer: ReturnType<typeof setTimeout> | null = null;
      if (isStartup) {
        splashTimer = setTimeout(() => {
          enteredAppRef.current = true;
          setUpdateCheckDone(true);
        }, 4000);
      }

      try {
        const result = await Updates.checkForUpdateAsync();
        if (result.isAvailable) {
          if (isStartup && !enteredAppRef.current && splashTimer) {
            clearTimeout(splashTimer);
            splashTimer = setTimeout(() => {
              enteredAppRef.current = true;
              setUpdateCheckDone(true);
            }, 15000);
          }

          const fetched = await Updates.fetchUpdateAsync();
          if (fetched.isNew) {
            if (!enteredAppRef.current) {
              await Updates.reloadAsync();
              return;
            }
            setUpdateReady(true);
          }
        }
      } catch {
        // Proceed with cached bundle if offline or update server unreachable
      } finally {
        if (splashTimer) {
          clearTimeout(splashTimer);
        }
        checkingRef.current = false;
        if (isStartup && !enteredAppRef.current) {
          enteredAppRef.current = true;
          setUpdateCheckDone(true);
        }
      }
    };

    const startupTimer = setTimeout(() => {
      void runSync(true);
    }, 0);

    const subscription = AppState.addEventListener("change", (nextState) => {
      if (nextState === "active" && Date.now() - lastCheckedAtRef.current > 60_000) {
        void runSync(false);
      }
    });

    return () => {
      clearTimeout(startupTimer);
      subscription.remove();
    };
  }, [canUseUpdates]);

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
        {updateReady ? (
          <View style={styles.updateBanner}>
            <Text style={styles.updateBannerText}>নতুন আপডেট ডাউনলোড হয়েছে</Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => void Updates.reloadAsync()}
              style={({ pressed }) => [styles.updateBannerBtn, pressed && { opacity: 0.85 }]}
            >
              <Text style={styles.updateBannerBtnText}>আপডেট করুন</Text>
            </Pressable>
          </View>
        ) : null}
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  updateBanner: {
    position: "absolute",
    left: spacing.lg,
    right: spacing.lg,
    bottom: spacing.xl,
    backgroundColor: colors.emerald950,
    borderWidth: 1,
    borderColor: colors.emerald800,
    borderRadius: radius.lg,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  updateBannerText: {
    flex: 1,
    fontFamily: fonts.body,
    ...typography.sm,
    color: "#FFFFFF",
  },
  updateBannerBtn: {
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.gold500,
    alignItems: "center",
    justifyContent: "center",
  },
  updateBannerBtnText: {
    fontFamily: fonts.body,
    ...typography.sm,
    fontWeight: "700",
    color: colors.emerald950,
  },
});
