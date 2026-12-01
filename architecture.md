# Learnix – Architecture & Implementation Plan

## 1. Overview
Learnix is a full-stack MERN (MongoDB, Express.js, React.js, Node.js) web platform for B.Tech students covering DSA preparation, daily coding challenges, personalized learning roadmaps, skill development, rule-based PDF resume analysis, notes management, coding practice via Judge0 CE, event management, student profile management, scheduled daily reminders/notifications, progress tracking, placement preparation, and role-based Admin management.

---

## 2. Folder Structure

```text
Learnix/
  architecture.md
  README.md
  .gitignore
  server/
    package.json
    .env.example
    uploads/
      resumes/                # Gitignored; private PDF storage outside static serving
    src/
      app.js                  # Express app, security middleware, routes, error handlers
      server.js               # Env validation, DB connection, cron init, HTTP server startup
      config/
        db.js                 # Mongoose connection & health helper
        env.js                # Centralized env loader & production guards
        judge0.js             # Judge0 CE client (self-hosted & RapidAPI, polling, 503 on unconfigured/unreachable)
      models/
        User.js
        StudentProfile.js
        DsaTopic.js
        CodingProblem.js
        CodingSubmission.js
        Roadmap.js
        RoadmapProgress.js
        Skill.js
        Note.js
        Resume.js
        ResumeAnalysis.js
        Event.js
        EventRegistration.js
        Notification.js
        StudentProgress.js
      middleware/
        auth.js               # JWT verification, active-user & tokenVersion checks
        role.js               # RBAC middleware (requireRole('admin'))
        validate.js           # express-validator error formatter -> 422
        upload.js             # Multer PDF-only (max 5 MB, MIME + %PDF- magic-byte check, random filename)
        error.js              # Centralized error handler (no stack leaks in production)
        notFound.js           # 404 JSON handler
        rateLimiters.js       # General, auth, submission execution, and upload rate limiters
      utils/
        ApiError.js
        asyncHandler.js
        response.js           # Standard { success, data, message } helpers
        dates.js              # Asia/Kolkata (IST) YYYY-MM-DD, week/month ranges, streak calculations
      services/
        auth.service.js
        profile.service.js
        dsa.service.js
        problem.service.js
        submission.service.js # Judge0 integration, stdout verdict comparison, hidden-case redaction
        roadmap.service.js    # Personalized recommendations using targetRole/currentLevel
        skill.service.js
        resumeAnalyzer.service.js # Extensible rules registry + pdf-parse + pdfkit report generator
        note.service.js
        event.service.js
        notification.service.js
        progress.service.js   # Authoritative recalculation from source collections & activity logging
        admin.service.js
      controllers/
        auth.controller.js
        profile.controller.js
        dsa.controller.js
        problem.controller.js
        submission.controller.js
        roadmap.controller.js
        skill.controller.js
        resume.controller.js
        note.controller.js
        event.controller.js
        notification.controller.js
        progress.controller.js
        admin.controller.js
      validators/
        auth.validator.js
        profile.validator.js
        dsa.validator.js
        problem.validator.js
        submission.validator.js
        roadmap.validator.js
        skill.validator.js
        note.validator.js
        event.validator.js
        admin.validator.js
      routes/
        index.js              # Mounts /api/v1/* + /api/v1/health
        auth.routes.js
        profile.routes.js
        dsa.routes.js
        problem.routes.js
        submission.routes.js
        roadmap.routes.js
        skill.routes.js
        resume.routes.js
        note.routes.js
        event.routes.js
        notification.routes.js
        progress.routes.js
        admin.routes.js
      jobs/
        dailyNotifications.job.js # node-cron jobs (Asia/Kolkata): 08:00 daily problem, 09:00 events/roadmap, 18:00 reminder
      seed/
        seed.js               # Idempotent upsert seeder for DSA topics, 30+ problems, roadmaps, skills, events
        verifySeedProblems.js # Verification script validating sample/hidden IO against JS reference solutions
        data/
          dsaTopics.json
          problems.json
          roadmaps.json
          skills.json
          events.json
      scripts/
        createAdmin.js        # CLI script reading ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD
    tests/
      setup.js                # mongodb-memory-server lifecycle
      helpers.js              # Auth & fixture helpers for tests
      auth.test.js
      rbac-ownership.test.js
      profile.test.js
      dsa.test.js
      problems.test.js
      submissions.test.js
      roadmaps.test.js
      skills.test.js
      resume.test.js
      notes.test.js
      events.test.js
      notifications.test.js
      progress.test.js
      admin.test.js
      jobs.test.js

  client/
    package.json
    .env.example
    index.html
    vite.config.js
    tailwind.config.js
    postcss.config.js
    src/
      main.jsx
      App.jsx
      index.css
      api/
        axios.js              # Axios instance with JWT interceptor and 401 redirect/reset
        auth.api.js
        profile.api.js
        dsa.api.js
        problems.api.js
        submissions.api.js
        roadmaps.api.js
        skills.api.js
        resume.api.js
        notes.api.js
        events.api.js
        notifications.api.js
        progress.api.js
        admin.api.js
      context/
        AuthContext.jsx
        NotificationContext.jsx # Polls unread count every 60s
      components/
        Sidebar.jsx
        Topbar.jsx
        Layout.jsx
        ProtectedRoute.jsx
        AdminRoute.jsx
        Card.jsx
        Table.jsx
        ProgressBar.jsx
        Modal.jsx
        FormField.jsx
        Loader.jsx
        ErrorMessage.jsx
        EmptyState.jsx
        Badge.jsx
        Pagination.jsx
        ConfirmDialog.jsx
        Toast.jsx
        MarkdownRenderer.jsx  # Safe sanitized markdown rendering
      hooks/
        useAsync.js
        useToast.js
      utils/
        formatters.js
        validators.js
      pages/
        LandingPage.jsx
        LoginPage.jsx
        RegisterPage.jsx
        NotFoundPage.jsx
        DashboardPage.jsx
        DsaTopicsPage.jsx
        DailyProblemPage.jsx
        ProblemsListPage.jsx
        ProblemWorkspacePage.jsx
        RoadmapsListPage.jsx
        RoadmapDetailPage.jsx
        SkillsPage.jsx
        ResumeAnalysisPage.jsx
        NotesPage.jsx
        EventsPage.jsx
        PlacementPrepPage.jsx
        ProfilePage.jsx
        NotificationsPage.jsx
        ProgressPage.jsx
        admin/
          AdminLayout.jsx
          AdminOverviewPage.jsx
          AdminUsersPage.jsx
          AdminProblemsPage.jsx
          AdminDsaTopicsPage.jsx
          AdminRoadmapsPage.jsx
          AdminSkillsPage.jsx
          AdminEventsPage.jsx
          AdminActivityPage.jsx
      tests/
        setup.js
        AuthForms.test.jsx
        RouteGuards.test.jsx
        NotesCrud.test.jsx
        Notifications.test.jsx
```

