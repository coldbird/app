import { prisma } from "@/lib/db";
import type { User } from "@/prisma/client";

export interface CreateSsoUserInput {
  readonly email: string;
  readonly name: string;
  readonly authentikId: string;
  readonly image: string | null;
}

export interface SsoIdentityUpdate {
  readonly authentikId?: string;
  readonly email?: string;
  readonly name?: string;
  readonly emailVerified?: Date;
}

export async function findUserByEmail(email: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { email } });
}

export async function findUserById(id: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { id } });
}

export async function findUserByAuthentikId(authentikId: string): Promise<User | null> {
  return prisma.user.findUnique({ where: { authentikId } });
}

export async function createSsoUser(input: CreateSsoUserInput): Promise<User> {
  return prisma.user.create({
    data: {
      email: input.email,
      name: input.name,
      authentikId: input.authentikId,
      image: input.image,
      emailVerified: new Date(),
    },
  });
}

export async function updateSsoIdentity(userId: string, data: SsoIdentityUpdate): Promise<User> {
  return prisma.user.update({ where: { id: userId }, data });
}

export async function updateUserName(id: string, name: string): Promise<User> {
  return prisma.user.update({ where: { id }, data: { name } });
}
