import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { getMonthlyFee } from '@/lib/utils'
import { format } from 'date-fns'

// GET /api/dashboard — summary stats for admin dashboard
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)
  const currentMonth = format(today, 'yyyy-MM')

  const [activeCustomers, todayPresentIds, payments, allActive] = await Promise.all([
    prisma.customer.count({ where: { isActive: true } }),
    prisma.attendance.findMany({
      where: { date: today, isPresent: true },
      distinct: ['customerId'],
      select: { customerId: true },
    }),
    prisma.payment.findMany({
      where: { month: currentMonth },
      select: { amount: true },
    }),
    prisma.customer.findMany({
      where: { isActive: true },
      select: { mealPlan: true },
    }),
  ])

  const totalExpected = allActive.reduce((s, c) => s + getMonthlyFee(c.mealPlan), 0)
  const totalCollected = payments.reduce((s, p) => s + p.amount, 0)
  const totalPending = totalExpected - totalCollected

  return NextResponse.json({
    activeCustomers,
    todayPresent: todayPresentIds.length,
    todayAbsent: activeCustomers - todayPresentIds.length,
    totalExpected,
    totalCollected,
    totalPending,
    currentMonth,
  })
}
