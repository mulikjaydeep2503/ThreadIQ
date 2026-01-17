import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { fetchSlackThreads } from "@/lib/slack"
import SlackThreads from "@/components/dashboard/slack-threads"
import PageShell from "@/components/dashboard/page-shell"
import { fetchGoogleCalendar } from "@/lib/google"
import { CommandPalette } from "@/components/command-palette"

export default async function SlackPage() {
    const session = await auth()

    if (!session?.user?.id) {
        redirect("/login")
    }

    // Fetch real Slack threads with mentions
    const threads = await fetchSlackThreads(session.user.id)

    // Fetch calendar events
    const events = await fetchGoogleCalendar(session.user.id)

    return (
        <>
            <CommandPalette />
            <PageShell activePage="slack" events={events}>
                <SlackThreads threads={threads} />
            </PageShell>
        </>
    )
}
