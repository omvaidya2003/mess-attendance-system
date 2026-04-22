// Business logic helpers

export const MEAL_PLAN_PRICES = {
  FULL: 3000,  // Morning + Evening
  HALF: 1800,  // One meal per day
} as const

export const MEAL_PLAN_LABELS = {
  FULL: 'Full (Morning + Evening)',
  HALF: 'Half (One Meal)',
} as const

export const MEAL_TYPE_LABELS = {
  MORNING: 'Morning',
  EVENING: 'Evening',
} as const

export const PAYMENT_MODE_LABELS = {
  CASH: 'Cash',
  UPI: 'UPI',
  BANK_TRANSFER: 'Bank Transfer',
  OTHER: 'Other',
} as const

/**
 * Determine if a day is "attended" based on meal records.
 *
 * Business Rule:
 *   - FULL plan: If the customer ate at least 1 meal that day → day = ATTENDED
 *   - HALF plan: Only their subscribed meal matters → must be present
 */
export function isDayAttended(
  morningPresent: boolean | null,
  eveningPresent: boolean | null,
  mealPlan: 'FULL' | 'HALF'
): boolean {
  if (mealPlan === 'FULL') {
    // At least one meal eaten = attended
    return (morningPresent === true) || (eveningPresent === true)
  }
  // HALF plan: we track only one of the meals
  return (morningPresent === true) || (eveningPresent === true)
}

/**
 * Count attended days from attendance records grouped by date.
 */
export function countAttendedDays(
  records: { date: string; morningPresent: boolean; eveningPresent: boolean }[],
  mealPlan: 'FULL' | 'HALF'
): number {
  return records.filter(r => isDayAttended(r.morningPresent, r.eveningPresent, mealPlan)).length
}

/**
 * Get current month in YYYY-MM format
 */
export function currentMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

/**
 * Format month string to readable label
 */
export function formatMonth(month: string): string {
  const [year, m] = month.split('-')
  const date = new Date(Number(year), Number(m) - 1, 1)
  return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
}

/**
 * Get total monthly fee for a customer
 */
export function getMonthlyFee(mealPlan: 'FULL' | 'HALF'): number {
  return MEAL_PLAN_PRICES[mealPlan]
}

/**
 * Format currency in INR
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

/**
 * Calculate the expiry date (last date of slot) based on carry-forward logic.
 * Customer pays for 30 attended days. If fully absent on a day, it carries forward.
 */
export function calculateExpiryDate(
  startDate: string | Date,
  attendances: { date: string | Date; mealType: string; isPresent: boolean }[],
  mealPlan: 'FULL' | 'HALF'
): Date {
  const start = new Date(startDate)
  start.setUTCHours(0, 0, 0, 0)
  
  const today = new Date()
  today.setUTCHours(0, 0, 0, 0)

  // End date starts as exactly 29 days after start date (30 days total)
  let pastAbsentDays = 0

  // Group attendances by date
  const attMap = new Map<string, { morning: boolean; evening: boolean }>()
  for (const a of attendances) {
    const dk = new Date(a.date).toISOString().split('T')[0]
    const entry = attMap.get(dk) || { morning: false, evening: false }
    if (a.mealType === 'MORNING') entry.morning = a.isPresent
    if (a.mealType === 'EVENING') entry.evening = a.isPresent
    attMap.set(dk, entry)
  }

  // Count absent days in the past
  let current = new Date(start)
  while (current < today) {
    const dk = current.toISOString().split('T')[0]
    const meals = attMap.get(dk)
    
    // Only carry forward if the day was explicitly marked and the user was absent
    if (meals && !isDayAttended(meals.morning, meals.evening, mealPlan)) {
      pastAbsentDays++
    }
    current.setUTCDate(current.getUTCDate() + 1)
  }

  const expiryDate = new Date(start)
  // Adding 29 days exactly to hit the 30th date inclusively
  expiryDate.setUTCDate(expiryDate.getUTCDate() + 29 + pastAbsentDays)
  
  return expiryDate
}
