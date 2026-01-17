import { prisma } from "@/lib/prisma"

type Provider = "google" | "atlassian" | "slack"

interface TokenResult {
    accessToken: string
    refreshToken?: string | null
    expiresAt?: number | null
}

/**
 * Retrieves the access token for a given provider.
 * Automatically refreshes if expired.
 */
export async function getAccessToken(
    userId: string,
    provider: Provider
): Promise<TokenResult | null> {
    const account = await prisma.account.findFirst({
        where: {
            userId,
            provider,
        },
    })

    if (!account || !account.access_token) {
        console.log(`[tokens] No account found for ${provider}`)
        return null
    }

    // Check if token is expired
    const now = Math.floor(Date.now() / 1000)
    const isExpired = account.expires_at ? account.expires_at < now : false

    if (isExpired && account.refresh_token) {
        console.log(`[tokens] Token expired for ${provider}, refreshing...`)
        const refreshed = await refreshAccessToken(provider, account.refresh_token)

        if (refreshed) {
            // Update the database with new tokens
            await prisma.account.update({
                where: {
                    provider_providerAccountId: {
                        provider: account.provider,
                        providerAccountId: account.providerAccountId,
                    },
                },
                data: {
                    access_token: refreshed.accessToken,
                    expires_at: refreshed.expiresAt,
                    refresh_token: refreshed.refreshToken || account.refresh_token,
                },
            })
            return refreshed
        }
    }

    return {
        accessToken: account.access_token,
        refreshToken: account.refresh_token,
        expiresAt: account.expires_at,
    }
}

/**
 * Refreshes an access token using the provider's token endpoint.
 */
async function refreshAccessToken(
    provider: Provider,
    refreshToken: string
): Promise<TokenResult | null> {
    const config = getProviderConfig(provider)
    if (!config) return null

    try {
        const response = await fetch(config.tokenEndpoint, {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({
                client_id: config.clientId,
                client_secret: config.clientSecret,
                grant_type: "refresh_token",
                refresh_token: refreshToken,
            }),
        })

        if (!response.ok) {
            console.error(`[tokens] Failed to refresh ${provider} token:`, await response.text())
            return null
        }

        const data = await response.json()

        return {
            accessToken: data.access_token,
            refreshToken: data.refresh_token || refreshToken,
            expiresAt: data.expires_in
                ? Math.floor(Date.now() / 1000) + data.expires_in
                : null,
        }
    } catch (error) {
        console.error(`[tokens] Error refreshing ${provider} token:`, error)
        return null
    }
}

function getProviderConfig(provider: Provider) {
    switch (provider) {
        case "google":
            return {
                tokenEndpoint: "https://oauth2.googleapis.com/token",
                clientId: process.env.GOOGLE_CLIENT_ID!,
                clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
            }
        case "atlassian":
            return {
                tokenEndpoint: "https://auth.atlassian.com/oauth/token",
                clientId: process.env.ATLASSIAN_CLIENT_ID!,
                clientSecret: process.env.ATLASSIAN_CLIENT_SECRET!,
            }
        case "slack":
            return {
                tokenEndpoint: "https://slack.com/api/oauth.v2.access",
                clientId: process.env.SLACK_CLIENT_ID!,
                clientSecret: process.env.SLACK_CLIENT_SECRET!,
            }
        default:
            return null
    }
}
