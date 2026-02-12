import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import { prisma } from "@/lib/db";
import { validateCredentials } from "@/services/auth.service";
import { loginSchema } from "@/lib/validators/auth";
import { authConfig } from "@/lib/auth.config";

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) return null;

        const result = await validateCredentials(
          parsed.data.email,
          parsed.data.password,
        );

        if (!result.success || !result.data) return null;

        return {
          id: result.data.id,
          email: result.data.email,
          name: result.data.name,
        };
      },
    }),
  ],
});
