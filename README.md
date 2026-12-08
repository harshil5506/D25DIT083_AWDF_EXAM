# MediSlot — Clinic Appointment Booking System

Practical exam repository for **AWDF / ITUE301 (Set B)** (`D25DIT083`). This `README.md` serves as the living project reference and is updated after each task.

## Project Overview

**MediSlot** is a multi-speciality clinic appointment booking and queue management platform built with **React (Vite)**, **Express.js**, and **MongoDB (Mongoose)**.

- **Repository**: `https://github.com/harshil5506/D25DIT083_AWDF_EXAM.git`

## Tech Stack

- **Frontend**: React, Vite, React Router (`react-router-dom`)
- **Backend**: Express.js, JWT, bcrypt, `node-cache`, Node.js `EventEmitter` *(Tasks 3–5)*
- **Database**: MongoDB with Mongoose *(Tasks 3–5)*

## Setup & Run Instructions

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

### Root (`.env.example`)
- `PORT` — Backend server port (default `5000`)
- `MONGO_URI` — MongoDB connection string
- `JWT_SECRET` — Secret key for signing JWTs

### Frontend (`client/.env.example`)
- `VITE_API_URL` — Backend API base URL (e.g. `http://localhost:5000`)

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
└── client/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── config/
        │   └── api.js
        ├── styles/
        │   └── tokens.css
        ├── context/
        │   └── AuthContext.jsx
        ├── components/
        │   ├── AppointmentCard.jsx
        │   ├── NavBar.jsx
        │   └── ProtectedRoute.jsx
        └── pages/
            ├── BookAppointmentPage.jsx
            ├── DoctorPanel.jsx
            ├── LoginPage.jsx
            └── MyAppointmentsPage.jsx
```

## Task Progress

- **Phase 0**: Initial repository setup (`chore: initial project setup`)
- **Task 1**: React component architecture, routing, `AuthContext`, `AppointmentCard` (`feat(task-1): ...`)
- **Task 2**: API consumption (`VITE_API_URL`), client-side filters, `React.lazy` + `Suspense` bundle measurement
