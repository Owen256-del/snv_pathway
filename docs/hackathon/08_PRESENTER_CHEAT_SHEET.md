# Presenter Cheat Sheet

## One-sentence explanation

SNV Pathway helps science students turn a field of study into a practical, personalized career roadmap.

## 30-second explanation

"SNV Pathway helps a student choose a field and career, identify missing skills, use relevant learning resources and projects, record experience, find career opportunities, and connect with alumni. It organizes the journey from study to career readiness."

## Problem

Students have degree knowledge but often lack a clear link to a career role, required skills, practical actions, and relevant support.

## Solution

One student account that combines:

- Field
- Career goal
- Skill assessment
- Learning resources
- Practical projects
- Experience
- Opportunities
- Alumni/mentorship
- Dashboard roadmap

## Five major features

1. Field and career selection.
2. Skill gap assessment.
3. Learning resources and practical projects.
4. Experience and career opportunities.
5. Alumni mentorship and a personalized dashboard.

## Target users

- Science students.
- Alumni and mentors.
- Administrators and superadministrators.

## Unique selling proposition

The platform connects a career to its skills, build activities, opportunities, experience, and alumni, rather than displaying each feature separately.

## Three benefits

1. **Clarity:** Students see one ordered pathway.
2. **Action:** Students know which skills and projects to develop.
3. **Connection:** Students can find career opportunities and alumni guidance.

## Three limitations

1. Recommendations are database mappings, not AI.
2. Topic-assessment and progress database setup need verification.
3. Opportunities and alumni profiles are seeded examples, not verified partnerships.

## Key technical facts

- Frontend: HTML, CSS, JavaScript, Bootstrap.
- Backend: Express.js on port 5000.
- Database: PostgreSQL.
- Security: bcrypt password hashes and JWT access.
- API: The frontend calls `http://localhost:5000/api`.

## Strong closing

"SNV Pathway helps students move from 'I have a degree' to 'I know my direction, my gaps, and my next step.'"

## Difficult questions

**Is this AI?**

No. It uses fixed database relationships and mappings, not an AI model.

**Can you guarantee jobs?**

No. The platform improves career preparation and connection, but employers and opportunity legitimacy are outside the current implementation.

**Is it only for science students?**

The current seed and user experience are science-focused, but the structure could expand to more fields.

**Is the data complete?**

No. It contains seed data and implemented workflows. Real partner data, verification, automated tests, and pilots are still needed.

**What is the biggest gap?**

The database setup for topic-level skill assessment and learning progress needs final verification, and real-world opportunity/alumni validation is required.
