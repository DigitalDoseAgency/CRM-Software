import React, { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Layout from "./components/layout/Layout";
import Dashboard from "./pages/Dashboard";
import Emails from "./pages/Emails";
import Accounts from "./pages/Accounts";
import Contacts from "./pages/Contacts";
import CreateContact from "./components/contacts/CreateContact";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import PrivateRoute from "./components/PrivateRoute";
import AccountDetail from "./components/accounts/AccountDetail";
import ContactDetail from "./components/contacts/ContactDetail";
import Leads from "./pages/Leads";
import CreateLead from "./components/leads/CreateLead";
import EditLead from "./components/leads/EditLead";
import LeadDetail from "./components/leads/LeadDetail";
import Opportunities from "./pages/Opportunities";
import CreateOpportunity from "./components/opportunities/CreateOpportunity";
import EditOpportunity from "./components/opportunities/EditOpportunity";
import OpportunityDetail from "./components/opportunities/OpportunityDetail";
import Users from "./pages/Users";
import UserDetail from "./components/users/UserDetail";
import CreateUser from "./components/users/CreateUser";
import EditUser from "./components/users/EditUser";
import UserAccess from "./components/users/UserAccess";
import Teams from "./pages/Teams";
import TeamDetail from "./components/teams/TeamDetail";
import CreateTeam from "./components/teams/CreateTeam";
import EditTeam from "./components/teams/EditTeam";
import Calls from "./pages/Calls";
import CallDetail from "./components/calls/CallDetail";
import CreateCall from "./components/calls/CreateCall";
import CalendarPage from "./pages/Calendar";
import Meetings from "./pages/Meetings";
import MeetingDetail from "./components/meetings/MeetingDetail";
import CreateMeeting from "./components/meetings/CreateMeeting";
import Tasks from "./pages/Tasks";
import TaskDetail from "./components/tasks/TaskDetail";
import CreateTask from "./components/tasks/CreateTask";
import KnowledgeBase from "./pages/KnowledgeBase";
import NewArticle from "./components/knowledgebase/NewArticle";
import InvoiceView from "./components/knowledgebase/InvoiceView";
import Cases from "./pages/Cases";
import CaseDetail from "./components/cases/CaseDetail";
import EmployeesPage from "./pages/Employees";
import LeavesPage from "./pages/Leaves";
import AttendancePage from "./pages/Attendance";
import HolidayPage from "./pages/Holidays";
import Designations from "./pages/Designations";
import DesignationDetails from "./pages/DesignationDetails";
import ShiftRoster from "./pages/ShiftRoster";
import AppreciationPage from "./pages/Appreciation";
import PerformancePage from './pages/PerformancePage';
import PayrollDetail from "./components/payroll/PayrollDetail";
import RecruitmentPage from "./pages/RecruitmentPage";
import CandidateDetail from "./components/recruitment/CandidateDetail";
import "./styles/dashboard.css";
import "./styles/theme.css";
import CandidatesPage from './pages/CandidatesPage';
import JobsPage from "./pages/JobsPage";
import JobDetail from "./pages/JobDetail";
import JobApplicationPage from "./pages/JobApplicationPage";
import Campaigns from "./pages/Campaigns";
import SalesTargets from "./pages/SalesTargets";
import Projects from "./pages/Projects";
import ProjectTasks from "./pages/ProjectTasks";
import Reports from "./pages/Reports";
import Documents from "./pages/Documents";
import SalesPurchasesModule from "./pages/SalesPurchasesModule";
import Stream from "./pages/Stream";
import GlobalStream from "./pages/GlobalStream";
import WorkingTimeCalendars from "./pages/WorkingTimeCalendars";
import WorkingTimeCalendarDetail from "./components/workingTimeCalendars/WorkingTimeCalendarDetail";
import CreateWorkingTimeCalendar from "./components/workingTimeCalendars/CreateWorkingTimeCalendar";
import EditWorkingTimeCalendar from "./components/workingTimeCalendars/EditWorkingTimeCalendar";
import Administration from "./pages/Administration";
import SettingsPage from "./pages/SettingsPage";
import UserInterfacePage from "./pages/UserInterfacePage";

// Lazy loading moved to the top to satisfy ESLint
const PayrollPage = lazy(() => import("./pages/PayrollPage"));

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        {/* Public - external candidates need to browse jobs and apply
            without a DigitalDose account. Previously these were locked
            behind the login wall, which meant no outside candidate could
            actually reach the application form at all. */}
        <Route path="/jobs" element={<JobsPage />} />
        <Route path="/jobs/:id" element={<JobDetail />} />
        <Route path="/apply/:id" element={<JobApplicationPage />} />
        <Route element={<PrivateRoute />}>
          <Route element={<Layout />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/accounts" element={<Accounts />} />
            <Route path="/contacts" element={<Contacts />} />
            <Route path="/contacts/create" element={<CreateContact />} />   
            <Route path="/accounts/:id" element={<AccountDetail />} />
            <Route path="/contacts/:id" element={<ContactDetail />} />
            <Route path="/leads" element={<Leads />} />
            <Route path="/leads/create" element={<CreateLead />} />
            <Route path="/leads/:id/edit" element={<EditLead />} />
            <Route path="/leads/:id" element={<LeadDetail />} />
            <Route path="/opportunities" element={<Opportunities />} />
            <Route path="/opportunities/create" element={<CreateOpportunity />} />
            <Route path="/opportunities/:id/edit" element={<EditOpportunity />} />
            <Route path="/opportunities/:id" element={<OpportunityDetail />} />
            <Route path="/users" element={<Users />} />
            <Route element={<PrivateRoute roles={["admin", "hr"]} />}>
              <Route path="/users/create" element={<CreateUser />} />
              <Route path="/users/:id/edit" element={<EditUser />} />
              <Route path="/users/:id/access" element={<UserAccess />} />
            </Route>
            <Route path="/users/:id" element={<UserDetail />} />
            <Route path="/teams" element={<Teams />} />
            <Route element={<PrivateRoute roles={["admin", "hr"]} />}>
              <Route path="/teams/create" element={<CreateTeam />} />
              <Route path="/teams/:id/edit" element={<EditTeam />} />
            </Route>
            <Route path="/teams/:id" element={<TeamDetail />} />
            <Route path="/calls" element={<Calls />} />
            <Route element={<PrivateRoute roles={["admin", "hr"]} />}>
              <Route path="/calls/create" element={<CreateCall />} />
              <Route path="/calls/:id/edit" element={<CreateCall />} />
            </Route>
            <Route path="/calls/:id" element={<CallDetail />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/emails" element={<Emails />} />
            <Route path="/meetings" element={<Meetings />} />
            <Route path="/meetings/create" element={<CreateMeeting />} />
            <Route path="/meetings/:id/edit" element={<CreateMeeting />} />
            <Route path="/meetings/:id" element={<MeetingDetail />} />
            <Route path="/tasks" element={<Tasks />} />
            <Route element={<PrivateRoute roles={["admin", "hr"]} />}>
              <Route path="/tasks/create" element={<CreateTask />} />
              <Route path="/tasks/:id/edit" element={<CreateTask />} />
            </Route>
            <Route path="/tasks/:id" element={<TaskDetail />} />
            <Route path="/knowledge-base" element={<KnowledgeBase />} />
            <Route path="/knowledge-base/new" element={<NewArticle />} />
            <Route path="/knowledge-base/edit/:id" element={<NewArticle />} />
            <Route path="/knowledge-base/:id" element={<InvoiceView />} />
            <Route path="/cases" element={<Cases />} />
            <Route path="/cases/:id" element={<CaseDetail />} />
            <Route path="/campaigns" element={<Campaigns />} />
            <Route path="/sales-targets" element={<SalesTargets />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/project-tasks" element={<ProjectTasks />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/documents" element={<Documents />} />
            <Route path="/sales" element={<Navigate to="/sales/products" replace />} />
            <Route path="/sales/:entityKey" element={<SalesPurchasesModule />} />
            <Route path="/stream" element={<Stream />} />
            <Route path="/global-stream" element={<GlobalStream />} />
            <Route path="/working-time-calendars" element={<WorkingTimeCalendars />} />
            <Route path="/working-time-calendars/create" element={<CreateWorkingTimeCalendar />} />
            <Route path="/working-time-calendars/:id/edit" element={<EditWorkingTimeCalendar />} />
            <Route path="/working-time-calendars/:id" element={<WorkingTimeCalendarDetail />} />
            <Route path="/administration/settings" element={<SettingsPage />} />
            <Route path="/administration/user-interface" element={<UserInterfacePage />} />
            <Route path="/administration" element={<Administration />} />
            <Route path="/hr/employees" element={<EmployeesPage />} />
            <Route path="/hr/leaves" element={<LeavesPage />} />
            <Route path="/hr/attendance" element={<AttendancePage />} />
            <Route path="/hr/holiday" element={<HolidayPage/>} />
            <Route path="/hr/designations" element={<Designations />} />
            <Route element={<PrivateRoute roles={["admin", "hr"]} />}>
              <Route path="/hr/designations/:id" element={<DesignationDetails />} />
            </Route>
            <Route path="/hr/shift-roster" element={<ShiftRoster />} />
            <Route path="/hr/appreciations" element={<AppreciationPage />} />
            <Route element={<PrivateRoute roles={["admin", "hr"]} />}>
              <Route path="/recruitment" element={<RecruitmentPage />} />
              <Route path="/recruitment/candidates/:id" element={<CandidateDetail />} />
              <Route path="/candidates" element={<CandidatesPage />} />
            </Route>
            <Route path="/hr/performance" element={<PerformancePage />} />
            <Route 
              path="/hr/payroll" 
              element={
                <Suspense fallback={<div>Loading...</div>}>
                  <PayrollPage />
                </Suspense>
              } 
            />
            <Route path="/hr/payroll/:id" element={<PayrollDetail />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;