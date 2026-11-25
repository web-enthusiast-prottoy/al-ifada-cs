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
  type ViewStyle,
} from "react-native";
import { UserRound } from "lucide-react-native";
import { colors, fonts, radius, spacing } from "@/theme/tokens";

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
      <Text style={[styles.badgeText, { color: palette.text }]}>{label}</Text>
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
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: "primary" | "outline" | "gold" | "danger";
  disabled?: boolean;
  loading?: boolean;
  icon?: React.ReactNode;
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
          {icon}
          <Text style={[styles.buttonText, { color: textColor }]}>{title}</Text>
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
  return (
    <View style={styles.inputGroup}>
      <Text style={styles.inputLabel}>{label}</Text>
      <View style={styles.inputWrapper}>
        <TextInput
          placeholderTextColor={colors.muted}
          style={[styles.input, rightElement ? styles.inputWithRight : null, style]}
          {...props}
        />
        {rightElement ? <View style={styles.inputRight}>{rightElement}</View> : null}
      </View>
      {error ? <Text style={styles.inputError}>{error}</Text> : null}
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
        <Image source={require("@/assets/brand/acs_logo.jpg")} style={styles.logo} />
        <View style={styles.brandTextWrap}>
          <Text style={styles.brandTitle} numberOfLines={1}>
            আল-ইফাদা কো-অপারেটিভ
          </Text>
          {memberId ? (
            <Text style={styles.brandSub} numberOfLines={1}>
              সদস্য আইডি: {memberId}
            </Text>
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
          <Text style={styles.profileBtnText}>প্রোফাইল</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function AcsAlert({
  message,
  tone = "danger",
}: {
  message: string;
  tone?: "danger" | "warning" | "success";
}) {
  const palette = {
    danger: { bg: colors.dangerBg, border: "#FCA5A5", text: colors.dangerText },
    warning: { bg: colors.warningBg, border: "#FCD34D", text: colors.warningText },
    success: { bg: colors.emerald50, border: colors.emerald100, text: colors.emerald900 },
  }[tone];

  return (
    <View style={[styles.alert, { backgroundColor: palette.bg, borderColor: palette.border }]}>
      <Text style={[styles.alertText, { color: palette.text }]}>{message}</Text>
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
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
  },
  badgeText: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 18,
    fontWeight: "600",
  },
  button: {
    minHeight: 46,
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.lg,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  buttonText: {
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: "600",
  },
  inputGroup: {
    marginBottom: spacing.md,
  },
  inputLabel: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 20,
    color: colors.heading,
    fontWeight: "600",
    marginBottom: 6,
  },
  inputWrapper: {
    position: "relative",
    justifyContent: "center",
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: fonts.body,
    fontSize: 15,
    lineHeight: 22,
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
    fontSize: 12,
    lineHeight: 18,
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
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    borderColor: colors.gold500,
  },
  brandTextWrap: {
    flex: 1,
  },
  brandTitle: {
    fontFamily: fonts.heading,
    fontSize: 17,
    lineHeight: 24,
    color: colors.emerald950,
  },
  brandSub: {
    fontFamily: fonts.body,
    fontSize: 12,
    lineHeight: 17,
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
    fontSize: 13,
    lineHeight: 19,
    fontWeight: "600",
    color: colors.emerald800,
  },
  alert: {
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  alertText: {
    fontFamily: fonts.body,
    fontSize: 14,
    lineHeight: 21,
  },
});
