"use client"

import { useState, useEffect, useCallback } from "react"
import { useRouter } from "next/navigation"
import {
    CommandDialog,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
} from "@/components/ui/command"
import { Zap, MessageCircle, Mail, ExternalLink, Loader2 } from "lucide-react"
import { performGlobalSearch } from "@/app/actions/search"
import type { SearchResult, GlobalSearchResults } from "@/lib/search"

export function CommandPalette() {
    const [open, setOpen] = useState(false)
    const [query, setQuery] = useState("")
    const [isSearching, setIsSearching] = useState(false)
    const [results, setResults] = useState<GlobalSearchResults>({
        jira: [],
        slack: [],
        gmail: [],
    })
    const router = useRouter()

    // Handle keyboard shortcut (Cmd+K / Ctrl+K)
    useEffect(() => {
        const down = (e: KeyboardEvent) => {
            if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
                e.preventDefault()
                setOpen((prev) => !prev)
            }
        }

        document.addEventListener("keydown", down)
        return () => document.removeEventListener("keydown", down)
    }, [])

    // Debounced search
    useEffect(() => {
        if (!query.trim()) {
            setResults({ jira: [], slack: [], gmail: [] })
            return
        }

        const debounceTimer = setTimeout(async () => {
            setIsSearching(true)
            try {
                const searchResults = await performGlobalSearch(query)
                setResults(searchResults)
            } catch (error) {
                console.error("[command-palette] Search error:", error)
            } finally {
                setIsSearching(false)
            }
        }, 300) // 300ms debounce

        return () => clearTimeout(debounceTimer)
    }, [query])

    const handleSelect = useCallback((result: SearchResult) => {
        if (result.url) {
            window.open(result.url, "_blank")
        }
        setOpen(false)
        setQuery("")
    }, [])

    const getSourceIcon = (source: string) => {
        switch (source) {
            case "jira":
                return <Zap className="w-4 h-4 text-blue-400" />
            case "slack":
                return <MessageCircle className="w-4 h-4 text-purple-400" />
            case "gmail":
                return <Mail className="w-4 h-4 text-red-400" />
            default:
                return null
        }
    }

    const hasResults = results.jira.length > 0 || results.slack.length > 0 || results.gmail.length > 0

    return (
        <CommandDialog open={open} onOpenChange={setOpen}>
            <CommandInput
                placeholder="Search across Jira, Slack, and Gmail..."
                value={query}
                onValueChange={setQuery}
            />
            <CommandList>
                {isSearching && (
                    <div className="flex items-center justify-center py-6 text-sm text-muted-foreground">
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Searching...
                    </div>
                )}

                {!isSearching && !hasResults && query.trim() && (
                    <CommandEmpty>No results found.</CommandEmpty>
                )}

                {!isSearching && !query.trim() && (
                    <div className="py-6 text-center text-sm text-muted-foreground">
                        Start typing to search across all your connected services...
                    </div>
                )}

                {/* Jira Results */}
                {results.jira.length > 0 && (
                    <CommandGroup heading="Jira Issues">
                        {results.jira.map((result) => (
                            <CommandItem
                                key={result.id}
                                value={result.title}
                                onSelect={() => handleSelect(result)}
                                className="flex items-center gap-3 cursor-pointer"
                            >
                                {getSourceIcon("jira")}
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm truncate">{result.title}</p>
                                    {result.description && (
                                        <p className="text-xs text-muted-foreground">{result.description}</p>
                                    )}
                                </div>
                                <ExternalLink className="w-3 h-3 text-muted-foreground" />
                            </CommandItem>
                        ))}
                    </CommandGroup>
                )}

                {results.jira.length > 0 && (results.slack.length > 0 || results.gmail.length > 0) && (
                    <CommandSeparator />
                )}

                {/* Slack Results */}
                {results.slack.length > 0 && (
                    <CommandGroup heading="Slack Messages">
                        {results.slack.map((result) => (
                            <CommandItem
                                key={result.id}
                                value={result.title}
                                onSelect={() => handleSelect(result)}
                                className="flex items-center gap-3 cursor-pointer"
                            >
                                {getSourceIcon("slack")}
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm truncate">{result.title}</p>
                                    {result.description && (
                                        <p className="text-xs text-muted-foreground">{result.description}</p>
                                    )}
                                </div>
                                <ExternalLink className="w-3 h-3 text-muted-foreground" />
                            </CommandItem>
                        ))}
                    </CommandGroup>
                )}

                {results.slack.length > 0 && results.gmail.length > 0 && <CommandSeparator />}

                {/* Gmail Results */}
                {results.gmail.length > 0 && (
                    <CommandGroup heading="Gmail">
                        {results.gmail.map((result) => (
                            <CommandItem
                                key={result.id}
                                value={result.title}
                                onSelect={() => handleSelect(result)}
                                className="flex items-center gap-3 cursor-pointer"
                            >
                                {getSourceIcon("gmail")}
                                <div className="flex-1 min-w-0">
                                    <p className="text-sm truncate">{result.title}</p>
                                    {result.description && (
                                        <p className="text-xs text-muted-foreground truncate">{result.description}</p>
                                    )}
                                </div>
                                <ExternalLink className="w-3 h-3 text-muted-foreground" />
                            </CommandItem>
                        ))}
                    </CommandGroup>
                )}
            </CommandList>

            {/* Footer hint */}
            <div className="border-t border-border px-3 py-2 text-xs text-muted-foreground flex items-center justify-between">
                <span>Press ⌘K to toggle</span>
                <span>↵ to open in new tab</span>
            </div>
        </CommandDialog>
    )
}
