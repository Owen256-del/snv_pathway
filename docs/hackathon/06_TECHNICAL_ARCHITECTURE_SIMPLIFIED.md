# Simplified Technical Architecture

## System overview

SNV Pathway has three main parts:

1. **Frontend:** Browser pages for students, alumni, and administrators.
2. **Backend:** Express.js server handling requests and business logic.
3. **Database:** PostgreSQL storing persistent information.

## Simple analogy

- Frontend = reception desk: it receives the user's choices and displays results.
- Backend = office: it checks requests and performs work.
- Database = filing system: it stores users, careers, skills, and progress.
- API = telephone request process: the frontend asks the backend for information or saves changes.
- JWT = temporary access card: it shows that a logged-in user may enter protected areas.

## Mermaid diagram

```mermaid
flowchart LR
    U[Student, Alumni, or Admin] --> F[Browser Frontend]
    F -->|HTTPS API request| B[Express.js Backend]
    B -->|SQL queries| D[(PostgreSQL Database)]
    D -->|Stored records| B
    B -->|JSON response| F
    F -->|Browser display| U
```

## Frontend

The frontend is plain HTML, CSS, and JavaScript. Bootstrap and Bootstrap Icons provide layout and visual components.

Student pages include:

- `index.html`
- `register.html`
- `logIn.html`
- `dashboard.html`
- `fields.html`
- `careers.html`
- `skills.html`
- `build.html`
- `experience.html`
- `opportunities.html`
- `alumni.html`
- `alumni-profile.html`
- `alumni-mentorship.html`

The shared API module uses `http://localhost:5000/api` and sends a saved JWT as a bearer token. Role-related frontend guard logic redirects alumni away from student-only pages.

## Backend

The Express server is started from `backend/server.js` on port 5000. It defines routes for authentication, users, fields, careers, skills, build resources, experiences, opportunities, alumni, mentorship, pathway data, and administration.

The server uses:

- `cors`
- `express.json`
- `bcrypt`
- `jsonwebtoken`
- `pg`
- `dotenv`

## Database

PostgreSQL stores core entities:

- fields
- users
- careers
- skills
- career skill requirements
- student skills
- opportunities
- alumni
- alumni careers
- mentorship requests
- learning resources
- practical projects
- student learning progress
- student experiences

The skill controller also references `skill_topics` and `student_skill_topics`, but these tables are not created in the main visible `schema.sql`.

## Authentication

Registration stores a bcrypt hash, not a plain password. Login compares the submitted password with the hash and issues a signed JWT valid for one day.

Protected routes verify the bearer token and attach the user's ID and role to the request. Admin routes query the database again to confirm the admin or superadmin role.

## How information moves

Example: selecting a career:

1. The careers page asks the backend for careers.
2. The student clicks a career.
3. The frontend sends the career ID to `/api/users/career`.
4. The backend starts a database transaction.
5. It verifies the career and updates the student's career, field, and career goal.
6. The database confirms the update.
7. The frontend shows success and redirects to the dashboard.

Example: skill gap:

1. The frontend sends the career ID.
2. The backend joins career skill requirements with saved student skills.
3. Skills without a student level are marked missing.
4. The backend returns totals and skill details.

## Security mechanisms implemented

- Password hashing with bcrypt.
- JWT verification for protected routes.
- Frontend route guards based on token role.
- Admin role verification against the users table.
- Superadmin checks for restricted operations.
- Input validation in several controllers.
- Parameterized SQL queries for many database operations.
- HTTP-level LinkedIn URL validation in the alumni profile update.

## Security limitations

- JWT fallback secret exists when `JWT_SECRET` is absent.
- Tokens are stored in browser local storage.
- CORS is broadly enabled by the server configuration.
- No formal test suite or deployment hardening configuration is visible.
- Database migration/setup needs review before public deployment.
