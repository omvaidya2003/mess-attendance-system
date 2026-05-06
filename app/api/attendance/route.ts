import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { format } from 'date-fns'
import { sendAttendanceNotification } from '@/lib/whatsapp'

// GET /api/attendance?date=YYYY-MM-DD
// Returns all active customers with their attendance for the given date
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const dateStr = searchParams.get('date') || format(new Date(), 'yyyy-MM-dd')

  const date = new Date(dateStr)
  date.setUTCHours(0, 0, 0, 0)

  // Get all active customers
  const customers = await prisma.customer.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
    include: {
      attendances: {
        where: { date },
      },
    },
  })

  const result = customers.map((c) => {
    const morning = c.attendances.find((a) => a.mealType === 'MORNING')
    const evening = c.attendances.find((a) => a.mealType === 'EVENING')
    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      address: c.address,
      flatNo: c.flatNo,
      mealPlan: c.mealPlan,
      halfMealType: c.halfMealType,
      morningPresent: morning?.isPresent ?? null,
      eveningPresent: evening?.isPresent ?? null,
      morningId: morning?.id ?? null,
      eveningId: evening?.id ?? null,
    }
  })

  return NextResponse.json({ date: dateStr, customers: result })
}

// POST /api/attendance — bulk upsert attendance for a date + send WhatsApp notifications
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    // body: { date: "YYYY-MM-DD", records: [{ customerId, mealType, isPresent }] }
    const { date: dateStr, records } = body

    if (!dateStr || !Array.isArray(records)) {
      return NextResponse.json({ error: 'date and records required' }, { status: 400 })
    }

    const date = new Date(dateStr)
    date.setUTCHours(0, 0, 0, 0)

    // Collect unique customer IDs from records
    const customerIds = Array.from(new Set(records.map((r: { customerId: string }) => r.customerId as string)))

    // Fetch customers (name + phone) in one query for notifications
    const customers = await prisma.customer.findMany({
      where: { id: { in: customerIds } },
      select: { id: true, name: true, phone: true },
    })
    const customerMap = new Map(customers.map((c) => [c.id, c]))

    // Upsert each attendance record
    const ops = records.map((r: { customerId: string; mealType: string; isPresent: boolean }) =>
      prisma.attendance.upsert({
        where: {
          customerId_date_mealType: {
            customerId: r.customerId,
            date,
            mealType: r.mealType as any,
          },
        },
        update: { isPresent: r.isPresent, markedAt: new Date() },
        create: {
          customerId: r.customerId,
          date,
          mealType: r.mealType as any,
          isPresent: r.isPresent,
        },
      })
    )

    const results = await prisma.$transaction(ops)

    // Send WhatsApp notifications for each record (non-blocking — fire and forget)
    for (const r of records as { customerId: string; mealType: string; isPresent: boolean }[]) {
      const customer = customerMap.get(r.customerId)
      if (!customer) continue

      // Run in background — don't await so the API response is fast
      sendAttendanceNotification({
        toPhone: customer.phone,
        customerName: customer.name,
        mealType: r.mealType as 'MORNING' | 'EVENING',
        isPresent: r.isPresent,
        date: dateStr,
      }).catch((err) => console.error('[WhatsApp] background send error:', err))
    }

    return NextResponse.json({ saved: results.length })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
