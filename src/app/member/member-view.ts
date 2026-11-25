export type MemberView = "overview" | "passbook" | "payments" | "returns" | "qard" | "profile";

export function getMemberView(value?: string | null): MemberView {
  switch (value) {
    case "passbook":
    case "payments":
    case "returns":
    case "qard":
    case "profile":
      return value;
    default:
      return "overview";
  }
}
