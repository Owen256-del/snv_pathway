# Live Product Demonstration Guide

## Before the demonstration

1. Start PostgreSQL and confirm its environment variables are available.
2. Start the backend with `npm start` inside `backend`.
3. Open the frontend through a local server or VS Code preview. The frontend expects the API at `http://localhost:5000/api`.
4. Use a prepared student account with no confusion about old profile data.
5. Record the password only for the local demo; do not display it publicly.
6. Preselect the sample data that you intend to demonstrate.

## Full student journey

### 1. Login

- **Open:** `frontend/logIn.html`.
- **Click:** Enter demo email and password, then Sign In.
- **See:** The student dashboard.
- **Say:** "Each student receives an account with a personal field, career goal, skills, and progress."
- **Problem solved:** Keeps choices private and connected to one student.
- **Backend evidence:** `/api/auth/login`, [authController.js](../../backend/controllers/authController.js), and JWT middleware.
- **Transition:** "We begin by setting the student's field."

### 2. Dashboard

- **Open:** `frontend/dashboard.html` after login.
- **Click:** Read the welcome, profile, career, and roadmap sections.
- **See:** A personalized list of next steps.
- **Say:** "The dashboard is the roadmap. It calculates current milestones from the student's saved data."
- **Problem solved:** Turns several separate actions into an ordered journey.
- **Available now:** Field, career, skills, learning, experience, opportunities, and alumni indicators.
- **Transition:** "The first milestone is the student's academic field."

### 3. Choose a field

- **Open:** `fields.html`.
- **Click:** Search for Biology, then save that field.
- **See:** Five seeded fields in the current database and a success message.
- **Say:** "A field narrows the career choices and personalizes the journey."
- **Problem solved:** Replaces an unrelated general career list.
- **Transition:** "Next, we choose a career related to that field."

### 4. Explore careers

- **Open:** `careers.html`.
- **Click:** A career card, such as Data Analyst.
- **See:** Career title, description, and Select Career button.
- **Say:** "The student is choosing a direction, not declaring a final job."
- **Problem solved:** Gives specific career options.
- **Transition:** "The career also reveals its required skills."

### 5. Assess skills

- **Open:** `skills.html`.
- **Click:** Set each skill level. Use Beginner or Intermediate for some and "I don't have this skill yet" for missing skills.
- **See:** Required skills, Skills you have, Skills to develop, and per-skill build links.
- **Say:** "The platform compares what a career requires with what this student has recorded."
- **Problem solved:** Identifies practical gaps.
- **Caution:** Topic assessments may not appear if `skill_topics` and `student_skill_topics` are not created in the live database.
- **Transition:** "Each gap can now lead to a learning action."

### 6. Explore learning resources

- **Open:** `build.html`.
- **Click:** A resource card and open its external link.
- **See:** Learning resources matched to the career and saved progress controls.
- **Say:** "Resources provide a starting point for a selected skill."
- **Problem solved:** Organizes learning information.
- **Transition:** "Knowledge becomes more convincing through practice."

### 7. Work on practical projects

- **Open:** `build.html`, scroll to Practical Projects.
- **Click:** Set a project to In Progress or Completed and add an evidence URL if supported.
- **See:** Progress totals and project status.
- **Say:** "A project lets the student turn learning into evidence."
- **Caution:** Confirm that the live database has the unique constraints used by the progress upsert queries.
- **Transition:** "A student should also record experiences outside the platform."

### 8. Record experience

- **Open:** `experience.html`.
- **Click:** Add Experience.
- **See:** Fields for type, title, organization, dates, description, skills, status, and evidence.
- **Say:** "Experience records collect internships, volunteering, research, work, or other relevant activities."
- **Problem solved:** Makes prior progress visible.
- **Transition:** "The next step is an opportunity aligned with the career."

### 9. Discover opportunities

- **Open:** `opportunities.html`.
- **Click:** Search or filter by type/country.
- **See:** Seeded opportunities for the selected career.
- **Say:** "The page limits opportunities to the student's career goal."
- **Caution:** The seeded URLs use example domains. Do not describe them as verified employer offers.
- **Transition:** "Career direction is also helped by people with lived experience."

### 10. Connect with alumni

- **Open:** `alumni.html`.
- **Click:** An alumnus card and send a mentorship request.
- **See:** Alumni details and mentorship controls.
- **Say:** "The platform connects a student to alumni associated with the same career."
- **Caution:** The sample alumni are seeded test profiles, not verified partnerships.
- **Transition:** "Finally, return to the roadmap."

### 11. Track progress

- **Open:** `dashboard.html`.
- **See:** Updated roadmap status and counts.
- **Say:** "The roadmap summarizes whether the student has completed or still needs each major milestone."
- **Problem solved:** The student knows what to do next.

## Short 2–3 minute demo

1. Show login and dashboard.
2. Select Biology and Data Analyst.
3. Show required skills and one missing skill.
4. Open Build and a practical project.
5. Show career opportunities.
6. Show alumni/mentorship.
7. Return to the dashboard and explain the roadmap.

Do not attempt topic assessment or complex admin edits in a short demo unless the live database is confirmed.

## Administration demo fallback

Only if time permits, open `Admin/index.html` and show:

- Dashboard counts.
- Careers or skills management.
- Opportunity management.
- User roles.

If a superadministrator account is unavailable, do not demonstrate role promotion or alumni archive controls.
