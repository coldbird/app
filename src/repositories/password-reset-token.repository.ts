import { prisma } from "@/lib/db";

export async function findPasswordResetTokenByToken(token: string) {
  return prisma.passwordResetToken.findUnique({ where: { token } });
}

export async function findPasswordResetTokenByEmail(email: string) {
  return prisma.passwordResetToken.findFirst({ where: { email } });
}

export async function createPasswordResetToken(data: {
  email: string;
  token: string;
  expires: Date;
}) {
  return prisma.passwordResetToken.create({ data });
}

export async function deletePasswordResetToken(id: string) {
  return prisma.passwordResetToken.delete({ where: { id } });
}

export async function deletePasswordResetTokensByEmail(email: string) {
  return prisma.passwordResetToken.deleteMany({ where: { email } });
}
