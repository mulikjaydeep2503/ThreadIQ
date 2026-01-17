"use client"

import { Button } from "@/components/ui/button"
import { CheckSquare, Bell, Zap, FolderOpen, Mail, Settings, LogOut } from "lucide-react"
import { logout } from "@/app/actions/logout"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import type { PageType } from "./dashboard-layout"

interface SidebarProps {
  activePage: PageType
  setActivePage: (page: PageType) => void
}

export function Sidebar({ activePage, setActivePage }: SidebarProps) {
  const navItems = [
    { icon: Bell, label: "All Updates", id: "all" as const, href: "/" },
    { icon: Zap, label: "Jira", id: "jira" as const, href: "/jira" },
    { icon: FolderOpen, label: "Resource Intake", id: "resources" as const, href: "/resources" },
    { icon: Mail, label: "Gmail", id: "gmail" as const, href: null },
  ]

  return (
    <div className="flex flex-col h-full bg-sidebar border-r border-sidebar-border">
      <div className="px-3 py-3 border-b border-sidebar-border">
        <Button
          variant="outline"
          className="w-full h-9 text-xs font-medium border-sidebar-border text-sidebar-foreground bg-sidebar-accent/50 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-all"
        >
          <CheckSquare className="w-3.5 h-3.5 mr-2" />
          Compose
        </Button>
      </div>

      <nav className="flex-1 overflow-y-auto p-2 space-y-1 scrollbar-thin">
        {navItems.map((item) => {
          const Icon = item.icon
          const isActive = activePage === item.id

          // If item has href, render as link
          if (item.href) {
            return (
              <a
                key={item.id}
                href={item.href}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200 ${isActive
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-md"
                  : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                  }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? "text-sidebar-primary-foreground" : "text-sidebar-foreground/70"}`} />
                {item.label}
              </a>
            )
          }

          // Otherwise render as button (state-based, e.g. Gmail filter)
          return (
            <button
              key={item.id}
              onClick={() => setActivePage(item.id)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200 ${isActive
                ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-md"
                : "text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50"
                }`}
            >
              <Icon className={`w-4 h-4 ${isActive ? "text-sidebar-primary-foreground" : "text-sidebar-foreground/70"}`} />
              {item.label}
            </button>
          )
        })}
      </nav>

      <div className="px-3 py-3 border-t border-sidebar-border">
        {/* Settings Link */}
        <a
          href="/settings"
          className="flex items-center gap-3 px-3 py-2.5 mb-1 rounded-md text-sm font-medium text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 transition-all duration-200"
        >
          <Settings className="w-4 h-4" />
          Settings
        </a>

        {/* Logout Button */}
        <form action={logout}>
          <button
            type="submit"
            className="w-full flex items-center gap-3 px-3 py-2.5 mb-2 rounded-md text-sm font-medium text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all duration-200"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </form>

        <div className="flex items-center gap-3 p-2 rounded-md hover:bg-sidebar-accent/50 transition-colors cursor-pointer">
          <Avatar className="h-8 w-8 border border-sidebar-border">
            <AvatarImage src="https://api.dicebear.com/7.x/avataaars/svg?seed=Developer" />
            <AvatarFallback>DV</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-xs font-medium text-sidebar-foreground truncate">Alex Developer</p>
            <p className="text-xs text-sidebar-foreground/60 truncate">alex@company.dev</p>
          </div>
        </div>
      </div>
    </div>
  )
}
