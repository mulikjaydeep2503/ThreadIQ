import { getAccessToken } from "@/lib/tokens"
import type { ActivityCard } from "@/lib/mock-activities"

const GOOGLE_CALENDAR_API = "https://www.googleapis.com/calendar/v3"
const GOOGLE_GMAIL_API = "https://gmail.googleapis.com/gmail/v1"

interface CalendarEvent {
    id: string
    summary: string
    start: { dateTime?: string; date?: string }
    end: { dateTime?: string; date?: string }
    htmlLink: string
    location?: string
    conferenceData?: {
        entryPoints?: Array<{
            entryPointType: string
            uri: string
            label?: string
        }>
    }
}

interface GmailMessage {
    id: string
    threadId: string
    snippet: string
    payload: {
        headers: Array<{ name: string; value: string }>
        body?: { data?: string }
        parts?: Array<{
            mimeType: string
            body?: { data?: string }
            parts?: Array<{
                mimeType: string
                body?: { data?: string }
            }>
        }>
    }
    internalDate: string
}

export interface CalendarEventData {
    id: string
    title: string
    startTime: Date
    endTime: Date
    isCurrent: boolean
    meetingLink?: string
    htmlLink: string
    location?: string
}

/**
 * Fetches today's calendar events.
 */
export async function fetchGoogleCalendar(userId: string): Promise<CalendarEventData[]> {
    const tokenResult = await getAccessToken(userId, "google")

    if (!tokenResult) {
        console.log("[google] No token available for calendar")
        return []
    }

    try {
        const now = new Date()
        const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())
        const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000)

        const params = new URLSearchParams({
            timeMin: startOfDay.toISOString(),
            timeMax: endOfDay.toISOString(),
            singleEvents: "true",
            orderBy: "startTime",
            maxResults: "10",
        })

        const response = await fetch(
            `${GOOGLE_CALENDAR_API}/calendars/primary/events?${params}`,
            {
                headers: {
                    Authorization: `Bearer ${tokenResult.accessToken}`,
                },
                cache: 'no-store', // Always fetch fresh data
            }
        )

        if (!response.ok) {
            console.error("[google] Failed to fetch calendar:", await response.text())
            return []
        }

        const data = await response.json()
        console.log("[google] Calendar API response:", JSON.stringify(data, null, 2))
        const events: CalendarEvent[] = data.items || []
        console.log("[google] Found", events.length, "calendar events")

        return events.map((event) => {
            const startTime = new Date(event.start.dateTime || event.start.date || now)
            const endTime = new Date(event.end.dateTime || event.end.date || now)
            const isCurrent = now >= startTime && now <= endTime

            // Extract meeting link from conferenceData (Google Meet, Zoom, etc.)
            let meetingLink: string | undefined
            if (event.conferenceData?.entryPoints) {
                const videoEntry = event.conferenceData.entryPoints.find(
                    ep => ep.entryPointType === "video"
                )
                meetingLink = videoEntry?.uri
            }

            return {
                id: event.id,
                title: event.summary || "Untitled Event",
                startTime,
                endTime,
                isCurrent,
                meetingLink,
                htmlLink: event.htmlLink,
                location: event.location,
            }
        })
    } catch (error) {
        console.error("[google] Error fetching calendar:", error)
        return []
    }
}

/**
 * Fetches recent Gmail messages.
 */
/**
 * Fetches recent Gmail messages, optionally filtered by sender.
 * @param filterFromEmail Optional email address to filter by (searches both name and address)
 */
