"use client"

import { X, ExternalLink, Mail, User } from "lucide-react"
import type { ActivityCard } from "@/lib/mock-activities"

interface EmailModalProps {
    email: ActivityCard
    onClose: () => void
}

export function EmailModal({ email, onClose }: EmailModalProps) {
    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
            onClick={onClose}
        >
            <div
                className="w-full max-w-2xl max-h-[80vh] bg-slate-900 border border-slate-700 rounded-lg shadow-xl flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="flex items-start justify-between px-5 py-4 border-b border-slate-700">
                    <div className="flex-1 min-w-0 pr-4">
                        <h2 className="text-lg font-semibold text-slate-100 line-clamp-2">
                            {email.subject || "(No Subject)"}
                        </h2>
                        <div className="flex items-center gap-2 mt-2 text-sm text-slate-400">
                            <User className="w-4 h-4 flex-shrink-0" />
                            <span className="font-medium text-slate-300">{email.senderName}</span>
                            {email.senderEmail && (
                                <span className="text-slate-500">&lt;{email.senderEmail}&gt;</span>
                            )}
                        </div>
                        <p className="text-xs text-slate-500 mt-1">{email.timestamp}</p>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                        {email.gmailLink && (
                            <a
                                href={email.gmailLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-2 text-slate-400 hover:text-blue-400 hover:bg-slate-700/50 rounded transition-colors"
                                title="Open in Gmail"
                            >
                                <ExternalLink className="w-5 h-5" />
                            </a>
                        )}
                        <button
                            onClick={onClose}
                            className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-700/50 rounded transition-colors"
                        >
                            <X className="w-5 h-5" />
                        </button>
                    </div>
                </div>

                {/* Body */}
                <div className="flex-1 overflow-y-auto px-5 py-4">
                    {email.body ? (
                        <pre className="text-sm text-slate-300 whitespace-pre-wrap font-sans leading-relaxed">
                            {email.body}
                        </pre>
                    ) : (
                        <p className="text-sm text-slate-500 italic">No content available</p>
                    )}
                </div>

                {/* Footer */}
                <div className="px-5 py-4 border-t border-slate-700">
                    {email.gmailLink && (
                        <a
                            href={email.gmailLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors"
                        >
                            <Mail className="w-4 h-4" />
                            Open in Gmail
                        </a>
                    )}
                </div>
            </div>
        </div>
    )
}
