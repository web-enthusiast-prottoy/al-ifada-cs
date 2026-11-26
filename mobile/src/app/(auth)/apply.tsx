import { useCallback, useRef, useState, type ComponentRef } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { ArrowLeft, Check, Minus, Plus } from "lucide-react-native";
import {
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, { Easing, FadeInLeft, FadeInRight, ReduceMotion } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AuthButton,
  AuthInput,
  AuthMark,
  AuthPasswordInput,
  authColors,
  authEnter,
  authExit,
  authStyles,
} from "@/components/auth-ui";
import { FundIcon, fundNames } from "@/components/fund-icon";
import { AcsAlert, AcsText } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { banglaDigitsToAscii, formatBDT, toBengaliNumerals } from "@/lib/format";
import type { FundType } from "@/lib/types";
import { colors } from "@/theme/tokens";

const steps = {
  1: { title: "ব্যক্তিগত তথ্য", description: "আবেদন ও লগইনের জন্য আপনার তথ্য দিন।" },
  2: { title: "তহবিল ও শেয়ার", description: "তহবিল বেছে নিয়ে মাসিক জমার পরিমাণ ঠিক করুন।" },
  3: { title: "আবেদন পর্যালোচনা", description: "জমা দেওয়ার আগে আপনার তথ্য মিলিয়ে নিন।" },
} as const;

type Step = keyof typeof steps;

const consentError = "আবেদন জমা দিতে নীতিমালায় সম্মতি দিন।";
const maxAddressLength = 500;

const funds = [
  {
    id: "INVESTMENT",
    description: "ব্যবসায়িক অংশীদারত্ব\nবিনিয়োগ সদস্যদের জন্য মুনাফার ৬০%",
  },
  {
    id: "SAVINGS",
    description: "মূলধন সংরক্ষণ, ০% মুনাফা\n১২ মাস পর শর্তসাপেক্ষে সুদমুক্ত কর্জ",
  },
] as const;

const forward = FadeInRight.duration(230)
  .easing(Easing.out(Easing.cubic))
  .withInitialValues({ transform: [{ translateX: 12 }] })
  .reduceMotion(ReduceMotion.System);
const backward = FadeInLeft.duration(230)
  .easing(Easing.out(Easing.cubic))
  .withInitialValues({ transform: [{ translateX: -12 }] })
  .reduceMotion(ReduceMotion.System);

