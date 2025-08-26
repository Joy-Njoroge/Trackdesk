"use client"

import type React from "react"

import { MainNav } from "@/components/main-nav"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { mockTickets, getTicketById, mockUsers, simulateApiCall, type Comment, type TicketStatus } from "@/lib/data"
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
  const [ticket, setTicket] = useState(getTicketById(id))
  const [newComment, setNewComment] = useState("")
  const [isSubmittingComment, setIsSubmittingComment] = useState(false)
  const [isUpdatingTicket, setIsUpdatingTicket] = useState(false)

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.replace("/login")
    } else if (!isLoading && isAuthenticated && !ticket) {
      toast({
        title: "Ticket Not Found",
        description: `Ticket with ID ${id} does not exist.`,
        variant: "destructive",
      })
      router.replace(isITStaff ? "/it/tickets" : "/tickets")
    }
  }, [isAuthenticated, isLoading, router, ticket, id, isITStaff])

  if (isLoading || !isAuthenticated || !ticket) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-blue-50 to-purple-50">
        <p>Loading ticket details...</p>
      </div>
    )
  }

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim()) {
      toast({
        title: "Error",
        description: "Comment cannot be empty.",
        variant: "destructive",
      })
      return
    }
    if (!user) {
      toast({
        title: "Authentication Error",
        description: "You must be logged in to add a comment.",
        variant: "destructive",
      })
      return
    }

    setIsSubmittingComment(true)

    const comment: Comment = {
      id: `C${String(ticket.comments?.length || 0 + 1).padStart(3, "0")}-${Date.now()}`,
      userId: user.id,
      userName: user.name,
      text: newComment,
      createdAt: new Date().toISOString(),
      isInternal: isITStaff, // IT staff comments are internal
    }

    const updatedTicket = {
      ...ticket,
      comments: [...(ticket.comments || []), comment],
      updatedAt: new Date().toISOString(),
    }

    try {
      const ticketIndex = mockTickets.findIndex((t) => t.id === ticket.id)
      if (ticketIndex !== -1) {
        mockTickets[ticketIndex] = updatedTicket
        setTicket(updatedTicket) // Update local state
        setNewComment("") // Clear input
        toast({ title: "Comment Added", description: "Your comment has been added." })
      } else {
        throw new Error("Ticket not found for comment update.")
      }
      await simulateApiCall(updatedTicket)
    } catch (error: any) {
      toast({
        title: "Error",
        description: `Failed to add comment: ${error.message || "Unknown error"}`,
        variant: "destructive",
      })
    } finally {
      setIsSubmittingComment(false)
    }
  }

  const handleCloseTicket = async () => {
    if (!user) {
      toast({
        title: "Authentication Error",
        description: "You must be logged in to close a ticket.",
        variant: "destructive",
      })
      return
    }
    if (!isITStaff) {
      toast({
        title: "Unauthorized",
        description: "Only IT staff can close tickets.",
        variant: "destructive",
      })
      return
    }

    setIsUpdatingTicket(true)

    const updatedTicket = {
      ...ticket,
      status: "Closed" as TicketStatus, // Explicitly cast to TicketStatus
      closedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    try {
      const ticketIndex = mockTickets.findIndex((t) => t.id === ticket.id)
      if (ticketIndex !== -1) {
        mockTickets[ticketIndex] = updatedTicket
        setTicket(updatedTicket) // Update local state
        toast({ title: "Ticket Closed", description: `Ticket ${ticket.id} has been closed.` })
      } else {
        throw new Error("Ticket not found for closure.")
      }
      await simulateApiCall(updatedTicket)
    } catch (error: any) {
      toast({
        title: "Error",
        description: `Failed to close ticket: ${error.message || "Unknown error"}`,
        variant: "destructive",
      })
    } finally {
      setIsUpdatingTicket(false)
    }
  }

  const canCloseTicket = isITStaff && ticket.status !== "Closed" && ticket.status !== "Resolved"

  return (
    <div className="flex flex-col w-full min-h-screen bg-gray-50">
      <MainNav />
      <main className="flex min-h-[calc(100vh_-_theme(spacing.16))] flex-1 flex-col gap-4 p-4 md:gap-8 md:p-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Ticket: {ticket.title}</h1>
            <p className="text-lg text-gray-600">ID: {ticket.id}</p>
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
                  <Input value={ticket.status} readOnly />
                </div>
                <div className="space-y-1">
                  <Label>Priority</Label>
                  <Input value={ticket.priority} readOnly />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Category</Label>
                  <Input value={ticket.category} readOnly />
                </div>
                <div className="space-y-1">
                  <Label>Reported By</Label>
                  <Input value={`${ticket.reportedBy} (${ticket.department})`} readOnly />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <Label>Assigned To</Label>
                  <Input value={ticket.assignedTo || "Unassigned"} readOnly />
                </div>
                <div className="space-y-1">
                  <Label>Created At</Label>
                  <Input value={new Date(ticket.createdAt).toLocaleString()} readOnly />
                </div>
              </div>
              <div className="space-y-1">
                <Label>Description</Label>
                <Textarea value={ticket.description} readOnly className="min-h-[100px]" />
              </div>
              {ticket.resolutionNotes && (
                <div className="space-y-1">
                  <Label>Resolution Notes (IT)</Label>
                  <Textarea value={ticket.resolutionNotes} readOnly className="min-h-[80px]" />
                </div>
              )}
              {(ticket.resolvedAt || ticket.closedAt) && (
                <div className="grid grid-cols-2 gap-4">
                  {ticket.resolvedAt && (
                    <div className="space-y-1">
                      <Label>Resolved At</Label>
                      <Input value={new Date(ticket.resolvedAt).toLocaleString()} readOnly />
                    </div>
                  )}
                  {ticket.closedAt && (
                    <div className="space-y-1">
                      <Label>Closed At</Label>
                      <Input value={new Date(ticket.closedAt).toLocaleString()} readOnly />
                    </div>
                  )}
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
                {ticket.comments && ticket.comments.length > 0 ? (
                  ticket.comments.map((comment) => {
                    const commentUser = mockUsers.find((u) => u.id === comment.userId)
                    const isCurrentUser = user?.id === comment.userId
                    // For non-IT staff, only show non-internal comments or comments by themselves
                    if (!isITStaff && comment.isInternal && !isCurrentUser) return null

                    return (
                      <div
                        key={comment.id}
                        className={cn("flex items-start gap-3", isCurrentUser ? "justify-end" : "justify-start")}
                      >
                        {!isCurrentUser && (
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={commentUser?.avatar || "/placeholder.svg"} />
                            <AvatarFallback>{commentUser?.name.charAt(0).toUpperCase()}</AvatarFallback>
                          </Avatar>
                        )}
                        <div
                          className={cn(
                            "rounded-lg p-3 max-w-[75%]",
                            isCurrentUser ? "bg-blue-100 text-blue-800" : "bg-gray-100 text-gray-800",
                            comment.isInternal &&
                              isITStaff &&
                              !isCurrentUser &&
                              "border border-purple-300 bg-purple-50 text-purple-800", // Highlight internal comments for IT
                          )}
                        >
                          <p className="text-sm font-semibold">
                            {isCurrentUser ? "You" : comment.userName}
                            {comment.isInternal && isITStaff && (
                              <span className="ml-2 text-xs text-purple-600">(Internal)</span>
                            )}
                          </p>
                          <p className="text-sm mt-1">{comment.text}</p>
                          <p className="text-xs text-muted-foreground mt-1 text-right">
                            {new Date(comment.createdAt).toLocaleString()}
                          </p>
                        </div>
                        {isCurrentUser && (
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={commentUser?.avatar || "/placeholder.svg"} />
                            <AvatarFallback>{commentUser?.name.charAt(0).toUpperCase()}</AvatarFallback>
                          </Avatar>
                        )}
                      </div>
                    )
                  })
                ) : (
                  <p className="text-center text-muted-foreground">No comments yet.</p>
                )}
              </div>
              <form onSubmit={handleAddComment} className="flex gap-2 pt-4 border-t">
                <Textarea
                  placeholder="Add a comment..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="flex-1 min-h-[40px] max-h-[120px]"
                  disabled={ticket.status === "Closed" || ticket.status === "Resolved"} // Disable comment if ticket is closed/resolved
                />
                <Button
                  type="submit"
                  disabled={
                    isSubmittingComment ||
                    !newComment.trim() ||
                    ticket.status === "Closed" ||
                    ticket.status === "Resolved"
                  }
                >
                  {isSubmittingComment ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                  <span className="sr-only">Send</span>
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  )
}
