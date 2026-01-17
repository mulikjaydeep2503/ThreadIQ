"use server"

import { auth } from "@/auth"
import { globalSearch, type GlobalSearchResults } from "@/lib/search"

export async function performGlobalSearch(query: string): Promise<GlobalSearchResults> {
    const session = await auth()

    if (!session?.user?.id) {
        return { jira: [], slack: [], gmail: [] }
    }

    return globalSearch(session.user.id, query)
}
