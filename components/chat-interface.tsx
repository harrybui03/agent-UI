"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useToast } from "@/hooks/use-toast"
import { Calendar, Clock, MessageSquare, Bell, Send, Menu, BarChart3, AlertCircle, Settings } from "lucide-react"
import { MessageBubble, type Message } from "@/components/message-components"
import { ScheduleCalendarView, NotificationCenter, ScheduleStats } from "@/components/schedule-management"
import { SettingsPanel } from "@/components/settings-panel"
import { schedulingAPI, handleApiError, type ChatMessage } from "@/lib/api"

export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([])
  const [initialMessage, setInitialMessage] = useState<Message | null>(null)
  const [inputValue, setInputValue] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [activeTab, setActiveTab] = useState("chat")
  const [connectionStatus, setConnectionStatus] = useState<"connected" | "disconnected" | "checking">("checking")
  const [isClient, setIsClient] = useState(false)
  const { toast } = useToast()

  // Check if we're on client side to avoid hydration mismatch
  useEffect(() => {
    setIsClient(true)
    // Set initial message only on client side
    setInitialMessage({
      id: "1",
      content:
        "Hello! I'm your AI scheduling assistant. I can help you create schedules, view your existing appointments, provide scheduling advice, and send you notifications. How can I assist you today?",
      sender: "agent",
      timestamp: new Date(),
      type: "normal",
    })
  }, [])

  // Add initial message to messages after client hydration
  useEffect(() => {
    if (isClient && initialMessage && messages.length === 0) {
      setMessages([initialMessage])
    }
  }, [isClient, initialMessage, messages.length])

  // Check API connection on component mount (only on client)
  useEffect(() => {
    if (isClient) {
      checkConnection()
    }
  }, [isClient])

  const checkConnection = async () => {
    setConnectionStatus("checking")
    try {
      const response = await schedulingAPI.healthCheck()
      if (response.success) {
        setConnectionStatus("connected")
      } else {
        setConnectionStatus("disconnected")
        toast({
          title: "Connection Issue",
          description: "Unable to connect to the scheduling service. Using offline mode.",
          variant: "destructive",
        })
      }
    } catch (error) {
      setConnectionStatus("disconnected")
      toast({
        title: "Connection Failed",
        description: "Scheduling service is unavailable. Some features may not work.",
        variant: "destructive",
      })
    }
  }

  const convertApiMessageToMessage = (apiMessage: ChatMessage): Message => {
    const baseMessage = {
      id: Date.now().toString(),
      content: apiMessage.content,
      sender: apiMessage.role === "user" ? ("user" as const) : ("agent" as const),
      timestamp: new Date(apiMessage.timestamp),
    }

    switch (apiMessage.message_type) {
      case "schedule":
        return {
          ...baseMessage,
          type: "schedule" as const,
          scheduleData: apiMessage.schedule_data
            ? {
                title: apiMessage.schedule_data.title,
                date: new Date(apiMessage.schedule_data.date).toLocaleDateString(),
                time: apiMessage.schedule_data.time,
                location: apiMessage.schedule_data.location,
                attendees: apiMessage.schedule_data.attendees,
                description: apiMessage.schedule_data.description,
                status: apiMessage.schedule_data.status,
              }
            : undefined,
        }
      case "schedule_list":
        return {
          ...baseMessage,
          type: "schedule-list" as const,
          schedules:
            apiMessage.schedules?.map((schedule) => ({
              title: schedule.title,
              date: new Date(schedule.date).toLocaleDateString(),
              time: schedule.time,
              location: schedule.location,
              attendees: schedule.attendees,
              description: schedule.description,
              status: schedule.status,
            })) || [],
        }
      case "consultation":
        return {
          ...baseMessage,
          type: "consultation" as const,
          suggestions: apiMessage.suggestions || [],
          reasoning: apiMessage.reasoning,
        }
      case "notification":
        return {
          ...baseMessage,
          type: "notification" as const,
          notificationType: "info" as const,
        }
      default:
        return {
          ...baseMessage,
          type: "normal" as const,
        }
    }
  }

  const handleSendMessage = async () => {
    if (!inputValue.trim()) return

    const userMessage: Message = {
      id: Date.now().toString(),
      content: inputValue,
      sender: "user",
      timestamp: new Date(),
      type: "normal",
    }

    setMessages((prev) => [...prev, userMessage])
    const currentInput = inputValue
    setInputValue("")
    setIsLoading(true)

    try {
      if (connectionStatus === "connected") {
        // Use real API - processPrompt thay vì chatWithAgent
        const response = await schedulingAPI.processPrompt(currentInput)

        if (response.success && response.data) {
          // Debug: Log ra để xem structure của response
          console.log("API Response:", response)
          console.log("Response.data:", response.data)
          
          // Parse response từ AI agent để hiển thị đẹp hơn
          const result = response.data.result || response.data // Có thể result là nested hoặc direct
          console.log("Extracted result:", result)
          
          let agentMessage: Message
          
          // Kiểm tra nếu result là object chứa schedules
          if (result && typeof result === 'object' && result.schedules && Array.isArray(result.schedules)) {
            agentMessage = {
              id: (Date.now() + 1).toString(),
              content: result.message || "Đây là lịch trình của bạn:",
              sender: "agent",
              timestamp: new Date(),
              type: "schedule-list",
              schedules: result.schedules.map((schedule: any) => ({
                title: schedule.title || schedule.event_name || "Untitled Event",
                date: schedule.date || schedule.start_time || schedule.time || "TBD",
                time: schedule.time || schedule.start_time || "TBD", 
                location: schedule.location || schedule.venue,
                attendees: schedule.attendees || [],
                description: schedule.description || schedule.notes,
                status: schedule.status || "confirmed"
              }))
            }
          }
          // Kiểm tra nếu result là JSON string chứa schedules
          else if (typeof result === 'string') {
            try {
              const parsedResult = JSON.parse(result)
              
              // Nếu có schedules array, hiển thị dưới dạng schedule-list
              if (parsedResult.schedules && Array.isArray(parsedResult.schedules)) {
                agentMessage = {
                  id: (Date.now() + 1).toString(),
                  content: parsedResult.message || "Đây là lịch trình của bạn:",
                  sender: "agent",
                  timestamp: new Date(),
                  type: "schedule-list",
                  schedules: parsedResult.schedules.map((schedule: any) => ({
                    title: schedule.title || schedule.event_name || "Untitled Event",
                    date: schedule.date || schedule.start_time || schedule.time || "TBD",
                    time: schedule.time || schedule.start_time || "TBD", 
                    location: schedule.location || schedule.venue,
                    attendees: schedule.attendees || [],
                    description: schedule.description || schedule.notes,
                    status: schedule.status || "confirmed"
                  }))
                }
              }
              // Nếu có một schedule đơn lẻ
              else if (parsedResult.title || parsedResult.event_name) {
                agentMessage = {
                  id: (Date.now() + 1).toString(),
                  content: parsedResult.message || "Đã tạo lịch trình thành công:",
                  sender: "agent",
                  timestamp: new Date(),
                  type: "schedule",
                  scheduleData: {
                    title: parsedResult.title || parsedResult.event_name || "Untitled Event",
                    date: parsedResult.date || parsedResult.start_time || "TBD",
                    time: parsedResult.time || parsedResult.start_time || "TBD",
                    location: parsedResult.location || parsedResult.venue,
                    attendees: parsedResult.attendees || [],
                    description: parsedResult.description || parsedResult.notes,
                    status: parsedResult.status || "confirmed"
                  }
                }
              }
              // Nếu không phải schedule data, hiển thị text bình thường
              else {
                agentMessage = {
                  id: (Date.now() + 1).toString(),
                  content: parsedResult.message || result,
                  sender: "agent",
                  timestamp: new Date(),
                  type: "normal",
                }
              }
            } catch (parseError) {
              // Nếu parse JSON thất bại, hiển thị text bình thường
              agentMessage = {
                id: (Date.now() + 1).toString(),
                content: result,
                sender: "agent",
                timestamp: new Date(),
                type: "normal",
              }
            }
          } else {
            // Nếu result không phải string, convert về JSON
            agentMessage = {
              id: (Date.now() + 1).toString(),
              content: JSON.stringify(result, null, 2),
              sender: "agent",
              timestamp: new Date(),
              type: "normal",
            }
          }
          
          setMessages((prev) => [...prev, agentMessage])
        } else {
          throw new Error(response.error || "Failed to get response from agent")
        }
      } else {
        // Fallback to mock responses when API is unavailable
        await handleMockResponse(currentInput)
      }
    } catch (error) {
      console.error("Chat error:", error)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: `I apologize, but I'm having trouble processing your request right now. ${handleApiError(error instanceof Error ? error.message : "Unknown error")}`,
        sender: "agent",
        timestamp: new Date(),
        type: "notification",
        notificationType: "error",
      }
      setMessages((prev) => [...prev, errorMessage])

      toast({
        title: "Message Failed",
        description: "There was an error sending your message. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleMockResponse = async (input: string) => {
    // Fallback mock responses when API is unavailable
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        let agentResponse: Message

        if (input.toLowerCase().includes("schedule") && input.toLowerCase().includes("create")) {
          agentResponse = {
            id: (Date.now() + 1).toString(),
            content: "I've created your schedule! Here are the details:",
            sender: "agent",
            timestamp: new Date(),
            type: "schedule",
            scheduleData: {
              title: "Team Meeting",
              date: "Tomorrow",
              time: "2:00 PM - 3:00 PM",
              location: "Conference Room A",
              attendees: ["John Doe", "Jane Smith"],
              description: "Weekly team sync to discuss project progress",
              status: "confirmed",
            },
          }
        } else if (input.toLowerCase().includes("show") || input.toLowerCase().includes("view")) {
          agentResponse = {
            id: (Date.now() + 1).toString(),
            content: "Đây là lịch trình sắp tới của bạn:",
            sender: "agent",
            timestamp: new Date(),
            type: "schedule-list",
            schedules: [
              {
                title: "Họp nhóm phát triển sản phẩm",
                date: "Hôm nay",
                time: "2:00 PM - 3:30 PM",
                location: "Phòng họp A, Tầng 5",
                attendees: ["Nguyễn Văn A", "Trần Thị B", "Lê Văn C"],
                description: "Thảo luận về tiến độ dự án và cập nhật tính năng mới",
                status: "confirmed",
              },
              {
                title: "Cuộc hẹn với bác sĩ",
                date: "Ngày mai",
                time: "10:00 AM - 11:00 AM",
                location: "Bệnh viện Đa khoa Medlatec",
                description: "Khám sức khỏe định kỳ",
                status: "confirmed",
              },
              {
                title: "Gọi điện cho khách hàng",
                date: "Thứ Sáu",
                time: "3:00 PM - 4:00 PM",
                attendees: ["Phạm Văn D"],
                description: "Thảo luận về hợp đồng mới và yêu cầu kỹ thuật",
                status: "pending",
              },
            ],
          }
        } else if (input.toLowerCase().includes("advice") || input.toLowerCase().includes("suggest")) {
          agentResponse = {
            id: (Date.now() + 1).toString(),
            content: "Based on your current schedule, here are my recommendations:",
            sender: "agent",
            timestamp: new Date(),
            type: "consultation",
            suggestions: [
              "Schedule the meeting between 10 AM - 12 PM for better attendance",
              "Consider a 30-minute buffer between back-to-back meetings",
              "Tuesday and Wednesday mornings are your most productive times",
            ],
            reasoning: "Analysis based on your past meeting patterns and availability",
          }
        } else {
          agentResponse = {
            id: (Date.now() + 1).toString(),
            content:
              "I understand you want to work with schedules. You can ask me to create a schedule, view your appointments, or get scheduling advice. What would you like to do?",
            sender: "agent",
            timestamp: new Date(),
            type: "normal",
          }
        }

        setMessages((prev) => [...prev, agentResponse])
        resolve()
      }, 1000)
    })
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  const handleEditSchedule = async (scheduleId: string) => {
    try {
      // In a real implementation, this would open an edit dialog
      toast({
        title: "Edit Schedule",
        description: "Schedule editing functionality will be implemented here.",
      })
    } catch (error) {
      toast({
        title: "Edit Failed",
        description: "Unable to edit schedule. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleDeleteSchedule = async (scheduleId: string) => {
    try {
      if (connectionStatus === "connected") {
        const response = await schedulingAPI.deleteSchedule(scheduleId)
        if (response.success) {
          toast({
            title: "Schedule Cancelled",
            description: "The schedule has been successfully cancelled.",
          })
          // Refresh the schedule list or remove from local state
        } else {
          throw new Error(response.error)
        }
      } else {
        toast({
          title: "Offline Mode",
          description: "Cannot cancel schedule while offline.",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Cancellation Failed",
        description: handleApiError(error instanceof Error ? error.message : "Unknown error"),
        variant: "destructive",
      })
    }
  }

  return (
    <div className="flex h-screen bg-background">
      {!isClient ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-2 text-sm text-muted-foreground">Loading...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Sidebar */}
          <div
            className={`${sidebarOpen ? "w-80" : "w-16"} transition-all duration-300 bg-sidebar border-r border-sidebar-border flex flex-col`}
          >
        <div className="p-4 border-b border-sidebar-border">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="w-full justify-start"
          >
            <Menu className="h-4 w-4" />
            {sidebarOpen && <span className="ml-2">Schedule Assistant</span>}
          </Button>
        </div>

        {sidebarOpen && (
          <div className="flex-1 p-4 space-y-4">
            {/* Connection Status Indicator */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-sidebar-foreground">Status</h3>
                <Badge variant={connectionStatus === "connected" ? "default" : "destructive"} className="text-xs">
                  <div
                    className={`w-2 h-2 rounded-full mr-1 ${
                      connectionStatus === "connected"
                        ? "bg-green-500"
                        : connectionStatus === "checking"
                          ? "bg-yellow-500"
                          : "bg-red-500"
                    }`}
                  ></div>
                  {connectionStatus === "connected"
                    ? "Online"
                    : connectionStatus === "checking"
                      ? "Connecting"
                      : "Offline"}
                </Badge>
              </div>
              {connectionStatus === "disconnected" && (
                <Button size="sm" variant="outline" onClick={checkConnection} className="w-full bg-transparent">
                  Retry Connection
                </Button>
              )}
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-medium text-sidebar-foreground">Quick Actions</h3>
              <div className="space-y-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start"
                  onClick={() => setActiveTab("calendar")}
                >
                  <Calendar className="h-4 w-4 mr-2" />
                  View Schedules
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start"
                  onClick={() => setInputValue("Create a new meeting")}
                >
                  <Clock className="h-4 w-4 mr-2" />
                  Create Schedule
                </Button>
                <Button variant="ghost" size="sm" className="w-full justify-start" onClick={() => setActiveTab("chat")}>
                  <MessageSquare className="h-4 w-4 mr-2" />
                  Chat
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start"
                  onClick={() => setActiveTab("notifications")}
                >
                  <Bell className="h-4 w-4 mr-2" />
                  Notifications
                  <Badge variant="secondary" className="ml-auto">
                    3
                  </Badge>
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-medium text-sidebar-foreground">Recent Schedules</h3>
              <div className="space-y-2">
                <Card className="p-3">
                  <div className="text-sm font-medium">Team Meeting</div>
                  <div className="text-xs text-muted-foreground">Today, 2:00 PM</div>
                </Card>
                <Card className="p-3">
                  <div className="text-sm font-medium">Doctor Appointment</div>
                  <div className="text-xs text-muted-foreground">Tomorrow, 10:00 AM</div>
                </Card>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <div className="border-b border-border p-4 bg-card">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-lg font-semibold text-card-foreground">AI Scheduling Assistant</h1>
              <p className="text-sm text-muted-foreground">Create, view, and manage your schedules with AI</p>
            </div>
            <div className="flex items-center space-x-2">
              {connectionStatus === "disconnected" && (
                <Badge variant="outline" className="text-xs text-destructive">
                  <AlertCircle className="w-2 h-2 mr-1" />
                  Offline Mode
                </Badge>
              )}
              <Badge variant="outline" className="text-xs">
                <div
                  className={`w-2 h-2 rounded-full mr-1 ${
                    connectionStatus === "connected" ? "bg-accent" : "bg-muted-foreground"
                  }`}
                ></div>
                {connectionStatus === "connected" ? "Online" : "Offline"}
              </Badge>
            </div>
          </div>
        </div>

        {/* Tabs Navigation */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col">
          <div className="border-b border-border px-4">
            <TabsList className="grid w-full max-w-lg grid-cols-5">
              <TabsTrigger value="chat" className="flex items-center space-x-1">
                <MessageSquare className="h-3 w-3" />
                <span className="hidden sm:inline">Chat</span>
              </TabsTrigger>
              <TabsTrigger value="calendar" className="flex items-center space-x-1">
                <Calendar className="h-3 w-3" />
                <span className="hidden sm:inline">Calendar</span>
              </TabsTrigger>
              <TabsTrigger value="notifications" className="flex items-center space-x-1">
                <Bell className="h-3 w-3" />
                <span className="hidden sm:inline">Alerts</span>
              </TabsTrigger>
              <TabsTrigger value="stats" className="flex items-center space-x-1">
                <BarChart3 className="h-3 w-3" />
                <span className="hidden sm:inline">Stats</span>
              </TabsTrigger>
              <TabsTrigger value="settings" className="flex items-center space-x-1">
                <Settings className="h-3 w-3" />
                <span className="hidden sm:inline">Settings</span>
              </TabsTrigger>
            </TabsList>
          </div>

          {/* Chat Tab */}
          <TabsContent value="chat" className="flex-1 flex flex-col m-0">
            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4 max-w-4xl mx-auto">
                {messages.map((message) => (
                  <MessageBubble
                    key={message.id}
                    message={message}
                    onEditSchedule={handleEditSchedule}
                    onDeleteSchedule={handleDeleteSchedule}
                  />
                ))}

                {isLoading && (
                  <div className="flex justify-start">
                    <div className="bg-card text-card-foreground border border-border rounded-lg p-3 max-w-[70%]">
                      <div className="flex items-center space-x-2">
                        <div className="flex space-x-1">
                          <div className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"></div>
                          <div
                            className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"
                            style={{ animationDelay: "0.1s" }}
                          ></div>
                          <div
                            className="w-2 h-2 bg-muted-foreground rounded-full animate-bounce"
                            style={{ animationDelay: "0.2s" }}
                          ></div>
                        </div>
                        <span className="text-sm text-muted-foreground">AI is thinking...</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>

            {/* Input Area */}
            <div className="border-t border-border p-4 bg-card">
              <div className="max-w-4xl mx-auto">
                <div className="flex space-x-2">
                  <Input
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Type your message... (e.g., 'Create a meeting for tomorrow at 2 PM' or 'Show my schedule')"
                    className="flex-1"
                    disabled={isLoading}
                  />
                  <Button onClick={handleSendMessage} disabled={!inputValue.trim() || isLoading} size="icon">
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
                <div className="flex flex-wrap gap-2 mt-2">
                  <Button variant="outline" size="sm" onClick={() => setInputValue("Show my schedule for today")}>
                    View Today's Schedule
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setInputValue("Create a meeting for tomorrow at 2 PM")}
                  >
                    Create Meeting
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setInputValue("What time works best for a 1-hour meeting this week?")}
                  >
                    Get Scheduling Advice
                  </Button>
                </div>
              </div>
            </div>
          </TabsContent>

          {/* Calendar Tab */}
          <TabsContent value="calendar" className="flex-1 p-4 m-0">
            <ScheduleCalendarView />
          </TabsContent>

          {/* Notifications Tab */}
          <TabsContent value="notifications" className="flex-1 p-4 m-0">
            <NotificationCenter />
          </TabsContent>

          {/* Stats Tab */}
          <TabsContent value="stats" className="flex-1 p-4 m-0">
            <div className="space-y-6">
              <ScheduleStats />
              <Card className="p-6">
                <h3 className="text-lg font-semibold mb-4">Schedule Analytics</h3>
                <div className="text-center text-muted-foreground">
                  <BarChart3 className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>Analytics dashboard coming soon</p>
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* Settings Tab */}
          <TabsContent value="settings" className="flex-1 m-0">
            <SettingsPanel />
          </TabsContent>
        </Tabs>
      </div>
        </>
      )}
    </div>
  )
}
