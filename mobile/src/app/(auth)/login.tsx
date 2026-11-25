import { useEffect, useState } from "react";
import { Link, useRouter } from "expo-router";
import {
  Check,
  Eye,
  EyeOff,
  HelpCircle,
  Lock,
  Phone,
  ShieldCheck,
  X,
} from "lucide-react-native";
import {
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AcsAlert, AcsButton, AcsCard, AcsInput, AcsText } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { getSavedPhone, setSavedPhone } from "@/lib/api";
import { banglaDigitsToAscii } from "@/lib/format";
import { colors, fonts, radius, spacing, typography } from "@/theme/tokens";

export default function LoginScreen() {
  const router = useRouter();
  const { login, token, member } = useAuth();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberPhone, setRememberPhone] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    if (token && member) {
      router.replace("/(tabs)/overview");
    }
  }, [member, router, token]);

  useEffect(() => {
    void getSavedPhone().then((saved) => {
      if (saved) {
        setPhone(saved);
        setRememberPhone(true);
      }
    });
  }, []);

  async function handleLogin() {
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

    setLoading(true);
    try {
      await login(cleanPhone, password);
      await setSavedPhone(rememberPhone ? cleanPhone : null);
      router.replace("/(tabs)/overview");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "সার্ভারের সাথে সংযোগ করা যাচ্ছে না। একটু পর আবার চেষ্টা করুন।",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.headerBanner}>
            <Image
              source={require("@/assets/brand/acs_emblem.png")}
              style={styles.logo}
              resizeMode="contain"
            />
            <Text style={styles.orgTitle}>আল - ইফাদা কো-অপারেটিভ সেভিংস</Text>
            <Text style={styles.motto}>সঞ্চয় • সহযোগিতা • সমৃদ্ধি</Text>
          </View>

          <AcsCard style={styles.card}>
            <Text style={styles.formTitle}>সদস্য পোর্টালে লগইন</Text>
            <Text style={styles.formSubtitle}>
              আপনার নিবন্ধিত মোবাইল নম্বর ও পাসওয়ার্ড দিয়ে প্রবেশ করুন
            </Text>

            {error ? <AcsAlert message={error} tone="danger" /> : null}

            <AcsInput
              label="মোবাইল নম্বর"
              value={phone}
              onChangeText={setPhone}
              placeholder="01811111111"
              keyboardType="phone-pad"
              autoComplete="tel"
              rightElement={<Phone size={18} color={colors.muted} />}
            />

            <AcsInput
              label="পাসওয়ার্ড"
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              secureTextEntry={!showPassword}
              autoCapitalize="none"
              rightElement={
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
                  onPress={() => setShowPassword((prev) => !prev)}
                  style={styles.iconTouch}
                >
                  {showPassword ? (
                    <EyeOff size={18} color={colors.muted} />
                  ) : (
                    <Eye size={18} color={colors.muted} />
                  )}
                </Pressable>
              }
            />

            <View style={styles.rowBetween}>
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: rememberPhone }}
                onPress={() => setRememberPhone((prev) => !prev)}
                style={styles.rememberRow}
              >
                <View style={[styles.checkbox, rememberPhone && styles.checkboxChecked]}>
                  {rememberPhone ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}
                </View>
                <Text style={styles.rememberText}>নম্বর মনে রাখুন</Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => setHelpOpen(true)}
                style={styles.helpBtn}
              >
                <HelpCircle size={17} color={colors.emerald800} />
                <Text style={styles.helpBtnText}>লগইন সহায়তা</Text>
              </Pressable>
            </View>

            <AcsButton
              title="লগইন করুন"
              onPress={() => void handleLogin()}
              loading={loading}
              icon={<Lock size={17} color="#FFFFFF" />}
            />

            <View style={styles.divider} />

            <Text style={styles.applyPrompt}>এখনও সদস্য হননি?</Text>
            <Link href="/(auth)/apply" asChild>
              <AcsButton title="নতুন সদস্যপদের আবেদন করুন" onPress={() => {}} variant="outline" />
            </Link>
          </AcsCard>

          <View style={styles.trustNote}>
            <ShieldCheck size={16} color={colors.emerald800} />
            <Text style={styles.trustText}>
              ১০০% শরীয়াহসম্মত • সুদমুক্ত কো-অপারেটিভ সেভিংস
            </Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      <Modal visible={helpOpen} transparent animationType="fade" onRequestClose={() => setHelpOpen(false)}>
        <View style={styles.modalBackdrop}>
          <AcsCard style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>লগইন সহায়তা</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="বন্ধ করুন"
                onPress={() => setHelpOpen(false)}
                style={styles.closeBtn}
              >
                <X size={20} color={colors.body} />
              </Pressable>
            </View>
            <AcsText style={styles.modalBody}>
              ১. সদস্যপদের আবেদনের সময় ব্যবহৃত ১১ ডিজিটের মোবাইল নম্বর ও পাসওয়ার্ড ব্যবহার করুন।{"\n\n"}
              ২. পাসওয়ার্ড ভুলে গেলে বা অ্যাকাউন্ট সংক্রান্ত সহায়তার জন্য আল-ইফাদা সমবায় কার্যালয়ের সাথে যোগাযোগ করুন।
            </AcsText>
            <AcsButton title="বুঝেছি" onPress={() => setHelpOpen(false)} />
          </AcsCard>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  flex: { flex: 1 },
  scroll: { padding: spacing.lg, paddingBottom: 36 },
  headerBanner: {
    backgroundColor: colors.emerald950,
    borderRadius: radius.lg,
    padding: spacing.xl,
    alignItems: "center",
    marginBottom: spacing.lg,
    borderWidth: 1,
    borderColor: colors.emerald900,
  },
  logo: {
    width: 84,
    height: 84,
    marginBottom: 12,
  },
  orgTitle: {
    fontFamily: fonts.heading,
    ...typography.xxl,
    color: "#FFFFFF",
    textAlign: "center",
  },
  motto: {
    fontFamily: fonts.body,
    ...typography.sm,
    color: colors.gold400,
    marginTop: 4,
  },
  card: { marginBottom: spacing.lg },
  formTitle: {
    fontFamily: fonts.heading,
    ...typography.xl,
    color: colors.emerald950,
    marginBottom: 4,
  },
  formSubtitle: {
    fontFamily: fonts.body,
    ...typography.base,
    color: colors.muted,
    marginBottom: spacing.lg,
  },
  iconTouch: {
    minWidth: 38,
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  rowBetween: {
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.lg,
    columnGap: 12,
    rowGap: 4,
  },
  rememberRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
    gap: 8,
    flexShrink: 1,
    paddingRight: 4,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: colors.emerald800,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.card,
  },
  checkboxChecked: {
    backgroundColor: colors.emerald800,
  },
  rememberText: {
    fontFamily: fonts.body,
    ...typography.base,
    color: colors.body,
    paddingRight: 2,
  },
  helpBtn: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 6,
    flexShrink: 0,
  },
  helpBtnText: {
    fontFamily: fonts.body,
    ...typography.base,
    color: colors.emerald800,
    fontWeight: "600",
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.lg,
  },
  applyPrompt: {
    fontFamily: fonts.body,
    ...typography.base,
    color: colors.muted,
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  trustNote: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  trustText: {
    fontFamily: fonts.body,
    ...typography.sm,
    color: colors.emerald800,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(9, 30, 19, 0.55)",
    justifyContent: "center",
    padding: spacing.lg,
  },
  modalCard: {
    padding: spacing.xl,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  modalTitle: {
    fontFamily: fonts.heading,
    ...typography.xl,
    color: colors.emerald950,
  },
  closeBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  modalBody: {
    fontFamily: fonts.body,
    ...typography.base,
    color: colors.body,
    marginBottom: spacing.lg,
  },
});
