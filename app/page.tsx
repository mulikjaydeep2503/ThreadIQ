import { auth } from "@/auth"
import { DashboardLayout } from "@/components/dashboard/dashboard-layout"
import { fetchJiraIssues } from "@/lib/jira"
import { fetchSlackDMs } from "@/lib/slack"
import { fetchGmailMessages, fetchGoogleCalendar } from "@/lib/google"
import type { ActivityCard } from "@/lib/mock-activities"
import type { CalendarEventData } from "@/lib/google"

export default async function Home() {
  const session = await auth()

  // If not authenticated, show empty dashboard (middleware will redirect)
  if (!session?.user?.id) {
    return <DashboardLayout activities={[]} events={[]} />
  }

  const userId = session.user.id

  // Fetch all data in parallel
  const [jiraResult, slackResult, gmailResult, eventsResult] = await Promise.allSettled([
    fetchJiraIssues(userId),
    fetchSlackDMs(userId),
    fetchGmailMessages(userId),
    fetchGoogleCalendar(userId),
  ])

  // Extract successful results
  const jiraIssues: ActivityCard[] =
    jiraResult.status === "fulfilled" ? jiraResult.value : []
  const slackDMs: ActivityCard[] =
    slackResult.status === "fulfilled" ? slackResult.value : []
  const gmailMessages: ActivityCard[] =
    gmailResult.status === "fulfilled" ? gmailResult.value : []
  const calendarEvents: CalendarEventData[] =
    eventsResult.status === "fulfilled" ? eventsResult.value : []

  // Combine all activities and sort by timestamp (most recent first)
  const allActivities: ActivityCard[] = [...jiraIssues, ...slackDMs, ...gmailMessages]

  return <DashboardLayout activities={allActivities} events={calendarEvents} />
}
