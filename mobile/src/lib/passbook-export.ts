import * as Print from "expo-print";
import * as Sharing from "expo-sharing";

export type PassbookExportAction = "print" | "share";

export async function exportPassbook(html: string, action: PassbookExportAction, dialogTitle = "ডিজিটাল পাসবই PDF") {
  if (action === "print") {
    await Print.printAsync({ html });
    return;
  }

  if (!(await Sharing.isAvailableAsync())) {
    throw new Error("এই ডিভাইসে PDF শেয়ার করা যাচ্ছে না। প্রিন্ট অপশনটি ব্যবহার করুন।");
  }

  const { uri } = await Print.printToFileAsync({ html });
  await Sharing.shareAsync(uri, {
    mimeType: "application/pdf",
    UTI: "com.adobe.pdf",
    dialogTitle,
  });
}
