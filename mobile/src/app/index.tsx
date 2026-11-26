import { Redirect } from "expo-router";
import { StartupScreen } from "@/components/startup-screen";
import { useAuth } from "@/context/AuthContext";

export default function Index() {
  const { bootstrapping, token, member } = useAuth();

  if (bootstrapping) {
    return <StartupScreen />;
  }

  if (token && member) {
    return <Redirect href="/(tabs)/overview" />;
  }

  return <Redirect href="/(auth)/login" />;
}
