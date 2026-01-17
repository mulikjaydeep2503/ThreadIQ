"use server"

import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { revalidatePath } from "next/cache"
import { headers } from "next/headers"

/**
 * Checks which providers are connected for the current user
 */
export async function getConnectionStatus() {
    const session = await auth()
    if (!session?.user?.id) return { google: false, jira: false, slack: false }

    const connections = await prisma.account.findMany({
        where: { userId: session.user.id },
        select: { provider: true },
    })

    // Google is considered connected if we have a google account
    // Jira corresponds to 'atlassian' provider
    // Slack corresponds to 'slack' provider
    return {
        google: connections.some((c) => c.provider === "google"),
        jira: connections.some((c) => c.provider === "atlassian"),
        slack: connections.some((c) => c.provider === "slack"),
    }
}

/**
 * Disconnects a provider by deleting the account record
 */
export async function disconnectProvider(provider: "google" | "atlassian" | "slack") {
    const session = await auth()
    if (!session?.user?.id) return { success: false, error: "Not authenticated" }

    // Don't allow disconnecting Google if it's the only login method (for MVP)
    // In a real app, we'd check if they have a password set or another provider
    if (provider === "google") {
        // Allow disconnect only if another provider exists? 
        // For now, let's block it to prevent lockout as we rely on Google for login
        return { success: false, error: "Cannot disconnect your primary login method" }
    }

    try {
        await prisma.account.deleteMany({
            where: {
                userId: session.user.id,
                provider: provider,
            },
        })
        revalidatePath("/settings")
        return { success: true }
    } catch (error) {
        console.error("Failed to disconnect provider:", error)
        return { success: false, error: "Failed to disconnect" }
    }
}

/**
 * Returns the OAuth URL for connecting a provider
 * This is a helper to initiate the flow from a specific place
 */
export async function getConnectUrl(provider: "atlassian" | "slack") {
    // We can't generate the full URL easily with NextAuth internals exposed this way
    // Instead, we will rely on client-side `signIn(provider, { redirect: false, callbackUrl: '/settings' })`
    // This function is potentially unused if we use client-side signIn
    return null
}
