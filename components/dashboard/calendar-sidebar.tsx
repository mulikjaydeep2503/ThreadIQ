"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Clock, MapPin, Video, ExternalLink, RefreshCw } from "lucide-react"
import { EventCard } from "./event-card"
import type { CalendarEventData } from "@/lib/google"

interface CalendarSidebarProps {
  events?: CalendarEventData[]
}

export function CalendarSidebar({ events = [] }: CalendarSidebarProps) {
  // Transform real events to schedule format
  const scheduleItems = events.map(event => {
    const now = new Date()
    const isPast = event.endTime < now
    const isCurrent = now >= event.startTime && now <= event.endTime
    const startHours = event.startTime.getHours()
    const startMins = event.startTime.getMinutes()
    const time = `${startHours.toString().padStart(2, '0')}:${startMins.toString().padStart(2, '0')}`
    const durationMs = event.endTime.getTime() - event.startTime.getTime()
    const durationMins = Math.floor(durationMs / 60000)
    const duration = durationMins >= 60 ? `${Math.floor(durationMins / 60)}h ${durationMins % 60}m` : `${durationMins} min`

    return {
      id: event.id,
      time,
      title: event.title,
      duration,
      location: event.location,
      meetingLink: event.meetingLink,
      htmlLink: event.htmlLink,
      isCurrent,
      isPast,
    }
  })

  // Find next upcoming or current meeting
  const nextMeeting = scheduleItems.find((item) => item.isCurrent) || scheduleItems.find(item => !item.isPast) || null
  const nextMeetingEvent = events.find(e => e.id === nextMeeting?.id)

  const router = useRouter()
  const [isRefreshing, setIsRefreshing] = useState(false)

  const handleRefresh = async () => {
    setIsRefreshing(true)
    router.refresh()
    // Give visual feedback while data reloads
    setTimeout(() => setIsRefreshing(false), 1000)
  }

  const handleJoinMeeting = () => {
    if (nextMeetingEvent?.meetingLink) {
      window.open(nextMeetingEvent.meetingLink, "_blank")
    } else if (nextMeetingEvent?.htmlLink) {
      window.open(nextMeetingEvent.htmlLink, "_blank")
    }
  }

  return (
    <div className="h-full flex flex-col bg-sidebar border-l border-sidebar-border">
      <div className="px-4 py-3 border-b border-sidebar-border">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-sidebar-foreground">Today's Schedule</h2>
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="p-1.5 rounded-md text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent/50 transition-all disabled:opacity-50"
            title="Refresh calendar"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
          </button>
        </div>
        <p className="text-xs text-sidebar-foreground/60 mt-0.5">
          {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
        </p>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin p-1">
        {scheduleItems.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-40 text-center px-4">
            <p className="text-sm text-sidebar-foreground/50">No events scheduled</p>
            <p className="text-xs text-sidebar-foreground/30 mt-1">Enjoy your free time!</p>
          </div>
        ) : (
          scheduleItems.map((item, idx) => (
            <EventCard
              key={idx}
              id={item.id}
              time={item.time}
              title={item.title}
              duration={item.duration}
              location={item.location}
              meetingLink={item.meetingLink}
              htmlLink={item.htmlLink}
              isCurrent={item.isCurrent}
              isPast={item.isPast}
            />
          ))
        )}
      </div>

      {nextMeeting && (
        <div className="px-4 py-4 border-t border-sidebar-border">
          <div className="bg-sidebar-accent/30 border border-sidebar-border rounded-lg p-4 shadow-sm">
            <p className="text-[10px] font-bold tracking-wider text-sidebar-foreground/50 uppercase">Next Meeting</p>
            <h3 className="text-sm font-semibold text-sidebar-foreground mt-1">{nextMeeting.title}</h3>
            <div className="flex items-center gap-2 mt-2 text-xs text-sidebar-foreground/70">
              <Clock className="w-3.5 h-3.5" />
              <span>
                {nextMeeting.time} • {nextMeeting.duration}
              </span>
            </div>
            {nextMeeting.location && (
              <div className="flex items-center gap-2 mt-1.5 text-xs text-sidebar-foreground/70">
                <MapPin className="w-3.5 h-3.5" />
                <span className="truncate">{nextMeeting.location}</span>
              </div>
            )}
            {nextMeeting.meetingLink && (
              <div className="flex items-center gap-2 mt-1.5 text-xs text-blue-400">
                <Video className="w-3.5 h-3.5" />
                <span>Video call available</span>
              </div>
            )}
            <button
              onClick={handleJoinMeeting}
              className="mt-3 w-full px-3 py-2 text-xs font-semibold border border-primary/20 text-primary-foreground bg-primary/90 hover:bg-primary rounded-md transition-all flex items-center justify-center gap-2 shadow-sm"
            >
              {nextMeeting.meetingLink ? (
                <>
                  <Video className="w-3.5 h-3.5" />
                  Join Meeting
                </>
              ) : (
                <>
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open in Calendar
                </>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
