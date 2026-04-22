import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'

// GET /api/customers — list all customers
export async function GET(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { searchParams } = new URL(req.url)
  const search = searchParams.get('search') || ''
  const active = searchParams.get('active')

  const customers = await prisma.customer.findMany({
    where: {
      AND: [
        search
          ? {
              OR: [
                { name: { contains: search, mode: 'insensitive' } },
                { phone: { contains: search } },
                { address: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {},
        active !== null ? { isActive: active === 'true' } : {},
      ],
    },
    orderBy: { name: 'asc' },
  })

  return NextResponse.json(customers)
}

// POST /api/customers — create customer
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  if (!session) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await req.json()
    const { name, phone, email, address, flatNo, startDate, mealPlan, halfMealType } = body

    if (!name || !phone || !mealPlan || !startDate) {
      return NextResponse.json({ error: 'name, phone, mealPlan, startDate are required' }, { status: 400 })
    }

    const customer = await prisma.customer.create({
      data: {
        name,
        phone,
        email: email || null,
        address: address || null,
        flatNo: flatNo || null,
        startDate: new Date(startDate),
        mealPlan,
        halfMealType: mealPlan === 'HALF' ? halfMealType : null,
      },
    })

    return NextResponse.json(customer, { status: 201 })
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: 'Phone number already exists' }, { status: 409 })
    }
    console.error(error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
