"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { useToast } from "@/hooks/use-toast"
import { 
  Mail, 
  Calendar, 
  RefreshCw, 
  Settings, 
  CheckCircle, 
  AlertTriangle, 
  XCircle,
  Webhook
} from "lucide-react"
import { schedulingAPI } from "@/lib/api"

interface NotificationStatus {
  email_configured: boolean
  smtp_working: boolean
  last_email_test?: string
  error?: string
}

interface GoogleSyncStatus {
  sync_state: {
    channel_id?: string
    resource_id?: string
    last_sync?: string
    next_sync?: string
  }
  files: {
    credentials: boolean
    token: boolean
  }
  database: {
    active_schedules: number
    synced_schedules: number
  }
}

export function SettingsPanel() {
  const [email, setEmail] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [notificationStatus, setNotificationStatus] = useState<NotificationStatus | null>(null)
  const [googleStatus, setGoogleStatus] = useState<GoogleSyncStatus | null>(null)
  const [syncLoading, setSyncLoading] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    loadStatus()
  }, [])

  const loadStatus = async () => {
    try {
      // Load notification status
      const notifResponse = await schedulingAPI.getNotificationStatus()
      if (notifResponse.success) {
        setNotificationStatus(notifResponse.data)
      }

      // Load Google sync status
      const googleResponse = await schedulingAPI.debugGoogleSync()
      if (googleResponse.success) {
        setGoogleStatus(googleResponse.data)
      }
    } catch (error) {
      console.error("Failed to load status:", error)
    }
  }

  const handleSetupEmail = async () => {
    if (!email.trim()) {
      toast({
        title: "Email Required",
        description: "Please enter an email address",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)
    try {
      const response = await schedulingAPI.setupEmail(email)
      if (response.success) {
        toast({
          title: "Email Setup Successful",
          description: "Email notifications have been configured",
        })
        loadStatus() // Reload status
      } else {
        throw new Error(response.error)
      }
    } catch (error) {
      toast({
        title: "Email Setup Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleTestEmail = async () => {
    if (!email.trim()) {
      toast({
        title: "Email Required",
        description: "Please enter an email address",
        variant: "destructive",
      })
      return
    }

    setIsLoading(true)
    try {
      const response = await schedulingAPI.testEmail(email)
      if (response.success) {
        toast({
          title: "Test Email Sent",
          description: "Check your inbox for the test email",
        })
        loadStatus() // Reload status
      } else {
        throw new Error(response.error)
      }
    } catch (error) {
      toast({
        title: "Test Email Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleManualSync = async () => {
    setSyncLoading(true)
    try {
      const response = await schedulingAPI.manualGoogleSync()
      if (response.success) {
        toast({
          title: "Sync Initiated",
          description: response.data?.message || "Google Calendar sync has been queued",
        })
        // Reload status after a short delay
        setTimeout(loadStatus, 2000)
      } else {
        throw new Error(response.error)
      }
    } catch (error) {
      toast({
        title: "Sync Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      })
    } finally {
      setSyncLoading(false)
    }
  }

  const handleResetWebhook = async () => {
    setSyncLoading(true)
    try {
      const response = await schedulingAPI.resetGoogleWebhook()
      if (response.success) {
        toast({
          title: "Webhook Reset",
          description: "Google Calendar webhook has been reset successfully",
        })
        loadStatus() // Reload status
      } else {
        throw new Error(response.error)
      }
    } catch (error) {
      toast({
        title: "Webhook Reset Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      })
    } finally {
      setSyncLoading(false)
    }
  }

  const getStatusBadge = (status: boolean, trueText: string, falseText: string) => {
    return (
      <Badge variant={status ? "default" : "destructive"} className="ml-2">
        {status ? (
          <>
            <CheckCircle className="w-3 h-3 mr-1" />
            {trueText}
          </>
        ) : (
          <>
            <XCircle className="w-3 h-3 mr-1" />
            {falseText}
          </>
        )}
      </Badge>
    )
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-center space-x-2">
        <Settings className="w-5 h-5" />
        <h2 className="text-2xl font-bold">Settings</h2>
      </div>

      {/* Email Notifications Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Mail className="w-5 h-5 mr-2" />
            Email Notifications
          </CardTitle>
          <CardDescription>
            Configure email notifications for schedule reminders and updates
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="email">Email Address</Label>
            <Input
              id="email"
              type="email"
              placeholder="your.email@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          
          <div className="flex space-x-2">
            <Button onClick={handleSetupEmail} disabled={isLoading}>
              {isLoading ? <RefreshCw className="w-4 h-4 mr-2 animate-spin" /> : null}
              Setup Email
            </Button>
            <Button variant="outline" onClick={handleTestEmail} disabled={isLoading}>
              Test Email
            </Button>
          </div>

          {notificationStatus && (
            <div className="space-y-2 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
              <div className="flex items-center">
                <span className="text-sm font-medium">Email Configured:</span>
                {getStatusBadge(notificationStatus.email_configured, "Yes", "No")}
              </div>
              <div className="flex items-center">
                <span className="text-sm font-medium">SMTP Working:</span>
                {getStatusBadge(notificationStatus.smtp_working, "Yes", "No")}
              </div>
              {notificationStatus.last_email_test && (
                <div className="text-sm text-gray-600 dark:text-gray-400">
                  Last test: {new Date(notificationStatus.last_email_test).toLocaleString()}
                </div>
              )}
              {notificationStatus.error && (
                <div className="flex items-start space-x-2">
                  <AlertTriangle className="w-4 h-4 text-red-500 mt-0.5" />
                  <span className="text-sm text-red-600 dark:text-red-400">
                    {notificationStatus.error}
                  </span>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Google Calendar Integration Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calendar className="w-5 h-5 mr-2" />
            Google Calendar Integration
          </CardTitle>
          <CardDescription>
            Sync schedules with your Google Calendar
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex space-x-2">
            <Button onClick={handleManualSync} disabled={syncLoading}>
              {syncLoading ? (
                <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="w-4 h-4 mr-2" />
              )}
              Manual Sync
            </Button>
            <Button variant="outline" onClick={handleResetWebhook} disabled={syncLoading}>
              <Webhook className="w-4 h-4 mr-2" />
              Reset Webhook
            </Button>
            <Button variant="outline" onClick={loadStatus}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Refresh Status
            </Button>
          </div>

          {googleStatus && (
            <div className="space-y-4 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
              <div>
                <h4 className="font-medium mb-2">Authentication</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div className="flex items-center">
                    <span>Credentials:</span>
                    {getStatusBadge(googleStatus.files.credentials, "Yes", "Missing")}
                  </div>
                  <div className="flex items-center">
                    <span>Token:</span>
                    {getStatusBadge(googleStatus.files.token, "Yes", "Missing")}
                  </div>
                </div>
              </div>
              
              <Separator />
              
              <div>
                <h4 className="font-medium mb-2">Sync Status</h4>
                <div className="space-y-1 text-sm">
                  {googleStatus.sync_state.channel_id && (
                    <div>Channel ID: <code className="text-xs bg-gray-200 dark:bg-gray-800 px-1 rounded">{googleStatus.sync_state.channel_id}</code></div>
                  )}
                  {googleStatus.sync_state.last_sync && (
                    <div>Last Sync: {new Date(googleStatus.sync_state.last_sync).toLocaleString()}</div>
                  )}
                  {googleStatus.sync_state.next_sync && (
                    <div>Next Sync: {new Date(googleStatus.sync_state.next_sync).toLocaleString()}</div>
                  )}
                </div>
              </div>
              
              <Separator />
              
              <div>
                <h4 className="font-medium mb-2">Database Stats</h4>
                <div className="grid grid-cols-2 gap-2 text-sm">
                  <div>Active Schedules: <strong>{googleStatus.database.active_schedules}</strong></div>
                  <div>Synced Schedules: <strong>{googleStatus.database.synced_schedules}</strong></div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
