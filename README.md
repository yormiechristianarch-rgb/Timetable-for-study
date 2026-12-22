# StudyTime — Study Timetable Management System

A full-stack web application that helps students create and manage personal study timetables, track progress, and prepare for examinations.

**Live Demo**
- Frontend (Vercel): _deploy and update this URL_
- Backend API (Render): _deploy and update this URL_

---

## Features

- **Authentication** — Register, login, forgot/reset password, JWT-based sessions
- **Dashboard** — Today's schedule, weekly stats, upcoming exams, activity chart
- **Subjects** — Add/edit/delete subjects with colours, priorities, and weekly hour targets
- **Study Sessions** — Schedule sessions with conflict detection; mark complete, reschedule
- **Timetable Calendar** — Monthly/weekly/daily/agenda views powered by react-big-calendar
- **Examinations** — Track upcoming exams with countdown timers and preparation status
- **Study Goals** — Set time/session targets with progress tracking
- **Progress Reports** — Charts for daily activity, subject breakdown, weekly trends
- **Notifications** — Auto-generated reminders for sessions and exams
- **Settings** — Profile, theme (light/dark), notification preferences, password change

---

## Tech Stack

| Layer    | Technology                                      |
|----------|-------------------------------------------------|
| Frontend | React 18, Vite, Tailwind CSS, Recharts, React Big Calendar |
| Backend  | Node.js, Express.js                             |
| Database | PostgreSQL                                      |
| Auth     | JWT (jsonwebtoken), bcryptjs                    |
| Hosting  | Vercel (frontend), Render (backend + DB)        |

---

## Project Structure

```
timetable-study/
├── backend/
│   ├── src/
│   │   ├── config/        # Database connection
│   │   ├── controllers/   # Route handlers
│   │   ├── middleware/    # Auth, error handler, validator
│   │   ├── migrations/    # SQL migration files
│   │   ├── routes/        # Express routers
│   │   ├── seeds/         # Demo seed data
│   │   ├── utils/         # JWT helpers, email sender
│   │   ├── app.js         # Express app setup
│   │   └── server.js      # HTTP server entry point
│   ├── .env.example
│   └── package.json
└── frontend/
    ├── src/
    │   ├── components/    # Shared UI components
    │   ├── context/       # AuthContext
    │   ├── hooks/         # useApi hook
    │   ├── pages/         # Page components per module
    │   ├── services/      # Axios API client
    │   ├── styles/        # Tailwind CSS entry
    │   └── utils/         # Date/status helpers
    ├── .env.example
    ├── vercel.json
    └── package.json
```

---

## Local Development

### Prerequisites
- Node.js ≥ 18
- PostgreSQL ≥ 14

### 1. Clone the repository
```bash
git clone https://github.com/yormiechristianarch-rgb/Timetable-for-study.git
cd Timetable-for-study
```

### 2. Backend setup
```bash
cd backend
cp .env.example .env
# Edit .env — set DATABASE_URL, JWT_SECRET, etc.
npm install
npm run migrate    # Run database migrations
npm run seed       # (Optional) Load demo data
npm run dev        # Starts on http://localhost:5000
```

### 3. Frontend setup
```bash
cd frontend
cp .env.example .env
# Set VITE_API_URL=http://localhost:5000/api  for local development
npm install
npm run dev        # Starts on http://localhost:5173
```

---

## Environment Variables

### Backend (`backend/.env`)
| Variable         | Description                                    |
|------------------|------------------------------------------------|
| `PORT`           | Server port (default 5000)                     |
| `NODE_ENV`       | `development` or `production`                  |
| `DATABASE_URL`   | PostgreSQL connection string                   |
| `JWT_SECRET`     | Secret key for JWT signing                     |
| `JWT_EXPIRES_IN` | Token expiry e.g. `7d`                         |
| `FRONTEND_URL`   | Allowed CORS origin                            |
| `SMTP_HOST`      | SMTP server for password-reset emails          |
| `SMTP_PORT`      | SMTP port (587)                                |
| `SMTP_USER`      | SMTP username / email                          |
| `SMTP_PASS`      | SMTP password / app password                   |
| `EMAIL_FROM`     | Sender address for emails                      |

