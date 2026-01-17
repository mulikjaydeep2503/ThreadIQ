import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { getConnectionStatus } from "@/app/actions/connections"
import SettingsContent from "@/components/settings/settings-content"
import SettingsShell from "@/components/settings/settings-shell"

export default async function SettingsPage() {
    const session = await auth()

    if (!session?.user?.id) {
        redirect("/login")
    }

    const status = await getConnectionStatus()

    return (
        <SettingsShell>
            <SettingsContent
                initialConnections={status}
                user={{
                    name: session.user.name,
                    email: session.user.email,
                    image: session.user.image
                }}
            />
        </SettingsShell>
    )
}
