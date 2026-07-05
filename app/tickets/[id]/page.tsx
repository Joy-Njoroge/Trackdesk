"use client"

import type React from "react"

import { MainNav } from "@/components/main-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import {
  getTicketById,
  getTicketComments,
  createTicketComment,
  updateTicket,
  logActivity,
  formatTicketNumber,
  createNotification,
  type DatabaseTicket,
  type DatabaseTicketComment,
} from "@/lib/database"
import { useAuth } from "@/lib/auth"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { MessageSquare, Send, Loader2 } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { cn } from "@/lib/utils"

export default function TicketDetailPage({ params }: { params: { id: string } }) {
  const { id } = params
  const { user, isAuthenticated, isITStaff, isLoading } = useAuth()
  const router = useRouter()
  const [ticket, setTicket] = useState<DatabaseTicket | null>(null)
  const [comments, setComments] = useState<DatabaseTicketComment[]>([])
  const [loadingTicket, setLoadingTicket] = useState(true)
  const [newComment, setNewComment] = useState("")
  const [isInternal, setIsInternal] = useState(false)
  const [isSubmittingComment, setIsSubmittingComment] = useState(false)
  const [isUpdatingTicket, setIsUpdatingTicket] = useState(false)

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login")
      return
    }
    if (!isLoading && isAuthenticated) {
      loadTicket()
    }
  }, [isAuthenticated, isLoading, router, id])

  const loadTicket = async () => {
    setLoadingTicket(true)
    const [foundTicket, foundComments] = await Promise.all([getTicketById(id), getTicketComments(id)])
    if (!foundTicket) {
      toast({
        title: "Ticket Not Found",
        description: `Ticket with ID ${id} does not exist or you don't have access to it.`,
        variant: "destructive",
      })
      router.replace(isITStaff ? "/it/tickets" : "/employee/tickets")
      return
    }
    setTicket(foundTicket)
    setComments(foundComments)
    setLoadingTicket(false)
  }

  if (isLoading || loadingTicket || !isAuthenticated || !ticket) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <Loader2 className="h-6 w-6 animate-spin mr-2" />
        <p>Loading ticket details...</p>
      </div>
    )
  }

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim() || !user) return

    setIsSubmittingComment(true)
    try {
      const comment = await createTicketComment({
        ticket_id: ticket.id,
        user_id: user.id,
        comment_text: newComment.trim(),
        is_internal: isITStaff && isInternal,
      })

      if (!comment) throw new Error("Failed to add comment")

      setComments((prev) => [...prev, comment])
      setNewComment("")
      setIsInternal(false)
      toast({ title: "Comment Added", description: "Your comment has been added." })

      if (!comment.is_internal) {
        const recipientId = isITStaff ? ticket.requester_id : ticket.assigned_to
        if (recipientId && recipientId !== user.id) {
          await createNotification({
            user_id: recipientId,
            message: `New reply on ticket ${formatTicketNumber(ticket.ticket_number)}: ${ticket.title}`,
            type: "info",
            category: "ticket",
            action_url: `/tickets/${ticket.id}`,
          })
        }
      }
    } catch (error) {
      console.error("[v0] Error adding comment:", error)
      toast({ title: "Error", description: "Failed to add comment.", variant: "destructive" })
    } finally {
      setIsSubmittingComment(false)
    }
  }

  const handleCloseTicket = async () => {
    if (!user || !isITStaff) return

    setIsUpdatingTicket(true)
    try {
      const success = await updateTicket(ticket.id, { status: "closed" })
      if (!success) throw new Error("Failed to close ticket")

      await logActivity({
        user_id: user.id,
        action: "Ticket Closed",
        resource_type: "ticket",
        resource_id: ticket.id,
        details: { title: ticket.title },
      })

      setTicket((prev) => (prev ? { ...prev, status: "closed" } : prev))
      toast({ title: "Ticket Closed", description: "This ticket has been closed." })

      if (ticket.requester_id !== user.id) {
        await createNotification({
          user_id: ticket.requester_id,
          message: `Your ticket ${formatTicketNumber(ticket.ticket_number)} has been closed: ${ticket.title}`,
          type: "success",
          category: "ticket",
          action_url: `/tickets/${ticket.id}`,
        })
      }
    } catch (error) {
      console.error("[v0] Error closing ticket:", error)
      toast({ title: "Error", description: "Failed to close ticket.", variant: "destructive" })
    } finally {
      setIsUpdatingTicket(false)
    }
  }

  const canCloseTicket = isITStaff && ticket.status !== "closed" && ticket.status !== "resolved"
  const canComment = ticket.status !== "closed"

  return (
    <div className="flex flex-col w-full min-h-screen bg-gray-50">
      <MainNav />
      <main className="flex min-h-[calc(100vh_-_theme(spacing.16))] flex-1 flex-col gap-4 p-4 md:gap-8 md:p-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Ticket: {ticket.title}</h1>
            <p className="text-lg text-gray-600">ID: {formatTicketNumber(ticket.ticket_number)}</p>
          </div>
          {canCloseTicket && (
            <Button onClick={handleCloseTicket} disabled={isUpdatingTicket} variant="destructive">
              {isUpdatingTicket ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Closing...
                </>
              ) : (
                "Close Ticket"
              )}
            </Button>
          )}
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="lg:col-span-2 shadow-lg">
            <CardHeader>
              <CardTitle>Ticket Details</CardTitle>
              <CardDescription>Comprehensive information about the support ticket.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Status</Label>
                  <Input value={ticket.status.replace("_", " ")} readOnly className="capitalize" />
                </div>
                <div className="space-y-1">
                  <Label>Priority</Label>
                  <Input value={ticket.priority} readOnly className="capitalize" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Category</Label>
                  <Input value={ticket.category || "N/A"} readOnly />
                </div>
                <div className="space-y-1">
                  <Label>Reported By</Label>
                  <Input
                    value={`${ticket.requester?.name || "N/A"}${ticket.requester?.department ? ` (${ticket.requester.department})` : ""}`}
                    readOnly
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Assigned To</Label>
                  <Input value={ticket.assigned_user?.name || "Unassigned"} readOnly />
                </div>
                <div className="space-y-1">
                  <Label>Created At</Label>
                  <Input value={new Date(ticket.created_at).toLocaleString()} readOnly />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Description</Label>
                <Textarea value={ticket.description} readOnly className="min-h-[100px]" />
              </div>
              {ticket.resolved_at && (
                <div className="space-y-1">
                  <Label>Resolved At</Label>
                  <Input value={new Date(ticket.resolved_at).toLocaleString()} readOnly />
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <MessageSquare className="h-5 w-5" /> Comments
              </CardTitle>
              <CardDescription>Add or view comments related to this ticket.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="max-h-96 overflow-y-auto pr-2 space-y-4">
                {comments.length > 0 ? (
                  comments.map((comment) => {
                    const isCurrentUser = user?.id === comment.user_id

                    return (
                      <div
                        key={comment.id}
                        className={cn("flex items-start gap-3", isCurrentUser ? "justify-end" : "justify-start")}
                      >
                        {!isCurrentUser && (
                          <Avatar className="h-8 w-8">
                            <AvatarFallback>{comment.user?.name?.charAt(0).toUpperCase() || "?"}</AvatarFallback>
                          </Avatar>
                        )}
                        <div
                          className={cn(
                            "rounded-lg p-3 max-w-[75%]",
                            isCurrentUser ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-800",
                            comment.is_internal &&
                              isITStaff &&
                              !isCurrentUser &&
                              "border border-purple-300 bg-purple-50 text-purple-800",
                          )}
                        >
                          <p className="text-sm font-semibold">
                            {isCurrentUser ? "You" : comment.user?.name || "Unknown"}
                            {comment.is_internal && isITStaff && (
                              <span className="ml-2 text-xs text-purple-600">(Internal)</span>
                            )}
                          </p>
                          <p className="text-sm mt-1">{comment.comment_text}</p>
                          <p className="text-xs text-muted-foreground mt-1 text-right">
                            {new Date(comment.created_at).toLocaleString()}
                          </p>
                        </div>
                        {isCurrentUser && (
                          <Avatar className="h-8 w-8">
                            <AvatarFallback>{comment.user?.name?.charAt(0).toUpperCase() || "?"}</AvatarFallback>
                          </Avatar>
                        )}
                      </div>
                    )
                  })
                ) : (
                  <p className="text-center text-muted-foreground">No comments yet.</p>
                )}
              </div>
              <form onSubmit={handleAddComment} className="space-y-2 pt-4 border-t">
                {isITStaff && (
                  <div className="flex items-center gap-2">
                    <Checkbox
                      id="is_internal"
                      checked={isInternal}
                      onCheckedChange={(checked) => setIsInternal(checked as boolean)}
                    />
                    <Label htmlFor="is_internal" className="text-sm font-normal">
                      Internal note (not visible to requester)
                    </Label>
                  </div>
                )}
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Add a comment..."
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    className="flex-1 min-h-[40px] max-h-[120px]"
                    disabled={!canComment}
                  />
                  <Button type="submit" disabled={isSubmittingComment || !newComment.trim() || !canComment}>
                    {isSubmittingComment ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    <span className="sr-only">Send</span>
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
