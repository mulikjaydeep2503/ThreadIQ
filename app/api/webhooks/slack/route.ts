import { revalidatePath } from "next/cache"
import crypto from "crypto"

const SLACK_SIGNING_SECRET = process.env.SLACK_SIGNING_SECRET || ""

/**
 * Verifies the Slack request signature to ensure authenticity.
 */
function verifySlackSignature(
    signature: string,
    timestamp: string,
    body: string
): boolean {
    if (!SLACK_SIGNING_SECRET) {
        console.warn("[slack-webhook] SLACK_SIGNING_SECRET not configured, skipping verification")
        return true // Allow in development, but log warning
    }

    const sigBasestring = `v0:${timestamp}:${body}`
    const hmac = crypto.createHmac("sha256", SLACK_SIGNING_SECRET)
    hmac.update(sigBasestring)
    const expectedSignature = `v0=${hmac.digest("hex")}`

    return crypto.timingSafeEqual(
        Buffer.from(signature),
        Buffer.from(expectedSignature)
    )
}

export async function POST(req: Request) {
    const rawBody = await req.text()
    const body = JSON.parse(rawBody)

    // Get Slack signature headers
    const signature = req.headers.get("x-slack-signature") || ""
    const timestamp = req.headers.get("x-slack-request-timestamp") || ""

    // Verify signature (skip if secret not configured)
    if (SLACK_SIGNING_SECRET && !verifySlackSignature(signature, timestamp, rawBody)) {
        console.error("[slack-webhook] Invalid signature")
        return new Response("Invalid signature", { status: 401 })
    }

    // 1. Handle URL Verification Challenge (Slack App setup)
    if (body.type === "url_verification") {
        console.log("[slack-webhook] Responding to URL verification challenge")
        return new Response(body.challenge, { status: 200 })
    }

    // 2. Handle Event Callbacks
    if (body.type === "event_callback") {
        const event = body.event

        console.log("[slack-webhook] Received event:", event?.type)

        // Handle new DM messages
        if (event?.type === "message" && event?.channel_type === "im") {
            console.log("[slack-webhook] New DM received, revalidating dashboard")
            revalidatePath("/")
        }

        // Handle message updates
        if (event?.type === "message" && event?.subtype === "message_changed") {
            console.log("[slack-webhook] Message updated, revalidating dashboard")
            revalidatePath("/")
        }
    }

    return new Response("OK", { status: 200 })
}
