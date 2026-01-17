"use client"

import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { MessageCircle, AtSign, Clock, Send, X } from "lucide-react"
import type { SlackThread } from "@/lib/slack"
import { sendSlackReply } from "@/app/actions/integrations"
import { toast } from "sonner"

interface SlackThreadsProps {
    threads: SlackThread[]
}

export default function SlackThreads({ threads }: SlackThreadsProps) {
    const [replyingTo, setReplyingTo] = useState<string | null>(null)
    const [replyText, setReplyText] = useState("")

    const handleSendReply = async (channelId: string, threadTs: string) => {
        if (!replyText.trim()) return

        toast.promise(sendSlackReply(channelId, replyText, threadTs), {
            loading: "Sending reply...",
            success: "Reply sent",
            error: "Failed to send",
        })

        setReplyingTo(null)
        setReplyText("")
    }

    if (threads.length === 0) {
        return (
            <div className="flex h-full items-center justify-center p-8">
                <div className="text-center space-y-3">
                    <p className="text-slate-400 text-sm">No Slack threads found</p>
                    <p className="text-slate-500 text-xs">Threads and mentions will appear here</p>
                </div>
            </div>
        )
    }

    return (
        <div className="h-full overflow-y-auto scrollbar-thin">
            <div className="p-4 space-y-3">
                {threads.map((thread) => (
                    <Card
                        key={thread.id}
                        className="bg-slate-900 border-white/10 hover:border-white/20 transition-all"
                    >
                        <CardContent className="p-4 space-y-3">
                            {/* Header */}
                            <div className="flex items-start gap-3">
                                <Avatar className="h-8 w-8 border border-white/10">
                                    <AvatarImage src={thread.userAvatar} />
                                    <AvatarFallback className="bg-slate-800 text-slate-400 text-xs">
                                        {thread.userName[0]?.toUpperCase()}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <span className="font-medium text-sm text-slate-100">
                                            {thread.userName}
                                        </span>
                                        <Badge variant="outline" className="bg-slate-800 text-slate-400 border-white/10 text-xs">
                                            #{thread.channelName}
                                        </Badge>
                                        {thread.hasMention && (
                                            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-xs">
                                                <AtSign className="w-3 h-3 mr-1" />
                                                Mentioned
                                            </Badge>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2 mt-1 text-xs text-slate-500">
                                        <Clock className="w-3 h-3" />
                                        <span>{thread.timestamp}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Message */}
                            <p className="text-sm text-slate-300 leading-relaxed line-clamp-3">
                                {thread.text}
                            </p>

                            {/* Thread Info & Actions */}
                            <div className="flex items-center justify-between pt-2 border-t border-white/5">
                                <div className="flex items-center gap-4 text-xs text-slate-400">
                                    {thread.replyCount > 0 && (
                                        <div className="flex items-center gap-1">
                                            <MessageCircle className="w-3.5 h-3.5" />
                                            <span>{thread.replyCount} {thread.replyCount === 1 ? "reply" : "replies"}</span>
                                        </div>
                                    )}
                                    {thread.latestReply && (
                                        <span className="text-slate-500">Last reply {thread.latestReply}</span>
                                    )}
                                </div>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="h-7 text-xs text-slate-400 hover:text-primary hover:bg-primary/10"
                                    onClick={() => setReplyingTo(replyingTo === thread.id ? null : thread.id)}
                                >
                                    <Send className="w-3 h-3 mr-1" />
                                    Reply
                                </Button>
                            </div>

                            {/* Reply Input */}
                            {replyingTo === thread.id && (
                                <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-200 pt-2">
                                    <textarea
                                        value={replyText}
                                        onChange={(e) => setReplyText(e.target.value)}
                                        placeholder="Type your reply..."
                                        className="w-full bg-slate-950 border border-white/10 rounded-md px-3 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-primary focus:border-primary resize-none transition-all"
                                        rows={2}
                                        autoFocus
                                    />
                                    <div className="flex gap-2 justify-end">
                                        <Button
                                            size="sm"
                                            variant="ghost"
                                            className="h-7 text-xs text-slate-400 hover:text-white"
                                            onClick={() => {
                                                setReplyingTo(null)
                                                setReplyText("")
                                            }}
                                        >
                                            <X className="w-3 h-3 mr-1" />
                                            Cancel
                                        </Button>
                                        <Button
                                            size="sm"
                                            className="h-7 text-xs"
                                            onClick={() => handleSendReply(thread.channelId, thread.id)}
                                        >
                                            <Send className="w-3 h-3 mr-1" />
                                            Send
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                ))}
            </div>
        </div>
    )
}
