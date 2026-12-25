# Hackathon Judges' Questions and Answers

Each answer provides a short response and a clarification.

1. **What problem are you solving?**
   - Short: We help students connect their field of study to careers, skills, learning, experience, opportunities, and mentorship.
   - Detail: The sources of career information are fragmented. SNV Pathway organizes a sequence of actions around one student profile.

2. **Who are your target users?**
   - Short: University science students, alumni, mentors, and platform administrators.
   - Detail: The implemented role names are student, alumni, admin, and superadmin.

3. **Why is this problem important?**
   - Short: Students need direction and practical evidence after academic study.
   - Detail: Without a clear role and skill target, students may choose irrelevant courses or struggle to explain readiness.

4. **How do students currently solve this problem?**
   - Short: Through course advisers, friends, general job sites, social media, and personal experience.
   - Detail: These sources are separate and do not maintain one personal roadmap.

5. **How does SNV Pathway work?**
   - Short: Students select a field and career, assess skills, complete learning actions, record experience, view opportunities, and connect with alumni.
   - Detail: The backend stores these choices and exposes protected or public API routes.

6. **What makes the platform different?**
   - Short: It links the full career journey rather than presenting isolated career or job lists.
   - Detail: A career is mapped to skills, resources, projects, opportunities, and alumni.

7. **Why would students use it?**
   - Short: It gives a clear list of next steps.
   - Detail: The dashboard summarizes their progress and links to relevant actions.

8. **How does it recommend careers?**
   - Short: Careers are matched to the selected field of study.
   - Detail: A career belongs to a field in the database. The frontend lists careers and lets the student select one. It does not infer a career from personality or performance.

9. **How does it identify skill gaps?**
   - Short: It compares the career's required skills with levels saved by the student.
   - Detail: Required skills with no student level are missing. Saved levels are displayed as Beginner through Expert.

10. **Does it use artificial intelligence?**
    - Short: No AI model or AI recommendation engine is implemented.
    - Detail: Recommendations are explicit SQL relationships and mappings.

11. **What technologies did you use?**
    - Short: HTML, CSS, JavaScript, Bootstrap, Express.js, PostgreSQL, and JSON Web Tokens.
    - Detail: bcrypt hashes passwords; cors enables browser/API communication.

12. **Where is information stored?**
    - Short: In PostgreSQL.
    - Detail: Tables cover users, fields, careers, skills, opportunities, alumni, mentorship, resources, projects, progress, and experience.

13. **How are accounts protected?**
    - Short: Passwords are hashed and protected routes require a JWT.
    - Detail: Admin routes perform a database role check. Superadmin-only operations have an extra middleware check.

14. **Can it work on mobile devices?**
    - Short: The interface uses responsive Bootstrap layouts.
    - Detail: It has not been through a formal mobile device test suite.

15. **How could the project become sustainable?**
    - Short: Universities could manage content through subscriptions or institutional partnerships.
    - Detail: Alumni, employers, course providers, or sponsored opportunities could also support operations, but no revenue model is implemented.

16. **Who could pay for the service?**
    - Short: Universities or education programs are the clearest potential customers.
    - Detail: Student access could be institutional or freely available depending on the strategy.

17. **How could universities benefit?**
    - Short: They could give students a shared career journey and understand interests.
    - Detail: Universities could customize fields and careers and monitor aggregate progress.

18. **How could employers benefit?**
    - Short: They could publish relevant opportunities and identify prepared candidates.
    - Detail: Employer verification and candidate sharing are not implemented.

19. **How could the project expand?**
    - Short: Add fields, countries, career mappings, real opportunities, mentor tools, and outcome analytics.
    - Detail: The content structure is broad enough to support more fields, although every expansion needs database and interface work.

20. **How will you measure success?**
    - Short: Field and career completion, skill progress, project completion, experience additions, opportunity views, and mentorship outcomes.
    - Detail: No formal outcome analytics or dashboard reporting has been added for real users.

21. **Can it serve multiple universities?**
    - Short: In the current form, content is shared in one database.
    - Detail: Multi-university tenant separation, university accounts, and separate branding are future work.

22. **Can it support students in different countries?**
    - Short: Country and location fields exist for opportunities and alumni.
    - Detail: Localization, currency, labor data, and regional career mappings are not implemented.

23. **What are the current limitations?**
    - Short: Topic setup gaps, no automated tests, seed-only content, and limited external validation.
    - Detail: The main SQL schema lacks topic-assessment tables despite controller references, and some progress constraints are not visible.

24. **What happens if a recommendation is inaccurate?**
    - Short: A student should treat it as guidance, not a guarantee.
    - Detail: Currently, career and skill mappings are manually stored database relationships. Administrators should review and update them.

25. **How do you ensure opportunities are legitimate?**
    - Short: The current implementation stores opportunity URLs but does not verify them.
    - Detail: Seed URLs are examples. Legitimate-platform operation needs validation, expiration review, reporting, and responsible moderation.

26. **How do you ensure alumni profiles are real?**
    - Short: Administrators promote users and maintain alumni records.
    - Detail: The project has no external identity verification yet.

27. **Why should judges select this project?**
    - Short: It already demonstrates a complete connected student journey and clear practical value.
    - Detail: It goes beyond a design proposal and includes accounts, profile settings, skill logic, learning progress, experience, alumni, and administration.

28. **What happens next after the hackathon?**
    - Short: Validate setup and data, pilot with students, improve reliability, and expand career coverage.
    - Detail: Priorities include tests, topic tables, database constraints, real opportunity sources, and stronger security.

29. **How is the system divided?**
    - Short: Browser frontend, Express backend, and PostgreSQL database.
    - Detail: The frontend calls the API using bearer tokens where authentication is required.

30. **Is the data private?**
    - Short: Personal records require login.
    - Detail: Public career and opportunity routes do not all require authentication. Passwords are not returned. Deployment-level database security is an operational requirement.

31. **Can administrators change content?**
    - Short: Yes, for fields, careers, skills, opportunities, resources, projects, users, and mentorship records.
    - Detail: Admin access is role protected and superadmin-only operations have additional restrictions.

32. **What happens if a user has no career selected?**
    - Short: The platform prompts the student to choose one.
    - Detail: Career-dependent pages show no-career or unavailable states.

33. **Is progress calculated automatically?**
    - Short: Parts are calculated from stored status and skill data.
    - Detail: There is no AI prediction; the dashboard checks database fields and counts.

34. **Can alumni participate?**
    - Short: Alumni can edit their profile and respond to mentorship requests.
    - Detail: An alumni record must be linked to a user account.

35. **Can students cancel mentorship requests?**
    - Short: The API contains cancel behavior for accepted requests; the main frontend has edit and delete operations.
    - Detail: Confirm the exact live route behavior before demonstrating it.

36. **What is the strongest limitation?**
    - Short: The project needs a validated database setup and real-world pilots.
    - Detail: It also needs tests and quality checks before public deployment.

37. **What has already been achieved?**
    - Short: The core pages and APIs are implemented and the database has seed examples.
    - Detail: Achievement should be described as prototype implementation, not proven impact.

38. **What would you not claim?**
    - Short: We would not claim AI, guaranteed employment, verified partnerships, or measured outcomes.
    - Detail: These require implementation or evidence that the project does not currently provide.
