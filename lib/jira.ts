import { getAccessToken } from "@/lib/tokens"
import type { ActivityCard } from "@/lib/mock-activities"

const JIRA_API_BASE = "https://api.atlassian.com"

interface JiraIssue {
    id: string
    key: string
    fields: {
        summary: string
        status: { name: string; id: string }
        priority: { name: string }
        updated: string
        assignee?: { displayName: string }
    }
}

interface JiraCloudResource {
    id: string
    url: string
    name: string
}

export interface JiraBoardIssue {
    id: string
    key: string
    title: string
    status: string
    statusId: string
    priority?: string
    assignee?: string
    updated: string
}

export interface JiraBoard {
    toDo: JiraBoardIssue[]
    inProgress: JiraBoardIssue[]
    done: JiraBoardIssue[]
}

/**
 * Fetches the user's accessible Jira Cloud sites.
 */
export async function getJiraCloudId(accessToken: string): Promise<string | null> {
    try {
        const response = await fetch(`${JIRA_API_BASE}/oauth/token/accessible-resources`, {
            headers: {
                Authorization: `Bearer ${accessToken}`,
                Accept: "application/json",
            },
        })

        if (!response.ok) {
            console.error("[jira] Failed to fetch cloud resources:", await response.text())
            return null
        }

        const resources: JiraCloudResource[] = await response.json()

        if (resources.length === 0) {
            console.log("[jira] No accessible Jira sites found")
            return null
        }

        // Return the first available cloud ID
        return resources[0].id
    } catch (error) {
        console.error("[jira] Error fetching cloud ID:", error)
        return null
    }
}

/**
 * Fetches Jira board with issues grouped by status (To Do, In Progress, Done)
 */
export async function fetchJiraBoard(userId: string): Promise<JiraBoard> {
    const tokenResult = await getAccessToken(userId, "atlassian")

    const emptyBoard: JiraBoard = { toDo: [], inProgress: [], done: [] }

    if (!tokenResult) {
        console.log("[jira] No token available for Jira board")
        return emptyBoard
    }

    const cloudId = await getJiraCloudId(tokenResult.accessToken)
    if (!cloudId) {
        return emptyBoard
    }

    try {
        // Fetch issues assigned to current user using new /search/jql API
        const response = await fetch(
            `${JIRA_API_BASE}/ex/jira/${cloudId}/rest/api/3/search/jql`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${tokenResult.accessToken}`,
                    Accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    jql: "assignee = currentUser() ORDER BY updated DESC",
                    maxResults: 50,
                    fields: ["summary", "status", "priority", "assignee", "updated"],
                }),
            }
        )

        if (!response.ok) {
            console.error("[jira] Failed to fetch board issues:", await response.text())
            return emptyBoard
        }

        const data = await response.json()
        console.log("[jira] Board API response:", JSON.stringify(data, null, 2))
        const issues: JiraIssue[] = data.issues || []
        console.log("[jira] Found", issues.length, "issues for board")

        // Group issues by status category
        const board: JiraBoard = { toDo: [], inProgress: [], done: [] }

        for (const issue of issues) {
            // Skip issues without fields
            if (!issue.fields) continue

            const jiraIssue: JiraBoardIssue = {
                id: issue.id,
                key: issue.key,
                title: issue.fields.summary || "Untitled Issue",
                status: issue.fields.status?.name || "Unknown",
                statusId: issue.fields.status?.id || "",
                priority: issue.fields.priority?.name,
                assignee: issue.fields.assignee?.displayName,
                updated: issue.fields.updated || new Date().toISOString(),
            }

            // Map status to columns (this is a simple heuristic, adjust as needed)
            const statusLower = (issue.fields.status?.name || "").toLowerCase()
            if (statusLower.includes("done") || statusLower.includes("complete") || statusLower.includes("closed")) {
                board.done.push(jiraIssue)
            } else if (statusLower.includes("progress") || statusLower.includes("review") || statusLower.includes("testing")) {
                board.inProgress.push(jiraIssue)
            } else {
                board.toDo.push(jiraIssue)
            }
        }

        return board
    } catch (error) {
        console.error("[jira] Error fetching board:", error)
        return emptyBoard
    }
}

/**
 * Fetches Jira issues and maps them to ActivityCard format for dashboard feed
 */
export async function fetchJiraIssues(userId: string): Promise<ActivityCard[]> {
    const tokenResult = await getAccessToken(userId, "atlassian")

    if (!tokenResult) {
        console.log("[jira] No token available")
        return []
    }

    const cloudId = await getJiraCloudId(tokenResult.accessToken)
    if (!cloudId) {
        return []
    }

    try {
        // Simple JQL query: issues assigned to current user, ordered by priority
        const response = await fetch(
            `${JIRA_API_BASE}/ex/jira/${cloudId}/rest/api/3/search/jql`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${tokenResult.accessToken}`,
                    Accept: "application/json",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    jql: "assignee = currentUser() ORDER BY priority DESC",
                    maxResults: 10,
                }),
            }
        )

        if (!response.ok) {
            console.error("[jira] Failed to fetch issues:", await response.text())
            return []
        }

        const data = await response.json()
        const issues: JiraIssue[] = data.issues || []

        return issues
            .filter((issue) => issue.fields) // Filter out issues without fields
            .map((issue, index) => ({
                id: 1000 + index,
                externalId: issue.key,
                source: "jira" as const,
                ticketKey: issue.key,
                title: issue.fields?.summary || "Untitled Issue",
                status: (issue.fields?.status?.name || "Unknown") as any,
                priority: (issue.fields?.priority?.name || "Medium") as any,
                timestamp: issue.fields?.updated ? formatJiraTimestamp(issue.fields.updated) : "Unknown",
                unread: false,
            }))
    } catch (error) {
        console.error("[jira] Error fetching issues:", error)
        return []
    }
}

function formatJiraTimestamp(updated: string): string {
    const date = new Date(updated)
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    return `${diffDays}d ago`
}
