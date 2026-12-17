# MediSlot — Clinic Appointment Booking System

Practical exam repository for **AWDF / ITUE301 (Set B)** (`D25DIT083`).

## Project Overview

**MediSlot** is a multi-speciality clinic appointment booking and queue management platform built with **React (Vite)**, **Express.js**, and **MongoDB (Mongoose)**.

- **Repository**: `https://github.com/harshil5506/D25DIT083_AWDF_EXAM.git`

## Tech Stack

- **Frontend**: React, Vite, React Router (`react-router-dom`)
- **Backend**: Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `node-cache`, Node.js `EventEmitter`, `cors`, `dotenv`
- **Database**: MongoDB with Mongoose

## Setup & Run Instructions

### MongoDB Setup

1. Ensure MongoDB Community Server is running locally on `mongodb://127.0.0.1:27017` (or use a MongoDB Atlas connection string).
2. Set `MONGO_URI` in `.env` (for example `MONGO_URI=mongodb://127.0.0.1:27017/medislot`).

### Backend (`server/`)

```bash
cd server
cp .env.example .env
npm install
npm run seed     # Seeds 3 doctors (1 unavailable) into MongoDB
npm start        # or: node server.js
```

### Frontend (`client/`)

```bash
cd client
cp .env.example .env
npm install
npm run dev
```

Build for production:

```bash
cd client
npm run build
```

## Environment Variables

### Backend (`.env.example` / `server/.env.example`)
- `PORT` — Backend server port (default `5000`)
- `MONGO_URI` — MongoDB connection string
- `JWT_SECRET` — Secret key for signing JWTs

### Frontend (`client/.env.example`)
- `VITE_API_URL` — Backend API base URL (e.g. `http://localhost:5000`)

## API Architecture (Richardson Maturity Model)

- **Level Reached**: **Level 2 (HTTP Verbs & Status Codes)**
- **Justification**: The API exposes distinct resource-oriented URIs (`/api/v1/doctors`, `/api/v1/appointments`, `/api/v1/auth/login`) and uses appropriate HTTP methods (`GET`, `POST`, `PATCH`) together with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`). It does not embed hypermedia HATEOAS `_links` in responses, so it sits at Level 2 rather than Level 3.

## Performance Measurements & Analysis

### Task 2: Lazy Loading (`DoctorPanel` via `React.lazy` + `Suspense`)

Measured using `npm run build` (`vite build`) in `client/`:

| Build Mode | Main JS Bundle | Separate `DoctorPanel` Chunk |
|---|---|---|
| Before lazy loading (eager import) | `275.90 kB` (gzip `86.52 kB`) | None (bundled into main chunk) |
| After lazy loading (`React.lazy` + `Suspense`) | `275.29 kB` (gzip `86.78 kB`) | `2.53 kB` (gzip `1.13 kB`) — `DoctorPanel-CzrtxSJh.js` |

### Task 5(b): `GET /api/v1/doctors` Caching (`node-cache`, 60s TTL)

Measured against Express + local MongoDB (`requestLogger` server-side timings):

| Run | `MISS` (`X-Cache: MISS`) | `HIT` (`X-Cache: HIT`) |
|---|---|---|
| Run 1 | `63.77 ms` | `1.06 ms` |
| Run 2 | `5.23 ms` | `1.25 ms` |
| Run 3 | `6.88 ms` | `1.19 ms` |
| **Average** | **`25.29 ms`** | **`1.17 ms`** |

Cache hits are ~21.6x faster on average (`1.17 ms` vs `25.29 ms`) because `node-cache` serves the serialized doctor list directly from process RAM and skips MongoDB query execution and connection round-trips.

### Task 5(c): Event-Driven Background Reminder Evidence

```text
[REMINDER] start 2026-12-08T08:31:33.622Z | MS1796718693618597 | Dr. Ananya Mehta | 2026-12-09 10:00
[POST] [/api/v1/appointments] [201] [13.20 ms]
[REMINDER] done 2026-12-08T08:31:35.633Z | MS1796718693618597 | SMS sent
```

### Task 5(d): Scaling Analysis (3 Instances Behind a Load Balancer)

In a 3-instance deployment behind a load balancer, in-process `node-cache` becomes inconsistent across instances (invalidating on Instance A leaves stale doctor availability on Instances B and C), in-process `EventEmitter` work is lost if an instance restarts mid-task and cannot be load-balanced across workers, and application-level `findOne` slot-clash checks suffer a TOCTOU race condition when two instances check the same slot simultaneously. To keep the API truly stateless, replace `node-cache` with a shared external **Redis** cache, replace `EventEmitter` with a durable distributed queue/broker (e.g., **BullMQ / Redis** or **RabbitMQ**), and enforce slot uniqueness atomically in MongoDB via the unique partial compound index `{ doctorId: 1, date: 1, timeSlot: 1 }` (handling `11000` as `409`).

## Folder Structure

```text
D25DIT083_AWDF_EXAM/
├── .env.example
├── .gitignore
├── D25DIT082_SET_B.docx
├── README.md
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   └── src/
│       ├── App.jsx
│       ├── index.css
│       ├── main.jsx
│       ├── config/
│       │   └── api.js
│       ├── styles/
│       │   └── tokens.css
│       ├── context/
│       │   └── AuthContext.jsx
│       ├── components/
│       │   ├── AppointmentCard.jsx
│       │   ├── NavBar.jsx
│       │   └── ProtectedRoute.jsx
│       └── pages/
│           ├── AdminPanel.jsx
│           ├── BookAppointmentPage.jsx
│           ├── DoctorPanel.jsx
│           ├── LoginPage.jsx
│           ├── MyAppointmentsPage.jsx
│           └── RegisterPage.jsx
└── server/
    ├── .env.example
    ├── package.json
    ├── seed.js
    ├── server.js
    ├── config/
    │   ├── cache.js
    │   └── db.js
    ├── events/
    │   └── appointmentEvents.js
    ├── listeners/
    │   └── reminderListener.js
    ├── middleware/
    │   ├── authGuard.js
    │   ├── authorize.js
    │   ├── errorHandler.js
    │   ├── requestLogger.js
    │   └── validateAppointment.js
    ├── models/
    │   ├── Appointment.js
    │   ├── Doctor.js
    │   └── User.js
    └── routes/
        ├── adminRoutes.js
        ├── appointmentRoutes.js
        ├── authRoutes.js
        └── doctorRoutes.js
```

## Feature List per Task

- **Task 1**: React + Vite frontend, React Router (`/`, `/book`, `/my-appointments`, `/doctor`), `AuthContext`, `NavBar` (`Link`), `ProtectedRoute`, `AppointmentCard`, and render-derived `Payable fee: ₹___`.
- **Task 2**: `VITE_API_URL` integration, `MyAppointmentsPage` loading/error/`401` handling, combined client-side filters, `onCancel` in-place state update, and `React.lazy` + `Suspense` bundle size measurement.
- **Task 3**: Express REST API (8 endpoints at `/api/v1/`), modular middleware pipeline (`requestLogger`, `authGuard`, `authorize`, `validateAppointment`, 404/error handlers), JWT + bcrypt auth, Richardson Maturity Model Level 2 analysis.
- **Task 4**: Mongoose schemas (`User`, `Doctor`, `Appointment`), compound indexes, `seed.js`, server-side fee/clash/status-transition rules, and structured DB error mapping (`ValidationError`, `11000`, `CastError`).
- **Task 5**: `node-cache` (60s TTL + `X-Cache` header + invalidation), `AppointmentEventEmitter` + async `reminderListener`, measured cache & async log evidence, and 3-instance stateless scaling analysis.
