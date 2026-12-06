# CIU Event Registration System

A full-stack coursework starter implementation for the CIU Web Programming Assignment (Autumn 2026). It uses Node.js, Express, MongoDB/Mongoose, EJS, HTML, CSS and JavaScript.

## Features

- User sign-up, login and logout.
- Password hashing with bcrypt (12 salt rounds).
- Admin-only create, view, edit and delete event functions.
- Events contain title, description, date/time, venue, seat limit and remaining seats.
- Authenticated users can register and cancel registrations.
- Remaining seats are adjusted automatically. A conditional atomic MongoDB update prevents overselling the final seat.
- A unique database index prevents duplicate registrations by the same user for the same event.
- Users can view only their own registrations.
- Browser and server-side validation.
- Session storage in MongoDB, CSRF tokens, security headers, login rate limiting and secure production cookies.

## Requirements

- Node.js 18 or newer
- npm
- MongoDB local installation or MongoDB Atlas database

## Run locally

1. Extract this folder and open a terminal inside it.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env` and edit the values. Set `MONGODB_URI` to your MongoDB connection string and replace `SESSION_SECRET` with a long random value.
4. Create the first administrator account:

   ```bash
   npm run seed:admin
   ```

   The admin email and password come from `.env` (`ADMIN_EMAIL` and `ADMIN_PASSWORD`). Change the example password before running this command.
5. Start the app:

   ```bash
   npm run dev
   ```

6. Visit `http://localhost:3000`.

## Environment variables

| Variable | Purpose |
|---|---|
| `PORT` | Server port; hosting platforms usually provide this automatically |
| `NODE_ENV` | Set to `production` when deployed |
| `MONGODB_URI` | MongoDB connection string |
| `SESSION_SECRET` | Secret used to sign session cookies; use a long random value |
| `ADMIN_NAME` | Name for the seeded administrator |
| `ADMIN_EMAIL` | Email for the seeded administrator |
| `ADMIN_PASSWORD` | Initial administrator password; never commit `.env` |

## Main routes

| Method | URL | Purpose | Access |
|---|---|---|---|
| GET | `/register` | Show sign-up page | Public |
| POST | `/register` | Create a user account | Public |
| GET | `/login` | Show login page | Public |
| POST | `/login` | Authenticate user | Public, rate-limited |
| POST | `/logout` | End session | Logged in |
| GET | `/events` | List events | Public |
| GET | `/events/my-registrations` | List current user's registrations | Logged in |
| POST | `/events/:id/register` | Reserve one seat | Logged in |
| POST | `/events/:id/cancel` | Cancel own registration | Logged in |
| GET | `/events/admin/new` | Show create-event form | Admin |
| POST | `/events/admin` | Create event | Admin |
| GET | `/events/admin/:id/edit` | Show edit-event form | Admin |
| POST | `/events/admin/:id/update` | Update event | Admin |
| POST | `/events/admin/:id/delete` | Delete event and registrations | Admin |

## Database design

- **users**: `name`, `email` (unique), `password` (bcrypt hash), `role` (`user` or `admin`), timestamps.
- **events**: `title`, `description`, `date`, `venue`, `seatLimit`, `seatsRemaining`, timestamps.
- **registrations**: `user` (reference to User), `event` (reference to Event), timestamps. A unique compound index on `{ user, event }` prevents duplicate registrations.
- **sessions**: managed by `connect-mongo` in MongoDB.

## Security measures

1. **XSS**: EJS `<%= ... %>` escapes user-controlled output in HTML. Do not replace it with unescaped `<%- ... %>` for event/user data. Helmet sets security-related HTTP headers.
2. **NoSQL injection**: request fields are validated as strings/numbers with express-validator; the login query uses a normalized string email rather than accepting a user-supplied MongoDB object. Never pass `req.body` directly into a Mongoose query.
3. **Weak authentication**: passwords are hashed with bcrypt; sessions expire after two hours; session IDs are regenerated after login; login attempts are rate-limited.
4. **Broken access control**: admin routes use `requireAdmin`; registration queries filter by the logged-in user's ID; cancellation deletes only a registration matching both the current user and event.
5. **CSRF and transport**: state-changing forms include CSRF tokens. In production, cookies use `secure`, `httpOnly` and `sameSite=lax`; deploy behind HTTPS.
6. **Secrets**: `.env` is ignored by Git. Configure secrets in the hosting provider's environment settings.

## Important implementation note

The registration flow first atomically reserves a seat, then creates the registration record. If the unique registration constraint rejects a duplicate, the seat is restored. For a larger production system, use a MongoDB transaction on a replica set to make the seat and registration writes fully transactional.

## Before submission

- [ ] Test the app locally using two normal accounts and one admin account.
- [ ] Verify a full event cannot accept another registration.
- [ ] Verify a user cannot access admin pages or another user's registrations.
- [ ] Add your own screenshots to the report.
- [ ] Make at least two real, meaningful changes after the first working version and commit each separately.
- [ ] Push the repository to GitHub without `.env` or passwords.
- [ ] Deploy and add your real live URL to the report.

See `docs/ASSIGNMENT_REPORT.md` for the report draft and Git/deployment checklist.
