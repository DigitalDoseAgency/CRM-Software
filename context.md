# DigitalDose CRM & HRMS — Full Project Context

## 1. Overview & System Purpose

**DigitalDose CRM & HRMS** is an enterprise-grade Customer Relationship Management (CRM) and Human Resource Management System (HRMS) built for agency operations. The application supports multi-role access (Admin, HR, Manager, Standard Users, and External Candidates), providing comprehensive management for sales pipelines, client contacts, workforce attendance, recruitment, payroll, and system administration.

The project is structured as a monorepo consisting of:

- **Flask REST API Backend**: Business logic, ORM database models, authentication, and API endpoints.
- **React Single Page Application (SPA)**: Modern user interface, dynamic charts, rich-text formatting, and responsive dashboards.
- **Electron Launcher**: Desktop wrapper enabling cross-platform desktop application deployment.

---

## 2. Technology Stack

### Frontend

- **Framework**: React 18.2 with React Router v7 (`react-router-dom`)
- **Data Visualization**: ApexCharts (`apexcharts`, `react-apexcharts`), Recharts
- **Icons**: Lucide React (`lucide-react`)
- **Rich Text Editing**: React Quill (`react-quill`)
- **API Client**: Axios with interceptors for JWT header handling
- **Cloud Integrations**: `@supabase/supabase-js`

### Backend

- **Framework**: Python 3.x with Flask
- **ORM & Database**: Flask-SQLAlchemy with PostgreSQL (via Supabase) and SQLite local fallback
- **Authentication**: Flask-JWT-Extended (JWT Token Authentication with 8-hour expiration)
- **Security**: Flask-Bcrypt (Password Hashing)
- **CORS**: Flask-CORS with origin validation (`http://localhost:3000`, `http://localhost:3001`, `http://localhost:3002`)
- **Database Migrations**: Flask-Migrate (Alembic engine)

### Desktop Packaging

- **Framework**: Electron v40+
- **Entry Point**: `electron/main.js` with `preload.js` bridge

---

## 3. Project Structure

