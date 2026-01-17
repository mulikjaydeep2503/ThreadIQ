import { auth } from "@/auth"
import { redirect } from "next/navigation"
import { fetchJiraBoard } from "@/lib/jira"
import JiraBoard from "./jira-board"

export default async function JiraPage() {
  const session = await auth()

  if (!session?.user?.id) {
    redirect("/login")
  }

  // Fetch real Jira board data
  const board = await fetchJiraBoard(session.user.id)

  return <JiraBoard initialBoard={board} />
}
