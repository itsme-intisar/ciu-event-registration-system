# Event Registration System — Assignment Report

**Department:** Computer Science and Engineering, School of Science & Engineering  
**Institution:** Chittagong Independent University  
**Course:** Web Programming (CSE0613314/329)  
**Term:** Autumn 2026  
**Student name:** [Write your full name]  
**Student ID:** [Write your student ID]  
**Submission date:** [Insert date]

> Replace every square-bracket placeholder with your own details. Add genuine screenshots and your actual GitHub/deployment links after completing those steps. Do not claim a deployment or commits that you have not performed.

## 1. System overview

The Event Registration System is a web application built with Node.js, Express.js and MongoDB. It provides two roles: administrator and normal user. The administrator can create, view, update and delete events. A normal user can create an account, log in, browse events, reserve a seat, view their own registrations and cancel a registration.

The application automatically decreases the remaining seat count after a successful registration and increases it after cancellation. An event cannot be registered for when it has no remaining seats or its date has passed. Server-side authorization protects administrative actions and personal registration data.

## 2. Tools and technologies

- **Node.js:** JavaScript runtime for the server.
- **Express.js:** HTTP routing and middleware.
- **MongoDB:** Database for users, events, registrations and sessions.
- **Mongoose:** MongoDB object modelling and schema validation.
- **EJS:** Server-rendered HTML templates.
- **HTML, CSS and JavaScript:** User interface and browser validation.
- **bcryptjs:** Password hashing.
- **Git/GitHub:** Version control and source-code hosting.

## 3. Database design

| Collection | Main fields | Purpose |
|---|---|---|
| Users | name, email, password, role, timestamps | Stores user accounts and roles. Email is unique; password is stored as a bcrypt hash. |
| Events | title, description, date, venue, seatLimit, seatsRemaining, timestamps | Stores event information and seat availability. |
| Registrations | user, event, timestamps | Connects a user to an event. A unique compound index prevents duplicate registration. |
| Sessions | Session data managed by connect-mongo | Stores login sessions in MongoDB. |

**Relationships:** One user can have many registrations. One event can have many registrations. Each registration refers to exactly one user and one event.

## 4. Main routes

| Method | URL | Purpose | Authorization |
|---|---|---|---|
| GET | `/register` | Display registration form | Public |
| POST | `/register` | Create account | Public |
| GET | `/login` | Display login form | Public |
| POST | `/login` | Verify credentials and create session | Public |
| POST | `/logout` | Destroy session | Logged-in user |
| GET | `/events` | Display all events | Public |
| GET | `/events/my-registrations` | Display current user's registrations | Logged-in user |
| POST | `/events/:id/register` | Register for an event | Logged-in user |
| POST | `/events/:id/cancel` | Cancel own registration | Logged-in user |
| GET | `/events/admin/new` | Display event creation form | Admin |
| POST | `/events/admin` | Create event | Admin |
| GET | `/events/admin/:id/edit` | Display event edit form | Admin |
| POST | `/events/admin/:id/update` | Update event | Admin |
| POST | `/events/admin/:id/delete` | Delete event | Admin |

## 5. Security threat analysis

| Threat | Risk / where it could happen | Prevention implemented |
|---|---|---|
| Cross-site scripting (XSS) | A malicious event title or description could contain HTML/JavaScript that runs in another user's browser. | EJS escaped output (`<%= value %>`) is used for event/user-controlled text. Helmet adds security headers. Avoid unescaped EJS output for user data. |
| NoSQL injection | A crafted object in a login field could alter a MongoDB query. | express-validator validates request fields; login converts email/password to strings and constructs a fixed query. User input is not passed directly as a query object. |
| Weak authentication | Plain-text passwords or long-lived sessions could expose accounts. | bcrypt hashes passwords with 12 salt rounds; sessions expire after two hours; session ID is regenerated after login; login attempts are rate-limited. |
| Broken access control | A normal user might try to open an admin route or inspect another user's registrations. | `requireAdmin` protects admin routes. Registration list and cancellation operations are filtered by the authenticated user's ID. |
| CSRF / unsafe transport | A third-party site could attempt to submit an unwanted state-changing request, or an insecure cookie could be exposed. | CSRF tokens are required on forms. Production cookies are secure, HTTP-only and same-site. Deployment should use HTTPS. |
| Exposed secrets | Database credentials or session secrets could leak through source control. | `.env` is listed in `.gitignore`; production secrets must be configured in the hosting dashboard. |

## 6. Git history and maintenance

Create a Git repository and make the following as separate, real commits. Adjust the messages to match the work you actually complete.

1. `Initial working version: event CRUD, user authentication and registration` — commit the first functioning version.
2. `Security update: add CSRF protection, validation and role authorization` — make and test the security improvements, then commit them.
3. `Maintenance update: prevent duplicate bookings and improve seat handling` — add/test the unique registration constraint and atomic seat update, then commit.

Commands:

```bash
git init
git add .
git commit -m "Initial working version: event CRUD and authentication"
git add .
git commit -m "Security update: validation, CSRF and role authorization"
git add .
git commit -m "Maintenance update: prevent duplicate bookings and improve seat handling"
```

The commands above are a suggested history plan. Run each commit after the corresponding change exists; do not create empty or misleading commits. Never commit `.env`.

**GitHub repository:** [Paste your GitHub repository URL]

## 7. Deployment steps

Example deployment using a Node.js hosting provider and MongoDB Atlas:

1. Create a MongoDB Atlas cluster and database user. Allow network access only as appropriate for the hosting setup.
2. Copy the MongoDB connection string and replace the database name/credentials as required.
3. Push the project to GitHub. Confirm `.env` and credentials are not in the repository.
4. Create a new Web Service on your chosen Node.js hosting provider and connect the GitHub repository.
5. Set the build command to `npm install` and start command to `npm start`.
6. Add environment variables: `NODE_ENV=production`, `MONGODB_URI`, `SESSION_SECRET`, `ADMIN_NAME`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`. Use a strong unique session secret and admin password.
7. Deploy the service. Run `npm run seed:admin` once using the production environment (for example, through the provider's shell/console) to create the administrator.
8. Open the live URL and test sign-up, login, event creation, booking, cancellation and authorization.

**Deployment provider:** [Name provider]  
**Live application URL:** [Paste actual deployed URL]  
**Deployment date:** [Insert date]

## 8. Screenshots

Insert genuine screenshots captured from your running application:

1. Home page / event list.
2. User registration and login pages.
3. Admin adding or editing an event.
4. User successfully registering for an event.
5. My registrations page and cancellation.
6. Full event showing registration unavailable / zero seats.
7. GitHub repository and deployment page.

## 9. Problems faced and solutions

- **Maintaining correct seat counts:** A conditional atomic database update decrements only when seats remain. A duplicate-registration failure restores the reserved seat.
- **Protecting administrator features:** Role-checking middleware prevents normal users from accessing admin routes.
- **Protecting user data:** Registration queries are scoped to the authenticated user's ID.
- **Validating submitted data:** Browser constraints provide quick feedback, while server-side validation independently checks incoming values.

Add any actual setup or deployment problems you encountered and explain how you solved them.

## 10. Conclusion

The project demonstrates a full-stack event registration workflow using Node.js, Express.js and MongoDB. It includes role-based event management, user authentication, seat management, validation and security controls. GitHub and deployment complete the software delivery process. The project can be extended with email notifications, event search, pagination and an administrator dashboard.
