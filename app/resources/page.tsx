import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { ResourceIntake } from "@/components/dashboard/resource-intake"
import PageShell from "@/components/dashboard/page-shell"
import { fetchGoogleCalendar } from "@/lib/google"
import { CommandPalette } from "@/components/command-palette"

export default async function ResourcesPage() {
    const session = await auth()

    if (!session?.user?.id) {
        redirect("/login")
    }

    // Fetch calendar events for the sidebar
    const events = await fetchGoogleCalendar(session.user.id)

    return (
        <>
            <CommandPalette />
            <PageShell activePage="resources" events={events}>
                <ResourceIntake />
            </PageShell>
        </>
    )
}
