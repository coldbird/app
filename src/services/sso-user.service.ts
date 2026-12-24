import {
  createSsoUser,
  findUserByAuthentikId,
  findUserByEmail,
  updateSsoIdentity,
} from "@/repositories/user.repository";
import type { User } from "@/prisma/client";

export interface SsoIdentity {
  readonly sub: string;
  readonly email: string;
  readonly name?: string | null;
  readonly image?: string | null;
}

/**
 * Resolve an Authentik identity to a local `User`, creating or linking the row
 * on first sign-in (just-in-time provisioning).
 *
 * Lookup order: Authentik subject → email. Matching by email adopts accounts
 * that existed before the move to Authentik. Authentik owns email
 * verification, so every row it touches is marked verified.
 */
export async function provisionSsoUser(identity: SsoIdentity): Promise<User> {
  const email = identity.email.trim().toLowerCase();
  if (!email) throw new Error("Authentik did not return an email address");

  const bySubject = await findUserByAuthentikId(identity.sub);
  if (bySubject) return syncEmail(bySubject, email);

  const byEmail = await findUserByEmail(email);
  if (byEmail) {
    if (byEmail.authentikId && byEmail.authentikId !== identity.sub) {
      throw new Error("This email is already linked to a different identity");
    }
    return updateSsoIdentity(byEmail.id, {
      authentikId: identity.sub,
      ...(byEmail.emailVerified ? {} : { emailVerified: new Date() }),
      ...(byEmail.name || !identity.name ? {} : { name: identity.name }),
    });
  }

  return createSsoUser({
    email,
    name: identity.name?.trim() || email.split("@")[0],
    authentikId: identity.sub,
    image: identity.image ?? null,
  });
}

async function syncEmail(user: User, email: string): Promise<User> {
  if (user.email === email) return user;
  const taken = await findUserByEmail(email);
  if (taken && taken.id !== user.id) return user;
  return updateSsoIdentity(user.id, { email });
}
