import NextAuth from "next-auth";
import Authentik from "next-auth/providers/authentik";
import type { JWT } from "next-auth/jwt";
import { authConfig } from "@/lib/auth.config";
import { readAuthentikConfig } from "@/lib/authentik-config";
import { provisionSsoUser } from "@/services/sso-user.service";

/**
 * NextAuth v5 (Auth.js) — JWT session strategy with Authentik (OIDC) as the
 * only identity provider.
 *
 * Authentik authenticates the person; the local `User` row stays the owner of
 * all tenant data. `profile()` maps the Authentik identity onto that row
 * (creating or linking it on first sign-in) and returns its id, which Auth.js
 * exposes to the callbacks below as `account.providerAccountId`.
 *
 * Edge-safe shared config (session, pages, callbacks) lives in
 * `auth.config.ts` and is consumed by `src/proxy.ts`. This file extends it
 * with the Authentik provider, which needs the Node runtime (Prisma).
 *
 * The config is built lazily so importing this module (e.g. during
 * `next build`) does not require the Authentik env vars.
 *
 * Tests mock this entire module via `jest.setup.ts`.
 */
export const { handlers, signIn, signOut, auth } = NextAuth(() => ({
  ...authConfig,
  providers: [
    Authentik({
      ...readAuthentikConfig(),
      async profile(claims) {
        const user = await provisionSsoUser({
          sub: claims.sub,
          email: claims.email,
          name: claims.name ?? claims.preferred_username,
          image: claims.picture,
        });
        return { id: user.id, name: user.name, email: user.email, image: user.image };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    // Auth.js replaces `user.id` with a random UUID; the local user id that
    // `profile()` returned is carried on `account.providerAccountId`.
    async jwt({ token, account }): Promise<JWT> {
      const userId = account?.providerAccountId;
      if (userId) {
        token.sub = userId;
        token.id = userId;
      }
      return token;
    },
  },
}));
