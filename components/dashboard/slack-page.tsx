import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { fetchSlackThreads } from "@/lib/slack"
import SlackThreads from "./slack-threads"

export default async function SlackPage() {
  const session = await auth()

  if (!session?.user?.id) {
    redirect("/login")
  }

  // Fetch real Slack threads with mentions
  const threads = await fetchSlackThreads(session.user.id)

  return <SlackThreads threads={threads} />
}
