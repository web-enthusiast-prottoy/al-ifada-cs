export const verificationLabels = {
  AWAITING_CONTACT: "পরিচয় যাচাই বাকি",
  IN_REVIEW: "পরিচয় যাচাই চলছে",
  CHANGES_REQUIRED: "অতিরিক্ত তথ্য দরকার",
  REJECTED: "আবেদন অনুমোদিত হয়নি",
  APPROVED: "পরিচয় যাচাই সম্পন্ন",
} as const;

export type VerificationStatus = keyof typeof verificationLabels;

export const verificationNextSteps = {
  AWAITING_CONTACT: "পরিচয় যাচাইয়ের সময় ঠিক করতে সদস্য আইডিসহ আল-ইফাদা কার্যালয়ে যোগাযোগ করুন।",
  IN_REVIEW: "কার্যালয় আপনার আবেদন পর্যালোচনা করছে। ফল জানতে এখানে ফিরে আসুন।",
  CHANGES_REQUIRED: "সদস্য আইডি ও যাচাই নম্বরসহ কার্যালয়ে যোগাযোগ করুন।",
  REJECTED: "সিদ্ধান্ত সম্পর্কে জানতে যাচাই নম্বরসহ কার্যালয়ে যোগাযোগ করুন।",
  APPROVED: "আপনার সদস্যপদ সক্রিয়।",
} satisfies Record<VerificationStatus, string>;

export const verificationReasons = {
  DOCUMENT_REQUIRED: "পরিচয় যাচাইয়ের জন্য কার্যালয়ে প্রয়োজনীয় নথি দেখাতে হবে।",
  DETAILS_MISMATCH: "আবেদনের তথ্য কার্যালয়ে দেখানো তথ্যের সঙ্গে মিলছে না।",
  IDENTITY_UNCONFIRMED: "দেওয়া তথ্য দিয়ে পরিচয় নিশ্চিত করা যায়নি।",
  REQUIREMENTS_NOT_MET: "সদস্যপদের শর্ত পূরণ হয়নি।",
} as const;

export const awaitingVerification = {
  label: verificationLabels.AWAITING_CONTACT,
  nextStep: verificationNextSteps.AWAITING_CONTACT,
};

export function getVerificationReason(reasonCode: string | null | undefined) {
  return reasonCode && Object.hasOwn(verificationReasons, reasonCode)
    ? verificationReasons[reasonCode as keyof typeof verificationReasons]
    : null;
}

export function getVerificationStatus(status?: string): VerificationStatus {
  return status && Object.hasOwn(verificationLabels, status) ? status as VerificationStatus : "AWAITING_CONTACT";
}

export interface VerificationResponse {
  accountStatus: string;
  label: string;
  nextStep: string | null;
  reason: string | null;
  caseReference: string | null;
  support: { phone: string | null; email: string | null };
}