```text
CRM-Software/
├── backend/                        # Flask Backend Application
│   ├── instance/                   # Local SQLite database fallback (crm.db)
│   ├── migrations/                 # Alembic migration scripts
│   ├── models/                     # SQLAlchemy data models (35+ entity schemas)
│   │   ├── account.py              # Client Account model
│   │   ├── activity_log.py         # System Activity & Audit Logs
│   │   ├── app_settings.py         # Dynamic UI & System Settings
│   │   ├── appreciations.py        # Employee Recognition & Rewards
│   │   ├── attendance.py           # Employee Check-in/Check-out Logs
│   │   ├── call.py                 # Phone Log & Call Scheduling
│   │   ├── campaign.py             # Marketing Campaigns
│   │   ├── candidate.py            # Recruitment Applicants
│   │   ├── cases.py                # Support Tickets & Issues
│   │   ├── contact.py              # Client Contact details
│   │   ├── designations.py         # Job Designations & Hierarchy
│   │   ├── documents.py            # File & Document Repository
│   │   ├── emails.py               # Email Tracking & Logs
│   │   ├── holidays.py             # Company Holiday Calendar
│   │   ├── job_opening.py          # Recruitment Job Postings
│   │   ├── knowledge_base.py       # Articles & Knowledge Base
│   │   ├── lead.py                 # Sales Lead Tracking
│   │   ├── leaves.py               # Leave Requests & Approvals
│   │   ├── meetings.py             # Calendar & Client Meetings
│   │   ├── opportunity.py          # Sales Pipeline Opportunities
│   │   ├── payroll.py              # Salary & Payroll Processing
│   │   ├── performance.py          # Employee Performance Appraisals
│   │   ├── project.py              # Projects & Milestones
│   │   ├── project_task.py         # Project Tasks & Assignment
│   │   ├── report.py               # Dynamic Reports Configuration
│   │   ├── sales_purchases.py      # Products, Orders, Quotes, Invoices
│   │   ├── sales_target.py         # Sales Targets & Goals
│   │   ├── shifts.py               # Employee Shift Roster
│   │   ├── tasks.py                # CRM Task Management
│   │   ├── team.py                 # Internal Teams & Memberships
│   │   ├── user.py                 # Core User Account & Security
│   │   └── working_time_calendar.py# Working Hours Calendars
│   ├── routes/                     # REST API Endpoint Blueprints (37 blueprints)
│   │   ├── accounts.py, admin.py, analytics.py, appreciations.py, attendance.py
│   │   ├── auth.py, calendar.py, calls.py, campaigns.py, cases.py, contacts.py
│   │   ├── dashboard.py, designations.py, documents.py, emails.py, holidays.py
│   │   ├── knowledge_base.py, leads.py, leaves.py, meetings.py, opportunities.py
│   │   ├── payroll_routes.py, performance_routes.py, project_tasks.py, projects.py
│   │   ├── recruitment_routes.py, reports.py, sales_purchases.py, sales_targets.py
│   │   ├── search.py, shifts.py, tasks.py, teams.py, users.py, working_time_calendars.py
│   ├── app.py                      # Flask Application Initialization & CORS Policy
│   ├── config.py                   # Environment & Database Configuration Loader
│   ├── extensions.py               # Shared Extension Singletons (db, bcrypt, jwt, migrate)
│   ├── requirements.txt            # Python Dependencies List
│   ├── create_admin.py             # Utility: Admin Account Creator
│   ├── check_and_fix_passwords.py  # Utility: Password Auditor & Fixer
│   └── reset_passwords.py          # Utility: Password Reset Tool
│
├── frontend/                       # React SPA Application
│   ├── public/                     # Static HTML & Favicon Assets
│   ├── src/
│   │   ├── api/                    # Axios Instances & API Helper Functions
│   │   ├── components/             # Reusable UI Components
│   │   │   ├── accounts/           # Account Detail Views
│   │   │   ├── calls/              # Call Modals & Detail Components
│   │   │   ├── cases/              # Ticket Management UI
│   │   │   ├── contacts/           # Contact Detail Components
│   │   │   ├── knowledgebase/      # Article View & Invoice Builders
│   │   │   ├── layout/             # Sidebar, Header, and Wrapper Components
│   │   │   ├── leads/              # Lead Forms & Lead Conversion
│   │   │   ├── meetings/           # Meeting Schedulers
│   │   │   ├── opportunities/      # Pipeline Kanban & Detail Views
│   │   │   ├── payroll/            # Payroll Breakdown Components
│   │   │   ├── recruitment/        # Candidate Profile Cards
│   │   │   ├── tasks/              # Task Detail Views
│   │   │   ├── teams/              # Team Management Forms
│   │   │   ├── users/              # User Privilege & Access Forms
│   │   │   └── workingTimeCalendars/ # Calendar Schedule Configurator
│   │   ├── pages/                  # Top-level Page Views (45+ screens)
│   │   │   ├── Dashboard.jsx       # Analytics Overview
│   │   │   ├── Accounts.jsx, Contacts.jsx, Leads.jsx, Opportunities.jsx
│   │   │   ├── Calls.jsx, Meetings.jsx, Tasks.jsx, Calendar.jsx
│   │   │   ├── Employees.jsx, Leaves.jsx, Attendance.jsx, Holidays.jsx
│   │   │   ├── Designations.jsx, ShiftRoster.jsx, Appreciation.jsx
│   │   │   ├── PerformancePage.jsx, PayrollPage.jsx, RecruitmentPage.jsx
│   │   │   ├── JobsPage.jsx, JobDetail.jsx, JobApplicationPage.jsx (Public Portal)
│   │   │   ├── Projects.jsx, ProjectTasks.jsx, Reports.jsx, Documents.jsx
│   │   │   ├── SalesPurchasesModule.jsx, SalesTargets.jsx, Campaigns.jsx
│   │   │   ├── Stream.jsx, GlobalStream.jsx, Administration.jsx, SettingsPage.jsx
│   │   │   └── Login.jsx, Signup.jsx
│   │   ├── styles/                 # Design System & Theme Styles (`theme.css`, `dashboard.css`)
│   │   ├── App.js                  # Router Configuration & Route Guard Definitions
│   │   └── index.js                # React Root Mounting Point
│   └── package.json                # Frontend Dependencies & Scripts
│
├── electron/                       # Desktop Application Container
│   ├── main.js                     # Main Process Window Manager
│   ├── preload.js                  # IPC Context Bridge
│   └── package.json                # Electron Container Package Config
│
├── package.json                    # Monorepo Desktop Launcher Script
└── context.md                      # Project Context & Documentation
```

