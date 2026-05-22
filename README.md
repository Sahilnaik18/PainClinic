# Spine Clinic Physiotherapy

A complete full-stack physiotherapy clinic website and booking platform for **Spine Clinic Physiotherapy** with:

- Premium public-facing React website
- Real appointment booking flow backed by PostgreSQL
- Cookie-authenticated admin dashboard
- Prisma ORM schema and seed data
- WhatsApp and email-ready appointment notifications
- Slot-based booking plus offline patient entry
- Patient history and follow-up management
- Holiday and break blocking for slot visibility
- Manual reminder runner for appointments and follow-ups
- Deployment-ready setup for Vercel + Render/Railway + Supabase/Neon

## Stack

- Frontend: React, Vite, Tailwind CSS, Framer Motion, React Router, Axios, React Hook Form, Zod, Lucide React, React Hot Toast
- Backend: Node.js, Express, Prisma, PostgreSQL, JWT, bcrypt, dotenv, CORS, cookie-parser, express-rate-limit, Nodemailer
- Database: PostgreSQL

## Project Structure

```text
root
  client/
  server/
  README.md
```

## Local Setup

### 1. Backend

```bash
cd server
npm install
copy .env.example .env
npx prisma generate
npx prisma migrate dev --name init
node prisma/seed.js
npm run dev
```

Default admin credentials:

- Email: `admin@spineclinic.com`
- Password: `Admin@123`

### 2. Frontend

```bash
cd client
npm install
npm run dev
```

The frontend expects the backend API at `http://localhost:5000/api` by default.

To override it, create `client/.env`:

```bash
VITE_API_BASE_URL=http://localhost:5000/api
```

## Backend Environment Variables

Use [server/.env.example](/C:/Spine-clinic/server/.env.example).

- `PORT`: Express server port
- `DATABASE_URL`: PostgreSQL connection string
- `JWT_SECRET`: Secret for signing auth tokens
- `CLIENT_URL`: Allowed frontend origin
- `COOKIE_NAME`: Auth cookie name
- `NODE_ENV`: Controls secure cookie behavior
- `ADMIN_SEED_EMAIL`: Seed admin email
- `ADMIN_SEED_PASSWORD`: Seed admin password
- `INIT_ADMIN_SECRET`: Optional secret for `POST /api/auth/register-admin`
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`: Optional email notification settings

## API Endpoints

### Auth

- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/logout`
- `POST /api/auth/register-admin`

### Public appointments

- `GET /api/appointments/slots`
- `POST /api/appointments`
- `GET /api/appointments/:id`

### Admin appointments

- `GET /api/admin/appointments`
- `POST /api/admin/appointments/offline`
- `GET /api/admin/appointments/today`
- `GET /api/admin/appointments/pending`
- `GET /api/admin/appointments/calendar`
- `PATCH /api/admin/appointments/:id/accept`
- `PATCH /api/admin/appointments/:id/reject`
- `PATCH /api/admin/appointments/:id/reschedule`
- `PATCH /api/admin/appointments/:id/complete`
- `DELETE /api/admin/appointments/:id`
- `GET /api/admin/stats`
- `GET /api/admin/patients`
- `GET /api/admin/patients/:id`
- `GET /api/admin/follow-ups`
- `POST /api/admin/follow-ups`
- `PATCH /api/admin/follow-ups/:id`
- `GET /api/admin/holidays`
- `POST /api/admin/holidays`
- `DELETE /api/admin/holidays/:id`
- `GET /api/admin/slots`
- `POST /api/admin/slots`
- `PUT /api/admin/slots/:id`
- `DELETE /api/admin/slots/:id`
- `GET /api/admin/audit-logs`
- `POST /api/admin/reminders/run`

## Booking Flow

1. Admin creates live slot inventory for clinic days.
2. Patient chooses an available slot from the public website.
3. Backend validates with Zod and stores the appointment with `PENDING` status.
4. Frontend shows success feedback and a WhatsApp continuation link.
5. Optional email confirmations are ready when SMTP is configured.
6. Reception can also add offline patients directly from the dashboard.
7. All important admin actions are written to audit logs.
8. Repeat patient records and follow-ups are tracked in the admin panel.
9. Holiday blocks remove unavailable times from public slot selection.

## Admin Dashboard

Routes:

- `/admin/login`
- `/admin`
- `/admin/appointments`
- `/admin/today`
- `/admin/calendar`
- `/admin/pending`
- `/admin/completed`
- `/admin/rejected`
- `/admin/patients`
- `/admin/follow-ups`
- `/admin/slots`
- `/admin/holidays`
- `/admin/settings`

Features:

- Dashboard stats cards
- Search and status filters
- Source filters for online/offline patients
- Today and pending views
- Calendar view
- Slot management
- Holiday blocking
- Offline patient add flow
- Patient history pages
- Follow-up scheduling
- Manual reminder runner
- Accept, reject, reschedule, complete, delete actions
- WhatsApp and call quick actions
- CSV export
- Audit activity view

## Deployment Guide

### Frontend on Vercel

1. Import the `client` folder as a Vercel project.
2. Set build command: `npm run build`
3. Set output directory: `dist`
4. Add env var:

```bash
VITE_API_BASE_URL=https://your-backend-domain.com/api
```

### Backend on Render or Railway

1. Import the `server` folder as a Node service.
2. Set build command:

```bash
npm install && npx prisma generate
```

3. Set start command:

```bash
npm start
```

4. Add environment variables from `server/.env.example`.
5. Run migrations on deploy:

```bash
npx prisma migrate deploy
node prisma/seed.js
```

### Database on Supabase or Neon

1. Create a PostgreSQL database.
2. Copy the connection string into `DATABASE_URL`.
3. Run:

```bash
npx prisma migrate deploy
```

## Notes

- WhatsApp links are active through `wa.me`.
- Email support is ready through SMTP in `server/src/services/notificationService.js`.
- SMS support is scaffolded in `server/src/services/notificationService.js` for later integration.
- Admin auth now uses HTTP-only cookies and login rate limiting.
