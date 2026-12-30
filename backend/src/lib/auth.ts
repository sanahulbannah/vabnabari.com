
import "dotenv/config";
import { betterAuth } from "better-auth";
import { jwt } from "better-auth/plugins";
import { prismaAdapter } from "better-auth/adapters/prisma";
import prisma from "./prisma.ts";
import { sendEmailJS } from "./email.ts";

const trustedOrigins = (
  process.env.FRONTEND_URL ||
  process.env.CORS_ORIGINS ||
  "https://vabnabari.com"
)
  .split(",")
  .map((origin) => origin.trim().replace(/\/$/, ""))
  .filter(Boolean);

const isProduction = process.env.NODE_ENV === "production";

export const auth = betterAuth({
  appName: "vabnabari",

  baseURL: process.env.BETTER_AUTH_URL,

  secret: process.env.BETTER_AUTH_SECRET,

  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),

  user: {
    modelName: "AuthUser",
    additionalFields: {
      phone: {
        type: "string",
        required: true,
        input: true,
      },
    },
  },

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,

    async sendResetPassword({ user, url }) {
      console.log("Password reset requested for:", user.email);

      await sendEmailJS({
        templateId:
          process.env.EMAILJS_RESET_TEMPLATE_ID ||
          process.env.EMAILJS_TEMPLATE_ID,

        to_email: user.email,
        to_name: user.name || "গ্রাহক",

        subject: "Vabna Bari - পাসওয়ার্ড রিসেট লিংক",

        from_name: "Vabna Bari",

        message: `প্রিয় ${user.name || "গ্রাহক"}, আপনার পাসওয়ার্ড রিসেট করতে নিচের লিংকে ক্লিক করুন:

${url}

আপনি এই অনুরোধ না করে থাকলে ইমেইলটি উপেক্ষা করুন।`,

        reset_url: url,
      });

      console.log("Password reset email sent successfully.");
    },
  },

  trustedOrigins,

  advanced: {
    useSecureCookies: isProduction,

    defaultCookieAttributes: isProduction
      ? {
        sameSite: "none",
        secure: true,
      }
      : {
        sameSite: "lax",
        secure: false,
      },
  },

  plugins: [jwt()],
});
