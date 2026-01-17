import { revalidatePath } from "next/cache"
import crypto from "crypto"

const JIRA_WEBHOOK_SECRET = process.env.JIRA_WEBHOOK_SECRET || ""

/**
 * Verifies Jira webhook signature if secret is configured.
 * Note: Jira Cloud webhooks can be configured with a secret for HMAC verification.
 */
function verifyJiraSignature(
    signature: string | null,
    body: string
): boolean {
    if (!JIRA_WEBHOOK_SECRET) {
        // No secret configured, allow all requests (log warning)
        console.warn("[jira-webhook] JIRA_WEBHOOK_SECRET not configured, skipping verification")
        return true
    }

    if (!signature) {
        console.error("[jira-webhook] No signature provided")
        return false
    }

    const hmac = crypto.createHmac("sha256", JIRA_WEBHOOK_SECRET)
    hmac.update(body)
    const expectedSignature = hmac.digest("hex")

    try {
        return crypto.timingSafeEqual(
            Buffer.from(signature),
            Buffer.from(expectedSignature)
        )
    } catch {
        return false
    }
}

export async function POST(req: Request) {
    const rawBody = await req.text()

    // Get optional Jira signature header
    const signature = req.headers.get("x-atlassian-webhook-signature")

    // Verify signature if secret is configured
    if (JIRA_WEBHOOK_SECRET && !verifyJiraSignature(signature, rawBody)) {
        console.error("[jira-webhook] Invalid signature")
        return new Response("Invalid signature", { status: 401 })
    }

    let body
    try {
        body = JSON.parse(rawBody)
    } catch {
        console.error("[jira-webhook] Invalid JSON body")
        return new Response("Invalid JSON", { status: 400 })
    }

    const webhookEvent = body.webhookEvent || body.issue_event_type_name

    console.log("[jira-webhook] Received event:", webhookEvent)

    // Handle relevant Jira events
    const relevantEvents = [
        "jira:issue_created",
        "jira:issue_updated",
        "jira:issue_deleted",
        "issue_created",
        "issue_updated",
        "issue_assigned",
        "comment_created",
    ]

    if (relevantEvents.some((e) => webhookEvent?.includes(e))) {
        console.log("[jira-webhook] Relevant event, revalidating dashboard")
        revalidatePath("/")
    }

    return new Response("OK", { status: 200 })
}
