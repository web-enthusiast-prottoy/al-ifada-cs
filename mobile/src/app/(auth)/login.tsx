import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useFocusEffect, useRouter } from "expo-router";
import { openURL } from "expo-linking";
import { Check, Lock, Smartphone, X } from "lucide-react-native";
import {
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, { useReducedMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AuthButton,
  AuthInput,
  AuthMark,
  AuthPasswordInput,
  AuthSkyline,
  authColors,
  authEnter,
  authStyles,
} from "@/components/auth-ui";
import { AppText } from "@/components/app-text";
import { StartupScreen } from "@/components/startup-screen";
import { AcsAlert } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { API_BASE_URL, getSavedPhone, setSavedPhone } from "@/lib/api";
import { banglaDigitsToAscii } from "@/lib/format";
import { colors, fonts } from "@/theme/tokens";

export default function LoginScreen() {
  const router = useRouter();
  const { bootstrapping, startupError, retryStartup, login, token, member } = useAuth();
  const { height } = useWindowDimensions();
  const reducedMotion = useReducedMotion();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [rememberPhone, setRememberPhone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);
  const phoneEdited = useRef(false);
  const rememberEdited = useRef(false);
  const submitting = useRef(false);

  useFocusEffect(useCallback(() => {
    if (!loading && token && member) {
      router.replace("/(tabs)/overview");
    }
  }, [loading, member, router, token]));

  useEffect(() => {
    let active = true;
    void getSavedPhone().then((saved) => {
      if (!active || !saved) return;
      if (!phoneEdited.current) setPhone(saved);
      if (!rememberEdited.current) setRememberPhone(true);
    }).catch(() => undefined);
    return () => { active = false; };
  }, []);

  async function handleLogin() {
    if (submitting.current) return;
    setError(null);
    const cleanPhone = banglaDigitsToAscii(phone.trim());
    if (!cleanPhone) {
      setError("আপনার মোবাইল নম্বর দিন।");
      return;
    }
    if (!password) {
      setError("আপনার পাসওয়ার্ড দিন।");
      return;
    }

    submitting.current = true;
    setLoading(true);
    Keyboard.dismiss();
    try {
      await login(cleanPhone, password);
      await setSavedPhone(rememberPhone ? cleanPhone : null).catch(() => undefined);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "সার্ভারের সাথে সংযোগ করা যাচ্ছে না। একটু পর আবার চেষ্টা করুন।",
      );
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  if (bootstrapping) return <StartupScreen />;
  if (startupError && !member) return <StartupScreen retry={retryStartup} />;

  return (
    <SafeAreaView style={authStyles.mask}>
      <AuthSkyline subtle />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.keyboardArea}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[
            authStyles.content,
            styles.scroll,
            height < 740 && styles.shortScreen,
          ]}
        >
          <Animated.View entering={authEnter}>
            <View style={styles.brand}>
              <AuthMark large />
              <View style={styles.brandCopy}>
                <AppText style={styles.brandName}>আল-ইফাদা</AppText>
                <AppText style={authStyles.muted}>কো-অপারেটিভ সেভিংস</AppText>
              </View>
            </View>

            <View style={styles.intro}>
              <AppText accessibilityRole="header" style={[authStyles.heading, styles.title]}>
                সদস্য লগইন
              </AppText>
              <AppText style={authStyles.muted}>নিবন্ধিত মোবাইল নম্বর ও পাসওয়ার্ড দিন।</AppText>
            </View>

            <View style={styles.form}>
              {error ? (
                <View accessibilityRole="alert" accessibilityLiveRegion="polite">
                  <AcsAlert message={error} />
                </View>
              ) : null}
              <AuthInput
                label="মোবাইল নম্বর"
                value={phone}
                onChangeText={(value) => {
                  phoneEdited.current = true;
                  setPhone(value);
                }}
                placeholder="১১ সংখ্যার নম্বর লিখুন"
                keyboardType="phone-pad"
                autoComplete="tel"
                leading={<Smartphone size={18} color={authColors.icon} />}
              />
              <AuthPasswordInput
                label="পাসওয়ার্ড"
                value={password}
                onChangeText={setPassword}
                placeholder="পাসওয়ার্ড লিখুন"
                autoComplete="current-password"
                returnKeyType="go"
                onSubmitEditing={() => void handleLogin()}
                leading={<Lock size={18} color={authColors.icon} />}
              />
            </View>

            <View style={styles.options}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: rememberPhone }}
                onPress={() => {
                  rememberEdited.current = true;
                  setRememberPhone((current) => !current);
                }}
                style={({ pressed }) => [styles.option, pressed && authStyles.pressed]}
              >
                <View style={[styles.checkbox, rememberPhone && styles.checked]}>
                  <Check size={13} color={colors.card} style={!rememberPhone && styles.hiddenCheck} />
                </View>
                <AppText style={[authStyles.muted, styles.optionText]}>
                  নম্বর মনে রাখুন
                </AppText>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  Keyboard.dismiss();
                  setHelpOpen(true);
                }}
                style={({ pressed }) => [styles.linkTouch, pressed && authStyles.pressed]}
              >
                <AppText style={authStyles.link}>লগইন সহায়তা</AppText>
              </Pressable>
            </View>

            <AuthButton title="লগইন করুন" loading={loading} onPress={() => void handleLogin()} />

            <View style={styles.apply}>
              <AppText style={authStyles.muted}>এখনও সদস্য হননি?</AppText>
              <Link href="/(auth)/apply" asChild>
                <Pressable
                  accessibilityRole="link"
                  style={({ pressed }) => [styles.linkTouch, pressed && authStyles.pressed]}
                >
                  <AppText style={authStyles.link}>সদস্যপদের আবেদন</AppText>
                </Pressable>
              </Link>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal
        transparent
        visible={helpOpen}
        animationType={reducedMotion ? "none" : "fade"}
        onRequestClose={() => setHelpOpen(false)}
      >
        <SafeAreaView style={styles.backdrop}>
          <View accessibilityViewIsModal style={styles.helpCard}>
            <View style={styles.helpHeader}>
              <AppText accessibilityRole="header" style={[authStyles.heading, styles.helpTitle]}>
                লগইন সহায়তা
              </AppText>
              <Pressable
                accessibilityLabel="বন্ধ করুন"
                accessibilityRole="button"
                onPress={() => setHelpOpen(false)}
                style={({ pressed }) => [styles.close, pressed && authStyles.pressed]}
              >
                <X size={20} color={authColors.ink} />
              </Pressable>
            </View>
            <AppText style={authStyles.body}>
              সদস্যপদের আবেদনের সময় ব্যবহৃত ১১ সংখ্যার মোবাইল নম্বর ও পাসওয়ার্ড ব্যবহার করুন।
            </AppText>
            <AppText style={authStyles.body}>
              পাসওয়ার্ড ভুলে গেলে আল-ইফাদা সমবায় কার্যালয়ের দেওয়া একবার ব্যবহারযোগ্য কোডটি ব্যবহার করুন।
            </AppText>
            <AuthButton title="অফিসের কোড দিন" onPress={() => {
              setHelpOpen(false);
              void openURL(API_BASE_URL + "/login/reset").catch(() => setError("পাসওয়ার্ড পরিবর্তনের পাতা খোলা যায়নি।"));
            }}
              icon={<Check size={19} color={colors.card} />} />
          </View>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  keyboardArea: { flex: 1 },
  scroll: { paddingTop: 48, paddingBottom: 88 },
  shortScreen: { paddingTop: 26, paddingBottom: 64 },
  brand: { flexDirection: "row", alignItems: "center", gap: 11 },
  brandCopy: { flex: 1, minWidth: 0 },
  brandName: { color: authColors.ink, fontFamily: fonts.heading, fontSize: 20, lineHeight: 29 },
  intro: { marginTop: 36, marginBottom: 24, gap: 4 },
  title: { fontSize: 44, lineHeight: 63 },
  form: { gap: 16 },
  options: {
    minHeight: 50, flexDirection: "row", flexWrap: "wrap", columnGap: 12,
    alignItems: "center", justifyContent: "space-between", marginTop: 4, marginBottom: 4,
  },
  option: {
    minHeight: 44, flexGrow: 1, flexShrink: 1, flexBasis: 170,
    flexDirection: "row", alignItems: "center", gap: 8,
  },
  optionText: { flex: 1, minWidth: 0, paddingRight: 4, lineHeight: 25 },
  linkTouch: { minHeight: 44, paddingHorizontal: 4, justifyContent: "center" },
  checkbox: {
    width: 18, height: 18, flexShrink: 0, borderRadius: 4, borderWidth: 1, borderColor: authColors.icon,
    backgroundColor: colors.card, alignItems: "center", justifyContent: "center",
  },
  hiddenCheck: { opacity: 0 },
  checked: { backgroundColor: authColors.primary, borderColor: authColors.primary },
  apply: {
    marginTop: 24, paddingTop: 6, borderTopWidth: 1, borderTopColor: authColors.border,
    alignItems: "center", justifyContent: "center", flexDirection: "row", flexWrap: "wrap", columnGap: 8,
  },
  backdrop: {
    flex: 1, justifyContent: "center", alignItems: "center", padding: 24,
    backgroundColor: "rgba(17, 41, 30, 0.35)",
  },
  helpCard: {
    width: "100%", maxWidth: 420, borderRadius: 16, borderWidth: 1,
    borderColor: authColors.border, backgroundColor: colors.paper, padding: 20, gap: 10,
  },
  helpHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  helpTitle: { fontSize: 25, lineHeight: 36, flex: 1, minWidth: 0 },
  close: { width: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
});
