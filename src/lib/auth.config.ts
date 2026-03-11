import type { NextAuthConfig } from "next-auth";
import { AUTH_TRUST_HOST } from "./constants";

/**
 * Edge-compatible Auth.js configuration.
 * Contains ONLY provider stubs and callback logic — no DB adapter,
 * no Node-only imports. Used by middleware.
 */
export const authConfig = {
  session: { strategy: "jwt" },
  trustHost: AUTH_TRUST_HOST,
  pages: {
    signIn: "/auth/login",
    error: "/auth/login",
  },
  providers: [], // Full providers are defined in auth.ts
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (token.id && session.user) {
        session.user.id = token.id as string;
      }
      return session;
    },
    authorized() {
      // This callback is used by the middleware — return true/false
      // to allow/deny. We handle routing in middleware.ts ourselves,
      // so just return true here.
      return true;
    },
  },
} satisfies NextAuthConfig;
