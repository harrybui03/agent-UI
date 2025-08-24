"use client"

import type React from "react"

import { useState } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar, Clock, MapPin, Users, Plus, Bell, CheckCircle, AlertCircle, X } from "lucide-react"

interface Schedule {
  id: string
  title: string
  date: string
  time: string
  location?: string
  attendees?: string[]
  description?: string
  status: "confirmed" | "pending" | "cancelled"
  priority: "low" | "medium" | "high"
}

interface Notification {
  id: string
  title: string
  message: string
  type: "reminder" | "update" | "alert"
  timestamp: Date
  scheduleId?: string
  read: boolean
}

export function ScheduleCalendarView() {
  const [schedules] = useState<Schedule[]>([
    {
      id: "1",
      title: "Team Meeting",
      date: "2024-01-15",
      time: "14:00",
      location: "Conference Room A",
      attendees: ["John Doe", "Jane Smith"],
      description: "Weekly team sync",
      status: "confirmed",
      priority: "high",
    },
    {
      id: "2",
      title: "Doctor Appointment",
      date: "2024-01-16",
      time: "10:00",
      location: "Medical Center",
      status: "confirmed",
      priority: "medium",
    },
    {
      id: "3",
      title: "Client Call",
      date: "2024-01-17",
      time: "15:00",
      description: "Project discussion",
      status: "pending",
      priority: "high",
    },
  ])

  const [selectedDate, setSelectedDate] = useState<string>("2024-01-15")

  const getSchedulesForDate = (date: string) => {
    return schedules.filter((schedule) => schedule.date === date)
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "high":
        return "border-l-red-500"
      case "medium":
        return "border-l-yellow-500"
      default:
        return "border-l-green-500"
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Schedule Calendar</h3>
        <CreateScheduleDialog />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Mini Calendar */}
        <Card className="p-4">
          <h4 className="font-medium mb-3">January 2024</h4>
          <div className="grid grid-cols-7 gap-1 text-center text-sm">
            {["S", "M", "T", "W", "T", "F", "S"].map((day) => (
              <div key={day} className="p-2 font-medium text-muted-foreground">
                {day}
              </div>
            ))}
            {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => {
              const date = `2024-01-${day.toString().padStart(2, "0")}`
              const hasSchedule = schedules.some((s) => s.date === date)
              const isSelected = date === selectedDate

              return (
                <button
                  key={day}
                  onClick={() => setSelectedDate(date)}
                  className={`p-2 rounded text-sm hover:bg-accent ${
                    isSelected ? "bg-primary text-primary-foreground" : ""
                  } ${hasSchedule ? "font-semibold" : ""}`}
                >
                  {day}
                </button>
              )
            })}
          </div>
        </Card>

        {/* Schedule List */}
        <div className="lg:col-span-2 space-y-3">
          <h4 className="font-medium">Schedules for {new Date(selectedDate).toLocaleDateString()}</h4>

          {getSchedulesForDate(selectedDate).length === 0 ? (
            <Card className="p-6 text-center text-muted-foreground">
              <Calendar className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p>No schedules for this date</p>
            </Card>
          ) : (
            getSchedulesForDate(selectedDate).map((schedule) => (
              <Card key={schedule.id} className={`p-4 border-l-4 ${getPriorityColor(schedule.priority)}`}>
                <div className="flex items-start justify-between">
                  <div className="space-y-2 flex-1">
                    <div className="flex items-center space-x-2">
                      <h5 className="font-semibold">{schedule.title}</h5>
                      <Badge
                        variant={
                          schedule.status === "confirmed"
                            ? "default"
                            : schedule.status === "pending"
                              ? "secondary"
                              : "destructive"
                        }
                      >
                        {schedule.status}
                      </Badge>
                    </div>

                    <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center space-x-1">
                        <Clock className="h-3 w-3" />
                        <span>{schedule.time}</span>
                      </span>
                      {schedule.location && (
                        <span className="flex items-center space-x-1">
                          <MapPin className="h-3 w-3" />
                          <span>{schedule.location}</span>
                        </span>
                      )}
                      {schedule.attendees && (
                        <span className="flex items-center space-x-1">
                          <Users className="h-3 w-3" />
                          <span>{schedule.attendees.length} attendees</span>
                        </span>
                      )}
                    </div>

                    {schedule.description && <p className="text-sm text-muted-foreground">{schedule.description}</p>}
                  </div>

                  <div className="flex space-x-1">
                    <Button size="sm" variant="outline">
                      Edit
                    </Button>
                    <Button size="sm" variant="outline">
                      Cancel
                    </Button>
                  </div>
                </div>
              </Card>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

export function CreateScheduleDialog() {
  const [open, setOpen] = useState(false)
  const [formData, setFormData] = useState({
    title: "",
    date: "",
    time: "",
    location: "",
    description: "",
    priority: "medium",
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // TODO: Integrate with backend API
    console.log("Creating schedule:", formData)
    setOpen(false)
    setFormData({
      title: "",
      date: "",
      time: "",
      location: "",
      description: "",
      priority: "medium",
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Create Schedule
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Create New Schedule</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              value={formData.title}
              onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="Meeting title"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input
                id="date"
                type="date"
                value={formData.date}
                onChange={(e) => setFormData((prev) => ({ ...prev, date: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="time">Time</Label>
              <Input
                id="time"
                type="time"
                value={formData.time}
                onChange={(e) => setFormData((prev) => ({ ...prev, time: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">Location (Optional)</Label>
            <Input
              id="location"
              value={formData.location}
              onChange={(e) => setFormData((prev) => ({ ...prev, location: e.target.value }))}
              placeholder="Conference room, address, or online"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="priority">Priority</Label>
            <Select
              value={formData.priority}
              onValueChange={(value) => setFormData((prev) => ({ ...prev, priority: value }))}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="low">Low</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="high">High</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Description (Optional)</Label>
            <Textarea
              id="description"
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Additional details about the schedule"
              rows={3}
            />
          </div>

          <div className="flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Schedule</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function NotificationCenter() {
  const [notifications, setNotifications] = useState<Notification[]>([
    {
      id: "1",
      title: "Meeting Reminder",
      message: "Team Meeting starts in 15 minutes",
      type: "reminder",
      timestamp: new Date(Date.now() - 5 * 60 * 1000),
      scheduleId: "1",
      read: false,
    },
    {
      id: "2",
      title: "Schedule Updated",
      message: "Doctor Appointment has been rescheduled to 11:00 AM",
      type: "update",
      timestamp: new Date(Date.now() - 30 * 60 * 1000),
      scheduleId: "2",
      read: false,
    },
    {
      id: "3",
      title: "Conflict Alert",
      message: "You have overlapping schedules on Friday",
      type: "alert",
      timestamp: new Date(Date.now() - 60 * 60 * 1000),
      read: true,
    },
  ])

  const markAsRead = (id: string) => {
    setNotifications((prev) => prev.map((notif) => (notif.id === id ? { ...notif, read: true } : notif)))
  }

  const removeNotification = (id: string) => {
    setNotifications((prev) => prev.filter((notif) => notif.id !== id))
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "reminder":
        return <Bell className="h-4 w-4 text-blue-500" />
      case "update":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "alert":
        return <AlertCircle className="h-4 w-4 text-red-500" />
      default:
        return <Bell className="h-4 w-4" />
    }
  }

  const unreadCount = notifications.filter((n) => !n.read).length

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Notifications</h3>
        {unreadCount > 0 && <Badge variant="secondary">{unreadCount} unread</Badge>}
      </div>

      <div className="space-y-2">
        {notifications.length === 0 ? (
          <Card className="p-6 text-center text-muted-foreground">
            <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No notifications</p>
          </Card>
        ) : (
          notifications.map((notification) => (
            <Card
              key={notification.id}
              className={`p-4 cursor-pointer transition-colors ${!notification.read ? "bg-accent/50" : ""}`}
              onClick={() => markAsRead(notification.id)}
            >
              <div className="flex items-start justify-between">
                <div className="flex items-start space-x-3 flex-1">
                  {getNotificationIcon(notification.type)}
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center space-x-2">
                      <h4 className="font-medium text-sm">{notification.title}</h4>
                      {!notification.read && <div className="w-2 h-2 bg-primary rounded-full"></div>}
                    </div>
                    <p className="text-sm text-muted-foreground">{notification.message}</p>
                    <p className="text-xs text-muted-foreground">
                      {notification.timestamp.toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation()
                    removeNotification(notification.id)
                  }}
                >
                  <X className="h-3 w-3" />
                </Button>
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}

export function ScheduleStats() {
  const stats = {
    totalSchedules: 12,
    todaySchedules: 3,
    upcomingSchedules: 8,
    completedSchedules: 4,
  }

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <Card className="p-4">
        <div className="flex items-center space-x-2">
          <Calendar className="h-5 w-5 text-primary" />
          <div>
            <p className="text-2xl font-bold">{stats.totalSchedules}</p>
            <p className="text-sm text-muted-foreground">Total Schedules</p>
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center space-x-2">
          <Clock className="h-5 w-5 text-blue-500" />
          <div>
            <p className="text-2xl font-bold">{stats.todaySchedules}</p>
            <p className="text-sm text-muted-foreground">Today</p>
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center space-x-2">
          <Bell className="h-5 w-5 text-yellow-500" />
          <div>
            <p className="text-2xl font-bold">{stats.upcomingSchedules}</p>
            <p className="text-sm text-muted-foreground">Upcoming</p>
          </div>
        </div>
      </Card>

      <Card className="p-4">
        <div className="flex items-center space-x-2">
          <CheckCircle className="h-5 w-5 text-green-500" />
          <div>
            <p className="text-2xl font-bold">{stats.completedSchedules}</p>
            <p className="text-sm text-muted-foreground">Completed</p>
          </div>
        </div>
      </Card>
    </div>
  )
}
