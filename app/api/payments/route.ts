import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

// GET /api/payments?month=YYYY-MM&customerId=...
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const month = searchParams.get('month')
  const customerId = searchParams.get('customerId')

  const payments = await prisma.payment.findMany({
    where: {
      ...(month && { month }),
      ...(customerId && { customerId }),
    },
    include: {
      customer: { select: { id: true, name: true, phone: true, mealPlan: true } },
    },
    orderBy: { paidAt: 'desc' },
  })

  return NextResponse.json(payments)
}

// POST /api/payments — record a payment
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { customerId, month, amount, paymentMode, note } = body

    if (!customerId || !month || !amount) {
      return NextResponse.json({ error: 'customerId, month, amount are required' }, { status: 400 })
    }

    const payment = await prisma.payment.create({
      data: {
        customerId,
        month,
        amount: Number(amount),
        paymentMode: paymentMode || 'CASH',
        note: note || null,
      },
      include: {
        customer: { select: { id: true, name: true, phone: true } },
      },
    })

    return NextResponse.json(payment, { status: 201 })
  } catch (error) {
    console.error(error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

// DELETE /api/payments?id=...
export async function DELETE(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const id = searchParams.get('id')
  if (!id) return NextResponse.json({ error: 'id required' }, { status: 400 })

  await prisma.payment.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
