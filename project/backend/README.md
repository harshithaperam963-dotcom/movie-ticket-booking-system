# 🎬 Movie Booking Backend

A production-ready Express.js + TypeScript backend for a Movie Ticket Booking System. Features JWT authentication, Prisma ORM with PostgreSQL, BullMQ + Redis queue for async email processing, Nodemailer with Handlebars templates, Winston logging, and full security middleware.

---

## 📋 Prerequisites

| Dependency   | Version  | Notes                                  |
| ------------ | -------- | -------------------------------------- |
| Node.js      | >= 18    | [Download](https://nodejs.org/)        |
| PostgreSQL   | >= 14    | Running locally or via Docker          |
| Redis        | >= 6     | Running locally or via Docker          |
| Gmail account| -        | With an [App Password](https://myaccount.google.com/apppasswords) for SMTP |

---

## 🚀 Quick Start

### 1. Install dependencies

```bash
cd backend
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` with your actual values:

```env
DATABASE_URL=postgresql://user:password@localhost:5432/movie_booking
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRES_IN=7d
REDIS_HOST=127.0.0.1
REDIS_PORT=6379
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-16-char-app-password
SMTP_FROM=your-email@gmail.com
PORT=5000
CLIENT_URL=http://localhost:3000
```

> **Gmail SMTP setup:** Enable 2-Step Verification on your Google account, then generate an App Password at [myaccount.google.com/apppasswords](https://myaccount.google.com/apppasswords). Use that 16-character password as `SMTP_PASS`.

### 3. Create the database

```bash
# Create the database in PostgreSQL
createdb movie_booking
```

### 4. Run Prisma migrations

```bash
npm run prisma:generate
npm run prisma:migrate
```

### 5. Seed sample data

```bash
npm run prisma:seed
```

This creates:
- **Admin user:** `admin@moviebooking.com` / `admin123`
- **Regular user:** `user@moviebooking.com` / `user123`
- 3 sample movies, 2 theatres, 3 screens, and 3 shows

### 6. Start the development server

```bash
npm run dev
```

The server starts on `http://localhost:5000` and the BullMQ email worker starts in the same process.

---

## 🏗️ Architecture

```
┌──────────────────────────────────────────────────────────┐
│                    Express HTTP Server                    │
│  (Helmet + CORS + Rate Limit + JSON body parser)          │
│                                                            │
│  /api/auth      → register, login, me                      │
│  /api/movies    → CRUD movies (admin create/update/delete) │
│  /api/theatres  → CRUD theatres + screens                  │
│  /api/shows     → CRUD shows + booked seats                │
│  /api/bookings  → create booking (critical flow)           │
│  /api/payments  → payment records                          │
│  /api/emails    → email logs + manual retry                │
│  /api/dashboard → admin stats                              │
└──────────────────────────────────────────────────────────┘
         │                                    │
         ▼                                    ▼
┌──────────────────┐              ┌──────────────────────┐
│   PostgreSQL     │              │     Redis             │
│   (Prisma ORM)   │              │   (BullMQ Queue)      │
└──────────────────┘              └──────────────────────┘
                                            │
                                            ▼
                                  ┌──────────────────────┐
                                  │  BullMQ Email Worker  │
                                  │  (3 retries, backoff) │
                                  │     ↓                 │
                                  │  Handlebars template  │
                                  │     ↓                 │
                                  │  Nodemailer (Gmail)   │
                                  └──────────────────────┘
```

### Booking Flow (Critical Path)

When a `POST /api/bookings` request comes in:

1. **Validate** the show exists and requested seats aren't already booked
2. **Transaction** (atomic):
   - Save `Booking` to PostgreSQL
   - Save `Payment` record
   - Create `EmailLog` entry with status `queued`
3. **Enqueue** email job to BullMQ (Redis)
4. **Return success immediately** — the HTTP response never waits for the email

The BullMQ worker then (asynchronously):
- Picks up the job from the queue
- Renders the Handlebars HTML template with booking data
- Sends the email via Nodemailer (Gmail SMTP)
- On failure: retries up to **3 times** with **exponential backoff** (5s → 10s → 20s)
- Updates `EmailLog` status: `queued → retrying → sent` (or `failed` after all retries)
- Logs every attempt with Winston

---

## 📁 Folder Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── env.ts              # Env var validation (fails fast on missing vars)
│   │   └── redis.ts            # Redis/BullMQ connection (ioredis)
│   ├── prisma/
│   │   └── client.ts           # Prisma client singleton
│   ├── routes/                 # Express route definitions (8 files)
│   ├── controllers/            # Business logic (8 files)
│   ├── middleware/
│   │   ├── auth.ts             # JWT verify → sets req.user
│   │   ├── admin.ts            # requireAdmin guard
│   │   └── validate.ts         # Zod schema validation
│   ├── queue/
│   │   ├── emailQueue.ts       # BullMQ queue definition
│   │   └── workers/
│   │       └── emailWorker.ts  # Worker: retry, backoff, log updates
│   ├── services/
│   │   ├── emailService.ts     # Nodemailer + Handlebars rendering
│   │   └── emailLogService.ts  # CRUD for email_logs table
│   ├── templates/
│   │   └── bookingConfirmation.hbs  # Responsive HTML email template
│   ├── utils/
│   │   ├── logger.ts           # Winston (console + error.log + combined.log)
│   │   └── ApiResponse.ts      # Standardised API responses
│   ├── app.ts                  # Express app (helmet, cors, routes, errors)
│   └── server.ts               # Boot: DB + Redis + worker + HTTP
├── prisma/
│   ├── schema.prisma           # Full schema (8 models)
│   └── seed.ts                 # Sample data
├── logs/                       # Winston log files (error.log, combined.log)
├── package.json
├── tsconfig.json
├── .env.example
└── README.md
```

---

## 📊 Prisma Schema (Models)

| Model     | Key Fields                                                                 |
| --------- | -------------------------------------------------------------------------- |
| User      | id, email (unique), password (hashed), full_name, phone, is_admin          |
| Movie     | id, title, description, poster_url, backdrop_url, genre, duration_mins, rating, release_date, featured |
| Theatre   | id, name, address, city                                                    |
| Screen    | id, theatre_id, screen_number, rows_count, seats_per_row                  |
| Show      | id, movie_id, theatre_id, screen_id, show_date, show_time, price_per_seat  |
| Booking   | id, user_id, show_id, customer_name, customer_email, customer_phone, seat_numbers[], total_amount, status |
| Payment   | id, booking_id (unique), payment_id, amount, method, status               |
| EmailLog  | id, booking_id (unique), recipient_email, status, attempts, error_message, last_attempt_at |

---

## 📡 API Endpoints

### Auth (`/api/auth`)
| Method | Path           | Auth     | Description              |
| ------ | -------------- | -------- | ------------------------ |
| POST   | `/register`    | Public   | Register a new user       |
| POST   | `/login`       | Public   | Login → returns JWT       |
| GET    | `/me`          | User     | Get current user profile  |

### Movies (`/api/movies`)
| Method | Path     | Auth      | Description              |
| ------ | -------- | --------- | ------------------------ |
| GET    | `/`      | Public    | List movies (?featured=true&search=) |
| GET    | `/:id`   | Public    | Get movie by ID          |
| POST   | `/`      | Admin     | Create movie             |
| PUT    | `/:id`   | Admin     | Update movie             |
| DELETE | `/:id`   | Admin     | Delete movie             |

### Theatres (`/api/theatres`)
| Method | Path                  | Auth  | Description                     |
| ------ | --------------------- | ----- | ------------------------------- |
| GET    | `/`                   | Public| List theatres (with screens)    |
| GET    | `/:id`                | Public| Get theatre by ID               |
| GET    | `/:theatreId/screens` | Public| List screens for a theatre      |
| POST   | `/`                   | Admin | Create theatre                 |
| PUT    | `/:id`                | Admin | Update theatre                 |
| DELETE | `/:id`                | Admin | Delete theatre                 |
| POST   | `/screens`            | Admin | Create screen                  |

### Shows (`/api/shows`)
| Method | Path      | Auth  | Description                          |
| ------ | --------- | ----- | ------------------------------------ |
| GET    | `/`       | Public| List shows (?movieId=&theatreId=&date=) |
| GET    | `/:id`    | Public| Get show by ID                      |
| GET    | `/:id/seats` | Public| Get booked seats for a show       |
| POST   | `/`       | Admin | Create show                         |
| PUT    | `/:id`    | Admin | Update show                         |
| DELETE | `/:id`    | Admin | Delete show                         |

### Bookings (`/api/bookings`)
| Method | Path           | Auth | Description                          |
| ------ | -------------- | ---- | ------------------------------------ |
| POST   | `/`            | User | Create booking (critical flow)      |
| GET    | `/`            | User | List own bookings (admin: all)      |
| GET    | `/:id`         | User | Get booking by ID                   |
| PATCH  | `/:id/cancel`  | User | Cancel a booking                    |

### Payments (`/api/payments`)
| Method | Path                  | Auth  | Description                     |
| ------ | --------------------- | ----- | ------------------------------- |
| GET    | `/`                   | User  | List payments (own / all)       |
| GET    | `/:id`                | User  | Get payment by ID               |
| GET    | `/booking/:bookingId` | User  | Get payment by booking ID       |
| PATCH  | `/:id/status`         | Admin | Update payment status           |

### Emails (`/api/emails`)
| Method | Path                   | Auth  | Description                       |
| ------ | ---------------------- | ----- | --------------------------------- |
| GET    | `/`                    | Admin | List email logs (?status=)        |
| GET    | `/queue-status`        | Admin | BullMQ queue job counts           |
| GET    | `/booking/:bookingId`  | User  | Get email log by booking ID       |
| POST   | `/retry/:bookingId`    | Admin | Manually re-queue a failed email  |

### Dashboard (`/api/dashboard`)
| Method | Path              | Auth  | Description                    |
| ------ | ----------------- | ----- | ------------------------------ |
| GET    | `/stats`          | Admin | Aggregate counts + revenue    |
| GET    | `/recent-bookings`| Admin | Last 10 bookings               |
| GET    | `/top-movies`     | Admin | Top 5 movies by bookings       |
| GET    | `/revenue`        | Admin | Revenue (last 7 days)          |

### Utility
| Method | Path      | Auth  | Description        |
| ------ | --------- | ----- | ------------------ |
| GET    | `/health` | Public| Health check       |

---

## 🔐 Authentication

All protected routes expect a JWT in the `Authorization` header:

```
Authorization: Bearer <token>
```

Get a token via `POST /api/auth/login`. Admin-only routes additionally require `is_admin: true` on the user.

---

## 📧 Email System

- **Template engine:** Handlebars (`.hbs` file, compiled once and cached)
- **SMTP:** Nodemailer with Gmail (`smtp.gmail.com:587`)
- **Queue:** BullMQ on Redis — the booking API enqueues and returns immediately
- **Retry:** 3 attempts with exponential backoff (5s, 10s, 20s)
- **Logging:** Every attempt is logged with Winston; status tracked in the `email_logs` table

The email template (`bookingConfirmation.hbs`) is a responsive, BookMyShow-style HTML email with:
- Movie poster image
- Customer name, movie title, theatre, screen number
- Show date and time
- Seat number badges (red accent)
- Booking ID, Payment ID, total amount
- Thank-you message and CTA button

---

## 📝 Logging (Winston)

Logs are written to:
- **Console** (colourised, dev)
- `logs/error.log` — errors only
- `logs/combined.log` — all levels

Key events logged:
- `Booking Created`, `Booking Success`
- `Email Queued`, `Email Sent`
- `Retry Attempt`, `Email Failed`
- `Queue Errors`, `Worker Errors`

---

## 🛠️ Scripts

| Script              | Description                                      |
| ------------------- | ------------------------------------------------ |
| `npm run dev`       | Start dev server with hot-reload (ts-node-dev)   |
| `npm run build`     | Compile TypeScript to `dist/`                    |
| `npm start`         | Run compiled server from `dist/server.js`       |
| `npm run prisma:generate` | Generate Prisma client                    |
| `npm run prisma:migrate`  | Create + apply migration                   |
| `npm run prisma:seed`     | Seed sample data                           |
| `npm run studio`    | Open Prisma Studio GUI                           |

---

## 🧪 Example: Create a Booking

```bash
# 1. Login to get a token
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"user@moviebooking.com","password":"user123"}'

# 2. Create a booking (replace SHOW_ID and TOKEN)
curl -X POST http://localhost:5000/api/bookings \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{
    "show_id": "<SHOW_ID>",
    "customer_name": "John Doe",
    "customer_email": "john@example.com",
    "customer_phone": "9999999999",
    "seat_numbers": ["A1", "A2", "A3"],
    "payment_method": "card"
  }'
```

The response returns immediately with the booking + payment. The confirmation email is sent asynchronously by the worker.

---

## 🔒 Security

- **Helmet** — secure HTTP headers
- **CORS** — restricted to `CLIENT_URL`
- **express-rate-limit** — 100 req/15min globally, 20 req/15min on auth endpoints
- **bcrypt** — password hashing (10 rounds)
- **JWT** — stateless auth with configurable expiry
- **Zod** — input validation on all write endpoints

---

## 📦 Production Build

```bash
npm run build
npm start
```

Set `NODE_ENV=production` in your environment for production logging levels.

---

## 🐳 Running PostgreSQL & Redis with Docker

```bash
# PostgreSQL
docker run --name movie-pg -e POSTGRES_USER=user -e POSTGRES_PASSWORD=password -e POSTGRES_DB=movie_booking -p 5432:5432 -d postgres:16

# Redis
docker run --name movie-redis -p 6379:6379 -d redis:7
```

---

## 📄 License

MIT
