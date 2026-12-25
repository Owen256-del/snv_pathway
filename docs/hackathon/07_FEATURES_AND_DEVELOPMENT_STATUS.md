# Project Features and Development Status

## Fully implemented and verified

| Feature | How it works | Evidence | Limitations |
|---|---|---|---|
| Student registration and login | Saves a hashed password and issues a one-day JWT | `authController.js`, `authRoutes.js`, `auth.js` | No password recovery or email verification |
| Field selection | Lists fields and saves `field_id` on the user | `fields.js`, `fieldscontroller.js`, `userController.js` | Content depends on database seed |
| Career selection | Lists careers, validates selection, updates field and career goal | `careers.js`, `careerController.js`, `userController.js` | Career mappings are manually maintained |
| Career skill gap | Compares career requirements with student skill levels | `skillController.js`, `skills.js` | Basic presence/absence logic; no historical target-level model |
| Student skill levels | Saves Not Acquired, Beginner, Intermediate, Advanced, or Expert | `/api/skills/current-skills` | Not every career skill may be defined |
| Career opportunities | Filters opportunities by the student's career | `opportunities.js`, `opportunities.js` controller | Seed URLs are examples; no verification lifecycle |
| Alumni discovery | Lists active alumni linked to the selected career | `alumni.js`, `alumni.js` controller | Alumni do not include an external verification workflow |
| Mentorship requests | Students send requests; alumni respond | `mentershipRoute.js`, `mentorshipController.js` | Request workflows need live end-to-end testing |
| Experience records | Create, view, update, and delete student experience | `experience.js`, `experienceController.js` | No document upload; evidence is a URL |
| Student dashboard | Calculates displayed roadmap milestones | `dashboard.js`, `dashboard.html` | Progress is a prototype roadmap, not predictive planning |
| Administration | Protected admin CRUD and dashboard APIs | `adminRoutes.js`, `adminController.js`, `adminContentController.js` | Large UI/controller surface needs formal test coverage |
| Role control | Admin and superadmin middleware restrict operations | `adminMiddleware.js`, `superadminMiddleware.js` | Account setup requires database preparation |

## Implemented but not fully tested

| Feature | Purpose | Evidence | Limitation |
|---|---|---|---|
| Learning resources | Provides career/skill learning links | `buildcontroller.js`, `seed.sql`, `build.js` | End-to-end progress behavior depends on database constraints |
| Practical projects | Provides hands-on instructions and status tracking | `buildcontroller.js`, `seed.sql`, `build.js` | Project evidence is a URL; schema constraint validation needs confirmation |
| Learning progress | Stores status and evidence | `student_learning_progress` table | No unique constraint is visible in `schema.sql`; upsert queries use conflict targets |
| Skill topic assessment | Displays topics, statuses, evidence notes, and suggested proficiency | `skillController.js`, `skills.js` | `skill_topics` and `student_skill_topics` are absent from main schema |
| Alumni profile management | Allows an alumni account to maintain its profile | `alumni-profile.js`, `alumni.js` controller | Live profile requires a linked seeded or admin-created record |
| Alumni archive/restore | Allows superadmins to archive and restore profiles | `adminRoutes.js`, `adminController.js` | Extra account setup needed |

## Partially implemented

| Feature | Implemented part | Missing or uncertain part |
|---|---|---|
| Opportunity filtering | Search and type/country filters exist on the frontend | Public filter route may require at least one filter; no expired-opportunity validation |
| Mentorship lifecycle | Send, list, respond, edit, delete, and cancel routes exist | Full route consistency and UI coverage should be tested |
| Roadmap | Five or more milestone types are checked | Some steps are optional or unavailable and some endpoint errors are visual warnings |
| Administration | CRUD operations for major content | Automated tests and migration consistency are missing |
| Mobile responsiveness | Bootstrap layouts are used | Formal mobile testing and edge-device validation are absent |

## Planned or not yet implemented

These features are not operational and must not be presented as live:

- Artificial intelligence career matching.
- Verified employer or university partnerships.
- Real-time opportunity feeds.
- Opportunity legitimacy or expiration verification.
- AI-generated learning plans.
- Push notifications or email reminders.
- Password recovery and email verification.
- Automated mentor scheduling or video meetings.
- Multi-university or tenant support.
- Formal analytics and outcome measurement.
- Mobile applications.
- Certificate or credential verification.
- User-uploaded files and document storage.
- Automated tests and CI deployment.

## Important implementation gaps

1. `skill_topics` and `student_skill_topics` are referenced but absent from `schema.sql`.
2. `student_learning_progress` is missing visible unique constraints required for the controller upserts.
3. The project has no visible test suite.
4. Seed opportunity URLs are examples, not confirmed placements.
5. There is a JWT fallback secret; deployment must set a strong `JWT_SECRET`.
6. The database setup instructions are not complete enough to confirm all migrations in a fresh environment.
