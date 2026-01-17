export type ActivitySource = "jira" | "slack" | "gmail"

export interface ActivityCard {
  id: number
  externalId?: string // Real ID from the provider (Jira ID, Slack Channel ID, Gmail Thread ID)
  source: ActivitySource
  timestamp: string
  unread?: boolean
  isDirectMessage?: boolean
  // Jira-specific
  ticketKey?: string
  title?: string
  status?: "In Progress" | "Done" | "To Do" | "In Review"
  priority?: "High" | "Medium" | "Low"
  // Slack-specific
  avatar?: string
  userName?: string
  channel?: string
  message?: string
  // Gmail-specific
  senderName?: string
  senderEmail?: string
  subject?: string
  body?: string
  gmailLink?: string
}

export const mockActivities: ActivityCard[] = [
  {
    id: 1,
    source: "jira",
    ticketKey: "PROJ-245",
    title: "Refactor authentication system",
    status: "In Progress",
    priority: "High",
    timestamp: "2m ago",
  },
  {
    id: 2,
    source: "slack",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=alex",
    userName: "Alex Chen",
    channel: "#design",
    message: "Hey team, check out the latest design mockups in the shared folder. Let me know your thoughts!",
    timestamp: "5m ago",
    isDirectMessage: false,
  },
  {
    id: 3,
    source: "gmail",
    senderName: "Sarah Williams",
    subject: "Q1 Roadmap Feedback - Your Input Needed",
    timestamp: "12m ago",
  },
  {
    id: 4,
    source: "jira",
    ticketKey: "FEAT-89",
    title: "Implement dark mode toggle",
    status: "Done",
    priority: "Medium",
    timestamp: "1h ago",
  },
  {
    id: 5,
    source: "slack",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=jordan",
    userName: "Jordan Martinez",
    channel: "#engineering",
    message: "Production deployment completed successfully. All systems nominal.",
    timestamp: "2h ago",
    isDirectMessage: false,
  },
  {
    id: 6,
    source: "gmail",
    senderName: "Michael Brown",
    subject: "Client Proposal - Review Requested",
    timestamp: "3h ago",
  },
  {
    id: 7,
    source: "slack",
    avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=taylor",
    userName: "Taylor Kim",
    channel: "Direct Message",
    message: "Can you review my PR when you get a chance?",
    timestamp: "4h ago",
    isDirectMessage: true,
    unread: true,
  },
  {
    id: 8,
    source: "jira",
    ticketKey: "BUG-156",
    title: "Fix sidebar scroll behavior on mobile",
    status: "To Do",
    priority: "Low",
    timestamp: "5h ago",
  },
]
