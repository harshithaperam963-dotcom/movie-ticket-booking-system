# Movie Ticket Booking System

A full-stack movie ticket booking application with automated confirmation emails via background queue processing. Built as an internship project demonstrating modern web development practices.

## Architecture

This project has two independent parts:

| Part | Tech | Runs Where |
|------|------|------------|
| **Frontend** | Next.js, React, TypeScript, Tailwind CSS, Supabase | Live in this Bolt preview + locally |
| **Backend** | Express.js, TypeScript, Prisma, BullMQ, Redis, Nodemailer, Handlebars, Winston | Locally only (needs PostgreSQL + Redis + Gmail SMTP) |

The **frontend** uses Supabase (PostgreSQL) directly for data persistence and simulates the email queue worker in-browser so the full booking flow is testable in the live preview. The **backend** folder contains the complete Express + Prisma + BullMQ + Nodemailer implementation as specified by the internship requirements — runnable locally with your own PostgreSQL, Redis, and Gmail credentials.

## Live Preview (Frontend)

The frontend is already running. You can:

1. **Browse movies** — Home page with hero banner, featured movies, search
2. **Filter by genre** — Movies page with genre filters and search
3. **View movie details** — Poster, rating, duration, show timings
4. **Select seats** — Interactive seat layout with booked/available/selected states
5. **Checkout** — Customer details + dummy payment
6. **Booking confirmation** — Booking ID, payment ID, seats, total amount
7. **User dashboard** — View booking history
8. **Admin dashboard** — Stats (total bookings, emails sent/pending/failed), retry failed emails

### Demo Accounts

- **Admin:** Register with email `admin@bookmyshow.com` — automatically gets admin privileges
- **User:** Register with any other email

## Backend Setup (Local)

The backend in `backend/` is the full internship deliverable with real BullMQ + Redis + Nodemailer + Handlebars + Winston.

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- Gmail account with App Password (for SMTP)

### Installation

```bash
cd backend
npm install
```

### Environment Setup

```bash
cp .env.example .env
```

Edit `.env` with your credentials:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/movie_booking
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRES_IN=7d
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-gmail-app-password
SMTP_FROM=your-email@gmail.com
PORT=5000
CLIENT_URL=http://localhost:3000
```

### Database Migration & Seed

```bash
npm run prisma:generate
npm run prisma:migrate
npm run prisma:seed
```

### Run the Backend

```bash
npm run dev
```

This starts both the Express HTTP server and the BullMQ email worker.

### Demo Logins (Backend)

- **Admin:** `admin@moviebooking.com / admin123`
- **User:** `user@moviebooking.com / user123`

## API Endpoints

### Authentication
- `POST /api/auth/register` — Register new user
- `POST /api/auth/login` — Login user
- `GET /api/auth/me` — Get current user

### Movies (admin: create/update/delete, all: read)
- `GET /api/movies` — List all movies
- `GET /api/movies/:id` — Get movie by ID
- `POST /api/movies` — Add movie (admin)
- `PUT /api/movies/:id` — Update movie (admin)
- `DELETE /api/movies/:id` — Delete movie (admin)

### Theatres
- `GET /api/theatres` — List theatres
- `POST /api/theatres` — Add theatre (admin)

### Shows
- `GET /api/shows` — List all shows
- `GET /api/shows/:id` — Get show details
- `GET /api/shows/movie/:movieId` — Get shows for a movie
- `POST /api/shows` — Create show (admin)

### Bookings
- `POST /api/bookings` — Create booking (saves to DB, queues email, returns immediately)
- `GET /api/bookings` — List user's bookings
- `GET /api/bookings/:id` — Get booking details

### Payments
- `GET /api/payments/:bookingId` — Get payment for a booking

### Email Logs
- `GET /api/emails` — List all email logs (admin)
- `GET /api/emails/failed` — List failed emails (admin)
- `POST /api/emails/:id/retry` — Retry failed email (admin)

### Dashboard
- `GET /api/dashboard/stats` — Get admin dashboard stats (admin)

## Email Flow (Internship Requirement)

```
User books tickets
       ↓
Booking saved to PostgreSQL
       ↓
Email job pushed to BullMQ queue
       ↓
Booking API returns success IMMEDIATELY (non-blocking)
       ↓
BullMQ Worker picks up job (async)
       ↓
Handlebars template rendered with booking data
       ↓
Nodemailer sends via Gmail SMTP
       ↓
  ├─ Success → email_logs status = 'sent', Winston logs success
  └─ Failure → retry with exponential backoff (3 attempts)
       ↓
  └─ All retries failed → email_logs status = 'failed', error logged
       ↓
Admin Dashboard shows failed emails → Admin can retry
```

## Tech Stack Summary

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js, React, TypeScript, Tailwind CSS, shadcn/ui, Lucide Icons |
| Backend | Express.js, TypeScript |
| Database | PostgreSQL + Prisma ORM |
| Auth | JWT + bcrypt |
| Queue | BullMQ + Redis |
| Email | Nodemailer + Gmail SMTP |
| Templates | Handlebars |
| Logging | Winston |
| Security | Helmet, CORS, express-rate-limit, Zod validation |

## Project Structure

```
project/
├── app/                    # Next.js frontend
│   ├── page.tsx           # Home page
│   ├── movies/            # Movies list + details
│   ├── seats/             # Seat selection
│   ├── checkout/          # Checkout + payment
│   ├── success/           # Booking confirmation
│   ├── dashboard/         # User dashboard
│   ├── admin/             # Admin dashboard
│   ├── login/             # Login page
│   └── register/          # Register page
├ ├── components/          # Reusable UI components
├── lib/                   # Frontend utilities (supabase, auth, types, helpers)
├── backend/              # Express.js backend (run locally)
│   ├── src/
│   │   ├── config/        # Redis, env config
│   │   ├── controllers/  # Route controllers
│   │   ├── routes/        # API routes
│   │   ├── middleware/    # Auth, admin, validation
│   │   ├── queue/         # BullMQ queue + worker
│   │   ├── services/      # Email service, log service
│   │   ├── templates/     # Handlebars email template
│   │   ├── utils/         # Winston logger, API response
│   │   ├── app.ts         # Express app
│   │   └── server.ts      # Server entry
│   ├── prisma/            # Prisma schema + seed
│   └── package.json
└── README.md
```

## License

This is an educational internship project. Free to use for learning purposes.
