import React from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { UserRound } from "lucide-react-native";
import { colors, fonts, radius, spacing, typography } from "@/theme/tokens";

const ENGLISH_RUN_REGEX = /([A-Za-z0-9][A-Za-z0-9@._+\-/]*)/g;
const ENGLISH_TEST_REGEX = /[A-Za-z0-9][A-Za-z0-9@._+\-/]*/;
const BENGALI_CHAR_REGEX = /[\u0980-\u09FF]/;

function renderMixedNodes(
  node: React.ReactNode,
  englishFont: string,
): React.ReactNode {
  if (typeof node === "string") {
    const parts = node.split(ENGLISH_RUN_REGEX);
    if (parts.length <= 1) {
      return ENGLISH_TEST_REGEX.test(node) ? (
        <Text style={{ fontFamily: englishFont, fontWeight: "normal" }}>{node}</Text>
      ) : (
        node
      );
    }
    return parts.map((part, index) => {
      if (!part) return null;
      if (index % 2 === 1) {
        return (
          <Text key={index} style={{ fontFamily: englishFont, fontWeight: "normal" }}>
            {part}
          </Text>
        );
      }
      return part;
    });
  }
  if (typeof node === "number") {
    return <Text style={{ fontFamily: englishFont, fontWeight: "normal" }}>{String(node)}</Text>;
  }
  if (Array.isArray(node)) {
    return node.map((child, idx) => (
      <React.Fragment key={idx}>{renderMixedNodes(child, englishFont)}</React.Fragment>
    ));
  }
  return node;
}

export function AcsText({
  children,
  style,
  englishWeight = "regular",
  textBreakStrategy = "simple",
  ...props
}: TextProps & {
  englishWeight?: "regular" | "medium" | "semibold" | "bold";
}) {
  const englishFont =
    englishWeight === "bold"
      ? fonts.englishBold
      : englishWeight === "semibold"
        ? fonts.englishSemiBold
        : englishWeight === "medium"
          ? fonts.englishMedium
          : fonts.english;

  return (
    <Text textBreakStrategy={textBreakStrategy} style={style} {...props}>
      {renderMixedNodes(children, englishFont)}
    </Text>
  );
}

