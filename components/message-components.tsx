"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Calendar, Clock, MapPin, Users, CheckCircle, AlertCircle, Info, Edit, Trash2 } from "lucide-react"

interface BaseMessage {
  id: string
  content: string
  sender: "user" | "agent"
  timestamp: Date
  type: "normal" | "schedule" | "schedule-list" | "notification" | "consultation"
}

interface ScheduleData {
  title: string
  date: string
  time: string
  location?: string
  attendees?: string[]
  description?: string
  status: "confirmed" | "pending" | "cancelled"
}

interface ScheduleMessage extends BaseMessage {
  type: "schedule"
  scheduleData: ScheduleData
}

interface ScheduleListMessage extends BaseMessage {
  type: "schedule-list"
  schedules: ScheduleData[]
}

interface NotificationMessage extends BaseMessage {
  type: "notification"
  notificationType: "success" | "warning" | "info" | "error"
}

interface ConsultationMessage extends BaseMessage {
  type: "consultation"
  suggestions: string[]
  reasoning?: string
}

export type Message = BaseMessage | ScheduleMessage | ScheduleListMessage | NotificationMessage | ConsultationMessage

interface MessageBubbleProps {
  message: Message
  onEditSchedule?: (scheduleId: string) => void
  onDeleteSchedule?: (scheduleId: string) => void
}

