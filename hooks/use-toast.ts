"use client"

// Simple toast replacement using browser alerts
export function toast({
  title,
  description,
  variant = "default",
}: {
  title?: string
  description?: string
  variant?: "default" | "destructive"
}) {
  const message = [title, description].filter(Boolean).join(": ")

  if (variant === "destructive") {
    alert(`❌ ${message}`)
  } else {
    alert(`✅ ${message}`)
  }

  return {
    id: Math.random().toString(),
    dismiss: () => {},
  }
}

export function useToast() {
  return {
    toasts: [],
    toast,
    dismiss: () => {},
  }
}

export { toast as default }
