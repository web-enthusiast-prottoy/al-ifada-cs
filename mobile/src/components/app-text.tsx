import { StyleSheet, Text, type TextProps } from "react-native";

export function AppText({ style, ...props }: TextProps) {
  return (
    <Text
      textBreakStrategy="simple"
      android_hyphenationFrequency="none"
      {...props}
      style={[styles.text, style]}
    />
  );
}

const styles = StyleSheet.create({
  text: { minWidth: 0, flexShrink: 1 },
});
