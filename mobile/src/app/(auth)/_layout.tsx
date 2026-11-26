import { Stack } from "expo-router";
import { useReducedMotion } from "react-native-reanimated";
import { colors } from "@/theme/tokens";

export default function AuthLayout() {
  const reducedMotion = useReducedMotion();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        animation: reducedMotion ? "none" : "fade",
        animationDuration: 200,
        contentStyle: { backgroundColor: colors.paper },
      }}
    >
      <Stack.Screen name="login" />
      <Stack.Screen name="apply" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