export default function ApplyScreen() {
  const router = useRouter();
  const { register } = useAuth();
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const submitting = useRef(false);
  const [step, setStep] = useState<Step>(1);
  const [direction, setDirection] = useState<"initial" | "forward" | "backward">("initial");
  const [editingFromReview, setEditingFromReview] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [address, setAddress] = useState("");
  const [password, setPassword] = useState("");
  const [gender, setGender] = useState<"male" | "female">("male");
  const [proxyName, setProxyName] = useState("");
  const [proxyPhone, setProxyPhone] = useState("");
  const [fundType, setFundType] = useState<FundType>("INVESTMENT");
  const [activeShares, setActiveShares] = useState(1);
  const [agreeTerms, setAgreeTerms] = useState(false);

  const monthlyAmount = activeShares * 1000;
  const passbookFee = activeShares * 100;
  const firstMonth = monthlyAmount + passbookFee;

  const goToStep = useCallback((next: Step, editing = false) => {
    Keyboard.dismiss();
    scroll.current?.scrollTo({ y: 0, animated: false });
    setDirection(next > step ? "forward" : "backward");
    setError(null);
    setEditingFromReview(editing);
    setStep(next);
  }, [step]);

  const goBack = useCallback(() => {
    if (submitting.current) return;
    if (editingFromReview) goToStep(3);
    else if (step === 3) goToStep(2);
    else if (step === 2) goToStep(1);
    else if (router.canGoBack()) router.back();
    else router.replace("/(auth)/login");
  }, [editingFromReview, goToStep, router, step]);

  useFocusEffect(useCallback(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      goBack();
      return true;
    });
    return () => subscription.remove();
  }, [goBack]));

  function personalError() {
    if (!fullName.trim()) return "আপনার পূর্ণ নাম লিখুন।";
    if (banglaDigitsToAscii(phone.trim()).length < 11) return "সঠিক ১১ সংখ্যার মোবাইল নম্বর লিখুন।";
    if (!address.trim()) return "আপনার বর্তমান ঠিকানা লিখুন।";
    if (password.length < 6) return "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।";
    if (gender === "female" && !proxyName.trim()) return "পুরুষ অভিভাবক বা প্রতিনিধির নাম লিখুন।";
    return null;
  }

  function showError(message: string) {
    setError(message);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }

  function advance() {
    if (step === 1) {
      const invalid = personalError();
      if (invalid) {
        showError(invalid);
        return;
      }
      goToStep(editingFromReview ? 3 : 2);
    } else if (step === 2) {
      goToStep(3);
    } else {
      void submit();
    }
  }

  async function submit() {
    if (submitting.current) return;
    const invalid = personalError();
    if (invalid) {
      goToStep(1, true);
      showError(invalid);
      return;
    }
    if (!agreeTerms) {
      showError(consentError);
      return;
    }

    submitting.current = true;
    setError(null);
    setLoading(true);
    try {
      await register({
        fullName: fullName.trim(),
        phone: banglaDigitsToAscii(phone.trim()),
        email: email.trim() || null,
        address: address.trim(),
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
      showError(err instanceof Error ? err.message : "আবেদন জমা দিতে সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      submitting.current = false;
      setLoading(false);
    }
  }

  const screen = steps[step];
  const buttonTitle =
    step === 3 ? "আবেদন জমা দিন" :
    editingFromReview ? "পর্যালোচনায় ফিরুন" :
    step === 2 ? "পর্যালোচনা করুন" : "পরবর্তী ধাপ";

  return (
    <SafeAreaView style={authStyles.mask}>
      <KeyboardAvoidingView
        style={authStyles.mask}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={[authStyles.content, styles.header]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={editingFromReview ? "পর্যালোচনায় ফিরুন" :
              step === 1 ? "লগইন পাতায় ফিরুন" : "পূর্ববর্তী ধাপ"}
            disabled={loading}
            onPress={goBack}
            style={({ pressed }) => [styles.back, pressed && authStyles.pressed]}
          >
            <ArrowLeft size={20} color={authColors.primary} />
          </Pressable>
          <Text textBreakStrategy="simple" style={[authStyles.label, styles.headerTitle]}>সদস্যপদের আবেদন</Text>
          <AuthMark />
        </View>

        <ScrollView
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={[authStyles.content, styles.scroll]}
        >
          <View accessible accessibilityLabel={`ধাপ ${toBengaliNumerals(step)}, মোট ৩ ধাপ`}>
            <Text textBreakStrategy="simple" style={authStyles.link}>ধাপ {toBengaliNumerals(step)} / ৩</Text>
            <View style={styles.progress}>
              {([1, 2, 3] as const).map((segment) => (
                <View key={segment} style={[styles.progressSegment, segment <= step && styles.progressActive]} />
              ))}
            </View>
          </View>

          <Animated.View
            key={step}
            entering={direction === "forward" ? forward : direction === "backward" ? backward : authEnter}
            style={styles.step}
          >
            <View style={styles.intro}>
              <Text accessibilityRole="header" textBreakStrategy="simple" style={[authStyles.heading, styles.title]}>
                {screen.title}
              </Text>
              <Text textBreakStrategy="simple" style={authStyles.muted}>{screen.description}</Text>
            </View>

            {error ? (
              <View accessibilityRole="alert" accessibilityLiveRegion="polite">
                <AcsAlert message={error} />
              </View>
            ) : null}

            {step === 1 ? (
              <View style={styles.fields}>
                <AuthInput compact label="পূর্ণ নাম (এনআইডি অনুযায়ী)" value={fullName}
                  onChangeText={setFullName} autoComplete="name" placeholder="আপনার পূর্ণ নাম" />
                <AuthInput compact label="মোবাইল নম্বর (১১ ডিজিট)" value={phone} onChangeText={setPhone}
                  keyboardType="phone-pad" autoComplete="tel" placeholder="১১ সংখ্যার নম্বর লিখুন" />
                <AuthInput compact label="ইমেইল (ঐচ্ছিক)" value={email} onChangeText={setEmail}
                  keyboardType="email-address" autoComplete="email" autoCapitalize="none"
                  autoCorrect={false} placeholder="name@example.com" />
                <AuthInput compact label="বর্তমান ঠিকানা" value={address} onChangeText={setAddress}
                  autoComplete="street-address" multiline maxLength={maxAddressLength}
                  placeholder="বাসা বা গ্রাম, এলাকা, উপজেলা ও জেলা" style={styles.addressInput} />
                <AuthPasswordInput compact label="পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)" value={password}
                  onChangeText={setPassword} autoComplete="new-password" placeholder="পাসওয়ার্ড লিখুন" />

                <View style={styles.controlGroup}>
                  <Text textBreakStrategy="simple" style={authStyles.label}>লিঙ্গ</Text>
                  <View accessibilityRole="radiogroup" style={styles.genderRow}>
                    {(["male", "female"] as const).map((choice) => {
                      const checked = gender === choice;
                      return (
                        <Pressable
                          key={choice}
                          accessibilityRole="radio"
                          accessibilityState={{ checked }}
                          onPress={() => setGender(choice)}
                          style={({ pressed }) => [
                            styles.genderOption, checked && styles.selected, pressed && authStyles.pressed,
                          ]}
                        >
                          <RadioDot selected={checked} />
                          <Text textBreakStrategy="simple" style={[styles.radioLabel, checked ? authStyles.link : authStyles.body]}>
                            {choice === "male" ? "পুরুষ" : "মহিলা"}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>

                {gender === "female" ? (
                  <Animated.View entering={authEnter} exiting={authExit} style={styles.fields}>
                    <AuthInput compact label="পুরুষ অভিভাবক বা প্রতিনিধির নাম" value={proxyName}
                      onChangeText={setProxyName} placeholder="অভিভাবকের পূর্ণ নাম" />
                    <AuthInput compact label="অভিভাবকের মোবাইল নম্বর (ঐচ্ছিক)" value={proxyPhone}
                      onChangeText={setProxyPhone} keyboardType="phone-pad" placeholder="১১ সংখ্যার নম্বর লিখুন" />
                  </Animated.View>
                ) : null}
              </View>
            ) : null}

            {step === 2 ? (
              <View style={styles.fundGroups}>
                <View accessibilityRole="radiogroup" style={styles.controlGroup}>
                  <Text textBreakStrategy="simple" style={authStyles.label}>তহবিলের ধরন</Text>
                  {funds.map(({ id, description }) => {
                    const checked = fundType === id;
                    return (
                      <Pressable
                        key={id}
                        accessibilityRole="radio"
                        accessibilityState={{ checked }}
                        onPress={() => setFundType(id)}
                        style={({ pressed }) => [
                          styles.fundOption, checked && styles.selected, pressed && authStyles.pressed,
                        ]}
                      >
                        <View style={styles.fundIcon}>
                          <FundIcon fund={id} size={19} color={authColors.icon} />
                        </View>
                        <View style={styles.fundCopy}>
                          <Text textBreakStrategy="simple" style={authStyles.label}>{fundNames[id]}</Text>
                          <Text textBreakStrategy="simple" style={[authStyles.muted, styles.fundDescription]}>{description}</Text>
                        </View>
                        <RadioDot selected={checked} />
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.controlGroup}>
                  <View style={styles.rowBetween}>
                    <Text textBreakStrategy="simple" style={authStyles.label}>মাসিক শেয়ার</Text>
                    <Text textBreakStrategy="simple" style={authStyles.muted}>প্রতি শেয়ারে {formatBDT(1000)}</Text>
                  </View>
                  <View style={styles.quantity}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="শেয়ার কমান"
                      disabled={activeShares <= 1}
                      onPress={() => setActiveShares((shares) => Math.max(1, shares - 1))}
                      style={({ pressed }) => [
                        styles.quantityButton, (pressed || activeShares <= 1) && authStyles.pressed,
                      ]}
                    >
                      <Minus size={19} color={authColors.primary} />
                    </Pressable>
                    <Text accessibilityLiveRegion="polite" textBreakStrategy="simple" style={[authStyles.label, styles.quantityLabel]}>
                      {toBengaliNumerals(activeShares)}টি শেয়ার
                    </Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="শেয়ার বাড়ান"
                      onPress={() => setActiveShares((shares) => shares + 1)}
                      style={({ pressed }) => [styles.quantityButton, pressed && authStyles.pressed]}
                    >
                      <Plus size={19} color={authColors.primary} />
                    </Pressable>
                  </View>
                </View>

                <View style={styles.summary}>
                  <SummaryRow label="মাসিক কিস্তি" value={formatBDT(monthlyAmount)} />
                  <SummaryRow label="এককালীন পাসবই ফি" value={formatBDT(passbookFee)} />
                  <View style={styles.rule} />
                  <SummaryRow label="প্রথম মাসে মোট জমা" value={formatBDT(firstMonth)} highlighted />
                  <SummaryRow label="বার্ষিক সম্ভাব্য সঞ্চয়" value={formatBDT(monthlyAmount * 12)} />
                </View>
              </View>
            ) : null}

            {step === 3 ? (
              <View style={styles.review}>
                <View style={styles.summary}>
                  <ReviewHeader title="ব্যক্তিগত তথ্য" onEdit={() => goToStep(1, true)} disabled={loading} />
                  <SummaryRow label="পূর্ণ নাম" value={fullName.trim()} />
                  <SummaryRow label="মোবাইল নম্বর" value={banglaDigitsToAscii(phone.trim())} />
                  <View style={styles.addressReview}>
                    <Text textBreakStrategy="simple" style={authStyles.muted}>বর্তমান ঠিকানা</Text>
                    <AcsText style={authStyles.label}>{address.trim()}</AcsText>
                  </View>
                </View>
                <View style={styles.summary}>
                  <ReviewHeader title="তহবিল ও শেয়ার" onEdit={() => goToStep(2, true)} disabled={loading} />
                  <SummaryRow label="তহবিলের ধরন" value={fundNames[fundType]} fund={fundType} />
                  <SummaryRow label="শেয়ার সংখ্যা" value={`${toBengaliNumerals(activeShares)}টি`} />
                  <SummaryRow label="মাসিক কিস্তি" value={formatBDT(monthlyAmount)} />
                  <SummaryRow label="প্রথম মাসে মোট জমা" value={formatBDT(firstMonth)} highlighted />
                </View>

                <Pressable
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: agreeTerms, disabled: loading }}
                  disabled={loading}
                  onPress={() => {
                    setAgreeTerms((current) => !current);
                    if (error === consentError) setError(null);
                  }}
                  style={({ pressed }) => [styles.consent, pressed && authStyles.pressed]}
                >
                  <View style={[styles.checkbox, agreeTerms && styles.checked]}>
                    {agreeTerms ? <Check size={15} color={colors.card} /> : null}
                  </View>
                  <View style={styles.fundCopy}>
                    <Text textBreakStrategy="simple" style={authStyles.label}>নীতিমালায় সম্মতি</Text>
                    <Text textBreakStrategy="simple" style={authStyles.muted}>
                      আমি আল-ইফাদার শরীয়াহভিত্তিক ও সুদমুক্ত সকল নীতিমালা মেনে চলতে সম্মত।
                    </Text>
                  </View>
                </Pressable>
              </View>
            ) : null}
          </Animated.View>
        </ScrollView>

        <View style={[authStyles.content, styles.footer]}>
          <AuthButton title={buttonTitle} onPress={advance} loading={loading}
            icon={step === 3 ? <Check size={20} color={colors.card} /> : undefined} />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function RadioDot({ selected }: { selected: boolean }) {
  return (
    <View style={[styles.radio, selected && styles.radioSelected]}>
      {selected ? <View style={styles.radioCenter} /> : null}
    </View>
  );
}

function SummaryRow({ label, value, highlighted, fund }: {
  label: string;
  value: string;
  highlighted?: boolean;
  fund?: FundType;
}) {
  return (
    <View style={styles.summaryRow}>
      <Text textBreakStrategy="simple" style={[authStyles.muted, styles.summaryLabel]}>{label}</Text>
      <View style={styles.summaryValue}>
        {fund ? <FundIcon fund={fund} color={authColors.icon} size={16} /> : null}
        <AcsText style={[authStyles.label, styles.summaryText, highlighted && styles.amount]} englishWeight="semibold">
          {value}
        </AcsText>
      </View>
    </View>
  );
}

function ReviewHeader({ title, onEdit, disabled }: { title: string; onEdit: () => void; disabled: boolean }) {
  return (
    <View style={styles.summaryHeader}>
      <Text accessibilityRole="header" textBreakStrategy="simple" style={[authStyles.label, styles.summaryTitle]}>{title}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${title} সম্পাদনা`}
        disabled={disabled}
        hitSlop={8}
        onPress={onEdit}
        style={({ pressed }) => [styles.edit, pressed && authStyles.pressed]}
      >
        <Text textBreakStrategy="simple" style={authStyles.link}>সম্পাদনা</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    gap: 10, paddingTop: 8, paddingBottom: 15,
  },
  back: {
    width: 44, minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: authColors.border,
    backgroundColor: colors.card, alignItems: "center", justifyContent: "center",
  },
  headerTitle: { flex: 1, textAlign: "center" },
  scroll: { paddingTop: 3, paddingBottom: 16 },
  progress: { flexDirection: "row", marginTop: 7, gap: 6 },
  progressSegment: { flex: 1, height: 4, borderRadius: 2, backgroundColor: authColors.border },
  progressActive: { backgroundColor: authColors.primary },
  step: { marginTop: 13 },
  intro: { marginBottom: 19, gap: 2 },
  title: { fontSize: 34, lineHeight: 48 },
  fields: { gap: 10 },
  addressInput: { minHeight: 76, textAlignVertical: "top" },
  addressReview: { gap: 2 },
  controlGroup: { gap: 7 },
  genderRow: { flexDirection: "row", gap: 10 },
  genderOption: {
    flex: 1, minHeight: 44, borderRadius: 11, borderWidth: 1, borderColor: authColors.border,
    backgroundColor: colors.card, flexDirection: "row", alignItems: "center", gap: 8,
    paddingHorizontal: 12, paddingVertical: 6,
  },
  radioLabel: { flex: 1, minWidth: 0, paddingHorizontal: 2 },
  selected: { borderColor: authColors.primary, backgroundColor: authColors.selected },
  radio: {
    width: 17, height: 17, borderRadius: 9, borderWidth: 1.2, borderColor: authColors.icon,
    backgroundColor: colors.card, alignItems: "center", justifyContent: "center",
  },
  radioSelected: { borderColor: authColors.primary },
  radioCenter: { width: 8, height: 8, borderRadius: 4, backgroundColor: authColors.primary },
  fundGroups: { gap: 16 },
  fundOption: {
    borderRadius: 13, borderWidth: 1, borderColor: authColors.border, backgroundColor: colors.card,
    flexDirection: "row", alignItems: "flex-start", gap: 10, padding: 12,
  },
  fundIcon: {
    width: 36, height: 36, borderRadius: 10, borderWidth: 1, borderColor: authColors.border,
    backgroundColor: colors.card, alignItems: "center", justifyContent: "center",
  },
  fundCopy: { flex: 1, gap: 2, minWidth: 0 },
  fundDescription: { fontSize: 14, lineHeight: 22 },
  rowBetween: {
    flexDirection: "row", flexWrap: "wrap", columnGap: 10,
    alignItems: "center", justifyContent: "space-between",
  },
  quantity: {
    borderRadius: 13, borderWidth: 1, borderColor: authColors.border, backgroundColor: colors.card,
    flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8, padding: 5,
  },
  quantityButton: {
    width: 44, height: 44, borderRadius: 9, backgroundColor: authColors.selected,
    alignItems: "center", justifyContent: "center",
  },
  quantityLabel: { flex: 1, textAlign: "center" },
  summary: {
    borderRadius: 13, borderWidth: 1, borderColor: authColors.border, backgroundColor: colors.card,
    gap: 8, paddingHorizontal: 14, paddingVertical: 10,
  },
  summaryRow: { flexDirection: "row", alignItems: "baseline", justifyContent: "space-between", gap: 12 },
  summaryLabel: { flex: 1 },
  summaryValue: { flexDirection: "row", alignItems: "center", gap: 6, flexShrink: 1, maxWidth: "56%" },
  summaryText: { textAlign: "right", flexShrink: 1 },
  amount: { color: authColors.primary },
  rule: { height: StyleSheet.hairlineWidth, backgroundColor: authColors.border },
  review: { gap: 13 },
  summaryHeader: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: authColors.border,
  },
  summaryTitle: { flex: 1 },
  edit: { minHeight: 44, justifyContent: "center" },
  consent: {
    flexDirection: "row", alignItems: "flex-start", gap: 10, borderRadius: 13, borderWidth: 1,
    borderColor: authColors.border, backgroundColor: authColors.selected, padding: 14,
  },
  checkbox: {
    width: 22, height: 22, borderRadius: 5, borderWidth: 1.5, borderColor: authColors.primary,
    backgroundColor: colors.card, alignItems: "center", justifyContent: "center",
  },
  checked: { backgroundColor: authColors.primary },
  footer: { paddingTop: 7, paddingBottom: 12, backgroundColor: colors.paper },
});
