import { getAccessToken } from "@/lib/tokens"
import { getJiraCloudId } from "@/lib/jira"

const JIRA_API_BASE = "https://api.atlassian.com"
const SLACK_API_BASE = "https://slack.com/api"
const GOOGLE_GMAIL_API = "https://gmail.googleapis.com/gmail/v1"

export interface SearchResult {
    id: string
    source: "jira" | "slack" | "gmail"
    title: string
    description?: string
    url?: string
    timestamp?: string
}

export interface GlobalSearchResults {
    jira: SearchResult[]
    slack: SearchResult[]
    gmail: SearchResult[]
}

/**
 * Search Jira issues using JQL
 */
async function searchJira(userId: string, query: string): Promise<SearchResult[]> {
    const tokenResult = await getAccessToken(userId, "atlassian")
    if (!tokenResult?.accessToken) return []

    const cloudId = await getJiraCloudId(tokenResult.accessToken)
    if (!cloudId) return []

    try {
        // Search using JQL with text matching
        const jql = encodeURIComponent(`text ~ "${query}" ORDER BY updated DESC`)
        const response = await fetch(
            `${JIRA_API_BASE}/ex/jira/${cloudId}/rest/api/3/search?jql=${jql}&maxResults=5`,
            {
                headers: {
                    Authorization: `Bearer ${tokenResult.accessToken}`,
                    Accept: "application/json",
                },
            }
        )

        if (!response.ok) return []

        const data = await response.json()
        return (data.issues || []).map((issue: any) => ({
            id: issue.id,
            source: "jira" as const,
            title: `${issue.key}: ${issue.fields?.summary || "Untitled"}`,
            description: issue.fields?.status?.name,
            url: `https://${cloudId}.atlassian.net/browse/${issue.key}`,
            timestamp: issue.fields?.updated,
        }))
    } catch (error) {
        console.error("[search] Jira search error:", error)
        return []
    }
}

/**
 * Search Slack messages
 */
async function searchSlack(userId: string, query: string): Promise<SearchResult[]> {
    const tokenResult = await getAccessToken(userId, "slack")
    if (!tokenResult?.accessToken) return []

    try {
        const response = await fetch(
            `${SLACK_API_BASE}/search.messages?query=${encodeURIComponent(query)}&count=5`,
            {
                headers: {
                    Authorization: `Bearer ${tokenResult.accessToken}`,
                    Accept: "application/json",
                },
            }
        )

        const data = await response.json()
        if (!data.ok) {
            console.error("[search] Slack search error:", data.error)
            return []
        }

        return (data.messages?.matches || []).map((msg: any) => ({
            id: msg.ts,
            source: "slack" as const,
            title: msg.text?.substring(0, 100) || "Message",
            description: msg.channel?.name ? `#${msg.channel.name}` : "Direct Message",
            url: msg.permalink,
            timestamp: msg.ts,
        }))
    } catch (error) {
        console.error("[search] Slack search error:", error)
        return []
    }
}

/**
 * Search Gmail messages
 */
async function searchGmail(userId: string, query: string): Promise<SearchResult[]> {
    const tokenResult = await getAccessToken(userId, "google")
    if (!tokenResult?.accessToken) return []

    try {
        // Search messages with query
        const response = await fetch(
            `${GOOGLE_GMAIL_API}/users/me/messages?q=${encodeURIComponent(query)}&maxResults=5`,
            {
                headers: {
                    Authorization: `Bearer ${tokenResult.accessToken}`,
                    Accept: "application/json",
                },
            }
        )

        if (!response.ok) return []

        const data = await response.json()
        const messages = data.messages || []

        // Fetch details for each message
        const results: SearchResult[] = []
        for (const msg of messages.slice(0, 5)) {
            const detailRes = await fetch(
                `${GOOGLE_GMAIL_API}/users/me/messages/${msg.id}?format=metadata&metadataHeaders=Subject&metadataHeaders=From`,
                {
                    headers: {
                        Authorization: `Bearer ${tokenResult.accessToken}`,
                        Accept: "application/json",
                    },
                }
            )

            if (detailRes.ok) {
                const detail = await detailRes.json()
                const subjectHeader = detail.payload?.headers?.find((h: any) => h.name === "Subject")
                const fromHeader = detail.payload?.headers?.find((h: any) => h.name === "From")

                results.push({
                    id: msg.id,
                    source: "gmail" as const,
                    title: subjectHeader?.value || "(No Subject)",
                    description: fromHeader?.value,
                    url: `https://mail.google.com/mail/u/0/#inbox/${msg.id}`,
                    timestamp: detail.internalDate,
                })
            }
        }

        return results
    } catch (error) {
        console.error("[search] Gmail search error:", error)
        return []
    }
}

/**
 * Global search across all connected services
 */
export async function globalSearch(userId: string, query: string): Promise<GlobalSearchResults> {
    if (!query.trim()) {
        return { jira: [], slack: [], gmail: [] }
    }

    const [jiraResult, slackResult, gmailResult] = await Promise.allSettled([
        searchJira(userId, query),
        searchSlack(userId, query),
        searchGmail(userId, query),
    ])

    return {
        jira: jiraResult.status === "fulfilled" ? jiraResult.value : [],
        slack: slackResult.status === "fulfilled" ? slackResult.value : [],
        gmail: gmailResult.status === "fulfilled" ? gmailResult.value : [],
    }
}
