import { prisma } from "@/lib/db";

export async function findVerificationTokenByToken(token: string) {
  return prisma.verificationToken.findUnique({ where: { token } });
}

export async function findVerificationTokenByEmail(email: string) {
  return prisma.verificationToken.findFirst({ where: { email } });
}

export async function createVerificationToken(data: {
  email: string;
  token: string;
  expires: Date;
}) {
  return prisma.verificationToken.create({ data });
}

export async function deleteVerificationToken(id: string) {
  return prisma.verificationToken.delete({ where: { id } });
}

export async function deleteVerificationTokensByEmail(email: string) {
  return prisma.verificationToken.deleteMany({ where: { email } });
}
