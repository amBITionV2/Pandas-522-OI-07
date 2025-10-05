"use client"

import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { Unlock, Loader2 } from "lucide-react"

export function UnlockCapsuleButton({ capsuleId }: { capsuleId: string }) {
  const [isUnlocking, setIsUnlocking] = useState(false)
  const [status, setStatus] = useState("")
  const router = useRouter()

  const handleUnlock = async () => {
    setIsUnlocking(true)
    const supabase = createClient()

    try {
      setStatus("Fetching capsule...")
      const { data: capsule, error: fetchError } = await supabase
        .from("capsules")
        .select("*")
        .eq("id", capsuleId)
        .single()

      if (fetchError) throw fetchError

      setStatus("Analyzing sentiment...")
      const sentimentResponse = await fetch("/api/analyze-sentiment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: capsule.content.text }),
      })
      const sentimentData = await sentimentResponse.json()

      setStatus("Unlocking capsule...")
      const { error: updateError } = await supabase
        .from("capsules")
        .update({
          status: "unlocked",
          unlocked_at: new Date().toISOString(),
          sentiment_analysis: sentimentData.sentiment,
        })
        .eq("id", capsuleId)

      if (updateError) throw updateError

      if (capsule.intended_for_email) {
        setStatus("Sending notification...")
        console.log("[v0] Sending email to:", capsule.intended_for_email)
        const emailResponse = await fetch("/api/send-unlock-email", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            capsuleId,
            recipientEmail: capsule.intended_for_email,
            capsuleTitle: capsule.title,
          }),
        })
        const emailResult = await emailResponse.json()
        console.log("[v0] Email API response:", emailResult)

        if (!emailResponse.ok) {
          console.error("[v0] Email sending failed:", emailResult)
        } else {
          console.log("[v0] Email sent successfully!")
        }
      }

      router.refresh()
    } catch (error) {
      console.error("[v0] Error unlocking capsule:", error)
      alert("Failed to unlock capsule. Please try again.")
    } finally {
      setIsUnlocking(false)
      setStatus("")
    }
  }

  return (
    <div className="flex flex-col items-center gap-3">
      <Button
        onClick={handleUnlock}
        disabled={isUnlocking}
        size="lg"
        className="bg-orange-500 hover:bg-orange-600 text-white px-8"
      >
        {isUnlocking ? (
          <>
            <Loader2 className="mr-2 h-5 w-5 animate-spin" />
            Unlocking...
          </>
        ) : (
          <>
            <Unlock className="mr-2 h-5 w-5" />
            Unlock Capsule
          </>
        )}
      </Button>
      {status && <p className="text-sm text-amber-600 animate-pulse">{status}</p>}
    </div>
  )
}
