
import NextAuth from "next-auth"
import Google from "next-auth/providers/google"
import Atlassian from "next-auth/providers/atlassian"
import Slack from "next-auth/providers/slack"
import { PrismaAdapter } from "@auth/prisma-adapter"
import { prisma } from "@/lib/prisma"

export const { handlers, signIn, signOut, auth } = NextAuth({
    adapter: PrismaAdapter(prisma),
    session: { strategy: "jwt" }, // JWT is often easier for multi-account dashboards
    providers: [
        Google({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            authorization: {
                params: {
                    prompt: "consent",
                    access_type: "offline", // CRITICAL: Gives us the Refresh Token
                    response_type: "code",
                    scope: "openid email profile https://www.googleapis.com/auth/calendar.readonly https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/gmail.readonly https://www.googleapis.com/auth/gmail.modify"
                },
            },
        }),
        Atlassian({
            clientId: process.env.ATLASSIAN_CLIENT_ID,
            clientSecret: process.env.ATLASSIAN_CLIENT_SECRET,
            authorization: {
                params: {
                    scope: "read:jira-work write:jira-work read:jira-user offline_access",
                },
            },
        }),
        Slack({
            clientId: process.env.SLACK_CLIENT_ID,
            clientSecret: process.env.SLACK_CLIENT_SECRET,
            authorization: {
                params: { scope: "chat:write channels:read im:read search:read" }
            },
        }),
    ],
    callbacks: {
        async session({ session, token }) {
            if (token.sub && session.user) {
                session.user.id = token.sub; // Ensure User ID is available in the UI
            }
            return session;
        },
    },
})
