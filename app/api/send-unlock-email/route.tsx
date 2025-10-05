import { createClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"
import { Resend } from "resend"

const resend = new Resend(process.env.RESEND_API_KEY)

export async function POST(request: NextRequest) {
  try {
    console.log("[v0] Email API called")
    console.log("[v0] RESEND_API_KEY exists:", !!process.env.RESEND_API_KEY)

    const supabase = await createClient()

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    console.log("[v0] User authenticated:", !!user)

    if (authError || !user) {
      console.error("[v0] Auth error:", authError)
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { capsuleId, recipientEmail, capsuleTitle } = await request.json()

    console.log("[v0] Email params:", { capsuleId, recipientEmail, capsuleTitle })

    if (!capsuleId || !recipientEmail) {
      console.error("[v0] Missing required fields")
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const capsuleUrl = `${process.env.NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL || "https://your-app.vercel.app"}/dashboard/capsule/${capsuleId}`

    console.log("[v0] Capsule URL:", capsuleUrl)
    console.log("[v0] Attempting to send email via Resend...")

    const { data, error } = await resend.emails.send({
      from: "Time Capsule <onboarding@resend.dev>",
      to: recipientEmail,
      subject: `Your Time Capsule "${capsuleTitle}" is Ready to Open!`,
      html: `
        <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto;">
          <h1 style="color: #92400e; font-family: serif;">🕰️ Time Capsule Unlocked!</h1>
          <p style="color: #78350f; font-size: 16px; line-height: 1.6;">
            Great news! A time capsule titled <strong>"${capsuleTitle}"</strong> has been unlocked and is waiting for you.
          </p>
          <p style="color: #78350f; font-size: 16px; line-height: 1.6;">
            This capsule contains memories, messages, and moments from the past that are now ready to be revealed.
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${capsuleUrl}" style="background-color: #f97316; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: bold; display: inline-block;">
              View Your Time Capsule
            </a>
          </div>
          <p style="color: #92400e; font-size: 14px;">
            If the button doesn't work, copy and paste this link into your browser:<br/>
            <a href="${capsuleUrl}" style="color: #f97316;">${capsuleUrl}</a>
          </p>
          <hr style="border: none; border-top: 1px solid #fde68a; margin: 30px 0;" />
          <p style="color: #92400e; font-size: 12px;">
            This email was sent because a time capsule was shared with you. If you didn't expect this, you can safely ignore it.
          </p>
        </div>
      `,
    })

    if (error) {
      console.error("[v0] Resend error:", error)
      return NextResponse.json({ error: "Failed to send email", details: error }, { status: 500 })
    }

    console.log("[v0] Email sent successfully:", data)
    return NextResponse.json({ success: true, data })
  } catch (error) {
    console.error("[v0] Email sending error:", error)
    return NextResponse.json({ error: "Internal server error", details: String(error) }, { status: 500 })
  }
}
