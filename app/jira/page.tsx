import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { fetchJiraBoard } from "@/lib/jira"
import JiraBoard from "@/components/dashboard/jira-board"
import PageShell from "@/components/dashboard/page-shell"
import { fetchGoogleCalendar } from "@/lib/google"
import { CommandPalette } from "@/components/command-palette"

export default async function JiraPage() {
    const session = await auth()

    if (!session?.user?.id) {
        redirect("/login")
    }

    // Fetch real Jira board data
    const board = await fetchJiraBoard(session.user.id)

    // Fetch calendar events
    const events = await fetchGoogleCalendar(session.user.id)

    return (
        <>
            <CommandPalette />
            <PageShell activePage="jira" events={events}>
                <JiraBoard initialBoard={board} />
            </PageShell>
        </>
    )
}
