import { Redirect } from "expo-router";
import { ActivityIndicator, Image, StyleSheet, View } from "react-native";
import { AppText } from "@/components/app-text";
import { useAuth } from "@/context/AuthContext";
import { colors, fonts } from "@/theme/tokens";

export default function Index() {
  const { bootstrapping, token, member } = useAuth();

  if (bootstrapping) {
    return (
      <View style={styles.container}>
        <Image
          source={require("@/assets/brand/acs_emblem.png")}
          style={styles.logo}
          resizeMode="contain"
        />
        <AppText style={styles.title}>আল - ইফাদা কো-অপারেটিভ সেভিংস</AppText>
        <ActivityIndicator size="large" color={colors.emerald800} style={styles.spinner} />
      </View>
    );
  }

  if (token && member) {
    return <Redirect href="/(tabs)/overview" />;
  }

  return <Redirect href="/(auth)/login" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.paper,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  logo: {
    width: 96,
    height: 96,
    marginBottom: 16,
  },
  title: {
    fontFamily: fonts.heading,
    fontSize: 24,
    lineHeight: 35,
    color: colors.emerald950,
    textAlign: "center",
  },
  spinner: {
    marginTop: 20,
  },
});
