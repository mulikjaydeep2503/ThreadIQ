"use client"

import { useState, useTransition } from "react"
import { Badge } from "@/components/ui/badge"
import {
    KanbanBoard,
    KanbanCard,
    KanbanCards,
    KanbanHeader,
    KanbanProvider,
} from "@/components/ui/shadcn-io/kanban"
import type { JiraBoardIssue } from "@/lib/jira"
import { updateJiraStatus, fetchJiraTransitions } from "@/app/actions/integrations"
import { toast } from "sonner"
import { Clock, User } from "lucide-react"

interface JiraBoardProps {
    initialBoard: {
        toDo: JiraBoardIssue[]
        inProgress: JiraBoardIssue[]
        done: JiraBoardIssue[]
    }
}

type KanbanItem = {
    id: string
    name: string
    column: string
    priority?: string
    assignee?: string
    updated: string
    jiraKey: string
    statusId: string
}

type KanbanColumn = {
    id: string
    name: string
}

const columns: KanbanColumn[] = [
    { id: "todo", name: "To Do" },
    { id: "inprogress", name: "In Progress" },
    { id: "done", name: "Done" },
]

export default function JiraBoard({ initialBoard }: JiraBoardProps) {
    // Convert JiraBoardIssue[] to KanbanItem[]
    const initialData: KanbanItem[] = [
        ...initialBoard.toDo.map((issue) => ({
            id: issue.id,
            name: issue.title,
            column: "todo",
            priority: issue.priority,
            assignee: issue.assignee,
            updated: issue.updated,
            jiraKey: issue.key,
            statusId: issue.statusId,
        })),
        ...initialBoard.inProgress.map((issue) => ({
            id: issue.id,
            name: issue.title,
            column: "inprogress",
            priority: issue.priority,
            assignee: issue.assignee,
            updated: issue.updated,
            jiraKey: issue.key,
            statusId: issue.statusId,
        })),
        ...initialBoard.done.map((issue) => ({
            id: issue.id,
            name: issue.title,
            column: "done",
            priority: issue.priority,
            assignee: issue.assignee,
            updated: issue.updated,
            jiraKey: issue.key,
            statusId: issue.statusId,
        })),
    ]

    const [data, setData] = useState<KanbanItem[]>(initialData)
    const [isPending, startTransition] = useTransition()
    const [updatingItems, setUpdatingItems] = useState<Set<string>>(new Set())

    const handleDataChange = async (newData: KanbanItem[]) => {
        // Find what changed
        const changedItems = newData.filter((newItem) => {
            const oldItem = data.find((d) => d.id === newItem.id)
            return oldItem && oldItem.column !== newItem.column
        })

        console.log(`[jira-board] handleDataChange triggered. Changed items: ${changedItems.length}`)

        if (changedItems.length === 0) {
            setData(newData)
            return
        }

        // Optimistically update UI
        setData(newData)

        // Process each changed item
        for (const item of changedItems) {
            const targetColumn = item.column
            const columnName = columns.find(c => c.id === targetColumn)?.name || targetColumn

            // Mark as updating
            setUpdatingItems(prev => new Set(prev).add(item.id))

            try {
                // Fetch available transitions for this issue
                console.log(`[jira-board] Fetching transitions for ${item.jiraKey}...`)
                const transitions = await fetchJiraTransitions(item.jiraKey)
                console.log(`[jira-board] Got ${transitions.length} transitions:`, transitions)

                if (transitions.length === 0) {
                    toast.error(`No transitions available for ${item.jiraKey}. Check Jira permissions.`)
                    // Revert
                    setData(data)
                    setUpdatingItems(prev => {
                        const next = new Set(prev)
                        next.delete(item.id)
                        return next
                    })
                    continue
                }

                // Find a transition that matches the target column
                let targetTransition = transitions.find((t: { id: string; name: string }) => {
                    const tLower = t.name.toLowerCase()
                    if (targetColumn === "todo" && (tLower.includes("to do") || tLower.includes("todo") || tLower.includes("open") || tLower.includes("backlog"))) {
                        return true
                    }
                    if (targetColumn === "inprogress" && (tLower.includes("in progress") || tLower.includes("inprogress") || tLower.includes("start") || tLower.includes("working"))) {
                        return true
                    }
                    if (targetColumn === "done" && (tLower.includes("done") || tLower.includes("close") || tLower.includes("complete") || tLower.includes("resolved"))) {
                        return true
                    }
                    return false
                })

                if (!targetTransition) {
                    console.log(`[jira-board] No matching transition for column "${targetColumn}". Available:`, transitions.map((t: { name: string }) => t.name))
                    toast.error(`No "${columnName}" transition for ${item.jiraKey}. Available: ${transitions.map((t: { name: string }) => t.name).join(", ")}`)
                    // Revert
                    setData(data)
                    setUpdatingItems(prev => {
                        const next = new Set(prev)
                        next.delete(item.id)
                        return next
                    })
                    continue
                }

                console.log(`[jira-board] Transitioning ${item.jiraKey} using "${targetTransition.name}" (ID: ${targetTransition.id})`)
                const result = await updateJiraStatus(item.jiraKey, targetTransition.id)

                if (!result.success) {
                    toast.error(`Failed to update ${item.jiraKey}`)
                    // Revert on failure
                    setData(data)
                } else {
                    toast.success(`${item.jiraKey} → ${columnName}`)
                }
            } catch (error) {
                console.error(`[jira-board] Error updating ${item.jiraKey}:`, error)
                toast.error(`Error updating ${item.jiraKey}`)
                // Revert
                setData(data)
            } finally {
                setUpdatingItems(prev => {
                    const next = new Set(prev)
                    next.delete(item.id)
                    return next
                })
            }
        }
    }

    const getPriorityColor = (priority?: string) => {
        if (!priority) return "bg-slate-500"
        switch (priority.toLowerCase()) {
            case "highest":
            case "high":
                return "bg-red-500"
            case "medium":
                return "bg-yellow-500"
            case "low":
            case "lowest":
                return "bg-green-500"
            default:
                return "bg-slate-500"
        }
    }

    const formatTime = (updated: string) => {
        const date = new Date(updated)
        const now = new Date()
        const diffMs = now.getTime() - date.getTime()
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
        const diffDays = Math.floor(diffHours / 24)

        if (diffHours < 24) return `${diffHours}h ago`
        return `${diffDays}d ago`
    }

    if (initialData.length === 0) {
        return (
            <div className="flex h-full items-center justify-center p-8">
                <div className="text-center space-y-3">
                    <p className="text-slate-400 text-sm">No Jira issues found</p>
                    <p className="text-slate-500 text-xs">Issues assigned to you will appear here</p>
                </div>
            </div>
        )
    }

    return (
        <div className="h-full p-4 overflow-hidden">
            <KanbanProvider
                columns={columns}
                data={data}
                onDataChange={handleDataChange}
                className="h-full"
            >
                {(column) => (
                    <KanbanBoard key={column.id} id={column.id} className="bg-slate-900 border-white/10">
                        <KanbanHeader className="text-slate-100 border-b border-white/10 flex items-center justify-between">
                            <span>{column.name}</span>
                            <Badge variant="secondary" className="bg-white/5 text-slate-400 text-xs">
                                {data.filter((item) => item.column === column.id).length}
                            </Badge>
                        </KanbanHeader>
                        <KanbanCards id={column.id}>
                            {(item: KanbanItem) => (
                                <KanbanCard
                                    key={item.id}
                                    id={item.id}
                                    name={item.name}
                                    column={item.column}
                                    className="bg-slate-800 border-white/10 hover:border-primary/50"
                                >
                                    <div className="space-y-2">
                                        <div className="flex items-start justify-between gap-2">
                                            <p className="font-medium text-sm text-slate-100 line-clamp-2">{item.name}</p>
                                            {item.priority && (
                                                <div className={`w-2 h-2 rounded-full ${getPriorityColor(item.priority)} shrink-0 mt-1`} />
                                            )}
                                        </div>
                                        <div className="flex items-center justify-between text-xs text-slate-400">
                                            <span className="font-mono bg-white/5 px-1.5 py-0.5 rounded">{item.jiraKey}</span>
                                            <div className="flex items-center gap-2">
                                                {item.assignee && (
                                                    <div className="flex items-center gap-1">
                                                        <User className="w-3 h-3" />
                                                        <span className="truncate max-w-[80px]">{item.assignee}</span>
                                                    </div>
                                                )}
                                                <div className="flex items-center gap-1">
                                                    <Clock className="w-3 h-3" />
                                                    <span>{formatTime(item.updated)}</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </KanbanCard>
                            )}
                        </KanbanCards>
                    </KanbanBoard>
                )}
            </KanbanProvider>
        </div>
    )
}
