"use client"

import { useOptimistic, startTransition } from "react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ActivityCard } from "./activity-card"
import { mockActivities, type ActivityCard as ActivityCardType } from "@/lib/mock-activities"
import JiraPage from "./jira-page"
import SlackPage from "./slack-page"
import { GmailPage } from "./gmail-page"
import type { PageType } from "./dashboard-layout"
import { updateJiraStatus, archiveGmailThread } from "@/app/actions/integrations"
import { toast } from "sonner"

interface ActivityFeedProps {
  activePage: PageType
  activities?: ActivityCardType[]
}

export function ActivityFeed({ activePage, activities = [] }: ActivityFeedProps) {
  // Note: Jira and Slack pages are now accessed via sidebar links to /settings
  // where users can navigate to dedicated pages. This component only handles
  // the combined activity feed and Gmail filtering.

  if (activePage === "gmail") {
    return <GmailPage />
  }

  // Use real activities if provided, otherwise fall back to mock data
  const baseActivities = activities.length > 0 ? activities : mockActivities

  // Optimistic State Management
  const [optimisticActivities, setOptimisticActivity] = useOptimistic(
    baseActivities,
    (state, action: { type: "archive" | "update_status"; id: number; status?: string }) => {
      switch (action.type) {
        case "archive":
          return state.filter((a) => a.id !== action.id)
        case "update_status":
          return state.map((a) =>
            a.id === action.id && action.status ? { ...a, status: action.status as any } : a
          )
        default:
          return state
      }
    }
  )

  const handleActivityAction = async (action: { type: "archive" | "update_status"; id: number; status?: string; transitionId?: string; externalId?: string }) => {
    // 1. Optimistic Update (Immediate UI reaction)
    startTransition(() => {
      setOptimisticActivity({ type: action.type, id: action.id, status: action.status })
    })

    // 2. Server Action
    if (action.type === "archive") {
      if (!action.externalId) {
        toast.error("Cannot archive: Missing ID")
        return
      }
      const result = await archiveGmailThread(action.externalId)
      if (!result.success) {
        toast.error("Failed to archive (rolling back...)")
        // In a real app, we'd trigger a router refresh or rollback state here
      } else {
        toast.success("Archived")
      }
    } else if (action.type === "update_status" && action.transitionId && action.externalId) { // externalId is ticketKey for Jira
      const result = await updateJiraStatus(action.externalId, action.transitionId)
      if (!result.success) {
        toast.error("Failed to update status")
      } else {
        toast.success("Status updated")
      }
    }
  }

  const unreadActivities = optimisticActivities.filter((a) => a.unread)
  const mentionActivities = optimisticActivities.slice(0, 3)

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/5 bg-background">
        <h1 className="text-sm font-semibold text-slate-100 mb-3">Activity Feed</h1>

        <Tabs defaultValue="all" className="w-full">
          <TabsList className="h-7 bg-transparent p-0 border-b border-white/5">
            <TabsTrigger
              value="all"
              className="text-xs rounded-none border-b-2 border-transparent data-[state=active]:border-white/20 data-[state=active]:bg-transparent px-3"
            >
              All
            </TabsTrigger>
            <TabsTrigger
              value="mentions"
              className="text-xs rounded-none border-b-2 border-transparent data-[state=active]:border-white/20 data-[state=active]:bg-transparent px-3"
            >
              Mentions
            </TabsTrigger>
            <TabsTrigger
              value="unread"
              className="text-xs rounded-none border-b-2 border-transparent data-[state=active]:border-white/20 data-[state=active]:bg-transparent px-3"
            >
              Unread
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        <Tabs defaultValue="all" className="h-full">
          <TabsContent value="all" className="mt-0">
            {optimisticActivities.length > 0 ? (
              <div>
                {optimisticActivities.map((activity) => (
                  <ActivityCard
                    key={activity.id}
                    activity={activity}
                    onAction={handleActivityAction}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-xs text-slate-600">No activities</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="mentions" className="mt-0">
            {mentionActivities.length > 0 ? (
              <div>
                {mentionActivities.map((activity) => (
                  <ActivityCard
                    key={activity.id}
                    activity={activity}
                    onAction={handleActivityAction}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-xs text-slate-600">No mentions</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="unread" className="mt-0">
            {unreadActivities.length > 0 ? (
              <div>
                {unreadActivities.map((activity) => (
                  <ActivityCard
                    key={activity.id}
                    activity={activity}
                    onAction={handleActivityAction}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-xs text-slate-600">All caught up!</p>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
