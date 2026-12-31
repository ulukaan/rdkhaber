import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import Google from "next-auth/providers/google";
import { randomBytes } from "node:crypto";
import type { Role } from "@prisma/client";
import authConfig from "@/auth.config";
import { prisma } from "@/lib/prisma";
import { hashPassword, verifyPassword } from "@/lib/password";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { openTotpSecret, verifyTotpCode } from "@/lib/totp";
import { headers } from "next/headers";

const REVALIDATE_MS = 5 * 60_000;

export const { handlers, signIn, signOut, auth, unstable_update } = NextAuth({
  ...authConfig,
  providers: [
    ...(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
      ? [
          Google({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
          }),
        ]
      : []),
    Credentials({
      credentials: {
        email: { label: "E-posta", type: "email" },
        password: { label: "Şifre", type: "password" },
        totpCode: { label: "2FA", type: "text" },
      },
      authorize: async (credentials) => {
        const email = credentials?.email as string | undefined;
        const password = credentials?.password as string | undefined;
        const totpCode = typeof credentials?.totpCode === "string" ? credentials.totpCode : "";
        if (!email || !password) return null;

        // Anahtar bilerek loginAction'dan farklı: loginAction zaten
        // `login:<email>` sayacını tüketiyor ve ardından signIn üzerinden
        // burayı çağırıyor. Aynı anahtar kullanılırsa tek giriş denemesi
        // iki hak yiyor ve kullanıcı 2 denemeden sonra sessizce kilitleniyordu.
        const limited = await rateLimit(`login-authorize:${email.toLowerCase()}`, {
          limit: 5,
          windowMs: 15 * 60_000,
        });
        if (!limited.ok) return null;

        const ip = clientIp(await headers());
        const ipLimited = await rateLimit(`login-authorize-ip:${ip}`, {
          limit: 20,
          windowMs: 15 * 60_000,
        });
        if (!ipLimited.ok) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user || !user.active) {
          console.warn("[authorize] reddedildi: kullanıcı yok veya pasif");
          return null;
        }

        const valid = await verifyPassword(password, user.passwordHash);
        if (!valid) {
          console.warn("[authorize] reddedildi: şifre eşleşmedi");
          return null;
        }

        // totpSecret boşken totpEnabled true kalırsa kullanıcı hiçbir zaman
        // giriş yapamaz: loginAction 2FA adımını atlar (secret yok), burası ise
        // kod beklediği için reddeder. Secret yoksa 2FA'yı yok say.
        // İstemciden gelen "doğrulandı" bayrağına güvenilmez; kod burada doğrulanır.
        if (user.totpEnabled && user.totpSecret) {
          const secret = openTotpSecret(user.totpSecret);
          if (!secret || !verifyTotpCode(secret, totpCode)) {
            console.warn("[authorize] reddedildi: 2FA doğrulanmadı");
            return null;
          }
        }

        return {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          image: user.avatarUrl,
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account }) {
      if (account?.provider !== "google" || !user.email) return true;

      const email = user.email.toLowerCase();
      const existing = await prisma.user.findUnique({
        where: { email },
        select: { id: true, totpEnabled: true, totpSecret: true, active: true },
      });
      if (existing && (!existing.active || (existing.totpEnabled && existing.totpSecret))) {
        return false;
      }
      if (!existing) {
        await prisma.user.create({
          data: {
            name: user.name?.trim() || email,
            email,
            passwordHash: await hashPassword(randomBytes(32).toString("hex")),
            role: "USER",
            avatarUrl: user.image ?? null,
          },
        });
      }
      return true;
    },
    async jwt({ token, user, account, trigger, session }) {
      if (account?.provider === "google" && user?.email) {
        const dbUser = await prisma.user.findUnique({
          where: { email: user.email.toLowerCase() },
          select: { id: true, role: true, active: true, name: true, email: true, avatarUrl: true },
        });
        if (!dbUser?.active) return token;
        token.id = dbUser.id;
        token.role = dbUser.role;
        token.name = dbUser.name;
        token.email = dbUser.email;
        token.picture = dbUser.avatarUrl;
        token.active = true;
        token.checkedAt = Date.now();
        void prisma.user
          .update({ where: { id: dbUser.id }, data: { lastSeenAt: new Date() } })
          .catch(() => undefined);
        return token;
      }

      if (user) {
        token.id = user.id as string;
        token.role = user.role;
        token.active = true;
        token.checkedAt = Date.now();
        delete token.error;
        if (user.id) {
          void prisma.user
            .update({ where: { id: user.id as string }, data: { lastSeenAt: new Date() } })
            .catch(() => undefined);
        }
        return token;
      }

      if (trigger === "update" && session?.user) {
        if (typeof session.user.name === "string") token.name = session.user.name;
        if (typeof session.user.email === "string") token.email = session.user.email;
        if ("image" in session.user) token.picture = session.user.image;
        token.checkedAt = 0;
      }

      const id = token.id as string | undefined;
      const checkedAt = typeof token.checkedAt === "number" ? token.checkedAt : 0;
      if (id && Date.now() - checkedAt > REVALIDATE_MS) {
        const dbUser = await prisma.user.findUnique({
          where: { id },
          select: { active: true, role: true, name: true, email: true, avatarUrl: true },
        });
        token.checkedAt = Date.now();
        if (!dbUser || !dbUser.active) {
          token.active = false;
          token.error = "Inactive";
          return token;
        }
        token.role = dbUser.role;
        token.name = dbUser.name;
        token.email = dbUser.email;
        token.picture = dbUser.avatarUrl;
        token.active = true;
        delete token.error;
      }
      return token;
    },
    session({ session, token }) {
      if (token.error || token.active === false) {
        return { ...session, user: undefined as never };
      }
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as Role;
        if (typeof token.name === "string") session.user.name = token.name;
        if (typeof token.email === "string") session.user.email = token.email;
        if (typeof token.picture === "string" || token.picture === null) {
          session.user.image = token.picture as string | null;
        }
      }
      return session;
    },
  },
});
