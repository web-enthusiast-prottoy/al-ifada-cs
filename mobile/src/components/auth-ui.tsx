import { useState, type ReactNode } from "react";
import { ArrowRight, Eye, EyeOff } from "lucide-react-native";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type TextInputProps,
} from "react-native";
import { Easing, FadeInDown, FadeOut, ReduceMotion } from "react-native-reanimated";
import { colors, fonts } from "@/theme/tokens";

export const authColors = {
  ink: "#172820",
  heading: "#11291E",
  muted: "#53635A",
  icon: "#597165",
  border: "#DBE2DB",
  selected: "#EDF5EF",
  primary: colors.emerald800,
};

export const authEnter = FadeInDown.duration(220)
  .easing(Easing.out(Easing.cubic))
  .withInitialValues({ transform: [{ translateY: 8 }] })
  .reduceMotion(ReduceMotion.System);

export const authExit = FadeOut.duration(150).reduceMotion(ReduceMotion.System);

export const authStyles = StyleSheet.create({
  mask: { flex: 1, backgroundColor: colors.paper },
  content: { width: "100%", maxWidth: 480, alignSelf: "center", paddingHorizontal: 30 },
  heading: { color: authColors.heading, fontFamily: fonts.heading },
  body: { color: authColors.ink, fontFamily: fonts.body, fontSize: 16, lineHeight: 25 },
  label: { color: authColors.ink, fontFamily: fonts.body, fontSize: 16, lineHeight: 25, fontWeight: "700" },
  muted: { color: authColors.muted, fontFamily: fonts.body, fontSize: 15, lineHeight: 24 },
  link: { color: authColors.primary, fontFamily: fonts.body, fontSize: 15, lineHeight: 24, fontWeight: "700" },
  pressed: { opacity: 0.68 },
  focused: { borderColor: authColors.primary },
});

export function AuthMark({ large = false }: { large?: boolean }) {
  return (
    <View style={[styles.mark, large && styles.largeMark]}>
      <Image
        accessible={false}
        source={require("@/assets/brand/acs_emblem.png")}
        resizeMode="contain"
        style={[styles.emblem, large && styles.largeEmblem]}
      />
    </View>
  );
}

export function AuthSkyline({ subtle = false }: { subtle?: boolean }) {
  const { width } = useWindowDimensions();
  const imageWidth = Math.min(width, 640);

  return (
    <Image
      accessible={false}
      importantForAccessibility="no"
      pointerEvents="none"
      source={require("@/assets/brand/auth-skyline.png")}
      resizeMode="stretch"
      style={[styles.skyline, { width: imageWidth, height: imageWidth / 2.4 }, subtle && styles.subtleSkyline]}
    />
  );
}

type AuthInputProps = TextInputProps & {
  label: string;
  leading?: ReactNode;
  trailing?: ReactNode;
  compact?: boolean;
};

export function AuthInput({
  label,
  leading,
  trailing,
  compact,
  onFocus,
  onBlur,
  style,
  ...props
}: AuthInputProps) {
  const [focused, setFocused] = useState(false);
  const content = props.value || props.placeholder || "";
  const latin = /[A-Za-z0-9]/.test(content) && !/[\u0980-\u09ff]/.test(content);

  return (
    <View style={styles.field}>
      <Text textBreakStrategy="simple" style={authStyles.label}>{label}</Text>
      <View
        style={[styles.inputFrame, compact && styles.compactInput, focused && authStyles.focused]}
      >
        {leading ? <View style={styles.leading}>{leading}</View> : null}
        <TextInput
          {...props}
          accessibilityLabel={props.accessibilityLabel ?? label}
          placeholderTextColor={authColors.muted}
          onFocus={(event) => { setFocused(true); onFocus?.(event); }}
          onBlur={(event) => { setFocused(false); onBlur?.(event); }}
          style={[
            styles.input,
            leading ? styles.inputWithLeading : null,
            latin && styles.latinInput,
            style,
          ]}
        />
        {trailing}
      </View>
    </View>
  );
}

export function AuthPasswordInput(props: Omit<AuthInputProps, "trailing" | "secureTextEntry">) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <AuthInput
      {...props}
      secureTextEntry={!visible}
      autoCapitalize="none"
      autoCorrect={false}
      trailing={
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={visible ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
          onPress={() => setVisible((current) => !current)}
          style={({ pressed }) => [styles.passwordToggle, pressed && authStyles.pressed]}
        >
          <Icon size={18} color={authColors.icon} />
        </Pressable>
      }
    />
  );
}

export function AuthButton({
  title,
  onPress,
  loading = false,
  icon,
}: {
  title: string;
  onPress: () => void;
  loading?: boolean;
  icon?: ReactNode;
}) {
  const [focused, setFocused] = useState(false);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ busy: loading, disabled: loading }}
      disabled={loading}
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      style={({ pressed }) => [
        styles.button,
        pressed && styles.buttonPressed,
        focused && styles.buttonFocused,
      ]}
    >
      {loading ? <ActivityIndicator color={colors.card} /> : (
        <>
          <Text textBreakStrategy="simple" style={styles.buttonLabel}>
            {title}
          </Text>
          <View pointerEvents="none" style={styles.buttonIcon}>
            {icon ?? <ArrowRight size={20} color={colors.card} />}
          </View>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mark: {
    width: 42, height: 44, borderRadius: 12, borderWidth: 1,
    borderColor: authColors.border, backgroundColor: colors.card,
    alignItems: "center", justifyContent: "center",
  },
  largeMark: { width: 55, height: 55, borderRadius: 15 },
  emblem: { width: 26, height: 29 },
  largeEmblem: { width: 42, height: 45 },
  skyline: {
    position: "absolute", bottom: 0, alignSelf: "center", opacity: 0.84,
  },
  subtleSkyline: { opacity: 0.28 },
  field: { gap: 5 },
  inputFrame: {
    minHeight: 55, borderWidth: 1, borderRadius: 13,
    borderColor: authColors.border, backgroundColor: colors.card,
    alignItems: "center", flexDirection: "row",
  },
  compactInput: { minHeight: 48, borderRadius: 11 },
  input: {
    flex: 1, alignSelf: "stretch", minWidth: 0, paddingHorizontal: 14, paddingVertical: 8,
    color: authColors.ink, fontFamily: fonts.body, fontSize: 16,
  },
  inputWithLeading: { paddingLeft: 10 },
  latinInput: { fontFamily: fonts.english, fontSize: 14 },
  leading: { marginLeft: 15, width: 18, alignItems: "center" },
  passwordToggle: { width: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  button: {
    minHeight: 55, borderRadius: 13, alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: authColors.primary, backgroundColor: authColors.primary,
    paddingHorizontal: 48, paddingVertical: 8,
  },
  buttonPressed: { backgroundColor: colors.emerald900, borderColor: colors.emerald900 },
  buttonFocused: { borderColor: colors.gold500 },
  buttonLabel: {
    alignSelf: "stretch",
    paddingHorizontal: 8,
    color: colors.card, fontFamily: fonts.body, fontSize: 19, lineHeight: 30,
    fontWeight: "700", textAlign: "center",
  },
  buttonIcon: { position: "absolute", right: 15 },
});
