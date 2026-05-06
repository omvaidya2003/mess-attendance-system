import twilio from 'twilio'

const accountSid = process.env.TWILIO_ACCOUNT_SID
const authToken = process.env.TWILIO_AUTH_TOKEN
const fromNumber = process.env.TWILIO_WHATSAPP_FROM // e.g. "whatsapp:+14155238886"

/**
 * Normalise an Indian mobile number to E.164 format.
 * Accepts: 9876543210 / 09876543210 / +919876543210
 */
function toE164(phone: string): string {
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('91') && digits.length === 12) return `+${digits}`
  if (digits.length === 10) return `+91${digits}`
  return `+${digits}` // already has country code
}

export interface WhatsAppPayload {
  toPhone: string
  customerName: string
  mealType: 'MORNING' | 'EVENING'
  isPresent: boolean
  date: string // "YYYY-MM-DD"
}

/**
 * Send a WhatsApp message to the customer about their meal attendance.
 * Only sends when the customer is marked PRESENT (no message for absences).
 */
export async function sendAttendanceNotification(payload: WhatsAppPayload): Promise<void> {
  // Skip if not marked present — no message for absent
  if (!payload.isPresent) return

  // Skip if Twilio is not configured
  if (!accountSid || !authToken || !fromNumber) {
    console.warn('[WhatsApp] Twilio env vars not set — skipping notification')
    return
  }

  const client = twilio(accountSid, authToken)

  const mealEmoji = payload.mealType === 'MORNING' ? '🌅' : '🌇'
  const mealLabel = payload.mealType === 'MORNING' ? 'Morning' : 'Evening'

  // Format date: "04 May 2026"
  const [y, m, d] = payload.date.split('-')
  const dateFormatted = new Date(`${y}-${m}-${d}`).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })

  const message =
    `${mealEmoji} *Mess Attendance Update*\n\n` +
    `Hello *${payload.customerName}*,\n\n` +
    `Your *${mealLabel} meal* attendance has been marked ✅ *Present* for *${dateFormatted}*.\n\n` +
    `Thank you for dining with us! 🍽️`

  const to = `whatsapp:${toE164(payload.toPhone)}`

  try {
    await client.messages.create({
      from: fromNumber,
      to,
      body: message,
    })
    console.log(`[WhatsApp] Sent ${mealLabel} notification to ${to}`)
  } catch (err) {
    // Log but don't throw — attendance should still be saved even if WhatsApp fails
    console.error(`[WhatsApp] Failed to send to ${to}:`, err)
  }
}
