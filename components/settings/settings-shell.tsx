"use client"

import { Sidebar } from "@/components/dashboard/sidebar"
import type { PageType } from "@/components/dashboard/dashboard-layout"

interface SettingsShellProps {
    children: React.ReactNode
}

export default function SettingsShell({ children }: SettingsShellProps) {
    // We can just use a no-op or local state here. 
    // Since we are on /settings, the sidebar acts more like a static nav for now.
    // Ideally, clicking links in Sidebar should navigate, but Sidebar uses state.
    // For this fix, we will just provide the required props.

    const handleSetActivePage = (page: PageType) => {
        // If we wanted to support navigation back to dashboard sections from here:
        if (page !== "all") {
            window.location.href = `/?page=${page}` // Simple fallback or useRouter
        } else {
            window.location.href = "/"
        }
    }

    return (
        <div className="dark flex h-screen overflow-hidden bg-slate-950">
            <div className="w-[250px] border-r border-slate-800 bg-slate-900 scrollbar-thin overflow-y-auto">
                <Sidebar activePage="all" setActivePage={handleSetActivePage} />
            </div>
            <div className="flex-1 overflow-y-auto bg-slate-950">
                {children}
            </div>
        </div>
    )
}
