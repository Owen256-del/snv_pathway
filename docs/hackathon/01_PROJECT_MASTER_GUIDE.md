# Project Master Guide

## What SNV Pathway is

SNV Pathway is a web platform that helps university students connect their field of study with careers, skills, learning activities, practical experience, opportunities, and professional contacts. It provides a personalized roadmap rather than a single general career page.

The project is designed around students in science-related fields. The seeded example fields are Biology, Environmental Science, Agronomy, Food Science, and Biochemistry.

## Vision and mission

- **Vision:** Help students move confidently from academic study toward a career they understand.
- **Mission:** Give students one place to explore career options, identify skill gaps, take practical action, record experience, and find relevant support.

## The problem

Many students finish or continue their studies without a clear answer to three linked questions:

1. Which careers are possible in or near my field?
2. Which skills do those careers require?
3. What can I do now to become ready?

Generic course advice, separate job sites, social media recommendations, and word-of-mouth do not always provide a personal, ordered pathway. Students may know their degree name but not the roles, skills, or evidence employers expect.

## Target users

- Students choosing or changing a career direction.
- Alumni who want to make their profile and availability visible.
- Mentors who can accept or decline student requests.
- Administrators and superadministrators who maintain platform content and accounts.

## Proposed solution

SNV Pathway combines a student's field, career goal, skill levels, learning progress, experience, opportunities, and alumni connections.

The flow is:

1. Register and log in.
2. Select a field of study.
3. Explore and select a career.
4. View required career skills and record existing proficiency.
5. Open learning resources and practical projects.
6. Update learning and project progress.
7. Record work, volunteering, internships, research, or other experience.
8. View opportunities associated with the selected career.
9. Find alumni connected to the career and request mentorship.
10. Return to the dashboard to see a measured roadmap.

## Major implemented features

### Personal account

Students can register, log in, receive a one-day JSON Web Token, and view their profile. Passwords are hashed with bcrypt. The frontend stores the token in browser local storage.

### Field and career selection

Students can search fields and save a field. They can browse careers, see career descriptions, and select a career. Selecting a career also updates the student's field and career goal in the database.

### Skill assessment

The system compares the selected career's required skills with levels saved in the student's profile. It shows required skills, skills the student has, and missing skills. The frontend also links relevant build activities to each skill.

The skill-level choices are Not Acquired, Beginner, Intermediate, Advanced, and Expert. Topic-level assessment code exists, but the topic tables are not included in the main SQL schema.

### Learning resources and projects

The Build page loads learning resources and practical projects associated with the student's selected career. Resources include course, tutorial, guideline, and documentation examples. Projects include practical instructions and difficulty levels.

The frontend supports progress controls and project evidence URLs. Database support exists, but the main schema does not show the unique constraints needed by some upsert queries.

### Experience history

Students can add, update, and delete their internships, research, volunteering, part-time work, employment, or other experience. Each entry can contain a location, description, skills gained, dates, status, and evidence URL.

### Opportunities

The Opportunities page loads opportunities for the student's selected career. Seeded examples cover internships, research, volunteering, and courses. The page provides local search and filters by type and country.

### Alumni and mentorship

Students can view alumni associated with their selected career and send mentorship requests. Alumni can update a profile and accept or decline incoming requests. A student may cancel an active accepted mentorship; other request operations are also present in the API.

### Student dashboard

The dashboard calculates a visible roadmap from field choice, career choice, skill coverage, learning activity, experience, and optional opportunity/alumni steps.

### Administration

Administrators can manage users, careers, fields, skills, career skill requirements, opportunities, practical projects, learning resources, mentorship records, and alumni archive/restore operations. Superadministrators have additional archive and role-demotion controls.

## Student journey example

A Biology student joins SNV Pathway, selects Biology, and explores a Data Analyst role. The platform shows five required skills, including Excel, SQL, Python, Statistics, and Data Analysis. The student records beginner Excel and missing SQL. The system presents a skill gap and links Excel/SQL learning activities. The student marks a SQL project as in progress, records evidence, explores an internship, and requests mentorship from an alumni Data Analyst.

## Unique selling proposition

SNV Pathway's verified differentiator is not a claim of artificial intelligence. It is the connection of one student's profile to a complete career pathway: field, career, skill requirements, learning resources, projects, experience, opportunities, alumni, and mentorship.

## Current development status

Core student and administration workflows are implemented. Authentication, career selection, skill gap calculation, resources, projects, opportunities, experience, alumni, mentorship, and dashboard logic are present in source code.

Some functions should be described as implemented but not fully verified: seeded topic assessment, learning progress upserts, and live external data validity. The project does not include automated test suites or a Docker setup in the visible workspace.

## Future opportunities

- Add real employer and university partnerships.
- Validate opportunities and provide an opportunity-review process.
- Complete and seed topic-level assessments.
- Add notifications and mentor scheduling.
- Add progress recommendations beyond fixed skill mappings.
- Add analytics and student outcome measurement.
- Support more fields, careers, universities, and countries.
- Improve account security, including password recovery and stronger deployment settings.
