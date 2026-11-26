import { useState } from "react";
import { Check, ChevronDown, Copy, FileImage, Upload, X } from "lucide-react-native";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { AuthInput, authStyles } from "@/components/auth-ui";
import { KistiAction, MethodMark, kistiColors, paymentMethods, type PaymentMethod } from "@/components/kisti-ui";
import { AcsAlert, AcsText } from "@/components/ui";
import { banglaDigitsToAscii, formatMonthLabel } from "@/lib/format";
import type { ReceivingAccountField } from "@/lib/types";
import { colors } from "@/theme/tokens";

export type KistiDraft = {
  month: string;
  amount: string;
  method: PaymentMethod;
  reference: string;
  sender: string;
  slip: { key: string; name: string } | null;
};

export const validInstallmentMonth = /^\d{4}-(0[1-9]|1[0-2])$/;

export function MethodPicker({ value, onSelect }: { value: PaymentMethod; onSelect: (value: PaymentMethod) => void }) {
  return (
    <View accessibilityRole="radiogroup" style={styles.options}>
      {paymentMethods.map((method) => {
        const selected = method.id === value;
        return (
          <Pressable key={method.id} accessibilityRole="radio" accessibilityState={{ checked: selected }}
            onPress={() => onSelect(method.id)}
            style={({ pressed }) => [styles.option, selected && styles.selected, pressed && authStyles.pressed]}>
            <MethodMark method={method} />
            <Text textBreakStrategy="simple" style={[authStyles.label, styles.flex]}>{method.label}</Text>
            <View style={[styles.radio, selected && styles.radioSelected]}>
              {selected ? <View style={styles.radioDot} /> : null}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

export function MonthPicker({ initialMonth, onSelect }: { initialMonth: string; onSelect: (month: string) => void }) {
  const [month, setMonth] = useState(initialMonth);
  const [error, setError] = useState(false);
  return (
    <View style={styles.options}>
      <AuthInput compact label="কিস্তির মাস (YYYY-MM)" value={month} onChangeText={(value) => {
        setMonth(banglaDigitsToAscii(value));
        setError(false);
      }} placeholder="2026-11" maxLength={7} autoCapitalize="none" autoCorrect={false} />
      {error ? <AcsAlert message="কিস্তির মাস YYYY-MM ফরম্যাটে দিন।" /> : null}
      <KistiAction label="মাস নির্বাচন করুন" onPress={() => {
        const value = month.trim();
        if (validInstallmentMonth.test(value)) onSelect(value);
        else setError(true);
      }} />
    </View>
  );
}

export function KistiForm({
  draft, fields, error, copying, uploading, submitting, onChange, onMethod, onMonth, onCopy, onPickSlip,
}: {
  draft: KistiDraft;
  fields: ReceivingAccountField[];
  error: string | null;
  copying: string | null;
  uploading: boolean;
  submitting: boolean;
  onChange: (change: Partial<KistiDraft>) => void;
  onMethod: () => void;
  onMonth: () => void;
  onCopy: (value: string) => void;
  onPickSlip: () => void;
}) {
  const method = paymentMethods.find((item) => item.id === draft.method) ?? paymentMethods[0];
  const busy = uploading || submitting;
  return (
    <>
      <View style={styles.option}>
        <MethodMark method={method} />
        <Text textBreakStrategy="simple" style={[authStyles.label, styles.flex]}>{method.label}</Text>
        <Pressable accessibilityRole="button" onPress={onMethod} disabled={busy}
          style={({ pressed }) => [styles.link, pressed && authStyles.pressed]}>
          <Text textBreakStrategy="simple" style={authStyles.link}>মাধ্যম বদলান</Text>
        </Pressable>
      </View>
      <View style={styles.receiving}>
        <Text textBreakStrategy="simple" style={authStyles.label}>
          {method.id === "BANK_TRANSFER" ? "সমিতির ব্যাংক হিসাব" : `সমিতির ${method.label} নম্বর`}
        </Text>
        {fields.map(({ label, value }) => (
          <View key={label} style={styles.accountRow}>
            <View style={styles.flex}>
              {fields.length > 1 ? <Text textBreakStrategy="simple" style={authStyles.muted}>{label}</Text> : null}
              <AcsText style={authStyles.body} englishWeight="semibold">{value}</AcsText>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={`${label} কপি করুন`}
              disabled={busy} onPress={() => onCopy(value)}
              style={({ pressed }) => [styles.copy, pressed && authStyles.pressed]}>
              {copying === value ? <Check size={17} color={kistiColors.green} /> : <Copy size={17} color={kistiColors.green} />}
            </Pressable>
          </View>
        ))}
        <Text textBreakStrategy="simple" style={authStyles.muted}>
          {fields.length ? "টাকা পাঠিয়ে ট্রানজেকশন নম্বর দিন।" :
            "এই মাধ্যমের জমার হিসাব পাওয়া যাচ্ছে না। আগে টাকা পাঠিয়ে থাকলে তথ্য জমা দিতে পারেন।"}
        </Text>
      </View>
      {error ? <AcsAlert message={error} /> : null}
      <View style={styles.fieldRow}>
        <View style={styles.fieldColumn}>
          <Text textBreakStrategy="simple" style={authStyles.label}>কিস্তির মাস</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="কিস্তির মাস পরিবর্তন করুন"
            onPress={onMonth} disabled={busy}
            style={({ pressed }) => [styles.month, pressed && authStyles.pressed]}>
            <Text textBreakStrategy="simple" style={[authStyles.body, styles.flex]}>{formatMonthLabel(draft.month)}</Text>
            <ChevronDown size={16} color={kistiColors.muted} accessible={false} />
          </Pressable>
        </View>
        <View style={styles.fieldColumn}>
          <AuthInput compact label="টাকার পরিমাণ" value={draft.amount} editable={!busy}
            leading={<Text accessible={false} style={authStyles.muted}>৳</Text>}
            onChangeText={(amount) => onChange({ amount })} keyboardType="decimal-pad" maxLength={12} />
        </View>
      </View>
      <AuthInput compact label="ট্রানজেকশন নম্বর" value={draft.reference} editable={!busy}
        onChangeText={(reference) => onChange({ reference })} placeholder="ট্রানজেকশন নম্বর লিখুন"
        autoCapitalize="characters" autoCorrect={false} maxLength={100} />
      <AuthInput compact label="প্রেরকের নম্বর বা হিসাব (ঐচ্ছিক)" value={draft.sender} editable={!busy}
        onChangeText={(sender) => onChange({ sender })} placeholder="প্রেরকের নম্বর লিখুন" maxLength={100} />
      <View style={styles.option}>
        <Pressable accessibilityRole="button" onPress={onPickSlip} disabled={busy}
          style={({ pressed }) => [styles.upload, pressed && authStyles.pressed]}>
          {uploading ? <ActivityIndicator size="small" color={kistiColors.green} /> :
            draft.slip ? <FileImage size={19} color={kistiColors.green} /> :
              <Upload size={19} color={kistiColors.green} />}
          <AcsText style={[authStyles.link, styles.flex]}>
            {uploading ? "স্লিপ আপলোড হচ্ছে…" : draft.slip?.name || "স্লিপের ছবি সংযুক্ত করুন (ঐচ্ছিক)"}
          </AcsText>
        </Pressable>
        {draft.slip ? (
          <Pressable accessibilityRole="button" accessibilityLabel="সংযুক্ত স্লিপ সরান" disabled={busy}
            onPress={() => onChange({ slip: null })} style={styles.remove}>
            <X size={18} color={kistiColors.muted} />
          </Pressable>
        ) : null}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  options: { gap: 8 },
  option: {
    minHeight: 56, flexDirection: "row", alignItems: "center", gap: 9, paddingHorizontal: 9, paddingVertical: 5,
    borderRadius: 11, borderWidth: 1, borderColor: kistiColors.border, backgroundColor: colors.card,
  },
  selected: { backgroundColor: kistiColors.mint, borderColor: kistiColors.green },
  radio: {
    width: 17, height: 17, borderRadius: 9, marginHorizontal: 6,
    borderWidth: 1.25, borderColor: "#8B9B8F", backgroundColor: colors.card, alignItems: "center", justifyContent: "center",
  },
  radioSelected: { borderColor: kistiColors.green },
  radioDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: kistiColors.green },
  flex: { flex: 1, minWidth: 0 },
  link: { minHeight: 44, paddingHorizontal: 5, justifyContent: "center" },
  receiving: { backgroundColor: kistiColors.mint, borderRadius: 12, padding: 13, gap: 4 },
  accountRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  copy: {
    width: 44, height: 44, borderRadius: 9, borderWidth: 1, borderColor: kistiColors.border,
    backgroundColor: colors.card, alignItems: "center", justifyContent: "center",
  },
  fieldRow: { flexDirection: "row", flexWrap: "wrap", columnGap: 10, rowGap: 8 },
  fieldColumn: { flexGrow: 1, flexBasis: 120, gap: 5 },
  month: {
    minHeight: 45, borderRadius: 11, borderWidth: 1, borderColor: kistiColors.border, backgroundColor: colors.card,
    paddingHorizontal: 12, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 6,
  },
  upload: { flex: 1, minWidth: 0, minHeight: 44, paddingHorizontal: 4, gap: 8, flexDirection: "row", alignItems: "center" },
  remove: { width: 44, height: 44, justifyContent: "center", alignItems: "center" },
});
