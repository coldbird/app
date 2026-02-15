import { prisma } from "@/lib/db";

export async function findEmailChangeTokenByUserIdAndCode(
  userId: string,
  code: string,
) {
  return prisma.emailChangeToken.findUnique({
    where: { userId_code: { userId, code } },
  });
}

export async function createEmailChangeToken(data: {
  userId: string;
  newEmail: string;
  code: string;
  expiresAt: Date;
}) {
  return prisma.emailChangeToken.create({ data });
}

export async function deleteEmailChangeTokensByUserId(userId: string) {
  return prisma.emailChangeToken.deleteMany({ where: { userId } });
}
