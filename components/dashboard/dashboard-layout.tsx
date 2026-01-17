"use client"

import { useState } from "react"
import { Sidebar } from "./sidebar"
import { ActivityFeed } from "./activity-feed"
import { CalendarSidebar } from "./calendar-sidebar"
import { CommandPalette } from "@/components/command-palette"
import type { ActivityCard } from "@/lib/mock-activities"
import type { CalendarEventData } from "@/lib/google"

export type PageType = "all" | "jira" | "resources" | "gmail"

interface DashboardLayoutProps {
  activities?: ActivityCard[]
  events?: CalendarEventData[]
}

export function DashboardLayout({ activities = [], events = [] }: DashboardLayoutProps) {
  const [activePage, setActivePage] = useState<PageType>("all")

  return (
    <>
      {/* Command Palette - Global Search (Cmd+K) */}
      <CommandPalette />

      <div className="dark flex h-screen overflow-hidden bg-slate-950">
        {/* Left Sidebar - Navigation */}
        <div className="w-[250px] border-r border-slate-800 bg-slate-900 scrollbar-thin overflow-y-auto">
          <Sidebar activePage={activePage} setActivePage={setActivePage} />
        </div>

        {/* Center Column - Feed */}
        <div className="flex-1 border-r border-slate-800 bg-slate-950 overflow-hidden">
          <ActivityFeed activePage={activePage} activities={activities} />
        </div>

        {/* Right Sidebar - Calendar */}
        <div className="w-[300px] bg-slate-900 border-l border-slate-800 scrollbar-thin overflow-y-auto">
          <CalendarSidebar events={events} />
        </div>
      </div>
    </>
  )
}
