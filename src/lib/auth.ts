import { NextAuthOptions } from 'next-auth'
import GoogleProvider from 'next-auth/providers/google'

// Sessions live in a signed cookie (JWT), so login needs no users table;
// the list itself is stored in MongoDB under the user's email.
export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    }),
  ],
  session: { maxAge: 60 * 60 * 24 * 90 }, // stay signed in for 90 days
}
