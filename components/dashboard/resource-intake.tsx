"use client"

import { useState, useEffect, useMemo } from "react"
import {
    DndContext,
    closestCenter,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragEndEvent,
} from "@dnd-kit/core"
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import {
    Plus,
    Search,
    Filter,
    Edit2,
    Trash2,
    GripVertical,
    ExternalLink,
    X,
    Check
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
    getResources,
    createResource,
    updateResource,
    deleteResource,
    reorderResources,
    type Resource,
    type ResourceCategory
} from "@/app/actions/resources"

// Category config with colors
const categoryConfig: Record<ResourceCategory, { label: string; color: string; bg: string }> = {
    notion: { label: "Notion", color: "text-white", bg: "bg-neutral-800" },
    "google-docs": { label: "Google Docs", color: "text-blue-100", bg: "bg-blue-600" },
    figma: { label: "Figma", color: "text-purple-100", bg: "bg-purple-600" },
    github: { label: "GitHub", color: "text-gray-100", bg: "bg-gray-700" },
    confluence: { label: "Confluence", color: "text-blue-100", bg: "bg-blue-500" },
    other: { label: "Other", color: "text-slate-100", bg: "bg-slate-600" },
}

// Sortable resource card component
function SortableResourceCard({
    resource,
    onEdit,
    onDelete,
}: {
    resource: Resource
    onEdit: (resource: Resource) => void
    onDelete: (id: string) => void
}) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id: resource.id })

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    }

    const config = categoryConfig[resource.category as ResourceCategory] || categoryConfig.other

    return (
        <div
            ref={setNodeRef}
            style={style}
            className={`group flex items-center gap-3 p-4 bg-slate-800/50 border border-slate-700/50 rounded-lg hover:border-slate-600 transition-all ${isDragging ? "shadow-xl ring-2 ring-blue-500/50" : ""
                }`}
        >
            {/* Drag handle */}
            <button
                {...attributes}
                {...listeners}
                className="cursor-grab active:cursor-grabbing p-1 text-slate-500 hover:text-slate-300 transition-colors"
            >
                <GripVertical className="w-4 h-4" />
            </button>

            {/* Favicon */}
            {resource.favicon && (
                <img
                    src={resource.favicon}
                    alt=""
                    className="w-6 h-6 rounded"
                    onError={(e) => {
                        (e.target as HTMLImageElement).style.display = "none"
                    }}
                />
            )}

            {/* Content */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                    <h3 className="font-medium text-slate-200 truncate">{resource.title}</h3>
                    <span className={`px-2 py-0.5 text-xs font-medium rounded ${config.bg} ${config.color}`}>
                        {config.label}
                    </span>
                </div>
                <p className="text-sm text-slate-500 truncate">{resource.url}</p>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <a
                    href={resource.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 text-slate-400 hover:text-blue-400 hover:bg-slate-700/50 rounded transition-colors"
                >
                    <ExternalLink className="w-4 h-4" />
                </a>
                <button
                    onClick={() => onEdit(resource)}
                    className="p-2 text-slate-400 hover:text-yellow-400 hover:bg-slate-700/50 rounded transition-colors"
                >
                    <Edit2 className="w-4 h-4" />
                </button>
                <button
                    onClick={() => onDelete(resource.id)}
                    className="p-2 text-slate-400 hover:text-red-400 hover:bg-slate-700/50 rounded transition-colors"
                >
                    <Trash2 className="w-4 h-4" />
                </button>
            </div>
        </div>
    )
}

export function ResourceIntake() {
    const [resources, setResources] = useState<Resource[]>([])
    const [loading, setLoading] = useState(true)
    const [searchQuery, setSearchQuery] = useState("")
    const [categoryFilter, setCategoryFilter] = useState<ResourceCategory | "all">("all")
    const [showAddForm, setShowAddForm] = useState(false)
    const [editingResource, setEditingResource] = useState<Resource | null>(null)

    // Form state
    const [formUrl, setFormUrl] = useState("")
    const [formTitle, setFormTitle] = useState("")
    const [formCategory, setFormCategory] = useState<ResourceCategory>("other")

    // Drag and drop sensors
    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    )

    // Load resources on mount
    useEffect(() => {
        loadResources()
    }, [])

    async function loadResources() {
        setLoading(true)
        const data = await getResources()
        setResources(data)
        setLoading(false)
    }

    // Filtered resources
    const filteredResources = useMemo(() => {
        return resources.filter((r) => {
            const matchesSearch =
                r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                r.url.toLowerCase().includes(searchQuery.toLowerCase())
            const matchesCategory = categoryFilter === "all" || r.category === categoryFilter
            return matchesSearch && matchesCategory
        })
    }, [resources, searchQuery, categoryFilter])

    // Handle drag end
    async function handleDragEnd(event: DragEndEvent) {
        const { active, over } = event
        if (!over || active.id === over.id) return

        const oldIndex = resources.findIndex((r) => r.id === active.id)
        const newIndex = resources.findIndex((r) => r.id === over.id)

        const newOrder = arrayMove(resources, oldIndex, newIndex)
        setResources(newOrder)

        // Persist new order
        await reorderResources(newOrder.map((r) => r.id))
    }

    // Handle add/edit form submit
    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault()

        if (editingResource) {
            await updateResource(editingResource.id, {
                url: formUrl,
                title: formTitle,
                category: formCategory,
            })
        } else {
            await createResource({
                url: formUrl,
                title: formTitle,
                category: formCategory,
            })
        }

        resetForm()
        loadResources()
    }

    function resetForm() {
        setFormUrl("")
        setFormTitle("")
        setFormCategory("other")
        setShowAddForm(false)
        setEditingResource(null)
    }

    function startEdit(resource: Resource) {
        setEditingResource(resource)
        setFormUrl(resource.url)
        setFormTitle(resource.title)
        setFormCategory(resource.category as ResourceCategory)
        setShowAddForm(true)
    }

    async function handleDelete(id: string) {
        if (confirm("Delete this resource?")) {
            await deleteResource(id)
            loadResources()
        }
    }

    return (
        <div className="flex flex-col h-full bg-slate-950">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
                <div>
                    <h1 className="text-xl font-semibold text-slate-100">Resource Intake</h1>
                    <p className="text-sm text-slate-400">
                        Save and organize your important documents in one place
                    </p>
                </div>
                <Button
                    onClick={() => setShowAddForm(true)}
                    className="bg-blue-600 hover:bg-blue-700"
                >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Resource
                </Button>
            </div>

            {/* Search and Filter */}
            <div className="flex items-center gap-3 px-6 py-3 border-b border-slate-800/50">
                <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <Input
                        type="text"
                        placeholder="Search resources..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="pl-10 bg-slate-800/50 border-slate-700 text-slate-200 placeholder:text-slate-500"
                    />
                </div>
                <div className="flex items-center gap-2">
                    <Filter className="w-4 h-4 text-slate-500" />
                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value as ResourceCategory | "all")}
                        className="bg-slate-800/50 border border-slate-700 rounded-md px-3 py-2 text-sm text-slate-200"
                    >
                        <option value="all">All Categories</option>
                        {Object.entries(categoryConfig).map(([key, { label }]) => (
                            <option key={key} value={key}>{label}</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Add/Edit Form Modal */}
            {showAddForm && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60">
                    <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-lg shadow-xl p-6">
                        <div className="flex items-center justify-between mb-4">
                            <h2 className="text-lg font-semibold text-slate-100">
                                {editingResource ? "Edit Resource" : "Add Resource"}
                            </h2>
                            <button onClick={resetForm} className="text-slate-400 hover:text-slate-200">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <form onSubmit={handleSubmit} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1">URL</label>
                                <Input
                                    type="url"
                                    placeholder="https://..."
                                    value={formUrl}
                                    onChange={(e) => setFormUrl(e.target.value)}
                                    required
                                    className="bg-slate-800 border-slate-700 text-slate-200"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1">Title</label>
                                <Input
                                    type="text"
                                    placeholder="Resource name"
                                    value={formTitle}
                                    onChange={(e) => setFormTitle(e.target.value)}
                                    required
                                    className="bg-slate-800 border-slate-700 text-slate-200"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-slate-300 mb-1">Category</label>
                                <select
                                    value={formCategory}
                                    onChange={(e) => setFormCategory(e.target.value as ResourceCategory)}
                                    className="w-full bg-slate-800 border border-slate-700 rounded-md px-3 py-2 text-slate-200"
                                >
                                    {Object.entries(categoryConfig).map(([key, { label }]) => (
                                        <option key={key} value={key}>{label}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="flex gap-3 pt-2">
                                <Button type="button" variant="ghost" onClick={resetForm} className="flex-1">
                                    Cancel
                                </Button>
                                <Button type="submit" className="flex-1 bg-blue-600 hover:bg-blue-700">
                                    <Check className="w-4 h-4 mr-2" />
                                    {editingResource ? "Update" : "Add"}
                                </Button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Resource List */}
            <div className="flex-1 overflow-y-auto p-6">
                {loading ? (
                    <div className="flex items-center justify-center h-40">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
                    </div>
                ) : filteredResources.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-40 text-slate-500">
                        <p>No resources found</p>
                        {resources.length === 0 && (
                            <Button
                                onClick={() => setShowAddForm(true)}
                                variant="ghost"
                                className="mt-2 text-blue-400 hover:text-blue-300"
                            >
                                Add your first resource
                            </Button>
                        )}
                    </div>
                ) : (
                    <DndContext
                        sensors={sensors}
                        collisionDetection={closestCenter}
                        onDragEnd={handleDragEnd}
                    >
                        <SortableContext
                            items={filteredResources.map((r) => r.id)}
                            strategy={verticalListSortingStrategy}
                        >
                            <div className="space-y-2">
                                {filteredResources.map((resource) => (
                                    <SortableResourceCard
                                        key={resource.id}
                                        resource={resource}
                                        onEdit={startEdit}
                                        onDelete={handleDelete}
                                    />
                                ))}
                            </div>
                        </SortableContext>
                    </DndContext>
                )}
            </div>
        </div>
    )
}
