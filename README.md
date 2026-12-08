# MediSlot — Clinic Appointment Booking System

Practical exam repository for **AWDF / ITUE301 (Set B)** (`D25DIT083`). This `README.md` serves as the living project reference and is updated after each task.

## Project Overview

**MediSlot** is a multi-speciality clinic appointment booking and queue management platform built with **React (Vite)**, **Express.js**, and **MongoDB (Mongoose)**.

- **Repository**: `https://github.com/harshil5506/D25DIT083_AWDF_EXAM.git`

## Tech Stack

- **Frontend**: React, Vite, React Router (`react-router-dom`)
- **Backend**: Express.js, Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`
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

## Performance Measurements

### Task 2: Lazy Loading (`DoctorPanel` via `React.lazy` + `Suspense`)

Measured using `npm run build` (`vite build`) in `client/`:

| Build Mode | Main JS Bundle | Separate `DoctorPanel` Chunk |
|---|---|---|
| Before lazy loading (eager import) | `275.90 kB` (gzip `86.52 kB`) | None (bundled into main chunk) |
| After lazy loading (`React.lazy` + `Suspense`) | `275.29 kB` (gzip `86.78 kB`) | `2.53 kB` (gzip `1.13 kB`) — `DoctorPanel-CzrtxSJh.js` |

## Folder Structure

```text
D25DIT083_AWDF_EXAM/
├── .env.example
├── .gitignore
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
│           ├── BookAppointmentPage.jsx
│           ├── DoctorPanel.jsx
│           ├── LoginPage.jsx
│           └── MyAppointmentsPage.jsx
└── server/
    ├── .env.example
    ├── package.json
    ├── seed.js
    ├── server.js
    ├── config/
    │   └── db.js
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
        ├── appointmentRoutes.js
        ├── authRoutes.js
        └── doctorRoutes.js
```

## Task Progress

- **Phase 0**: Initial repository setup (`chore: initial project setup`)
- **Task 1**: React component architecture, routing, `AuthContext`, `AppointmentCard`
- **Task 2**: API consumption (`VITE_API_URL`), client-side filters, `React.lazy` + `Suspense` bundle measurement
- **Task 3**: Express REST API (8 endpoints), middleware pipeline (`requestLogger`, `authGuard`, `authorize`, `validateAppointment`, 404/error handlers), JWT + bcrypt auth, Richardson Maturity Model analysis
- **Task 4**: Mongoose schemas (`User`, `Doctor`, `Appointment`), compound indexes, `seed.js`, booking business rules, status transition guards, and DB error mapping (`ValidationError`, `11000`, `CastError`)
