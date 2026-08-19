import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

export const { handlers, auth, signIn, signOut } = NextAuth({
  providers: [Google],
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  callbacks: {
    // ALLOWED_EMAILS locks this down to my own account(s).
    // Unset = any Google account can get in, which is almost never what I want.
    signIn({ user }) {
      const allowed = process.env.ALLOWED_EMAILS;
      if (!allowed) return true;
      const list = allowed.split(",").map((e) => e.trim().toLowerCase());
      return !!user.email && list.includes(user.email.toLowerCase());
    },
  },
});
