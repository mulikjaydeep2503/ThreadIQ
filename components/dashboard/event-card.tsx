"use client"

import { useState } from "react"
import { Clock, MapPin, Trash2, Video, ExternalLink, X } from "lucide-react"
import { deleteCalendarEvent } from "@/app/actions/integrations"
import { toast } from "sonner"

interface EventCardProps {
  id?: string
  time: string
  title: string
  duration: string
  location?: string
  meetingLink?: string
  htmlLink?: string
  isCurrent?: boolean
  isPast?: boolean
}

export function EventCard({ id, time, title, duration, location, meetingLink, htmlLink, isCurrent, isPast }: EventCardProps) {
  const [showPopup, setShowPopup] = useState(false)

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (!id) return

    toast.promise(deleteCalendarEvent(id), {
      loading: "Deleting event...",
      success: "Event deleted",
      error: "Failed to delete event",
    })
  }

  const handleCardClick = () => {
    setShowPopup(true)
  }

  const handleJoin = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (meetingLink) {
      window.open(meetingLink, "_blank")
    } else if (htmlLink) {
      window.open(htmlLink, "_blank")
    }
  }

  return (
    <>
      <div
        onClick={handleCardClick}
        className={`px-4 py-3.5 border-b border-sidebar-border transition-all duration-200 group relative cursor-pointer ${isCurrent
          ? "bg-sidebar-primary/10 border-l-[3px] border-l-primary shadow-sm"
          : isPast
            ? "opacity-50 grayscale"
            : "hover:bg-sidebar-accent/50 border-l-[3px] border-l-transparent hover:border-l-sidebar-border"
          }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <p className={`text-xs font-mono font-medium ${isCurrent ? "text-primary" : "text-sidebar-foreground/70"}`}>{time}</p>
            <p className={`text-sm font-semibold mt-1 ${isCurrent ? "text-sidebar-foreground" : "text-sidebar-foreground/90 group-hover:text-sidebar-foreground"}`}>{title}</p>
            <div className="flex items-center gap-3 mt-2 text-xs text-sidebar-foreground/60 space-x-3">
              <div className="flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                <span>{duration}</span>
              </div>
              {location && (
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5" />
                  <span className="truncate max-w-[100px]">{location}</span>
                </div>
              )}
              {meetingLink && (
                <div className="flex items-center gap-1.5 text-blue-400">
                  <Video className="w-3.5 h-3.5" />
                  <span>Video</span>
                </div>
              )}
            </div>
          </div>

          {isCurrent && (
            <button
              onClick={handleJoin}
              className="text-xs font-semibold px-3 py-1.5 bg-primary text-primary-foreground rounded-md shadow-sm hover:translate-y-[-1px] transition-all flex-shrink-0 whitespace-nowrap"
            >
              Join
            </button>
          )}

          {/* Delete Button (visible on hover) */}
          {!isCurrent && id && (
            <button
              onClick={handleDelete}
              className="opacity-0 group-hover:opacity-100 absolute top-2 right-2 p-1.5 text-muted-foreground hover:text-destructive transition-all rounded-md hover:bg-destructive/10"
              title="Delete Event"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Event Popup Modal */}
      {showPopup && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60"
          onClick={() => setShowPopup(false)}
        >
          <div
            className="w-full max-w-sm bg-slate-900 border border-slate-700 rounded-lg shadow-xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between mb-3">
              <h3 className="text-lg font-semibold text-slate-100 pr-4">{title}</h3>
              <button
                onClick={() => setShowPopup(false)}
                className="text-slate-400 hover:text-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-sm text-slate-300">
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-500" />
                <span>{time} • {duration}</span>
              </div>

              {location && (
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-500" />
                  <span>{location}</span>
                </div>
              )}

              {meetingLink && (
                <div className="flex items-center gap-2">
                  <Video className="w-4 h-4 text-blue-400" />
                  <a
                    href={meetingLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-400 hover:text-blue-300 underline truncate"
                  >
                    Join Video Meeting
                  </a>
                </div>
              )}
            </div>

            <div className="flex gap-2 mt-5">
              {meetingLink ? (
                <button
                  onClick={() => window.open(meetingLink, "_blank")}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-md transition-colors"
                >
                  <Video className="w-4 h-4" />
                  Join Meeting
                </button>
              ) : (
                <button
                  onClick={() => htmlLink && window.open(htmlLink, "_blank")}
                  className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white text-sm font-medium rounded-md transition-colors"
                >
                  <ExternalLink className="w-4 h-4" />
                  Open in Calendar
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