---

## 4. Key Functional Modules

### A. Customer Relationship Management (CRM)

- **Leads**: Pipeline capture, status transitions (New, Assigned, In Process, Converted, Dead), conversion into Accounts & Contacts.
- **Accounts & Contacts**: Full client organization profiles, contact person associations, communication history, and assigned account owners.
- **Opportunities**: Deal pipeline stages, deal valuation, close probability, and linked revenue streams.
- **Activities & Communication**: Phone call logging, meeting scheduling with location/URL context, internal tasks, and calendar events.
- **Support & Cases**: Service desk ticketing system for logging client issues, tracking priority, status, and resolution timelines.

### B. HRMS & Workforce Management

- **Employee Directory & Hierarchy**: User management linked with designations, teams, reporting managers, and custom permission profiles.
- **Attendance & Shift Roster**: Daily check-in/out tracking, automated late flags, shift assignments, and working hours calculation.
- **Leave & Holiday Management**: Leave request workflow (Paid, Unpaid, Sick, Casual), approval hierarchy, leave balance ledger, and holiday schedules.
- **Performance & Appreciations**: Employee performance appraisals, rating criteria, performance goals, and public peer appreciations/shout-outs.
- **Payroll**: Salary structures, base pay, allowance breakdowns, deductions, net salary calculation, and payslip generation.

### C. Recruitment & Public Job Portal

- **Job Openings**: Internal vacancy creation, requirements listing, and public publishing.
- **Public Candidate Portal**: Unauthenticated access routes (`/jobs`, `/jobs/:id`, `/apply/:id`) allowing candidates to browse open positions and submit applications.
- **Applicant Tracking System (ATS)**: Resume attachment handling, candidate stage movement (Applied, Screened, Interviewed, Offered, Hired, Rejected).

### D. Commerce & Project Management

- **Sales & Procurement**: Catalog management for Products, Quotes, Invoices, Sales Orders, Purchase Orders, and Supplier profiles.
- **Sales Targets**: Team and individual revenue target setting, progress tracking, and goal achievement metrics.
- **Projects & Project Tasks**: Project planning, milestone tracking, task assignments, status tracking (To Do, In Progress, Review, Completed), and project document storage.

### E. System Administration & Customization

- **Working Time Calendars**: Configurable work schedules, shift rules, and weekend definitions.
- **Activity Stream**: Team streams and global activity audit trails tracking entity creation, status updates, and comments.
- **UI Customization & Settings**: Admin interface for dynamic system configuration, theme adjustments, and access rules.

---

## 5. Security & Access Control

### Authentication

- JWT Token-based authentication issued upon successful credentials check via `/api/auth/login`.
- Tokens are stored client-side and passed via the HTTP `Authorization` header (`Bearer <token>`).
- Server-enforced token expiration set to 8 hours.

### Authorization & Roles

The application implements strict Role-Based Access Control (RBAC):

1. **Admin**: Full access across all CRM, HRMS, Administration, and User management modules.
2. **HR**: Full access to employee profiles, recruitment, leave approvals, attendance, performance, and payroll.
3. **Manager**: Access to team-assigned leads, opportunities, project tasks, and team member activities.
4. **Standard User**: Access to self-assigned tasks, schedule, customer accounts, contacts, and personal HR details.
5. **Public Access**: Explicitly allowed routes (`/jobs`, `/jobs/:id`, `/apply/:id`) bypass authentication to serve prospective candidates.

Client-side route protection is enforced via `PrivateRoute.jsx` with role validation parameters:

```jsx
<Route element={<PrivateRoute roles={["admin", "hr"]} />}>
  <Route path="/users/create" element={<CreateUser />} />
  <Route path="/recruitment" element={<RecruitmentPage />} />
</Route>
```

---

## 6. API Route Blueprints Matrix

