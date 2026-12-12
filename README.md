# STAGEPASS — Event Ticket Booking System

[![Live Demo](https://img.shields.io/badge/Live%20Demo-stagepass--etbs.onrender.com-3730A3?style=for-the-badge)](https://stagepass-etbs.onrender.com)
[![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-047857?style=for-the-badge)](https://www.postgresql.org/)
[![Tests](https://img.shields.io/badge/Tests-28%20Passing%20(95.87%25%20Cov)-047857?style=for-the-badge)](docs/test-report.txt)

A full-stack **Event Ticket Booking System** built using **Test-Driven Development (TDD)**, clean layered architecture (SOLID principles), **PostgreSQL**, **Express + TypeScript**, and **React + Tailwind CSS**.

> **Live Deployed Application:** **[https://stagepass-etbs.onrender.com](https://stagepass-etbs.onrender.com)**  
> *(Single unified deployment serving both the React SPA and REST API backed by hosted PostgreSQL. Note: hosted on Render's free tier, so the initial request after idle sleep may take ~20–30 seconds to wake up.)*

---

## Table of Contents

- [Live Demo](#live-demo)
- [Project Overview](#project-overview)
- [Tech Stack](#tech-stack)
- [Features & Business Rules](#features--business-rules)
- [API Endpoints](#api-endpoints)
- [Project Structure](#project-structure)
- [Local Setup & Running Instructions](#local-setup--running-instructions)
- [Screenshots](#screenshots)
- [Test Report](#test-report)
- [My AI Usage](#my-ai-usage)

---

## Live Demo

- **Application URL:** [https://stagepass-etbs.onrender.com](https://stagepass-etbs.onrender.com)
- **Health Check:** [https://stagepass-etbs.onrender.com/api/health](https://stagepass-etbs.onrender.com/api/health)
- **Demo Accounts (Pre-seeded):**
  - **User:** `user@etbs.com` / `User@123` (or click **Use Demo User** on Login)
  - **Admin:** `admin@etbs.com` / `Admin@123` (or click **Use Demo Admin** on Login)

---

## Project Overview

**STAGEPASS** enables users to register, authenticate via JWT, browse and filter upcoming events, reserve tickets with real-time seat updates, review booking receipts, and cancel eligible reservations. Administrators have role-guarded access to create, edit, and delete events as well as release additional seat inventory.

The backend was built strictly following the **Red → Green → Refactor** TDD workflow against a dedicated PostgreSQL test database (`etbs_test`), ensuring atomic transactions for ticket reservations and cancellations.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Backend API** | Node.js, TypeScript, Express |
| **Database & ORM** | PostgreSQL 18, Prisma ORM |
| **Validation & Security** | Zod, `bcryptjs`, `jsonwebtoken` (JWT), `cors` |
| **Backend Testing** | Jest, `ts-jest`, Supertest |
| **Frontend SPA** | React 18, TypeScript, Vite, Tailwind CSS |
| **Routing & HTTP** | React Router v6, Axios (with JWT interceptors), Lucide Icons |

---

## Features & Business Rules

- **User Authentication & Role-Based Access Control:**
  - Users register with the default `USER` role; passwords are salted and hashed via `bcryptjs`.
  - Protected routes validate Bearer JWT tokens; admin routes enforce `ADMIN` role authorization (`403 Forbidden` for non-admins).
- **Event Management & Search:**
  - Every event requires a unique `eventCode`, `name`, `venue`, `category` (`concert`, `conference`, `sports`, `theatre`), `dateTime`, `ticketPrice`, and `seatsAvailable`.
  - Duplicate `eventCode` values on creation or update are rejected with `409 Conflict`.
  - `GET /api/events` returns **upcoming events only** (`dateTime > now`).
  - `GET /api/events/search` filters by `name`, `venue`, `category`, `startDate`, `endDate`, `minPrice`, and `maxPrice` (with debounced live filtering and `AbortController` request cancellation on the frontend).
- **Atomic Ticket Booking & Cancellation:**
  - Ticket counts must be whole integers $\ge 1$ and $\le$ `seatsAvailable`. Invalid counts (`0`, `-1`, `1.5`, or exceeding capacity) are rejected (`400 Bad Request`) without modifying seat availability.
  - Past or already-started events cannot be booked (`400 Bad Request`).
  - Bookings run inside `prisma.$transaction` with conditional row updates (`seatsAvailable >= tickets`) to prevent overbooking under concurrent requests, storing `totalPrice = ticketPrice × tickets` as a price-at-booking snapshot.
  - Only the booking owner can cancel a booking, and only before the event starts. Cancellations cannot be repeated twice and atomically restore seats back to `seatsAvailable`.

---

## API Endpoints

| Group | Method & Path | Access | Description |
| :--- | :--- | :--- | :--- |
| **Health** | `GET /api/health` | Public | Server & PostgreSQL health check |
| **Auth** | `POST /api/auth/register` | Public | Register a new user (`USER` role) |
| **Auth** | `POST /api/auth/login` | Public | Authenticate user and return JWT |
| **Events** | `GET /api/events` | Authenticated | List all upcoming events (`dateTime > now`) |
| **Events** | `GET /api/events/search` | Authenticated | Search upcoming events by filters |
| **Events** | `POST /api/events` | Admin only | Create a new event |
| **Events** | `PUT /api/events/:id` | Admin only | Update event details |
| **Events** | `DELETE /api/events/:id` | Admin only | Delete an event |
| **Bookings** | `POST /api/events/:id/book` | Authenticated | Book `{ "tickets": number }` for an event |
| **Bookings** | `POST /api/events/:id/add-seats` | Admin only | Add `{ "seats": number }` to an event |
| **Bookings** | `GET /api/bookings/me` | Authenticated | List logged-in user's bookings |
| **Bookings** | `POST /api/bookings/:id/cancel` | Booking Owner | Cancel a confirmed upcoming booking |

---

## Project Structure

```text
ETBS/
├── backend/
│   ├── prisma/
│   │   ├── migrations/          # PostgreSQL Prisma migrations
│   │   ├── schema.prisma        # User, Event, Booking models
│   │   └── seed.ts              # Seeds Admin, Demo User, and sample events
│   ├── src/
│   │   ├── config/              # Shared PrismaClient instance
│   │   ├── controllers/         # HTTP request/response handlers
│   │   ├── middlewares/         # JWT auth, Admin guard, Zod validator, error handler
│   │   ├── repositories/        # Prisma database access layer
│   │   ├── routes/              # Express API route definitions
│   │   ├── services/            # Business rules & Prisma transactions
│   │   ├── types/               # Express Request augmentation
│   │   ├── utils/               # AppError, eventQueryBuilder, requestParams
│   │   ├── validators/          # Zod input schemas
│   │   ├── app.ts               # Express application (exported for Supertest)
│   │   └── server.ts            # HTTP entry point with graceful shutdown
│   ├── tests/                   # Jest + Supertest TDD integration suites
│   ├── .env.example
│   ├── .env.test.example
│   ├── jest.config.js
│   ├── package.json
│   └── tsconfig.json
├── frontend/
│   ├── src/
│   │   ├── api/                 # Axios client with JWT & 401 interceptors
│   │   ├── components/          # Navbar, EventCard, BookingModal, ModalFrame, AdminEventFormModal, ProtectedRoute
│   │   ├── context/             # AuthContext (JWT + role session management)
│   │   ├── pages/               # LoginPage, RegisterPage, HomePage, MyBookingsPage, AdminPage
│   │   ├── types/               # Shared TypeScript interfaces
│   │   ├── utils/               # Currency, date, and category formatters
│   │   ├── App.tsx
│   │   └── index.css
│   ├── .env.example
│   ├── package.json
│   ├── tailwind.config.js
│   └── vite.config.ts
├── docs/
│   ├── screenshots/             # UI screenshots
│   └── test-report.txt          # Jest test & coverage output
├── prompts/
│   └── antigravity-chat-session.jsonl  # Raw unedited AI conversation log
├── .gitignore
├── render.yaml                  # Single-link Render Blueprint (Web + PostgreSQL)
└── README.md
```

---

## Local Setup & Running Instructions

### Prerequisites

- **Node.js** v20+ (tested on v24.13.0)
- **PostgreSQL** 16+ (tested on PostgreSQL 18)
- **Git**

### 1. Create PostgreSQL Databases

Open a terminal or `psql` and create separate development and test databases:

```sql
CREATE DATABASE etbs_dev;
CREATE DATABASE etbs_test;
```

### 2. Backend Setup

```bash
cd backend
npm install
```

Create `backend/.env` and `backend/.env.test` from the example files and replace `YOUR_POSTGRES_PASSWORD` with your local PostgreSQL password:

```bash
cp .env.example .env
cp .env.test.example .env.test
```

`backend/.env`:
```env
DATABASE_URL="postgresql://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/etbs_dev?schema=public"
JWT_SECRET="change-this-to-a-long-random-secret-key-for-dev"
JWT_EXPIRES_IN="1d"
PORT=5000
```

`backend/.env.test`:
```env
DATABASE_URL="postgresql://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/etbs_test?schema=public"
JWT_SECRET="test-jwt-secret-key-for-automated-tests"
JWT_EXPIRES_IN="1d"
PORT=5001
```

Apply Prisma migrations to both databases and seed sample data into `etbs_dev`:

```bash
npx prisma migrate deploy
npx dotenv -e .env.test -- npx prisma migrate deploy
npm run prisma:seed
```

Start the backend server (`http://localhost:5000`):

```bash
npm run dev
```

### 3. Frontend Setup

Open a second terminal:

```bash
cd frontend
npm install
```

*(Optional)* Copy `.env.example` to `.env` if your backend runs on a non-default URL (defaults to `http://localhost:5000/api`).

Start the frontend development server (`http://localhost:5173`):

```bash
npm run dev
```

### 4. Demo Accounts (Seeded via `prisma/seed.ts`)

| Role | Email | Password |
| :--- | :--- | :--- |
| **Admin** | `admin@etbs.com` | `Admin@123` |
| **User** | `user@etbs.com` | `User@123` |

You can also click **Use Demo User** or **Use Demo Admin** on the Login screen, or register a brand-new user account.

---

## Screenshots

### Login Page
![Login Page](docs/screenshots/login.png)

### Upcoming Events Dashboard & Search Filters
![Upcoming Events Dashboard](docs/screenshots/homepage.png)

### Booking Checkout Modal
![Booking Checkout Modal](docs/screenshots/booking-modal.png)

### My Bookings
![My Bookings Page](docs/screenshots/mybooking.png)

### Cancellation Confirmation Prompt
![Cancellation Confirmation Modal](docs/screenshots/ticketcancel.png)

### Cancelled Ticket Status & Seat Restoration
![Cancelled Ticket Status](docs/screenshots/ticketstatus.png)

---

## Test Report

All backend tests execute against the real PostgreSQL `etbs_test` database using Jest and Supertest.

Run tests and coverage from `backend/`:

```bash
npm test
npm run test:coverage
```

**Latest Summary** (full report in [`docs/test-report.txt`](docs/test-report.txt)):
- **Test Suites:** `4 passed, 4 total` (`health.test.ts`, `auth.test.ts`, `events.test.ts`, `bookings.test.ts`)
- **Tests:** `28 passed, 28 total`
- **Coverage:** **95.87%** Statements · **98.48%** Functions · **95.79%** Lines (`100%` coverage across `auth.service.ts`, `event.service.ts`, `booking.service.ts`, all routes, and all Zod validators)

---

## My AI Usage

### AI Tools Used
- **Antigravity (Gemini):** Used as an AI pair-programming assistant throughout backend TDD implementation, frontend development, optimization, and documentation.
- **Google Stitch:** Used to generate the initial **STAGEPASS Architectural Box-Office** UI design system (`Warm Alabaster` palette, perforated ticket-stub layout, typography tokens, and dashboard layout).

### How I Used AI
- **Project Scaffolding & Database Configuration:** Used Antigravity to set up the Express + TypeScript + Prisma + PostgreSQL project structure, `tsconfig.json`, `jest.config.js`, and Prisma migrations.
- **TDD Workflow (Red → Green → Refactor):** Used AI to draft initial Supertest integration tests (`auth.test.ts`, `events.test.ts`, `bookings.test.ts`) before implementing controllers, services, and repositories, then iterated through failing tests, passing implementations, and refactoring (`AppError`, `validateBody`, `buildEventSearchWhere`, and atomic `prisma.$transaction` booking/cancellation logic).
- **Frontend Implementation & Optimization:** Translated the Google Stitch HTML/CSS design tokens into modular React + TypeScript + Tailwind components (`Navbar`, `EventCard`, `BookingModal`, `ModalFrame`, `AdminEventFormModal`, and all pages), adding debounced live search with `AbortController`, route-level lazy loading, and 401 session handling.
- **Verification & Documentation:** Used AI to draft this `README.md` and organize the test report while keeping raw, unedited session transcripts in [`prompts/antigravity-chat-session.jsonl`](prompts/antigravity-chat-session.jsonl) (with only local PostgreSQL credentials redacted).

### Reflection on AI Impact
Using AI as a structured pair programmer significantly accelerated repetitive setup (Prisma schema configuration, Zod validation boilerplate, Tailwind theme tokens, and React form wiring), freeing more time to focus on core business rules—such as preventing race-condition overbooking via conditional atomic updates inside PostgreSQL transactions, handling date-only search boundaries (`endDate` inclusivity), and verifying every edge case through automated integration tests and manual end-to-end walkthroughs.
