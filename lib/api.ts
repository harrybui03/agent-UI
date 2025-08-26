// API configuration and service functions for the scheduling agent backend

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"

export interface ApiResponse<T> {
  success: boolean
  data?: T
  error?: string
  message?: string
}

export interface ScheduleRequest {
  prompt: string
  user_email?: string
}

export interface ScheduleData {
  id: string
  title: string
  date: string
  time: string
  location?: string
  attendees?: string[]
  description?: string
  status: "confirmed" | "pending" | "cancelled"
  priority?: "low" | "medium" | "high"
  created_at: string
  updated_at: string
}

export interface ChatMessage {
  role: "user" | "assistant"
  content: string
  timestamp: string
  message_type?: "schedule" | "schedule_list" | "consultation" | "notification" | "normal"
  schedule_data?: ScheduleData
  schedules?: ScheduleData[]
  suggestions?: string[]
  reasoning?: string
}

export interface NotificationData {
  id: string
  title: string
  message: string
  type: "reminder" | "update" | "alert"
  timestamp: string
  schedule_id?: string
  read: boolean
}

class SchedulingAPI {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        headers: {
          "Content-Type": "application/json",
          ...options.headers,
        },
        ...options,
      })

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`)
      }

      const data = await response.json()
      return {
        success: true,
        data,
      }
    } catch (error) {
      console.error("API request failed:", error)
      return {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error occurred",
      }
    }
  }

  // Process prompt with AI agent (match với /schedules/prompt)
  async processPrompt(content: string): Promise<ApiResponse<{ result: any }>> {
    return this.request<{ result: any }>("/schedules/prompt", {
      method: "POST",
      body: JSON.stringify({
        content,
      }),
    })
  }

  // Get list of schedules
  async getSchedules(userEmail?: string): Promise<ApiResponse<ScheduleData[]>> {
    const params = userEmail ? `?user_email=${encodeURIComponent(userEmail)}` : ""
    return this.request<ScheduleData[]>(`/schedules${params}`)
  }

  // Get schedule by ID
  async getSchedule(scheduleId: string): Promise<ApiResponse<ScheduleData>> {
    return this.request<ScheduleData>(`/schedules/${scheduleId}`)
  }

  // Update a schedule
  async updateSchedule(scheduleId: string, updates: Partial<ScheduleData>): Promise<ApiResponse<ScheduleData>> {
    return this.request<ScheduleData>(`/schedules/${scheduleId}`, {
      method: "PUT",
      body: JSON.stringify(updates),
    })
  }

  // Delete/cancel a schedule
  async deleteSchedule(scheduleId: string): Promise<ApiResponse<{ message: string }>> {
    return this.request<{ message: string }>(`/schedules/${scheduleId}`, {
      method: "DELETE",
    })
  }

  // Get scheduling consultation/advice
  async getConsultation(
    prompt: string,
    userEmail?: string,
  ): Promise<
    ApiResponse<{
      suggestions: string[]
      reasoning: string
    }>
  > {
    return this.request<{
      suggestions: string[]
      reasoning: string
    }>("/schedules/consult", {
      method: "POST",
      body: JSON.stringify({
        prompt,
        user_email: userEmail,
      }),
    })
  }

  // Get notification status
  async getNotificationStatus(): Promise<ApiResponse<any>> {
    return this.request<any>("/schedules/notification-status")
  }

  // Setup email for notifications
  async setupEmail(email: string): Promise<ApiResponse<any>> {
    return this.request<any>("/schedules/setup-email", {
      method: "POST",
      body: JSON.stringify({ email }),
    })
  }

  // Test email configuration
  async testEmail(email: string): Promise<ApiResponse<any>> {
    return this.request<any>("/schedules/test-email", {
      method: "POST",
      body: JSON.stringify({ email }),
    })
  }

  // Manual Google Calendar sync
  async manualGoogleSync(): Promise<ApiResponse<{ message: string }>> {
    return this.request<{ message: string }>("/schedules/google/sync", {
      method: "POST",
    })
  }

  // Debug Google sync status
  async debugGoogleSync(): Promise<ApiResponse<any>> {
    return this.request<any>("/schedules/google/debug")
  }

  // Reset Google webhook
  async resetGoogleWebhook(): Promise<ApiResponse<any>> {
    return this.request<any>("/schedules/google/reset-webhook", {
      method: "POST",
    })
  }

  // Health check
  async healthCheck(): Promise<ApiResponse<{ status: string; message: string }>> {
    return this.request<{ status: string; message: string }>("/health")
  }
}

export const schedulingAPI = new SchedulingAPI()

// Utility functions for API integration
export const handleApiError = (error: string): string => {
  if (error.includes("fetch")) {
    return "Unable to connect to the scheduling service. Please check your connection and try again."
  }
  if (error.includes("404")) {
    return "The requested resource was not found."
  }
  if (error.includes("500")) {
    return "Server error occurred. Please try again later."
  }
  return error || "An unexpected error occurred."
}

export const formatScheduleForDisplay = (schedule: ScheduleData) => {
  return {
    id: schedule.id,
    title: schedule.title,
    date: new Date(schedule.date).toLocaleDateString(),
    time: schedule.time,
    location: schedule.location,
    attendees: schedule.attendees,
    description: schedule.description,
    status: schedule.status,
    priority: schedule.priority || "medium",
  }
}