export async function fetchGmailMessages(userId: string, filterFromEmail?: string): Promise<ActivityCard[]> {
    const tokenResult = await getAccessToken(userId, "google")

    if (!tokenResult) {
        console.log("[google] No token available for Gmail")
        return []
    }

    try {
        // Construct query: unread messages + optional sender filter
        let query = "is:unread"
        if (filterFromEmail && filterFromEmail.trim() !== "") {
            query += ` from:${filterFromEmail.trim()}`
        }

        // Fetch list of recent messages
        // maxResults=10 to find enough relevant ones if filtered
        const listResponse = await fetch(
            `${GOOGLE_GMAIL_API}/users/me/messages?maxResults=10&q=${encodeURIComponent(query)}`,
            {
                headers: {
                    Authorization: `Bearer ${tokenResult.accessToken}`,
                },
            }
        )

        if (!listResponse.ok) {
            console.error("[google] Failed to list messages:", await listResponse.text())
            return []
        }

        const listData = await listResponse.json()
        const messageIds: Array<{ id: string }> = listData.messages || []

        // Fetch details for each message
        const activities: ActivityCard[] = []

        // Limit detail fetches to 5
        for (const msg of messageIds.slice(0, 5)) {
            const detailResponse = await fetch(
                `${GOOGLE_GMAIL_API}/users/me/messages/${msg.id}?format=full`,
                {
                    headers: {
                        Authorization: `Bearer ${tokenResult.accessToken}`,
                    },
                }
            )

            if (!detailResponse.ok) continue

            const detail: GmailMessage = await detailResponse.json()

            const fromHeader = detail.payload.headers.find((h) => h.name === "From")
            const subjectHeader = detail.payload.headers.find((h) => h.name === "Subject")

            // Parse sender name and email from "Name <email>" format
            const fromValue = fromHeader?.value || "Unknown"
            let senderName = fromValue
            let senderEmail = ""

            if (fromValue.includes("<")) {
                const parts = fromValue.split("<")
                senderName = parts[0].trim().replace(/"/g, "")
                senderEmail = parts[1]?.replace(">", "").trim() || ""
            } else if (fromValue.includes("@")) {
                senderEmail = fromValue
                senderName = fromValue.split("@")[0]
            }

            // Extract plain text body from message
            let body = ""
            try {
                body = extractPlainTextBody(detail.payload)
            } catch {
                body = detail.snippet || ""
            }

            // Generate Gmail link
            const gmailLink = `https://mail.google.com/mail/u/0/#inbox/${msg.id}`

            activities.push({
                id: 3000 + activities.length,
                externalId: detail.threadId || msg.id, // Store Thread ID
                source: "gmail" as const,
                senderName,
                senderEmail,
                subject: subjectHeader?.value || "(No Subject)",
                body,
                gmailLink,
                timestamp: formatGmailTimestamp(detail.internalDate),
                unread: true,
            })
        }

        return activities
    } catch (error) {
        console.error("[google] Error fetching Gmail:", error)
        return []
    }
}

// Helper to extract plain text body from Gmail message payload
function extractPlainTextBody(payload: GmailMessage["payload"]): string {
    // Check if body is directly in payload
    if (payload.body?.data) {
        return decodeBase64Url(payload.body.data)
    }

    // Check parts for text/plain
    if (payload.parts) {
        for (const part of payload.parts) {
            if (part.mimeType === "text/plain" && part.body?.data) {
                return decodeBase64Url(part.body.data)
            }
            // Check nested parts (multipart/alternative)
            if (part.parts) {
                for (const nestedPart of part.parts) {
                    if (nestedPart.mimeType === "text/plain" && nestedPart.body?.data) {
                        return decodeBase64Url(nestedPart.body.data)
                    }
                }
            }
        }
    }

    return ""
}

// Decode base64url encoded string (Gmail uses URL-safe base64)
function decodeBase64Url(data: string): string {
    // Replace URL-safe characters
    const base64 = data.replace(/-/g, "+").replace(/_/g, "/")
    // Decode
    try {
        return Buffer.from(base64, "base64").toString("utf-8")
    } catch {
        return ""
    }
}

function formatGmailTimestamp(internalDate: string): string {
    const date = new Date(parseInt(internalDate, 10))
    const now = new Date()
    const diffMs = now.getTime() - date.getTime()
    const diffMins = Math.floor(diffMs / 60000)
    const diffHours = Math.floor(diffMins / 60)
    const diffDays = Math.floor(diffHours / 24)

    if (diffMins < 60) return `${diffMins}m ago`
    if (diffHours < 24) return `${diffHours}h ago`
    return `${diffDays}d ago`
}
