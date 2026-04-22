import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { getMonthlyFee } from '@/lib/utils'
import { startOfMonth, endOfMonth, eachDayOfInterval, format } from 'date-fns'

// GET /api/reports?month=YYYY-MM
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const month = searchParams.get('month') || format(new Date(), 'yyyy-MM')
  const [year, m] = month.split('-').map(Number)

  const monthStart = startOfMonth(new Date(year, m - 1))
  const monthEnd = endOfMonth(new Date(year, m - 1))
  const allDays = eachDayOfInterval({ start: monthStart, end: monthEnd })
  const totalDays = allDays.length

  // Get all active customers with their attendance and payments for this month
  const customers = await prisma.customer.findMany({
    where: { isActive: true },
    orderBy: { name: 'asc' },
    include: {
      attendances: {
        where: {
          date: { gte: monthStart, lte: monthEnd },
        },
      },
      payments: {
        where: { month },
      },
    },
  })

  const report = customers.map((c) => {
    // Group attendance by date → determine attended days
    const dayMap = new Map<string, { morning: boolean; evening: boolean }>()
    for (const a of c.attendances) {
      const dateKey = format(new Date(a.date), 'yyyy-MM-dd')
      const entry = dayMap.get(dateKey) || { morning: false, evening: false }
      if (a.mealType === 'MORNING') entry.morning = a.isPresent
      if (a.mealType === 'EVENING') entry.evening = a.isPresent
      dayMap.set(dateKey, entry)
    }

    let attendedDays = 0
    for (const meals of Array.from(dayMap.values())) {
      // Business rule: if at least 1 meal eaten → day attended
      if (meals.morning || meals.evening) {
        attendedDays++
      }
    }

    const absentDays = totalDays - attendedDays
    const monthlyFee = getMonthlyFee(c.mealPlan)
    const totalPaid = c.payments.reduce((sum, p) => sum + p.amount, 0)
    const balance = totalPaid - monthlyFee  // positive = overpaid, negative = debt

    return {
      customerId: c.id,
      name: c.name,
      phone: c.phone,
      address: c.address,
      flatNo: c.flatNo,
      mealPlan: c.mealPlan,
      totalDays,
      attendedDays,
      absentDays,
      attendancePercent: Math.round((attendedDays / totalDays) * 100),
      monthlyFee,
      totalPaid,
      balance,
      payments: c.payments,
    }
  })

  return NextResponse.json({ month, totalDays, report })
}

// GET /api/reports/dashboard — summary stats for admin dashboard
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)

  const currentMonth = format(today, 'yyyy-MM')

  const [totalCustomers, activeCustomers, todayAttendance, payments] = await Promise.all([
    prisma.customer.count(),
    prisma.customer.count({ where: { isActive: true } }),
    prisma.attendance.findMany({
      where: { date: today, isPresent: true },
      distinct: ['customerId'],
    }),
    prisma.payment.findMany({
      where: { month: currentMonth },
      include: { customer: { select: { mealPlan: true } } },
    }),
  ])

  // Total fees expected this month
  const allActive = await prisma.customer.findMany({ where: { isActive: true } })
  const totalExpected = allActive.reduce((s, c) => s + getMonthlyFee(c.mealPlan), 0)
  const totalCollected = payments.reduce((s, p) => s + p.amount, 0)
  const totalPending = totalExpected - totalCollected

  return NextResponse.json({
    totalCustomers,
    activeCustomers,
    todayPresent: todayAttendance.length,
    todayAbsent: activeCustomers - todayAttendance.length,
    totalExpected,
    totalCollected,
    totalPending,
    currentMonth,
  })
}
