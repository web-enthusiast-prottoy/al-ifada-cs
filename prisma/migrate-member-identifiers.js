const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

async function main() {
  const users = await prisma.user.findMany({
    select: { id: true, role: true, memberId: true, passbookNumber: true },
  });
  const changes = users.map((user) => {
    if (user.role !== "MEMBER") {
      return user.memberId === "ACS-ADMIN-01" || user.passbookNumber === "PB-ADMIN-01"
        ? { id: user.id, memberId: "ACSADMIN01", passbookNumber: null }
        : null;
    }
    const memberMatch = user.memberId.match(/^ACS-?(\d{4})-?(\d{4,})$/);
    const passbookMatch = user.passbookNumber?.match(/^(?:PB-?)?(\d+)$/);
    if (!memberMatch || !passbookMatch) {
      throw new Error(`Cannot convert identifiers for user ${user.id}`);
    }
    const memberId = `ACS${memberMatch[1]}${memberMatch[2]}`;
    const passbookNumber = passbookMatch[1].padStart(4, "0");
    return memberId !== user.memberId || passbookNumber !== user.passbookNumber
      ? { id: user.id, memberId, passbookNumber }
      : null;
  }).filter(Boolean);

  const finalMemberIds = users.map((user) => changes.find((change) => change.id === user.id)?.memberId ?? user.memberId);
  const finalPassbooks = users.map((user) => {
    const change = changes.find((item) => item.id === user.id);
    return change ? change.passbookNumber : user.passbookNumber;
  }).filter(Boolean);
  if (new Set(finalMemberIds).size !== finalMemberIds.length || new Set(finalPassbooks).size !== finalPassbooks.length) {
    throw new Error("Identifier conversion would create a duplicate; no records changed.");
  }

  await prisma.$transaction(changes.map(({ id, memberId, passbookNumber }) =>
    prisma.user.update({ where: { id }, data: { memberId, passbookNumber } })
  ));
  console.log(`Updated ${changes.length} account identifiers.`);
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => prisma.$disconnect());
