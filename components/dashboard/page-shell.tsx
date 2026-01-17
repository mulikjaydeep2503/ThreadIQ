"use client"

import { Sidebar } from "@/components/dashboard/sidebar"
import { CalendarSidebar } from "@/components/dashboard/calendar-sidebar"
import type { PageType } from "@/components/dashboard/dashboard-layout"
import type { CalendarEventData } from "@/lib/google"

interface PageShellProps {
    activePage: PageType
    events?: CalendarEventData[]
    children: React.ReactNode
}

export default function PageShell({ activePage, events = [], children }: PageShellProps) {
    // Navigation handled via links in sidebar now, so setActivePage can be a no-op
    const handleSetActivePage = (page: PageType) => {
        // Navigation is handled via href links in sidebar
        // This is just for the Gmail filter toggle on main page
        if (page === "gmail") {
            window.location.href = "/?page=gmail"
        }
    }

    return (
        <div className="dark flex h-screen overflow-hidden bg-slate-950">
            {/* Left Sidebar - Navigation */}
            <div className="w-[250px] border-r border-slate-800 bg-slate-900 scrollbar-thin overflow-y-auto">
                <Sidebar activePage={activePage} setActivePage={handleSetActivePage} />
            </div>

            {/* Center Column - Content */}
            <div className="flex-1 border-r border-slate-800 bg-slate-950 overflow-hidden">
                {children}
            </div>

            {/* Right Sidebar - Calendar */}
            <div className="w-[300px] bg-slate-900 border-l border-slate-800 scrollbar-thin overflow-y-auto">
                <CalendarSidebar events={events} />
            </div>
        </div>
    )
}
