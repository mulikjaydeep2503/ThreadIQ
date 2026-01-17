"use client"

import { useState, startTransition } from "react"
import { useRouter } from "next/navigation"
import { signIn } from "next-auth/react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Loader2, CheckCircle2, XCircle, ExternalLink } from "lucide-react"
import { disconnectProvider } from "@/app/actions/connections"
import { toast } from "sonner"

interface ConnectionStatus {
    google: boolean
    jira: boolean
    slack: boolean
}

interface SettingsPageProps {
    initialConnections: ConnectionStatus
    user: {
        name?: string | null
        email?: string | null
        image?: string | null
    }
}

export default function SettingsContent({ initialConnections, user }: SettingsPageProps) {
    const [connections, setConnections] = useState(initialConnections)
    const [isLoading, setIsLoading] = useState<string | null>(null)
    const router = useRouter()

    const handleConnect = async (provider: "atlassian" | "slack") => {
        setIsLoading(provider)
        try {
            // Trigger NextAuth sign-in flow for the provider
            // We use a callbackUrl to return to settings page
            // Note: For add-on accounts, NextAuth handles linking if email matches or logged in
            await signIn(provider, { callbackUrl: "/settings" })
        } catch (error) {
            console.error("Connection failed", error)
            toast.error("Failed to initiate connection")
            setIsLoading(null)
        }
    }

    const handleDisconnect = async (provider: "atlassian" | "slack") => {
        if (!confirm("Are you sure you want to disconnect? You will lose access to data from this service.")) {
            return
        }

        setIsLoading(provider)
        startTransition(async () => {
            const result = await disconnectProvider(provider)
            if (result.success) {
                setConnections(prev => ({ ...prev, [provider === "atlassian" ? "jira" : "slack"]: false }))
                toast.success("Disconnected successfully")
                router.refresh()
            } else {
                toast.error(result.error || "Failed to disconnect")
            }
            setIsLoading(null)
        })
    }

    const ProviderCard = ({
        id,
        name,
        description,
        isConnected,
        icon: Icon
    }: {
        id: "google" | "atlassian" | "slack",
        name: string,
        description: string,
        isConnected: boolean,
        icon: any
    }) => (
        <Card className="bg-slate-900 border-white/10">
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg bg-white/5 border border-white/10`}>
                            <Icon className="w-5 h-5 text-slate-200" />
                        </div>
                        <CardTitle className="text-base font-medium text-slate-100">{name}</CardTitle>
                    </div>
                    {isConnected ? (
                        <Badge variant="outline" className="bg-green-500/10 text-green-400 border-green-500/20">
                            <CheckCircle2 className="w-3 h-3 mr-1" />
                            Connected
                        </Badge>
                    ) : (
                        <Badge variant="outline" className="bg-slate-800 text-slate-400 border-white/10">
                            Not Connected
                        </Badge>
                    )}
                </div>
                <CardDescription className="text-slate-400 text-xs mt-1">
                    {description}
                </CardDescription>
            </CardHeader>
            <CardFooter className="pt-0">
                {id === "google" ? (
                    <Button disabled variant="outline" size="sm" className="w-full border-white/10 text-slate-400 bg-white/5">
                        Primary Account
                    </Button>
                ) : (
                    isConnected ? (
                        <Button
                            variant="destructive"
                            size="sm"
                            className="w-full bg-red-500/10 text-red-400 hover:bg-red-500/20 border border-red-500/20"
                            onClick={() => handleDisconnect(id)}
                            disabled={isLoading === id}
                        >
                            {isLoading === id ? <Loader2 className="w-3 h-3 animate-spin mr-2" /> : <XCircle className="w-3 h-3 mr-2" />}
                            Disconnect
                        </Button>
                    ) : (
                        <Button
                            variant="outline"
                            size="sm"
                            className="w-full border-white/10 hover:bg-white/5 hover:text-white"
                            onClick={() => handleConnect(id)}
                            disabled={isLoading === id}
                        >
                            {isLoading === id ? <Loader2 className="w-3 h-3 animate-spin mr-2" /> : <ExternalLink className="w-3 h-3 mr-2" />}
                            Connect
                        </Button>
                    )
                )}
            </CardFooter>
        </Card>
    )

    return (
        <div className="max-w-4xl mx-auto p-8 space-y-8">
            <div>
                <h1 className="text-2xl font-bold text-slate-100">Settings</h1>
                <p className="text-slate-400 text-sm">Manage your account and integrations</p>
            </div>

            {/* Profile Section */}
            <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-900 border border-white/10">
                <div className="w-12 h-12 rounded-full overflow-hidden bg-slate-800">
                    {user.image ? (
                        <img src={user.image} alt={user.name || "User"} className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-slate-500 font-bold">
                            {user.name?.[0]?.toUpperCase() || "U"}
                        </div>
                    )}
                </div>
                <div>
                    <p className="font-medium text-slate-100">{user.name}</p>
                    <p className="text-sm text-slate-500">{user.email}</p>
                </div>
            </div>

            {/* Integrations Grid */}
            <div className="space-y-4">
                <h2 className="text-sm font-semibold text-slate-300 uppercase tracking-wider">Integrations</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    <ProviderCard
                        id="google"
                        name="Google Workspace"
                        description="Gmail and Calendar sync automatically."
                        isConnected={connections.google}
                        icon={({ className }: { className?: string }) => (
                            <svg className={className} viewBox="0 0 24 24"><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="currentColor" /></svg>
                        )}
                    />
                    <ProviderCard
                        id="atlassian"
                        name="Jira"
                        description="Sync tasks, boards, and update statuses."
                        isConnected={connections.jira}
                        icon={({ className }: { className?: string }) => (
                            <svg className={className} viewBox="0 0 24 24"><path d="M11.53 2C6.45 2.04 2.23 6.06 2.02 11.23v.1h4.94c0-2.6 1.95-4.73 4.47-5.07V2zm-2.85 9.38v8.65h4.94v-8.6c0-2.72 2.21-4.93 4.93-4.93h.1V1.57c-5.18.2-9.35 4.42-9.97 9.55zM22 6.5h-5.05v8.59c0 2.76-2.26 5-5.04 5h-.08v4.94c5.19-.21 9.4-4.44 10.03-9.61l.14-8.92z" fill="currentColor" /></svg>
                        )}
                    />
                </div>
            </div>
        </div>
    )
}