---

## 3. Database Models (15 Collections)
1. **User**: `name`, `email` (unique, lowercase), `passwordHash` (`select: false`), `role` (`student|admin`), `isActive`, `tokenVersion`, `lastLoginAt`, timestamps.
2. **StudentProfile**: `user` (unique ref), `phone`, `college`, `branch`, `year`, `rollNumber`, `bio`, `targetRole`, `currentLevel`, `education[]`, `skills[]`, `links{github,linkedin,portfolio}`, `avatarUrl`.
3. **DsaTopic**: `title`, `slug` (unique), `description`, `order`, `difficultyLevel`, `resources[]`, `subtopics[]`, `isPublished`.
4. **CodingProblem**: `title`, `slug` (unique), `description`, `difficulty`, `topicTags[]`, `dsaTopic`, `constraints`, `examples[]`, `sampleTestCases[]`, `hiddenTestCases[]` (`select: false`), `starterCode{cpp,java,python,javascript}`, `timeLimitSec`, `memoryLimitMb`, `scheduledDate` (`YYYY-MM-DD`, unique sparse), `isPublished`, `createdBy`.
5. **CodingSubmission**: `user`, `problem`, `language`, `sourceCode`, `mode` (`run|submit`), `status`, `results[]` (redacted for hidden cases), `passedCount`, `totalCount`, `isDailyProblem`, `createdAt`. Index `{ user, problem, createdAt }`.
6. **Roadmap**: `title`, `slug` (unique), `description`, `category`, `level`, `estimatedWeeks`, `targetRoles[]`, `steps[{stepId,order,title,description,resources,estimatedHours,topics}]`, `isPublished`.
7. **RoadmapProgress**: `user`, `roadmap`, `completedStepIds[]`, `startedAt`, `completedAt`, `lastActivityAt`. Unique index `{ user, roadmap }`.
8. **Skill**: `name`, `slug` (unique), `category`, `description`, `level`, `resources[]`, `recommendedActivities[]`, `relatedRoadmap`.
9. **Note**: `user`, `title`, `content`, `subject`, `topic`, `category`, `tags[]`, `isPinned`. Text index on `title, content, subject, topic, tags`; index `{ user, subject }`.
10. **Resume**: `user`, `originalName`, `storedName`, `mimeType`, `size`, `uploadedAt`.
11. **ResumeAnalysis**: `user`, `resume`, `extractedText`, `sections`, `missingSections[]`, `score`, `scoreBreakdown`, `suggestions[]`, `keywordsFound[]`, `assessment`, `createdAt`.
12. **Event**: `title`, `description`, `type`, `mode`, `venue`, `link`, `startDate`, `endDate`, `registrationDeadline`, `capacity`, `organizer`, `tags[]`, `isPublished`, `createdBy`. Index `startDate`.
13. **EventRegistration**: `user`, `event`, `status`, `registeredAt`. Unique index `{ user, event }`.
14. **Notification**: `user`, `type`, `title`, `message`, `link`, `isRead`, `readAt`, `dedupeKey`, `createdAt`. Indexes `{ user, isRead, createdAt }` and unique `{ user, dedupeKey }` (when `dedupeKey` is string).
15. **StudentProgress**: `user` (unique), `completedDsaTopics[]`, `solvedProblems[]`, `dailyActivity[]`, `currentStreak`, `longestStreak`, `skillProgress[]`, `totalXp`.

