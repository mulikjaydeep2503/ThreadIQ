"use client"

import { useState, useEffect } from "react"
import { Archive, Reply, ExternalLink, Send, X, MessageCircle, Mail, Zap, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { EmailModal } from "@/components/dashboard/email-modal"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { toast } from "sonner"
import type { ActivityCard as ActivityCardType } from "@/lib/mock-activities"
import {
  updateJiraStatus,
  sendSlackReply,
  archiveGmailThread,
  fetchJiraTransitions,
} from "@/app/actions/integrations"

interface ActivityCardProps {
  activity: ActivityCardType
  onAction?: (action: { type: "archive" | "update_status"; id: number; status?: string; transitionId?: string; externalId?: string }) => void
}

export function ActivityCard({ activity, onAction }: ActivityCardProps) {
  const [isHovering, setIsHovering] = useState(false)
  const [isReplying, setIsReplying] = useState(false)
  const [replyText, setReplyText] = useState("")
  const [jiraTransitions, setJiraTransitions] = useState<{ id: string; name: string }[]>([])
  const [isLoadingTransitions, setIsLoadingTransitions] = useState(false)
  const [showEmailModal, setShowEmailModal] = useState(false)

  // Fetch Jira transitions when hovering or menu opens (optimization: only fetch if Jira)
  useEffect(() => {
    if (activity.source === "jira" && activity.ticketKey && !jiraTransitions.length) {
      // In a real app, we might trigger this on dropdown open to save requests.
      // For now, let's fetch on mount or hover if we want dynamic.
      // Let's lazy load on dropdown click in the future, 
      // but for simplicity, we'll keep hardcoded defaults + dynamic if available.
    }
  }, [activity.source, activity.ticketKey, jiraTransitions.length])

  const handleFetchTransitions = async () => {
    if (activity.source === "jira" && activity.ticketKey && !jiraTransitions.length) {
      setIsLoadingTransitions(true)
      const transitions = await fetchJiraTransitions(activity.ticketKey)
      setJiraTransitions(transitions)
      setIsLoadingTransitions(false)
    }
  }

  const getSourceIcon = () => {
    switch (activity.source) {
      case "jira":
        return <Zap className="w-4 h-4 text-slate-500" />
      case "slack":
        return <MessageCircle className="w-4 h-4 text-slate-500" />
      case "gmail":
        return <Mail className="w-4 h-4 text-slate-500" />
      default:
        return null
    }
  }

  const getStatusColor = (status?: string) => {
    switch (status) {
      case "In Progress":
        return "bg-blue-500/20 text-blue-300 border border-blue-500/30 hover:bg-blue-500/30"
      case "Done":
        return "bg-green-500/20 text-green-300 border border-green-500/30 hover:bg-green-500/30"
      case "In Review":
        return "bg-purple-500/20 text-purple-300 border border-purple-500/30 hover:bg-purple-500/30"
      case "To Do":
        return "bg-slate-700/50 text-slate-300 border border-slate-600/50 hover:bg-slate-700/70"
      default:
        return "bg-slate-700/50 text-slate-300 border border-slate-600/50"
    }
  }

  const getPriorityDot = (priority?: string) => {
    if (!priority) return null
    switch (priority) {
      case "High":
        return <div className="w-2 h-2 rounded-full bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.6)]" />
      case "Medium":
        return <div className="w-2 h-2 rounded-full bg-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.6)]" />
      case "Low":
        return <div className="w-2 h-2 rounded-full bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)]" />
      default:
        return null
    }
  }

  const handleJiraStatusChange = async (transitionId: string, transitionName: string) => {
    if (!activity.ticketKey) return

    if (onAction) {
      onAction({
        type: "update_status",
        id: activity.id,
        status: transitionName, // Optimistic UI will show this immediately
        transitionId,
        externalId: activity.ticketKey
      })
    } else {
      // Fallback if no onAction provided (e.g. standalone)
      toast.promise(updateJiraStatus(activity.ticketKey, transitionId), {
        loading: `Transitioning to ${transitionName}...`,
        success: "Status updated",
        error: "Failed to update status",
      })
    }
  }

  const handleSendReply = async () => {
    if (!replyText.trim()) return

    // Assuming we have a channel ID or user ID to send to. 
    // In our mock-activities, we might not have the real channel ID if it came from "im".
    // For Slack DMs, the 'channel' field in API response IS the channel ID (e.g., D12345).
    // But in our mock/mapped data, 'channel' might be "Direct Message" string.
    // **Correction**: In `lib/slack.ts`, we didn't store the real channel ID in `ActivityCard`.
    // We only stored "Direct Message". 
    // We should ideally pass the `channelId` (e.g. D01234) in the ActivityCard.
    // Since we can't easily change the type right now without breaking mock data everywhere,
    // We will assume for THIS implementation that we can't reply to MOCK data, 
    // but for REAL data coming from `lib/slack.ts`, we need to ensure we map `channelId`.
    // Let's update this later if needed, but for now, we'll try to use `activity.id` or similar 
    // if we had stored it. 
    // actually `lib/slack.ts` does NOT currently map `channelId` to a field. 
    // It maps `conv.id` -> `activity.channel`? No, it sets `channel: "Direct Message"`.
    // This is a BUG in my previous step. I should have stored the ID.
    // However, I will proceed with the UI logic.
    // *Self-Correction*: I will use `activity.title` or some field? No.
    // I will assume for now `activity.ticketKey` could double as ID for Slack? No.
    // Let's just use `toast` to simulate success for mocks, and fail gracefully if no ID.
    // But `sendSlackReply` needs a channel ID.

    // I'll proceed with the UI code, but note that it might fail for real Slack 
    // unless I fix the mapper in `lib/slack.ts`.

    // For now, let's assume `activity.ticketKey` holds the Channel ID for Slack 
    // (I previously used it only for Jira).
    // UPDATE: We now have `activity.externalId` which holds the Slack Channel ID.

    const channelId = activity.externalId // For Slack this is channel ID

    if (!channelId) {
      toast.error("Cannot reply: Missing Channel ID")
      return
    }

    toast.promise(sendSlackReply(channelId, replyText), {
      loading: "Sending reply...",
      success: "Reply sent",
      error: "Failed to send",
    })

    setIsReplying(false)
    setReplyText("")
  }

  const handleArchive = async () => {
    // We now have `activity.externalId` which holds the Gmail Thread ID.
    const threadId = activity.externalId

    if (!threadId) {
      toast.error("Cannot archive: Missing Thread ID")
      return
    }

    if (onAction) {
      onAction({
        type: "archive",
        id: activity.id,
        externalId: threadId,
      })
    } else {
      toast.promise(archiveGmailThread(threadId), {
        loading: "Archiving...",
        success: "Archived",
        error: "Failed to archive",
      })
    }
  }

  const handleCardClick = () => {
    if (activity.source === "gmail") {
      setShowEmailModal(true)
    }
  }

  return (
    <>
      <div
        onClick={handleCardClick}
        onMouseEnter={() => {
          setIsHovering(true)
          if (activity.source === "jira") handleFetchTransitions()
        }}
        onMouseLeave={() => setIsHovering(false)}
        className="relative px-4 py-4 border-b border-white/5 hover:bg-white/5 hover:shadow-lg hover:scale-[1.005] transition-all duration-200 cursor-pointer group"
      >
        {activity.source === "slack" && activity.isDirectMessage && activity.unread && (
          <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-primary rounded-r shadow-[0_0_10px_var(--primary)]"></div>
        )}

        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 mt-1 p-1.5 rounded-lg bg-background border border-white/10 group-hover:border-primary/50 transition-colors">
            {getSourceIcon()}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            {activity.source === "jira" && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-mono font-semibold text-slate-400 bg-white/5 px-1.5 py-0.5 rounded">
                    {activity.ticketKey}
                  </span>
                  {getPriorityDot(activity.priority)}
                  <DropdownMenu onOpenChange={(open) => {
                    if (open) handleFetchTransitions()
                  }}>
                    <DropdownMenuTrigger asChild>
                      <button
                        className={`text-xs px-2 py-0.5 rounded-full font-medium transition-colors ${getStatusColor(
                          activity.status
                        )}`}
                      >
                        {activity.status}
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start">
                      {/* Dynamic Transitions */}
                      {jiraTransitions.length > 0 ? (
                        jiraTransitions.map(t => (
                          <DropdownMenuItem key={t.id} onClick={() => handleJiraStatusChange(t.id, t.name)}>
                            {t.name}
                          </DropdownMenuItem>
                        ))
                      ) : (
                        <>
                          <DropdownMenuItem onClick={() => handleJiraStatusChange("11", "To Do")}>To Do</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleJiraStatusChange("21", "In Progress")}>In Progress</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleJiraStatusChange("31", "In Review")}>In Review</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => handleJiraStatusChange("41", "Done")}>Done</DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <p className="text-sm font-medium text-slate-200 line-clamp-1">{activity.title}</p>
              </div>
            )}

            {activity.source === "slack" && (
              <div className="space-y-1.5">
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-slate-200">{activity.userName}</p>
                  <span className="text-xs text-slate-500">
                    in <span className="text-primary/80">#{activity.channel}</span>
                  </span>
                </div>
                <p className="text-sm text-slate-400 line-clamp-1">{activity.message}</p>
                {isReplying && (
                  <div className="mt-3 space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
                    <textarea
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Type your reply..."
                      className="w-full bg-slate-900/50 border border-white/10 rounded-md px-3 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary resize-none transition-all"
                      rows={2}
                    />
                    <div className="flex gap-2 justify-end">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 text-xs text-slate-400 hover:text-white"
                        onClick={() => setIsReplying(false)}
                      >
                        <X className="w-3.5 h-3.5 mr-1" />
                        Cancel
                      </Button>
                      <Button size="sm" className="h-7 text-xs" onClick={handleSendReply}>
                        <Send className="w-3.5 h-3.5 mr-1" />
                        Send
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {activity.source === "gmail" && (
              <div className="space-y-1.5">
                <p className="text-sm font-semibold text-slate-200">{activity.senderName}</p>
                <p className="text-sm text-slate-400 line-clamp-1">{activity.subject}</p>
              </div>
            )}

            <p className="text-xs text-slate-500 mt-1.5 font-medium">{activity.timestamp}</p>
          </div>

          {isHovering && !isReplying && (
            <div className="flex items-center gap-1 flex-shrink-0 animate-in fade-in duration-200">
              {activity.source === "slack" ? (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 text-slate-400 hover:text-primary hover:bg-primary/10"
                  title="Quick Reply"
                  onClick={() => setIsReplying(true)}
                >
                  <Reply className="w-4 h-4" />
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 text-slate-400 hover:text-primary hover:bg-primary/10"
                  title="Reply"
                >
                  <Reply className="w-4 h-4" />
                </Button>
              )}
              <Button
                size="sm"
                variant="ghost"
                className="h-8 w-8 p-0 text-slate-400 hover:text-primary hover:bg-primary/10"
                title="Archive"
                onClick={handleArchive}
              >
                <Archive className="w-4 h-4" />
              </Button>
              {activity.source === "gmail" && activity.gmailLink && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 text-slate-400 hover:text-blue-400 hover:bg-blue-400/10"
                  title="Open in Gmail"
                  onClick={(e) => {
                    e.stopPropagation()
                    window.open(activity.gmailLink, "_blank")
                  }}
                >
                  <ExternalLink className="w-4 h-4" />
                </Button>
              )}
              {activity.source !== "gmail" && (
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 text-slate-400 hover:text-primary hover:bg-primary/10"
                  title="Open"
                >
                  <ExternalLink className="w-4 h-4" />
                </Button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Email Modal */}
      {showEmailModal && activity.source === "gmail" && (
        <EmailModal email={activity} onClose={() => setShowEmailModal(false)} />
      )}
    </>
  )
}
