import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { admin } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "./prisma";
import { parseAdminAllowlist, isAdminEmail } from "./adminAllowlist";
import { parseSignupAllowlist, isAuthorizedToSignUp } from "./signupAllowlist";

const ADMIN_EMAILS = parseAdminAllowlist(process.env.MARKMAN_ADMIN_EMAILS);

// Closed-beta gate: only these emails (plus every MARKMAN_ADMIN_EMAILS
// entry, so the operator can never lock themselves out by forgetting to
// list an address twice) can create an account at all. See
// signupAllowlist.ts.
const SIGNUP_ALLOWLIST = [
  ...new Set([...parseSignupAllowlist(process.env.AUTHORIZED_SIGNUP_EMAILS), ...ADMIN_EMAILS]),
];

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
          if (!isAuthorizedToSignUp(user.email, SIGNUP_ALLOWLIST)) {
            throw new APIError("BAD_REQUEST", {
              message: "This email isn't authorized to sign up. Contact us for access.",
            });
          }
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