export function AcsCard({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function AcsBadge({
  label,
  tone = "emerald",
}: {
  label: string;
  tone?: "emerald" | "gold" | "warning" | "danger" | "neutral";
}) {
  const palette = {
    emerald: { bg: colors.emerald100, text: colors.emerald900 },
    gold: { bg: colors.gold100, text: colors.gold800 },
    warning: { bg: colors.warningBg, text: colors.warningText },
    danger: { bg: colors.dangerBg, text: colors.dangerText },
    neutral: { bg: colors.mutedSurface, text: colors.body },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <AcsText style={[styles.badgeText, { color: palette.text }]} englishWeight="semibold">
        {label}
      </AcsText>
    </View>
  );
}

export function AcsButton({
  title,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  icon,
  iconPosition = "left",
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "outline" | "gold" | "danger";
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
  iconPosition?: "left" | "right";
  style?: StyleProp<ViewStyle>;
}) {
  const isDisabled = disabled || loading;
  const bg =
    variant === "primary"
      ? colors.emerald800
      : variant === "gold"
        ? colors.gold600
        : variant === "danger"
          ? colors.danger
          : colors.card;
  const textColor = variant === "outline" ? colors.emerald800 : "#FFFFFF";
  const borderColor = variant === "outline" ? colors.border : bg;

  return (
    <Pressable
      accessibilityRole="button"
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: bg, borderColor, opacity: isDisabled ? 0.55 : pressed ? 0.85 : 1 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : (
        <>
          {iconPosition === "left" ? icon : null}
          <AcsText style={[styles.buttonText, { color: textColor }]} englishWeight="semibold">
            {title}
          </AcsText>
          {iconPosition === "right" ? icon : null}
        </>
      )}
    </Pressable>
  );
}

export function AcsInput({
  label,
  error,
  rightElement,
  style,
  ...props
}: TextInputProps & {
  label: string;
  error?: string;
  rightElement?: React.ReactNode;
}) {
  const valStr = typeof props.value === "string" ? props.value : "";
  const hasValue = valStr.length > 0;
  const hasBengaliValue = BENGALI_CHAR_REGEX.test(valStr);
  const isEnglishKeyboard =
    props.keyboardType === "email-address" ||
    props.keyboardType === "phone-pad" ||
    props.keyboardType === "numeric" ||
    props.keyboardType === "number-pad" ||
    props.keyboardType === "decimal-pad" ||
    Boolean(props.secureTextEntry);
  const placeholderHasBengali =
    typeof props.placeholder === "string" && BENGALI_CHAR_REGEX.test(props.placeholder);
  const useEnglishFont = hasValue
    ? !hasBengaliValue
    : isEnglishKeyboard && !placeholderHasBengali;

  const inputFontStyle: TextStyle = useEnglishFont ? { fontFamily: fonts.english } : {};

  return (
    <View style={styles.inputGroup}>
      <AcsText style={styles.inputLabel} englishWeight="semibold">
        {label}
      </AcsText>
      <View style={styles.inputWrapper}>
        <TextInput
          placeholderTextColor={colors.muted}
          style={[styles.input, inputFontStyle, rightElement ? styles.inputWithRight : null, style]}
          {...props}
        />
        {rightElement ? <View style={styles.inputRight}>{rightElement}</View> : null}
      </View>
      {error ? <AcsText style={styles.inputError}>{error}</AcsText> : null}
    </View>
  );
}

export function AcsTopBar({
  memberId,
  onOpenProfile,
}: {
  memberId?: string;
  onOpenProfile?: () => void;
}) {
  return (
    <View style={styles.topBar}>
      <View style={styles.brandRow}>
        <Image
          source={require("@/assets/brand/acs_emblem.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <View style={styles.brandTextWrap}>
          <AcsText style={styles.brandTitle} numberOfLines={1}>
            আল-ইফাদা কো-অপারেটিভ
          </AcsText>
          {memberId ? (
            <AcsText style={styles.brandSub} numberOfLines={1} englishWeight="medium">
              সদস্য আইডি: {memberId}
            </AcsText>
          ) : null}
        </View>
      </View>
      {onOpenProfile ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="প্রোফাইল খুলুন"
          onPress={onOpenProfile}
          style={({ pressed }) => [styles.profileBtn, { opacity: pressed ? 0.75 : 1 }]}
        >
          <UserRound size={18} color={colors.emerald800} />
          <Text textBreakStrategy="simple" style={styles.profileBtnText}>প্রোফাইল</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function AcsAlert({
  message,
  tone = "danger",
  icon,
}: {
  message: string;
  tone?: "danger" | "warning" | "success";
  icon?: React.ReactNode;
}) {
  const palette = {
    danger: { bg: colors.dangerBg, border: "#FCA5A5", text: colors.dangerText },
    warning: { bg: colors.warningBg, border: "#FCD34D", text: colors.warningText },
    success: { bg: colors.emerald50, border: colors.emerald100, text: colors.emerald900 },
  }[tone];

  return (
    <View style={[styles.alert, icon ? styles.alertWithIcon : null, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      {icon}
      <AcsText style={[styles.alertText, icon ? styles.alertWithIconText : null, { color: palette.text }]}>
        {message}
      </AcsText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
  badge: {
    alignSelf: "flex-start",
    flexShrink: 0,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  badgeText: {
    fontFamily: fonts.body,
    ...typography.sm,
    fontWeight: "600",
    paddingHorizontal: 2,
  },
  button: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  buttonText: {
    fontFamily: fonts.body,
    ...typography.base,
    fontWeight: "600",
    flexShrink: 1,
    paddingHorizontal: 4,
    textAlign: "center",
  },
  inputGroup: {
    marginBottom: spacing.md,
  },
  inputLabel: {
    fontFamily: fonts.body,
    ...typography.base,
    color: colors.heading,
    fontWeight: "600",
    marginBottom: 6,
  },
  inputWrapper: {
    position: "relative",
    justifyContent: "center",
  },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontFamily: fonts.body,
    fontSize: typography.base.fontSize,
    color: colors.body,
  },
  inputWithRight: {
    paddingRight: 46,
  },
  inputRight: {
    position: "absolute",
    right: 6,
    minWidth: 38,
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  inputError: {
    fontFamily: fonts.body,
    ...typography.sm,
    color: colors.dangerText,
    marginTop: 4,
  },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    backgroundColor: colors.card,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    gap: spacing.sm,
  },
  brandRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  logo: {
    width: 42,
    height: 42,
  },
  brandTextWrap: {
    flex: 1,
  },
  brandTitle: {
    fontFamily: fonts.heading,
    ...typography.lg,
    color: colors.emerald950,
  },
  brandSub: {
    fontFamily: fonts.body,
    ...typography.sm,
    color: colors.muted,
  },
  profileBtn: {
    minHeight: 44,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.emerald50,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  profileBtnText: {
    fontFamily: fonts.body,
    ...typography.sm,
    fontWeight: "600",
    color: colors.emerald800,
  },
  alert: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  alertWithIcon: { flexDirection: "row", alignItems: "flex-start", gap: spacing.sm },
  alertWithIconText: { flex: 1 },
  alertText: {
    fontFamily: fonts.body,
    ...typography.base,
  },
});