export function MessageBubble({ message, onEditSchedule, onDeleteSchedule }: MessageBubbleProps) {
  const isUser = message.sender === "user"

  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[80%] rounded-lg ${
          isUser ? "bg-primary text-primary-foreground" : "bg-card text-card-foreground border border-border"
        }`}
      >
        {message.type === "normal" && (
          <div className="p-3">
            <div className="text-sm">{message.content}</div>
            <MessageTimestamp message={message} />
          </div>
        )}

        {message.type === "schedule" && (
          <ScheduleMessageContent
            message={message as ScheduleMessage}
            onEdit={onEditSchedule}
            onDelete={onDeleteSchedule}
          />
        )}

        {message.type === "schedule-list" && <ScheduleListMessageContent message={message as ScheduleListMessage} />}

        {message.type === "notification" && <NotificationMessageContent message={message as NotificationMessage} />}

        {message.type === "consultation" && <ConsultationMessageContent message={message as ConsultationMessage} />}
      </div>
    </div>
  )
}

function ScheduleMessageContent({
  message,
  onEdit,
  onDelete,
}: {
  message: ScheduleMessage
  onEdit?: (scheduleId: string) => void
  onDelete?: (scheduleId: string) => void
}) {
  const { scheduleData } = message
  const isUser = message.sender === "user"

  return (
    <div className="p-3 space-y-3">
      <div className="text-sm">{message.content}</div>

      <Card className={`p-4 ${isUser ? "bg-primary-foreground/10" : "bg-muted/50"}`}>
        <div className="space-y-3">
          <div className="flex items-start justify-between">
            <h4 className="font-semibold text-base">{scheduleData.title}</h4>
            <Badge
              variant={
                scheduleData.status === "confirmed"
                  ? "default"
                  : scheduleData.status === "pending"
                    ? "secondary"
                    : "destructive"
              }
            >
              {scheduleData.status}
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
            <div className="flex items-center space-x-2">
              <Calendar className="h-4 w-4 text-muted-foreground" />
              <span>{scheduleData.date}</span>
            </div>
            <div className="flex items-center space-x-2">
              <Clock className="h-4 w-4 text-muted-foreground" />
              <span>{scheduleData.time}</span>
            </div>
            {scheduleData.location && (
              <div className="flex items-center space-x-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span>{scheduleData.location}</span>
              </div>
            )}
            {scheduleData.attendees && scheduleData.attendees.length > 0 && (
              <div className="flex items-center space-x-2">
                <Users className="h-4 w-4 text-muted-foreground" />
                <span>{scheduleData.attendees.length} attendees</span>
              </div>
            )}
          </div>

          {scheduleData.description && (
            <div className="text-sm text-muted-foreground border-t pt-2">{scheduleData.description}</div>
          )}

          {!isUser && (
            <div className="flex space-x-2 pt-2 border-t">
              <Button size="sm" variant="outline" onClick={() => onEdit?.(message.id)}>
                <Edit className="h-3 w-3 mr-1" />
                Edit
              </Button>
              <Button size="sm" variant="outline" onClick={() => onDelete?.(message.id)}>
                <Trash2 className="h-3 w-3 mr-1" />
                Cancel
              </Button>
            </div>
          )}
        </div>
      </Card>

      <MessageTimestamp message={message} />
    </div>
  )
}

function ScheduleListMessageContent({ message }: { message: ScheduleListMessage }) {
  return (
    <div className="p-3 space-y-3">
      <div className="text-sm">{message.content}</div>

      {message.schedules.length === 0 ? (
        <Card className="p-4 bg-muted/30">
          <div className="text-center text-muted-foreground">
            <Calendar className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">Không có lịch trình nào</p>
          </div>
        </Card>
      ) : (
        <div className="space-y-3">
          {message.schedules.map((schedule, index) => (
            <Card key={index} className="p-4 bg-muted/50 hover:bg-muted/70 transition-colors">
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <h4 className="font-semibold text-sm">{schedule.title}</h4>
                  <Badge
                    variant={
                      schedule.status === "confirmed"
                        ? "default"
                        : schedule.status === "pending"
                          ? "secondary"
                          : "destructive"
                    }
                    className="text-xs"
                  >
                    {schedule.status === "confirmed" ? "Đã xác nhận" : 
                     schedule.status === "pending" ? "Đang chờ" : "Đã hủy"}
                  </Badge>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs">
                  <div className="flex items-center space-x-2 text-muted-foreground">
                    <Calendar className="h-3 w-3" />
                    <span>{schedule.date}</span>
                  </div>
                  <div className="flex items-center space-x-2 text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    <span>{schedule.time}</span>
                  </div>
                  {schedule.location && (
                    <div className="flex items-center space-x-2 text-muted-foreground">
                      <MapPin className="h-3 w-3" />
                      <span>{schedule.location}</span>
                    </div>
                  )}
                  {schedule.attendees && schedule.attendees.length > 0 && (
                    <div className="flex items-center space-x-2 text-muted-foreground">
                      <Users className="h-3 w-3" />
                      <span>{schedule.attendees.length} người tham gia</span>
                    </div>
                  )}
                </div>

                {schedule.description && (
                  <div className="text-xs text-muted-foreground bg-background/50 rounded p-2 border-l-2 border-primary/20">
                    {schedule.description}
                  </div>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <MessageTimestamp message={message} />
    </div>
  )
}

function NotificationMessageContent({ message }: { message: NotificationMessage }) {
  const getIcon = () => {
    switch (message.notificationType) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "warning":
        return <AlertCircle className="h-4 w-4 text-yellow-500" />
      case "error":
        return <AlertCircle className="h-4 w-4 text-red-500" />
      default:
        return <Info className="h-4 w-4 text-blue-500" />
    }
  }

  const getBgColor = () => {
    switch (message.notificationType) {
      case "success":
        return "bg-green-50 border-green-200"
      case "warning":
        return "bg-yellow-50 border-yellow-200"
      case "error":
        return "bg-red-50 border-red-200"
      default:
        return "bg-blue-50 border-blue-200"
    }
  }

  return (
    <div className="p-3 space-y-3">
      <Card className={`p-3 ${getBgColor()}`}>
        <div className="flex items-start space-x-2">
          {getIcon()}
          <div className="flex-1 text-sm">{message.content}</div>
        </div>
      </Card>

      <MessageTimestamp message={message} />
    </div>
  )
}

function ConsultationMessageContent({ message }: { message: ConsultationMessage }) {
  return (
    <div className="p-3 space-y-3">
      <div className="text-sm">{message.content}</div>

      <Card className="p-4 bg-muted/50">
        <div className="space-y-3">
          <h4 className="font-semibold text-sm flex items-center space-x-2">
            <Info className="h-4 w-4" />
            <span>Scheduling Suggestions</span>
          </h4>

          <ul className="space-y-2">
            {message.suggestions.map((suggestion, index) => (
              <li key={index} className="flex items-start space-x-2 text-sm">
                <div className="w-1.5 h-1.5 bg-accent rounded-full mt-2 flex-shrink-0"></div>
                <span>{suggestion}</span>
              </li>
            ))}
          </ul>

          {message.reasoning && (
            <div className="text-xs text-muted-foreground border-t pt-2">
              <strong>Reasoning:</strong> {message.reasoning}
            </div>
          )}
        </div>
      </Card>

      <MessageTimestamp message={message} />
    </div>
  )
}

function MessageTimestamp({ message }: { message: Message }) {
  const isUser = message.sender === "user"

  return (
    <div className={`text-xs ${isUser ? "text-primary-foreground/70" : "text-muted-foreground"}`}>
      {message.timestamp.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
    </div>
  )
}
