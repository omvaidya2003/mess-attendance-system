# Mess Attendance System

A full-stack mess attendance and payment management system built with **Next.js 14**, **Prisma**, and **PostgreSQL**.

## Stack
- **Frontend**: Next.js 14 (App Router) + Vanilla CSS
- **Backend**: Next.js API Routes
- **Database**: PostgreSQL + Prisma ORM
- **Auth**: NextAuth.js (JWT, admin-only)
- **Hosting**: Vercel

## Setup

### 1. Configure `.env.local`
```env
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/mess_attendance?schema=public"
NEXTAUTH_URL="http://localhost:3000"
NEXTAUTH_SECRET="your-super-secret-key"
ADMIN_EMAIL="admin@mess.local"
ADMIN_PASSWORD="admin123"
```

### 2. Install dependencies
```bash
npm install
```

### 3. Create database
Open **pgAdmin** → create a new database named `mess_attendance`

### 4. Run migrations & seed
```bash
npm run db:migrate    # creates all tables
npm run db:seed       # creates admin account
```

### 5. Start dev server
```bash
npm run dev
```
Open http://localhost:3000 — login with your admin credentials.

## Business Rules
- **Full Plan** (₹3,000/month): Morning + Evening meals
- **Half Plan** (₹1,800/month): One meal per day  
- **Day attendance rule**: If at least 1 of 2 meals is eaten → full day counts as attended (no carry-forward)
- **Payments**: Multiple payment records per customer per month

## Pages
| Page | Description |
|---|---|
| `/dashboard` | Overview: attendance, payments summary |
| `/customers` | List, add, edit, deactivate customers |
| `/customers/[id]` | Detail: attendance calendar + payment history |
| `/attendance` | Daily bulk attendance marking |
| `/payments` | Record and view payment transactions |
| `/reports` | Monthly report with debt tracking |
