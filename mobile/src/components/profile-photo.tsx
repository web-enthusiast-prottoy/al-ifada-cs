import { useCallback, useRef, useState } from "react";
import { useFocusEffect } from "expo-router";
import { File } from "expo-file-system";
import { Image } from "expo-image";
import { ImageManipulator, SaveFormat } from "expo-image-manipulator";
import { launchImageLibraryAsync } from "expo-image-picker";
import { Camera, UserRound } from "lucide-react-native";
import { Platform, Pressable, StyleSheet, View } from "react-native";
import { AppText } from "@/components/app-text";
import { authColors, authStyles } from "@/components/auth-ui";
import { MemberSheet } from "@/components/member-sheet";
import { AcsAlert, AcsButton } from "@/components/ui";
import { apiRequest } from "@/lib/api";
import { colors, spacing } from "@/theme/tokens";

const path = "/api/v1/member/profile/photo";
const limit = 20_000;
const originalLimit = 1_000_000;
const sizeError = "ছবিটি বড়। ১ মেগাবাইট বা তার চেয়ে ছোট একটি ছবি বেছে নিন।";

export function ProfilePhoto({ token }: { token: string }) {
  const [url, setUrl] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const working = useRef(false);
  const revision = useRef(0);

  useFocusEffect(useCallback(() => {
    let active = true;
    const version = revision.current;
    if (!working.current) {
      void apiRequest<{ url: string | null }>(path, { token })
        .then((result) => { if (active && version === revision.current) setUrl(result.url); })
        .catch(() => undefined);
    }
    return () => { active = false; };
  }, [token]));

  async function changePhoto(remove = false) {
    if (working.current) return;
    working.current = true;
    revision.current += 1;
    setBusy(true);
    setError("");
    try {
      const photo = remove ? null : await preparePhoto();
      if (!remove && !photo) return;
      try {
        const result = await apiRequest<{ url: string | null }>(path, {
          method: remove ? "DELETE" : "POST", token, formData: photo?.form,
        });
        setUrl(result.url);
        setOpen(false);
      } finally {
        if (photo?.temporaryUri) deleteTemporaryFile(photo.temporaryUri);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "ছবিটি সংরক্ষণ করা যায়নি। আবার চেষ্টা করুন।");
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityLabel={url ? "প্রোফাইল ছবি পরিবর্তন করুন" : "প্রোফাইল ছবি যোগ করুন"}
        onPress={() => { setError(""); setOpen(true); }}
        style={({ pressed }) => [styles.avatar, pressed && authStyles.pressed]}>
        {url ? <Image source={{ uri: url }} style={styles.image} contentFit="cover"
          cachePolicy="none" accessible={false} onError={() => setUrl(null)} /> :
          <UserRound size={30} strokeWidth={1.65} color={colors.emerald800} accessible={false} />}
        <View style={styles.camera}><Camera size={12} color={colors.emerald800} accessible={false} /></View>
      </Pressable>
      <MemberSheet visible={open} title="প্রোফাইল ছবি" busy={busy} onClose={() => setOpen(false)}>
        <View style={styles.sheet}>
          <AppText style={authStyles.body}>১ মেগাবাইট বা তার চেয়ে ছোট একটি ছবি বেছে নিন। আপলোডের আগে ছবিটি ছোট করা হবে।</AppText>
          {error ? <AcsAlert message={error} /> : null}
          <AcsButton title={url ? "নতুন ছবি বেছে নিন" : "ছবি যোগ করুন"} onPress={() => void changePhoto()} loading={busy} />
          {url ? <AcsButton title="ছবি সরান" variant="outline" disabled={busy} onPress={() => void changePhoto(true)} /> : null}
        </View>
      </MemberSheet>
    </View>
  );
}

function deleteTemporaryFile(uri: string) {
  try {
    new File(uri).delete();
  } catch {
    // The OS can clear files left in the image cache.
  }
}

async function preparePhoto() {
  const picked = await launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: false, quality: 1 });
  const asset = picked.assets?.[0];
  if (picked.canceled || !asset) return null;
  const originalSize = asset.file?.size ?? asset.fileSize ?? (Platform.OS === "web"
    ? (await (await fetch(asset.uri)).blob()).size : new File(asset.uri).size);
  if (!originalSize || originalSize > originalLimit) throw new Error(sizeError);
  if (!asset.width || !asset.height || asset.width * asset.height > 16_000_000) {
    throw new Error("ছবিটির মাপ বড়। কম রেজোলিউশনের একটি ছবি বেছে নিন।");
  }

  const side = Math.min(asset.width, asset.height);
  for (const [maxEdge, quality] of [[256, 0.78], [256, 0.52], [192, 0.48], [128, 0.42]]) {
    const context = ImageManipulator.manipulate(asset.uri);
    context.crop({
      originX: Math.floor((asset.width - side) / 2),
      originY: Math.floor((asset.height - side) / 2),
      width: side,
      height: side,
    });
    if (side > maxEdge) context.resize({ width: maxEdge, height: maxEdge });
    const image = await context.renderAsync();
    const { uri } = await image.saveAsync({ format: SaveFormat.WEBP, compress: quality });
    context.release();
    image.release();
    const blob = Platform.OS === "web" ? await (await fetch(uri)).blob() : null;
    const bytes = blob?.size ?? new File(uri).size;
    if (bytes > 0 && bytes < limit && (!blob || blob.type === "image/webp")) {
      const form = new FormData();
      if (blob) form.append("file", blob, "profile.webp");
      else form.append("file", { uri, name: "profile.webp", type: "image/webp" } as unknown as Blob);
      return { form, temporaryUri: blob ? null : uri };
    }
    if (!blob) deleteTemporaryFile(uri);
  }
  throw new Error("ছবিটি ২০ কিলোবাইটের কম করা যায়নি। ছোট একটি ছবি বেছে নিন।");
}

const styles = StyleSheet.create({
  avatar: {
    width: 52, height: 52, borderRadius: 26, alignItems: "center", justifyContent: "center",
    backgroundColor: colors.emerald50, borderWidth: 1, borderColor: authColors.border,
  },
  image: { width: "100%", height: "100%", borderRadius: 26 },
  camera: {
    position: "absolute", bottom: -2, right: -3, width: 21, height: 21, borderRadius: 11,
    borderWidth: 1, borderColor: authColors.border, backgroundColor: colors.card, alignItems: "center", justifyContent: "center",
  },
  sheet: { gap: spacing.md },
});