---

## 4. API Routes (`/api/v1`)
- `GET /health` – Real MongoDB connection state & uptime.
- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`, `PUT /auth/change-password`.
- `GET /profile`, `PUT /profile`, `GET /profile/summary`.
- `GET /dsa`, `GET /dsa/progress`, `GET /dsa/:slug`, `POST /dsa/:slug/toggle`.
- `GET /problems`, `GET /problems/daily`, `GET /problems/daily/history`, `GET /problems/:slug`.
- `POST /submissions/run`, `POST /submissions/submit`, `GET /submissions/mine`, `GET /submissions/:id`.
- `GET /roadmaps`, `GET /roadmaps/recommendations/next`, `GET /roadmaps/:slug`, `POST /roadmaps/:slug/start`, `POST /roadmaps/:slug/steps/:stepId/toggle`.
- `GET /skills`, `GET /skills/recommendations`, `POST /skills/:id/progress`.
- `POST /resume/upload`, `POST /resume/analyze/:resumeId`, `GET /resume`, `GET /resume/analyses`, `GET /resume/analyses/:id`, `GET /resume/analyses/:id/download`, `DELETE /resume/:id`.
- `GET /notes`, `GET /notes/subjects`, `POST /notes`, `GET /notes/:id`, `PUT /notes/:id`, `DELETE /notes/:id`.
- `GET /events`, `GET /events/mine`, `GET /events/:id`, `POST /events/:id/register`, `DELETE /events/:id/register`.
- `GET /notifications`, `GET /notifications/unread-count`, `PUT /notifications/read-all`, `PUT /notifications/:id/read`, `DELETE /notifications/:id`.
- `GET /progress/overview`, `GET /progress/activity`, `GET /progress/summary/weekly`, `GET /progress/summary/monthly`.
- `GET /admin/stats`, `GET /admin/users`, `PUT /admin/users/:id`, `DELETE /admin/users/:id`, CRUD `/admin/problems`, CRUD `/admin/dsa`, CRUD `/admin/roadmaps`, CRUD `/admin/skills`, CRUD `/admin/events` (+ `/admin/events/:id/registrations`), `GET /admin/activity`, `POST /admin/jobs/run`.

---

## 5. Frontend Routes & Pages
- **Public**: `/`, `/login`, `/register`, `*` (404).
- **Student (`ProtectedRoute` + `Layout`)**:
  - `/dashboard` – Overview, today's problem card, DSA/roadmap progress, next recommended step, streak, recent submissions, upcoming events, unread notifications.
  - `/dsa` – DSA Preparation topics, subtopic checklists, curated resources, completion metrics.
  - `/daily-problem` – Dedicated daily challenge launcher & recent daily problem history.
  - `/problems` & `/problems/:slug` – Filterable problem catalog + split workspace (markdown description, Monaco Editor, language switcher, Run/Submit, custom stdin, per-test verdict/stdout/stderr/compile error viewer, personal submission history).
  - `/roadmaps` & `/roadmaps/:slug` – Onboarding goal selector (target role & current level), recommended roadmaps, step checklists & progress bars.
  - `/skills` – Categorized skill explorer, status/percent controls, recommended skills.
  - `/resume` – PDF upload, rule-based analysis scorecard, section breakdown, suggestions, history, PDF/JSON report download.
  - `/notes` – Search, subject/topic/category filters, pin toggle, create/edit modal, delete confirmation.
  - `/events` – Upcoming/past tabs, registration with capacity & deadline enforcement, my events history.
  - `/placement` – Placement & Career Preparation hub aggregating placement roadmap, aptitude/soft skills, interview notes, resume readiness, and upcoming events.
  - `/profile` – Tabs for personal & career preferences, education, skills, and activity summary.
  - `/notifications` – Notification inbox, unread filter, mark read/all read, delete.
  - `/progress` – Overview KPIs, weekly/monthly activity charts (`recharts`), difficulty breakdown, streaks.
- **Admin (`AdminRoute` + `AdminLayout`)**:
  - `/admin`, `/admin/users`, `/admin/problems`, `/admin/dsa`, `/admin/roadmaps`, `/admin/skills`, `/admin/events`, `/admin/activity`.
