import { useEffect, useState } from "react";
import { useRouter } from "expo-router";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Coins,
  Eye,
  EyeOff,
  Minus,
  Plus,
  ShieldCheck,
  TrendingUp,
} from "lucide-react-native";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInLeft,
  FadeInRight,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import { AcsAlert, AcsButton, AcsCard, AcsInput, AcsText } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { banglaDigitsToAscii, formatBDT, toBengaliNumerals } from "@/lib/format";
import type { FundType } from "@/lib/types";
import { colors, fonts, radius, spacing, typography } from "@/theme/tokens";

const steps = ["ব্যক্তিগত তথ্য", "তহবিল ও শেয়ার", "অঙ্গীকার ও পর্যালোচনা"] as const;

export default function ApplyScreen() {
  const router = useRouter();
  const { register } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [direction, setDirection] = useState<"forward" | "backward">("forward");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = withTiming((step - 1) / 2, {
      duration: 260,
      easing: Easing.inOut(Easing.cubic),
    });
  }, [progress, step]);

  const progressBarStyle = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));

  function goToStep(next: 1 | 2 | 3) {
    setDirection(next > step ? "forward" : "backward");
    setStep(next);
  }

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [proxyName, setProxyName] = useState("");
  const [proxyPhone, setProxyPhone] = useState("");
  const [fundType, setFundType] = useState<FundType>("INVESTMENT");
  const [activeShares, setActiveShares] = useState(1);
  const [agreeTerms, setAgreeTerms] = useState(false);

  const monthlyAmount = activeShares * 1000;
  const passbookFee = activeShares * 100;
  const totalFirstMonth = monthlyAmount + passbookFee;
  const annualSavings = activeShares * 12000;

  function nextStep1() {
    setError(null);
    const cleanPhone = banglaDigitsToAscii(phone.trim());
    if (!fullName.trim()) {
      setError("আপনার পূর্ণ নাম প্রদান করুন।");
      return;
    }
    if (!cleanPhone || cleanPhone.length < 11) {
      setError("সঠিক ১১ ডিজিটের মোবাইল নম্বর প্রদান করুন (যেমন: 01811111111)।");
      return;
    }
    if (!password || password.length < 6) {
      setError("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।");
      return;
    }
    if (gender === "female" && !proxyName.trim()) {
      setError("মহিলা সদস্যদের ক্ষেত্রে দায়িত্বশীল পুরুষ অভিভাবক/প্রতিনিধির নাম প্রদান আবশ্যক।");
      return;
    }
    goToStep(2);
  }

  async function handleSubmit() {
    setError(null);
    if (!agreeTerms) {
      setError("সমবায়ের নীতিমালার সাথে একমত পোষণ করে সম্মতি বক্সে টিক দিন।");
      return;
    }

    setLoading(true);
    try {
      await register({
        fullName: fullName.trim(),
        phone: banglaDigitsToAscii(phone.trim()),
        email: email.trim() || null,
        password,
        gender,
        proxyName:
          gender === "female"
            ? `${proxyName.trim()} (${banglaDigitsToAscii(proxyPhone.trim()) || "অভিভাবক"})`
            : null,
        fundType,
        activeShares,
      });
      router.replace("/(tabs)/overview");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "আবেদন জমা দিতে সমস্যা হয়েছে। পুনরায় চেষ্টা করুন।",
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
          <Pressable
            accessibilityRole="button"
            onPress={() => (step > 1 ? goToStep(step === 3 ? 2 : 1) : router.back())}
            style={styles.backRow}
          >
            <ArrowLeft size={18} color={colors.emerald800} />
            <Text style={styles.backText}>
              {step > 1 ? "পূর্ববর্তী ধাপ" : "লগইন পাতায় ফিরুন"}
            </Text>
          </Pressable>

          <Text style={styles.pageTitle}>নতুন সদস্যপদের আবেদন</Text>
          <Text style={styles.pageSub}>সদস্য নম্বর ও ডিজিটাল পাসবই পেতে ৩টি সহজ ধাপ সম্পন্ন করুন</Text>

          <View style={styles.stepperContainer}>
            <View style={styles.stepTrack}>
              <Animated.View style={[styles.stepTrackFill, progressBarStyle]} />
            </View>
            <View style={styles.stepRow}>
              {steps.map((label, idx) => {
                const num = (idx + 1) as 1 | 2 | 3;
                const active = step === num;
                const done = step > num;
                return (
                  <View key={label} style={styles.stepItem}>
                    <View
                      style={[
                        styles.stepCircle,
                        done && styles.stepCircleDone,
                        active && styles.stepCircleActive,
                      ]}
                    >
                      {done ? (
                        <Animated.View entering={FadeIn.duration(180).easing(Easing.inOut(Easing.cubic))}>
                          <Check size={15} color="#FFFFFF" strokeWidth={2.5} />
                        </Animated.View>
                      ) : (
                        <Text style={[styles.stepNum, active && styles.stepNumActive]}>
                          {toBengaliNumerals(num)}
                        </Text>
                      )}
                    </View>
                    <Text style={[styles.stepLabel, (active || done) && styles.stepLabelActive]}>
                      {label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>

          <Animated.View layout={LinearTransition.duration(220).easing(Easing.inOut(Easing.cubic))}>
          <AcsCard>
            {error ? (
              <Animated.View
                entering={FadeInDown.duration(200).easing(Easing.inOut(Easing.cubic))}
                exiting={FadeOut.duration(150).easing(Easing.inOut(Easing.cubic))}
              >
                <AcsAlert message={error} tone="danger" />
              </Animated.View>
            ) : null}

            {step === 1 ? (
              <Animated.View
                key="step-1"
                entering={
                  direction === "backward"
                    ? FadeInLeft.duration(240).easing(Easing.inOut(Easing.cubic))
                    : FadeIn.duration(200).easing(Easing.inOut(Easing.cubic))
                }
              >
                <AcsInput
                  label="পূর্ণ নাম (NID অনুযায়ী) *"
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="যেমন: মোঃ আব্দুল্লাহ আল মামুন"
                />
                <AcsInput
                  label="মোবাইল নম্বর (১১ ডিজিট) *"
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="01811111111"
                  keyboardType="phone-pad"
                />
                <AcsInput
                  label="ইমেইল (ঐচ্ছিক)"
                  value={email}
                  onChangeText={setEmail}
                  placeholder="name@example.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <AcsInput
                  label="পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর) *"
                  value={password}
                  onChangeText={setPassword}
                  placeholder="••••••••"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  rightElement={
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setShowPassword((prev) => !prev)}
                      style={styles.iconBtn}
                    >
                      {showPassword ? (
                        <EyeOff size={18} color={colors.muted} />
                      ) : (
                        <Eye size={18} color={colors.muted} />
                      )}
                    </Pressable>
                  }
                />

                <Text style={styles.fieldLabel}>লিঙ্গ</Text>
                <View style={styles.segmentRow}>
                  {(["male", "female"] as const).map((g) => (
                    <Pressable
                      key={g}
                      accessibilityRole="button"
                      onPress={() => setGender(g)}
                      style={[styles.segmentBtn, gender === g && styles.segmentBtnActive]}
                    >
                      <Text style={[styles.segmentText, gender === g && styles.segmentTextActive]}>
                        {g === "male" ? "পুরুষ" : "মহিলা"}
                      </Text>
                    </Pressable>
                  ))}
                </View>

                {gender === "female" ? (
                  <Animated.View
                    entering={FadeInDown.duration(220).easing(Easing.inOut(Easing.cubic))}
                    exiting={FadeOut.duration(150).easing(Easing.inOut(Easing.cubic))}
                    style={styles.proxyBox}
                  >
                    <AcsInput
                      label="পুরুষ অভিভাবক / প্রতিনিধির নাম *"
                      value={proxyName}
                      onChangeText={setProxyName}
                      placeholder="অভিভাবকের পূর্ণ নাম"
                    />
                    <AcsInput
                      label="অভিভাবকের মোবাইল নম্বর (ঐচ্ছিক)"
                      value={proxyPhone}
                      onChangeText={setProxyPhone}
                      placeholder="017XXXXXXXX"
                      keyboardType="phone-pad"
                    />
                  </Animated.View>
                ) : null}

                <AcsButton
                  title="পরবর্তী ধাপ"
                  onPress={nextStep1}
                  iconPosition="right"
                  icon={<ArrowRight size={18} color="#FFFFFF" />}
                />
              </Animated.View>
            ) : null}

            {step === 2 ? (
              <Animated.View
                key="step-2"
                entering={
                  direction === "forward"
                    ? FadeInRight.duration(240).easing(Easing.inOut(Easing.cubic))
                    : FadeInLeft.duration(240).easing(Easing.inOut(Easing.cubic))
                }
              >
                <Text style={styles.fieldLabel}>তহবিলের ধরন নির্বাচন করুন</Text>
                {(
                  [
                    {
                      id: "INVESTMENT" as const,
                      title: "ইনভেস্টমেন্ট ফান্ড",
                      desc: "ব্যবসায়িক অংশীদারিত্ব • ৬০% হালাল লভ্যাংশ বণ্টন",
                      Icon: TrendingUp,
                    },
                    {
                      id: "SAVINGS" as const,
                      title: "সেভিংস ফান্ড",
                      desc: "মূলধন সংরক্ষণ (০% মুনাফা) • ১২ মাস পর সুদমুক্ত কর্জে হাসানা সুবিধা",
                      Icon: Coins,
                    },
                  ] as const
                ).map(({ id, title, desc, Icon }) => {
                  const selected = fundType === id;
                  return (
                    <Pressable
                      key={id}
                      accessibilityRole="button"
                      onPress={() => setFundType(id)}
                      style={[styles.fundOption, selected && styles.fundOptionActive]}
                    >
                      <View style={styles.fundIconWrap}>
                        <Icon size={20} color={selected ? colors.emerald800 : colors.muted} />
                      </View>
                      <View style={styles.flex}>
                        <Text style={styles.fundTitle}>{title}</Text>
                        <Text style={styles.fundDesc}>{desc}</Text>
                      </View>
                    </Pressable>
                  );
                })}

                <Text style={[styles.fieldLabel, { marginTop: spacing.md }]}>
                  মাসিক শেয়ার সংখ্যা (১ শেয়ার = {formatBDT(1000)}/মাস)
                </Text>
                <View style={styles.stepperRow}>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="শেয়ার কমান"
                    onPress={() => setActiveShares((s) => Math.max(1, s - 1))}
                    style={styles.stepperBtn}
                  >
                    <Minus size={18} color={colors.emerald800} />
                  </Pressable>
                  <Animated.Text
                    key={activeShares}
                    entering={FadeIn.duration(150)}
                    style={styles.stepperValue}
                  >
                    {toBengaliNumerals(activeShares)} টি শেয়ার
                  </Animated.Text>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="শেয়ার বাড়ান"
                    onPress={() => setActiveShares((s) => s + 1)}
                    style={styles.stepperBtn}
                  >
                    <Plus size={18} color={colors.emerald800} />
                  </Pressable>
                </View>

                <View style={styles.summaryBox}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>মাসিক কিস্তি</Text>
                    <Text style={styles.summaryVal}>{formatBDT(monthlyAmount)}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>এককালীন পাসবই ফি</Text>
                    <Text style={styles.summaryVal}>{formatBDT(passbookFee)}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>প্রথম মাসের মোট জমা</Text>
                    <Text style={styles.summaryValBold}>{formatBDT(totalFirstMonth)}</Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>বার্ষিক সম্ভাব্য সঞ্চয়</Text>
                    <Text style={styles.summaryVal}>{formatBDT(annualSavings)}</Text>
                  </View>
                </View>

                <AcsButton
                  title="পর্যালোচনা করুন"
                  onPress={() => {
                    setError(null);
                    goToStep(3);
                  }}
                  iconPosition="right"
                  icon={<ArrowRight size={18} color="#FFFFFF" />}
                />
              </Animated.View>
            ) : null}

            {step === 3 ? (
              <Animated.View
                key="step-3"
                entering={FadeInRight.duration(240).easing(Easing.inOut(Easing.cubic))}
              >
                <Text style={styles.reviewHeading}>আবেদনের তথ্য যাচাই করুন</Text>
                <View style={styles.summaryBox}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>পূর্ণ নাম</Text>
                    <AcsText style={styles.summaryVal} englishWeight="semibold">
                      {fullName}
                    </AcsText>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>মোবাইল নম্বর</Text>
                    <AcsText style={styles.summaryVal} englishWeight="semibold">
                      {banglaDigitsToAscii(phone.trim())}
                    </AcsText>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>তহবিলের ধরন</Text>
                    <Text style={styles.summaryVal}>
                      {fundType === "SAVINGS" ? "সেভিংস ফান্ড" : "ইনভেস্টমেন্ট ফান্ড"}
                    </Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>শেয়ার ও মাসিক কিস্তি</Text>
                    <Text style={styles.summaryValBold}>
                      {toBengaliNumerals(activeShares)} টি ({formatBDT(monthlyAmount)})
                    </Text>
                  </View>
                </View>

                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: agreeTerms }}
                  onPress={() => setAgreeTerms((prev) => !prev)}
                  style={styles.agreeRow}
                >
                  <View style={[styles.checkbox, agreeTerms && styles.checkboxChecked]}>
                    {agreeTerms ? <Check size={14} color="#FFFFFF" strokeWidth={3} /> : null}
                  </View>
                  <Text style={styles.agreeText}>
                    আমি আল-ইফাদা কো-অপারেটিভ সেভিংস-এর শরীয়াহভিত্তিক ও সুদমুক্ত সকল নীতিমালা মেনে চলতে সম্মত।
                  </Text>
                </Pressable>

                <AcsButton
                  title="আবেদন জমা দিন"
                  onPress={() => void handleSubmit()}
                  loading={loading}
                  icon={<ShieldCheck size={18} color="#FFFFFF" />}
                />
              </Animated.View>
            ) : null}
          </AcsCard>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.paper },
  flex: { flex: 1 },
  scroll: { padding: spacing.lg, paddingBottom: 40 },
  backRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    minHeight: 44,
    alignSelf: "flex-start",
    marginBottom: spacing.xs,
  },
  backText: {
    fontFamily: fonts.body,
    ...typography.base,
    color: colors.emerald800,
    fontWeight: "600",
  },
  pageTitle: {
    fontFamily: fonts.heading,
    ...typography.xxl,
    color: colors.emerald950,
  },
  pageSub: {
    fontFamily: fonts.body,
    ...typography.base,
    color: colors.muted,
    marginBottom: spacing.lg,
  },
  stepperContainer: {
    position: "relative",
    marginBottom: spacing.lg,
  },
  stepTrack: {
    position: "absolute",
    top: 16,
    left: "16.6%",
    right: "16.6%",
    height: 3,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: "hidden",
  },
  stepTrackFill: {
    height: "100%",
    backgroundColor: colors.emerald800,
  },
  stepRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 6,
  },
  stepItem: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 2,
  },
  stepCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  stepCircleActive: {
    borderColor: colors.emerald800,
    backgroundColor: colors.emerald50,
  },
  stepCircleDone: {
    borderColor: colors.emerald800,
    backgroundColor: colors.emerald800,
  },
  stepNum: {
    fontFamily: fonts.body,
    ...typography.sm,
    color: colors.muted,
    fontWeight: "700",
  },
  stepNumActive: {
    color: colors.emerald800,
  },
  stepLabel: {
    fontFamily: fonts.body,
    ...typography.xs,
    color: colors.muted,
    textAlign: "center",
    width: "100%",
  },
  stepLabelActive: {
    color: colors.emerald950,
    fontWeight: "600",
  },
  iconBtn: {
    minWidth: 38,
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  fieldLabel: {
    fontFamily: fonts.body,
    ...typography.base,
    fontWeight: "600",
    color: colors.heading,
    marginBottom: 8,
  },
  segmentRow: {
    flexDirection: "row",
    gap: 10,
    marginBottom: spacing.lg,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: "center",
    justifyContent: "center",
  },
  segmentBtnActive: {
    borderColor: colors.emerald800,
    backgroundColor: colors.emerald50,
  },
  segmentText: {
    fontFamily: fonts.body,
    ...typography.base,
    color: colors.body,
  },
  segmentTextActive: {
    color: colors.emerald800,
    fontWeight: "700",
  },
  proxyBox: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.emerald50,
    borderWidth: 1,
    borderColor: colors.emerald100,
    marginBottom: spacing.md,
  },
  fundOption: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.card,
    marginBottom: spacing.sm,
  },
  fundOptionActive: {
    borderColor: colors.emerald800,
    backgroundColor: colors.emerald50,
  },
  fundIconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: "center",
    justifyContent: "center",
  },
  fundTitle: {
    fontFamily: fonts.heading,
    ...typography.lg,
    color: colors.emerald950,
  },
  fundDesc: {
    fontFamily: fonts.body,
    ...typography.sm,
    color: colors.muted,
    marginTop: 2,
  },
  stepperRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 6,
    marginBottom: spacing.lg,
  },
  stepperBtn: {
    width: 46,
    height: 46,
    borderRadius: radius.md,
    backgroundColor: colors.emerald50,
    alignItems: "center",
    justifyContent: "center",
  },
  stepperValue: {
    fontFamily: fonts.heading,
    ...typography.lg,
    color: colors.emerald950,
  },
  summaryBox: {
    borderRadius: radius.md,
    backgroundColor: colors.paper,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.lg,
    gap: 10,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 8,
  },
  summaryLabel: {
    fontFamily: fonts.body,
    ...typography.base,
    color: colors.muted,
  },
  summaryVal: {
    fontFamily: fonts.body,
    ...typography.base,
    color: colors.body,
    fontWeight: "600",
  },
  summaryValBold: {
    fontFamily: fonts.body,
    ...typography.md,
    color: colors.emerald800,
    fontWeight: "700",
  },
  reviewHeading: {
    fontFamily: fonts.heading,
    ...typography.xl,
    color: colors.emerald950,
    marginBottom: spacing.md,
  },
  agreeRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    marginBottom: spacing.lg,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 5,
    borderWidth: 1.5,
    borderColor: colors.emerald800,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: colors.emerald800,
  },
  agreeText: {
    flex: 1,
    fontFamily: fonts.body,
    ...typography.base,
    color: colors.body,
  },
});
