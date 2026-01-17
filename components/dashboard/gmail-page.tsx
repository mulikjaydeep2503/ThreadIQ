"use client"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Archive, Trash2 } from "lucide-react"

interface Email {
  id: number
  sender: string
  subject: string
  preview: string
  timestamp: string
  category: "primary" | "updates" | "sent"
  unread?: boolean
}

const emails: Email[] = [
  {
    id: 1,
    sender: "Sarah Williams",
    subject: "Q1 Roadmap Feedback - Your Input Needed",
    preview: "Hi, we'd like to get your thoughts on the Q1 roadmap before we finalize it...",
    timestamp: "12m ago",
    category: "primary",
    unread: true,
  },
  {
    id: 2,
    sender: "Michael Brown",
    subject: "Client Proposal - Review Requested",
    preview: "I've prepared the client proposal and would appreciate your feedback on the...",
    timestamp: "3h ago",
    category: "primary",
    unread: true,
  },
  {
    id: 3,
    sender: "Jennifer Adams",
    subject: "Meeting Notes - Sprint Planning",
    preview: "Here are the notes from our sprint planning meeting. Action items are...",
    timestamp: "1d ago",
    category: "primary",
  },
  {
    id: 4,
    sender: "Product Team",
    subject: "Weekly Product Update",
    preview: "This week's focus areas and metrics update for all teams...",
    timestamp: "2d ago",
    category: "updates",
  },
  {
    id: 5,
    sender: "You",
    subject: "Re: Design System Guidelines",
    preview: "Thanks for sharing the guidelines. I've reviewed them and have a few suggestions...",
    timestamp: "5d ago",
    category: "sent",
  },
]

export function GmailPage() {
  const primaryEmails = emails.filter((e) => e.category === "primary")
  const updateEmails = emails.filter((e) => e.category === "updates")
  const sentEmails = emails.filter((e) => e.category === "sent")

  const renderEmails = (emailList: Email[]) => (
    <div>
      {emailList.map((email) => (
        <div
          key={email.id}
          className="px-4 py-2.5 border-b border-white/5 hover:bg-white/2 transition-colors cursor-pointer flex items-center justify-between group"
        >
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-0.5">
              <p className={`text-sm ${email.unread ? "font-semibold text-slate-100" : "font-medium text-slate-400"}`}>
                {email.sender}
              </p>
              {email.unread && <div className="w-1.5 h-1.5 rounded-full bg-blue-500/70" />}
            </div>
            <p className="text-xs text-slate-600 truncate">{email.subject}</p>
            <p className="text-xs text-slate-700 line-clamp-1">{email.preview}</p>
          </div>
          <div className="ml-4 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 text-slate-600 hover:text-slate-400 hover:bg-white/5"
            >
              <Archive className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 w-6 p-0 text-slate-600 hover:text-slate-400 hover:bg-white/5"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      ))}
    </div>
  )

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-4 py-3 border-b border-white/5 bg-background">
        <h1 className="text-sm font-semibold text-slate-100 mb-3">Inbox Zero</h1>

        <Tabs defaultValue="primary" className="w-full">
          <TabsList className="h-7 bg-transparent p-0 border-b border-white/5">
            <TabsTrigger
              value="primary"
              className="text-xs rounded-none border-b-2 border-transparent data-[state=active]:border-white/20 data-[state=active]:bg-transparent px-3"
            >
              Primary
            </TabsTrigger>
            <TabsTrigger
              value="updates"
              className="text-xs rounded-none border-b-2 border-transparent data-[state=active]:border-white/20 data-[state=active]:bg-transparent px-3"
            >
              Updates
            </TabsTrigger>
            <TabsTrigger
              value="sent"
              className="text-xs rounded-none border-b-2 border-transparent data-[state=active]:border-white/20 data-[state=active]:bg-transparent px-3"
            >
              Sent
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin">
        <Tabs defaultValue="primary" className="h-full">
          <TabsContent value="primary" className="mt-0">
            {renderEmails(primaryEmails)}
          </TabsContent>

          <TabsContent value="updates" className="mt-0">
            {renderEmails(updateEmails)}
          </TabsContent>

          <TabsContent value="sent" className="mt-0">
            {renderEmails(sentEmails)}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
