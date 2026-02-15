import { prisma } from "@/lib/db";

export async function findUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email } });
}

export async function findUserById(id: string) {
  return prisma.user.findUnique({ where: { id } });
}

export async function createUser(data: {
  email: string;
  name: string;
  password: string;
}) {
  return prisma.user.create({ data });
}

export async function updateUserEmailVerified(email: string) {
  return prisma.user.update({
    where: { email },
    data: { emailVerified: new Date() },
  });
}

export async function updateUserPassword(email: string, hashedPassword: string) {
  return prisma.user.update({
    where: { email },
    data: { password: hashedPassword },
  });
}

export async function updateUserProfile(
  id: string,
  data: { name?: string; email?: string },
) {
  return prisma.user.update({ where: { id }, data });
}

export async function updateUserEmail(id: string, newEmail: string) {
  return prisma.user.update({
    where: { id },
    data: { email: newEmail, emailVerified: new Date() },
  });
}

export async function updateUserName(id: string, name: string) {
  return prisma.user.update({
    where: { id },
    data: { name },
  });
}

export async function updateUserPasswordById(
  id: string,
  hashedPassword: string,
) {
  return prisma.user.update({
    where: { id },
    data: { password: hashedPassword },
  });
}
