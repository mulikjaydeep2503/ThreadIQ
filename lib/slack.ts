import { getAccessToken } from "@/lib/tokens"
import type { ActivityCard } from "@/lib/mock-activities"

const SLACK_API_BASE = "https://slack.com/api"

interface SlackConversation {
    id: string
    user: string
    is_im: boolean
    name?: string
}

interface SlackMessage {
    type: string
    user: string
    text: string
    ts: string
    thread_ts?: string
    reply_count?: number
    latest_reply?: string
}

interface SlackUser {
    id: string
    name: string
    profile: {
        display_name: string
        real_name: string
        image_48: string
    }
}

export interface SlackThread {
    id: string
    channelId: string
    channelName: string
    text: string
    user: string
    userName: string
    userAvatar?: string
    timestamp: string
    replyCount: number
    latestReply?: string
    hasMention: boolean
}

/**
 * Fetches Slack threads with reply counts and mention detection
 */
export async function fetchSlackThreads(userId: string): Promise<SlackThread[]> {
    const tokenResult = await getAccessToken(userId, "slack")

    if (!tokenResult) {
        console.log("[slack] No token available for threads")
        return []
    }

    try {
        // Get current user's Slack ID first
        const authResponse = await fetch(`${SLACK_API_BASE}/auth.test`, {
            headers: { Authorization: `Bearer ${tokenResult.accessToken}` },
        })
        const authData = await authResponse.json()
        const currentUserId = authData.user_id

        // Fetch conversations (channels + DMs)
        const convResponse = await fetch(
            `${SLACK_API_BASE}/conversations.list?types=public_channel,private_channel,mpim,im&limit=20`,
            {
                headers: { Authorization: `Bearer ${tokenResult.accessToken}` },
            }
        )

        if (!convResponse.ok) {
            console.error("[slack] Failed to fetch conversations")
            return []
        }

        const convData = await convResponse.json()
        if (!convData.ok) {
            console.error("[slack] API error:", convData.error)
            return []
        }

        const conversations: SlackConversation[] = convData.channels || []
        const threads: SlackThread[] = []
        const userCache: Map<string, SlackUser> = new Map()

        // Fetch messages from each conversation looking for threads
        for (const conv of conversations.slice(0, 10)) {
            const historyResponse = await fetch(
                `${SLACK_API_BASE}/conversations.history?channel=${conv.id}&limit=20`,
                {
                    headers: { Authorization: `Bearer ${tokenResult.accessToken}` },
                }
            )

            if (!historyResponse.ok) continue

            const historyData = await historyResponse.json()
            if (!historyData.ok || !historyData.messages?.length) continue

            for (const message of historyData.messages) {
                // Only include messages with threads or mentions
                const hasMention = message.text?.includes(`<@${currentUserId}>`)
                const hasThread = message.reply_count && message.reply_count > 0

                if (!hasMention && !hasThread) continue

                // Get user info
                let user = userCache.get(message.user)
                if (!user && message.user) {
                    const userResponse = await fetch(
                        `${SLACK_API_BASE}/users.info?user=${message.user}`,
                        {
                            headers: { Authorization: `Bearer ${tokenResult.accessToken}` },
                        }
                    )
                    if (userResponse.ok) {
                        const userData = await userResponse.json()
                        if (userData.ok) {
                            user = userData.user
                            userCache.set(message.user, user!)
                        }
                    }
                }

                threads.push({
                    id: message.ts,
                    channelId: conv.id,
                    channelName: conv.name || "Direct Message",
                    text: message.text.substring(0, 200),
                    user: message.user,
                    userName: user?.profile?.display_name || user?.profile?.real_name || user?.name || "Unknown",
                    userAvatar: user?.profile?.image_48,
                    timestamp: formatSlackTimestamp(message.ts),
                    replyCount: message.reply_count || 0,
                    latestReply: message.latest_reply ? formatSlackTimestamp(message.latest_reply) : undefined,
                    hasMention,
                })
            }
        }

        // Sort by timestamp (most recent first)
        threads.sort((a, b) => parseFloat(b.id) - parseFloat(a.id))

        return threads.slice(0, 20) // Return top 20 threads
    } catch (error) {
        console.error("[slack] Error fetching threads:", error)
        return []
    }
}

/**
 * Fetches recent Direct Messages from Slack.
 */
export async function fetchSlackDMs(userId: string): Promise<ActivityCard[]> {
    const tokenResult = await getAccessToken(userId, "slack")

    if (!tokenResult) {
        console.log("[slack] No token available")
        return []
    }

    try {
        // 1. Get list of DM conversations
        const convResponse = await fetch(
            `${SLACK_API_BASE}/conversations.list?types=im&limit=10`,
            {
                headers: {
                    Authorization: `Bearer ${tokenResult.accessToken}`,
                },
            }
        )

        if (!convResponse.ok) {
            console.error("[slack] Failed to fetch conversations")
            return []
        }

        const convData = await convResponse.json()

        if (!convData.ok) {
            console.error("[slack] API error:", convData.error)
            return []
        }

        const conversations: SlackConversation[] = convData.channels || []

        // 2. Fetch the latest message from each DM
        const activities: ActivityCard[] = []
        const userCache: Map<string, SlackUser> = new Map()

        for (const conv of conversations.slice(0, 5)) {
            // Limit to 5 DMs for performance
            const historyResponse = await fetch(
                `${SLACK_API_BASE}/conversations.history?channel=${conv.id}&limit=1`,
                {
                    headers: {
                        Authorization: `Bearer ${tokenResult.accessToken}`,
                    },
                }
            )

            if (!historyResponse.ok) continue

            const historyData = await historyResponse.json()
            if (!historyData.ok || !historyData.messages?.length) continue

            const message: SlackMessage = historyData.messages[0]

            // 3. Get user info
            let user = userCache.get(conv.user)
            if (!user) {
                const userResponse = await fetch(
                    `${SLACK_API_BASE}/users.info?user=${conv.user}`,
                    {
                        headers: {
                            Authorization: `Bearer ${tokenResult.accessToken}`,
                        },
                    }
                )
                if (userResponse.ok) {
                    const userData = await userResponse.json()
                    if (userData.ok) {
                        user = userData.user
                        userCache.set(conv.user, user!)
                    }
                }
            }

            activities.push({
                id: 2000 + activities.length,
                externalId: conv.id, // Store Channel ID
                source: "slack" as const,
                avatar: user?.profile?.image_48 || `https://api.dicebear.com/7.x/avataaars/svg?seed=${conv.user}`,
                userName: user?.profile?.display_name || user?.profile?.real_name || user?.name || "Unknown",
                channel: "Direct Message",
                message: message.text.substring(0, 200),
                timestamp: formatSlackTimestamp(message.ts),
                isDirectMessage: true,
                unread: true, // Could be enhanced with read receipts
            })
        }

        return activities
    } catch (error) {
        console.error("[slack] Error fetching DMs:", error)
        return []
    }
}

function formatSlackTimestamp(ts: string): string {
    const timestamp = parseFloat(ts) * 1000
    const date = new Date(timestamp)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    return `${diffDays}d ago`
}
