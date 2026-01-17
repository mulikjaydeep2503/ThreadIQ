"use server"

import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { revalidatePath } from "next/cache"

export type ResourceCategory =
    | "notion"
    | "google-docs"
    | "figma"
    | "github"
    | "confluence"
    | "other"

export interface Resource {
    id: string
    url: string
    title: string
    category: ResourceCategory
    favicon: string | null
    order: number
    createdAt: Date
    updatedAt: Date
}

// Helper to detect category from URL
function detectCategory(url: string): ResourceCategory {
    const hostname = new URL(url).hostname.toLowerCase()

    if (hostname.includes("notion.so") || hostname.includes("notion.site")) {
        return "notion"
    }
    if (hostname.includes("docs.google.com") || hostname.includes("drive.google.com")) {
        return "google-docs"
    }
    if (hostname.includes("figma.com")) {
        return "figma"
    }
    if (hostname.includes("github.com") || hostname.includes("gitlab.com")) {
        return "github"
    }
    if (hostname.includes("atlassian.net") || hostname.includes("confluence")) {
        return "confluence"
    }

    return "other"
}

// Helper to get favicon URL
function getFaviconUrl(url: string): string {
    try {
        const hostname = new URL(url).hostname
        return `https://www.google.com/s2/favicons?domain=${hostname}&sz=32`
    } catch {
        return ""
    }
}

// Get all resources for current user
export async function getResources(): Promise<Resource[]> {
    const session = await auth()
    if (!session?.user?.id) {
        return []
    }

    const resources = await prisma.resource.findMany({
        where: { userId: session.user.id },
        orderBy: { order: "asc" },
    })

    return resources as Resource[]
}

// Create a new resource
export async function createResource(data: {
    url: string
    title: string
    category?: ResourceCategory
}): Promise<{ success: boolean; error?: string; resource?: Resource }> {
    const session = await auth()
    if (!session?.user?.id) {
        return { success: false, error: "Unauthorized" }
    }

    try {
        // Validate URL
        new URL(data.url)
    } catch {
        return { success: false, error: "Invalid URL" }
    }

    // Get max order for this user
    const maxOrder = await prisma.resource.aggregate({
        where: { userId: session.user.id },
        _max: { order: true },
    })

    const detectedCategory = data.category || detectCategory(data.url)
    const favicon = getFaviconUrl(data.url)

    const resource = await prisma.resource.create({
        data: {
            url: data.url,
            title: data.title,
            category: detectedCategory,
            favicon,
            order: (maxOrder._max.order ?? -1) + 1,
            userId: session.user.id,
        },
    })

    revalidatePath("/resources")
    return { success: true, resource: resource as Resource }
}

// Update an existing resource
export async function updateResource(
    id: string,
    data: {
        url?: string
        title?: string
        category?: ResourceCategory
    }
): Promise<{ success: boolean; error?: string }> {
    const session = await auth()
    if (!session?.user?.id) {
        return { success: false, error: "Unauthorized" }
    }

    // Check ownership
    const existing = await prisma.resource.findFirst({
        where: { id, userId: session.user.id },
    })

    if (!existing) {
        return { success: false, error: "Resource not found" }
    }

    const updateData: Record<string, unknown> = { ...data }

    // Update favicon if URL changed
    if (data.url) {
        try {
            new URL(data.url)
            updateData.favicon = getFaviconUrl(data.url)
        } catch {
            return { success: false, error: "Invalid URL" }
        }
    }

    await prisma.resource.update({
        where: { id },
        data: updateData,
    })

    revalidatePath("/resources")
    return { success: true }
}

// Delete a resource
export async function deleteResource(id: string): Promise<{ success: boolean; error?: string }> {
    const session = await auth()
    if (!session?.user?.id) {
        return { success: false, error: "Unauthorized" }
    }

    // Check ownership
    const existing = await prisma.resource.findFirst({
        where: { id, userId: session.user.id },
    })

    if (!existing) {
        return { success: false, error: "Resource not found" }
    }

    await prisma.resource.delete({
        where: { id },
    })

    revalidatePath("/resources")
    return { success: true }
}

// Reorder resources (for drag-and-drop)
export async function reorderResources(orderedIds: string[]): Promise<{ success: boolean; error?: string }> {
    const session = await auth()
    if (!session?.user?.id) {
        return { success: false, error: "Unauthorized" }
    }

    // Update order for each resource
    const updates = orderedIds.map((id, index) =>
        prisma.resource.updateMany({
            where: { id, userId: session.user.id },
            data: { order: index },
        })
    )

    await prisma.$transaction(updates)

    revalidatePath("/resources")
    return { success: true }
}