### Frontend (`frontend/.env`)
| Variable       | Description                      |
|----------------|----------------------------------|
| `VITE_API_URL` | Backend API base URL             |

---

## Database Migrations

Migrations run in order (001 → 008):

| File | Table created |
|------|---------------|
| 001  | `users` |
| 002  | `subjects` |
| 003  | `study_sessions` |
| 004  | `examinations` |
| 005  | `study_goals` |
| 006  | `study_progress` |
| 007  | `notifications` |
| 008  | `user_settings` |

Run with:
```bash
cd backend && npm run migrate
```

---

## API Endpoints

All protected routes require `Authorization: Bearer <token>` header.

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/register` | — | Register new account |
| POST | `/api/auth/login` | — | Login |
| POST | `/api/auth/forgot-password` | — | Request password reset |
| POST | `/api/auth/reset-password` | — | Reset password with token |
| GET | `/api/auth/me` | ✓ | Get current user |
| PUT | `/api/auth/change-password` | ✓ | Change password |
| GET/POST | `/api/subjects` | ✓ | List / create subjects |
| GET/PUT/DELETE | `/api/subjects/:id` | ✓ | Get / update / delete subject |
| GET/POST | `/api/study-sessions` | ✓ | List / create sessions |
| PUT/DELETE | `/api/study-sessions/:id` | ✓ | Update / delete session |
| PATCH | `/api/study-sessions/:id/status` | ✓ | Update session status |
| GET/POST | `/api/examinations` | ✓ | List / create exams |
| PUT/DELETE | `/api/examinations/:id` | ✓ | Update / delete exam |
| GET/POST | `/api/study-goals` | ✓ | List / create goals |
| PUT/DELETE | `/api/study-goals/:id` | ✓ | Update / delete goal |
| GET | `/api/progress/summary` | ✓ | Progress summary (period filter) |
| GET | `/api/progress/weekly` | ✓ | Weekly trend data |
| GET | `/api/progress/monthly` | ✓ | Monthly trend data |
| GET | `/api/notifications` | ✓ | List notifications |
| POST | `/api/notifications/generate-reminders` | ✓ | Auto-generate reminders |
| PATCH | `/api/notifications/:id/read` | ✓ | Mark notification read |
| PATCH | `/api/notifications/mark-all-read` | ✓ | Mark all read |
| GET | `/api/settings` | ✓ | Get all settings |
| PUT | `/api/settings/profile` | ✓ | Update profile |
| PUT | `/api/settings/notifications` | ✓ | Update notification prefs |
| GET | `/api/dashboard` | ✓ | Full dashboard data |
| GET | `/health` | — | Health check |

---

## Deployment

### Render — Backend

1. Create a new **Web Service** on [render.com](https://render.com).
2. Connect this GitHub repository.
3. Set **Root Directory** to `backend`.
4. **Build command**: `npm install && npm run migrate`
5. **Start command**: `npm start`
6. Add environment variables from `backend/.env.example`.
7. Create a **PostgreSQL** database on Render and copy the internal `DATABASE_URL`.

### Vercel — Frontend

1. Import this repository on [vercel.com](https://vercel.com).
2. Set **Root Directory** to `frontend`.
3. **Build command**: `npm run build`
4. **Output directory**: `dist`
5. Add environment variable:
   ```
   VITE_API_URL=https://your-backend.onrender.com/api
   ```
6. The `vercel.json` already configures SPA routing.

---

## Demo Account

After running `npm run seed` in the backend:

| Field | Value |
|-------|-------|
| Email | `demo@studytime.com` |
| Password | `Demo1234!` |

---

## Security

- Passwords hashed with bcryptjs (12 salt rounds)
- JWT authentication on all protected routes
- Rate limiting: 200 req/15 min globally, 20 req/15 min on auth routes
- CORS restricted to configured frontend origin
- Helmet.js security headers
- SQL injection prevention via parameterized queries
- Input validation with express-validator
- Credentials never committed — use `.env` files

---

## License

MIT