| Prefix               | Blueprint            | Key Functionality                                            |
| :------------------- | :------------------- | :----------------------------------------------------------- |
| `/api/auth`          | `auth_bp`            | Authentication (login, signup, password reset, self profile) |
| `/api/accounts`      | `accounts_bp`        | Account management and client organization data              |
| `/api/contacts`      | `contacts_bp`        | Client contact persons                                       |
| `/api/leads`         | `leads_bp`           | Lead capture, status tracking, conversion pipeline           |
| `/api/opportunities` | `opportunities_bp`   | Deal tracking, revenue pipeline                              |
| `/api/users`         | `users_bp`           | User accounts, profiles, and permission controls             |
| `/api/teams`         | `teams_bp`           | Internal team structures and membership                      |
| `/api/calls`         | `calls_bp`           | Call logs, reminders, schedules                              |
| `/api/meetings`      | `meetings_bp`        | Meeting creation, invites, calendar integration              |
| `/api/tasks`         | `tasks_bp`           | Task management and assignments                              |
| `/api/kb`            | `kb_bp`              | Knowledge Base articles and documentation                    |
| `/api/campaigns`     | `campaigns_bp`       | Marketing campaign tracking                                  |
| `/api/cases`         | `cases_bp`           | Client tickets and support cases                             |
| `/api/leaves`        | `leaves_bp`          | Leave requests, balances, approvals                          |
| `/api/attendance`    | `attendance_bp`      | Daily attendance logs, check-ins/outs                        |
| `/api/documents`     | `documents_bp`       | File upload and document repository                          |
| `/api/holidays`      | `holiday_bp`         | Company holiday management                                   |
| `/api/emails`        | `emails_bp`          | Email logs and tracking                                      |
| `/api/designations`  | `designations_bp`    | Job titles and organization hierarchy                        |
| `/api/shifts`        | `shifts_bp`          | Employee shift rosters and schedules                         |
| `/api/appreciations` | `appreciations_bp`   | Employee recognition and shout-outs                          |
| `/api/performance`   | `performance_bp`     | Employee performance evaluations                             |
| `/api/payroll`       | `payroll_bp`         | Salary structures, payslips, deductions                      |
| `/api/recruitment`   | `recruitment_bp`     | Job postings, candidates, job applications                   |
| `/api/sales`         | `sales_purchases_bp` | Products, Quotes, Invoices, Purchase Orders, Suppliers       |
| `/api/projects`      | `projects_bp`        | Project tracking and milestones                              |
| `/api/project-tasks` | `project_tasks_bp`   | Project specific tasks                                       |
| `/api/reports`       | `reports_bp`         | Reporting engine and data aggregation                        |
| `/api/activity`      | `activity_bp`        | System-wide activity and audit log                           |
| `/api/admin`         | `admin_bp`           | System administration and settings                           |

---

## 7. Environment & Setup Instructions

### Environment Variables (`backend/.env`)

```env
DATABASE_URL=postgresql://<user>:<password>@<host>:<port>/<database>
JWT_SECRET_KEY=<your_jwt_secret_key>
SUPABASE_URL=https://<your-supabase-project>.supabase.co
SUPABASE_KEY=<your-supabase-publishable-key>
```

### Backend Installation & Execution

```bash
# Navigate to backend directory
cd backend

# Create & activate virtual environment (Windows)
python -m venv venv
.\venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run database migrations
flask db upgrade

# Run development server (runs on http://localhost:5000)
python app.py
```

# venv\Scripts\activate python app.py

### Frontend Installation & Execution

```bash
# Navigate to frontend directory
cd frontend

# Install dependencies
npm install

# Start React development server (runs on http://localhost:3000)
npm start
```

### Desktop Application Execution

```bash
# From root repository directory
npm install

# Start Electron launcher
npm start
```

---

## 8. Essential Development Guidelines

1. **API Endpoints & Base Route Prefixes**:
   - Standard API endpoints must be prefixed with `/api`.
   - Always apply `@jwt_required()` on protected routes unless the endpoint is explicitly designated for public access (e.g. public recruitment APIs).
2. **CORS & Credentials**:
   - CORS is configured in `backend/app.py` for localhost development.
   - When introducing new origins or ports, update `ALLOWED_ORIGINS` in `app.py`.
3. **Database Transactions**:
   - Always commit database changes using `db.session.commit()` and handle errors with `db.session.rollback()` in API handlers.
4. **State Management & UI Styling**:
   - Maintain visual consistency using `frontend/src/styles/theme.css` tokens.
   - Reusable components should be placed in `frontend/src/components/<module_name>/`.
