export function nextMemberIdentifiers(
  members: { memberId: string; passbookNumber: string | null }[],
  year: number
) {
  const memberSequence = members.reduce((max, member) => {
    const match = member.memberId.match(/^ACS-?(\d{4})-?(\d{4,})$/);
    return match && Number(match[1]) === year ? Math.max(max, Number(match[2])) : max;
  }, 0);
  const passbookSequence = members.reduce((max, member) => {
    const match = member.passbookNumber?.match(/^(?:PB-?)?(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);

  return {
    memberId: `ACS${year}${String(memberSequence + 1).padStart(4, "0")}`,
    passbookNumber: String(passbookSequence + 1).padStart(4, "0"),
  };
}
