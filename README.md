# SNV Pathway

SNV Pathway is a full-stack career guidance platform for students pursuing or completing science-related degree fields. It helps users discover careers, compare their current skills with career requirements, find relevant opportunities, track learning and practical projects, record experiences, and connect with alumni mentors.

The project contains a PostgreSQL-backed Express API and a vanilla HTML, CSS, and JavaScript frontend.

## Features

### Student experience

- Register and log in with JWT authentication
- Explore fields and careers
- View the skills required for a career
- Assess and track current skills
- Identify skill gaps
- Discover learning resources and practical projects
- Update resource and project progress
- Record internships, research, volunteering, employment, and other experiences
- Find career-related opportunities
- View and build a personalized career pathway
- Browse alumni and send mentorship requests

### Alumni experience

- View and update an alumni profile
- Receive student mentorship requests
- Accept or respond to mentorship requests
- Cancel mentorship requests

### Admin experience

- View platform dashboard statistics
- Manage users and assign roles
- Promote users to alumni or admin
- Archive and restore alumni
- Manage fields, careers, skills, and career skill requirements
- Manage opportunities
- Manage learning resources and practical projects
- Review mentorship activity

`superadmin` users have additional permissions for archiving/restoring alumni and changing admin assignments.

## Technology stack

| Area | Technology |
| --- | --- |
| Frontend | HTML5, CSS3, Bootstrap 5, JavaScript ES modules |
| Backend | Node.js, Express 5 |
| Database | PostgreSQL |
| Authentication | JSON Web Tokens and bcrypt |
| Database driver | `pg` |
| Development runner | nodemon |

## Project structure

```text
snv-pathway/
├── backend/
│   ├── config/
│   │   └── db.js
│   ├── controllers/
│   ├── middleware/
│   ├── routes/
│   ├── sql/
│   │   ├── schema.sql
│   │   ├── seed.sql
│   │   └── admin_apis_migration.sql
│   ├── package.json
│   └── server.js
└── frontend/
    ├── Admin/
    ├── css/
    ├── js/
    └── *.html
```

## Prerequisites

- Node.js and npm
- PostgreSQL
- A static-file server for the frontend, such as VS Code Live Server or Python

## Database setup

Create a PostgreSQL database, then execute the SQL files in this order:

1. `backend/sql/schema.sql` - creates the core tables and relationships
2. `backend/sql/admin_apis_migration.sql` - applies alumni and mentorship compatibility changes
3. `backend/sql/seed.sql` - inserts example fields, careers, skills, opportunities, alumni, and learning content

Example using `psql`:

```powershell
psql -U postgres -d snv_pathway -f "backend/sql/schema.sql"
psql -U postgres -d snv_pathway -f "backend/sql/admin_apis_migration.sql"
psql -U postgres -d snv_pathway -f "backend/sql/seed.sql"
```

The SQL scripts assume a database named `snv_pathway`, but you can use any database name as long as it matches `DB_NAME` in the backend environment file.

## Backend configuration

Create `backend/.env`:

```dotenv
DB_USER=postgres
DB_HOST=localhost
DB_NAME=snv_pathway
DB_PASSWORD=your_postgres_password
DB_PORT=5432
JWT_SECRET=replace_with_a_long_random_secret
```

`JWT_SECRET` is optional at runtime because the application currently falls back to `dev_secret_key`, but a custom secret should always be used outside local development.

Install dependencies and start the API:

```powershell
cd backend
npm install
npm start
```

The API listens on `http://localhost:5000`.

Verify it:

- `http://localhost:5000/` - API status
- `http://localhost:5000/api/test-db` - PostgreSQL connection test

The frontend uses `http://localhost:5000/api` as its API base URL.

## Frontend setup

From the project root, serve the `frontend` directory over HTTP:

```powershell
cd frontend
py -m http.server 5500
```

Open `http://localhost:5500/index.html`.

Alternatively, open the `frontend` directory in VS Code and use Live Server. Make sure the frontend is served rather than opened directly from `file://`, because it uses JavaScript modules.

For the full experience:

1. Start PostgreSQL.
2. Initialize the database.
3. Start the backend on port `5000`.
4. Serve the frontend on a static server.
5. Register or log in.

## Main frontend pages

| Page | Purpose |
| --- | --- |
| `index.html` | Public landing page |
| `register.html` | Account registration |
| `logIn.html` | Account login |
| `dashboard.html` | Student dashboard |
| `fields.html` | Browse academic fields |
| `careers.html` | Browse careers |
| `skills.html` | Skill assessment and skill gaps |
| `build.html` | Learning resources and project progress |
| `opportunities.html` | Career opportunities |
| `experience.html` | Student experience records |
| `alumni.html` | Alumni discovery |
| `alumni-profile.html` | Alumni profile |
| `alumni-mentorship.html` | Alumni mentorship requests |
| `Admin/` | Admin dashboard and management pages |

The frontend stores the JWT in `localStorage` under the `token` key. Protected API requests send it in the `Authorization: Bearer <token>` header.

## API overview

The API is mounted under these route prefixes:

| Prefix | Purpose |
| --- | --- |
| `/api/auth` | Registration and login |
| `/api/users` | Profiles and career selection |
| `/api/fields` | Academic fields |
| `/api/careers` | Careers and career skills |
| `/api/skills` | Student skills, gaps, and assessments |
| `/api/opportunities` | Opportunity discovery |
| `/api/pathway` | Personalized pathway |
| `/api/build` | Learning resources, projects, and progress |
| `/api/experiences` | Student experiences |
| `/api/alumni` | Alumni profiles and discovery |
| `/api/mentorship` | Student-alumni mentorship requests |
| `/api/admin` | Protected admin and superadmin operations |

Examples:

```text
POST   /api/auth/register
POST   /api/auth/login
GET    /api/fields
GET    /api/careers
GET    /api/careers/:careerId/skills
GET    /api/opportunities/filter
GET    /api/pathway
GET    /api/build/resources
GET    /api/build/projects
GET    /api/experiences
GET    /api/alumni/career/:careerId
GET    /api/admin/dashboard/stats
```

Admin routes require a valid JWT and a `role` of `admin` or `superadmin`. Alumni-only routes require a JWT with the `alumni` role. Protected student routes require a valid JWT.

## User roles

- `student` - default role for registered users
- `alumni` - can maintain an alumni profile and respond to mentorship requests
- `admin` - can manage most platform content and users
- `superadmin` - has restricted operations not available to regular admins

Roles can be changed by an admin through the admin API or admin pages. Alumni profiles can also be created through user promotion actions.

## Development notes

- CORS is enabled for all origins in `backend/server.js`.
- The backend does not currently serve the frontend static files, so run the frontend separately.
- API port and database settings are configured in `backend/server.js` and `backend/config/db.js`.
- The frontend API base URL is fixed in `frontend/js/api.js`; update it if the backend runs on another host or port.
- SQL seed data includes example domains, careers, skills, opportunities, resources, projects, and alumni.
