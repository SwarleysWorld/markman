import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "./prisma";
import { parseAdminAllowlist, isAdminEmail } from "./adminAllowlist";

const ADMIN_EMAILS = parseAdminAllowlist(process.env.MARKMAN_ADMIN_EMAILS);

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
  },

  // Lets a signed-in user delete their own account (immediately — no
  // separate email verification step needed for this MVP). Cascades via
  // the schema's onDelete: Cascade on User's relations, so this is also
  // how the product's own "delete my account and purge all data" control
  // (see /data-handling) is implemented, not just documented.
  user: {
    deleteUser: {
      enabled: true,
    },
  },

  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const role = isAdminEmail(user.email, ADMIN_EMAILS) ? "admin" : "user";
          return { data: { ...user, role } };
        },
      },
    },
  },

  // The admin plugin gives us a `role` field on the user (default "user",
  // "admin" for the internal margin-dashboard tier) plus built-in
  // user-management endpoints, same as Patent Horizon's auth.ts.
  plugins: [admin(), nextCookies()],
});
