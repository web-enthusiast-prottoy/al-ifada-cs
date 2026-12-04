import { ActivityIndicator, Image, StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AppText } from "@/components/app-text";
import { AuthButton, AuthSkyline } from "@/components/auth-ui";
import { colors, fonts, spacing, typography } from "@/theme/tokens";

export function StartupScreen({ fontsReady = true, retry }: { fontsReady?: boolean; retry?: () => void }) {
  return (
    <SafeAreaView style={styles.screen}>
      <AuthSkyline />
      <View style={styles.content}>
        <Image
          accessible={false}
          source={require("@/assets/brand/acs_emblem.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <AppText accessibilityRole="header" style={[styles.title, fontsReady && styles.titleFont]}>
          আল-ইফাদা কো-অপারেটিভ সেভিংস
        </AppText>
        <AppText style={[styles.subtitle, fontsReady && styles.subtitleFont]}>Al-Ifada Co-operative Savings</AppText>
        {retry ? (
          <View style={styles.retry}>
            <AppText accessibilityRole="alert" style={styles.retryText}>সদস্যের তথ্য লোড করা যায়নি। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।</AppText>
            <AuthButton title="আবার চেষ্টা করুন" onPress={retry} />
          </View>
        ) : (
          <ActivityIndicator accessibilityLabel="অ্যাপ চালু হচ্ছে" size="small" color={colors.emerald800}
            style={styles.spinner} />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.emerald50 },
  content: {
    flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: spacing.xxl,
    paddingBottom: "30%",
  },
  logo: { width: 128, height: 138, marginBottom: spacing.xl },
  title: { ...typography.xxl, color: colors.emerald950, textAlign: "center" },
  titleFont: { fontFamily: fonts.heading },
  subtitle: { ...typography.sm, color: colors.emerald800, textAlign: "center", marginTop: spacing.xs },
  subtitleFont: { fontFamily: fonts.english },
  spinner: { marginTop: spacing.xxl },
  retry: { marginTop: spacing.xl, gap: spacing.md, width: "100%" },
  retryText: { textAlign: "center", color: colors.emerald950, fontFamily: fonts.body },
});
