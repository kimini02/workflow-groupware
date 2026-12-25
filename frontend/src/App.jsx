import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './store/authStore';
import { MENU } from './lib/permissions';
import { lazyPage } from './lib/lazyPage';

// 레이아웃 및 공통 컴포넌트
import AppLayout from './components/layout/AppLayout';
import { LegacyRedirect, RequireAdmin, RequireAuth, RequirePermission } from './components/layout/guards';
import { Toaster, ConfirmDialog } from './components/ui';

// 로그인 전 (첫 화면이라 바로 불러옴)
import LoginPage from './pages/LoginPage';
import FindIdPage from './pages/FindIdPage';
import FindPwPage from './pages/FindPwPage';
import PasswordSetupPage from './pages/PasswordSetupPage';
import ChangePasswordPage from './pages/ChangePasswordPage';

// 로그인 후 화면은 처음 열 때 따로 받습니다(AppLayout의 Suspense가 기다리는 동안 로딩 표시).
// 기존 기능
const CalendarPage = lazyPage(() => import('./pages/CalendarPage'));

// 조직·권한 (M1)
const DepartmentsPage = lazyPage(() => import('./pages/org/DepartmentsPage'));
const EmployeesPage = lazyPage(() => import('./pages/org/EmployeesPage'));
const RolesPage = lazyPage(() => import('./pages/org/RolesPage'));
const HolidaysPage = lazyPage(() => import('./pages/org/HolidaysPage'));
const PositionsPage = lazyPage(() => import('./pages/org/PositionsPage'));
const CompanyInfoPage = lazyPage(() => import('./pages/admin/CompanyInfoPage'));
const MonthClosePage = lazyPage(() => import('./pages/admin/MonthClosePage'));
const AiUsagePage = lazyPage(() => import('./pages/admin/AiUsagePage'));

// 전자결재 · 연차 (M2)
const ApprovalInboxPage = lazyPage(() => import('./pages/approval/ApprovalInboxPage'));
const ApprovalDocumentPage = lazyPage(() => import('./pages/approval/ApprovalDocumentPage'));
const ApprovalDraftPage = lazyPage(() => import('./pages/approval/ApprovalDraftPage'));
const ApprovalFormsPage = lazyPage(() => import('./pages/approval/ApprovalFormsPage'));
const MyLeavePage = lazyPage(() => import('./pages/leave/MyLeavePage'));

// 근태·연차 관리 (M3)
const MyAttendancePage = lazyPage(() => import('./pages/attendance/MyAttendancePage'));
const AttendanceMonthlyPage = lazyPage(() => import('./pages/attendance/AttendanceMonthlyPage'));
const LeaveAdminPage = lazyPage(() => import('./pages/leave/LeaveAdminPage'));

const ComingSoonPage = lazyPage(() => import('./pages/ComingSoonPage'));
const AttendanceHoursPage = lazyPage(() => import('./pages/attendance/AttendanceHoursPage'));
const TeamLeavePage = lazyPage(() => import('./pages/attendance/TeamLeavePage'));
const AttendanceRequestsPage = lazyPage(() => import('./pages/attendance/AttendanceRequestsPage'));
const WorkHoursPage = lazyPage(() => import('./pages/admin/WorkHoursPage'));
const CompanySettingsPage = lazyPage(() => import('./pages/admin/CompanySettingsPage'));

// AI 비서 (v2)
const AssistantPage = lazyPage(() => import('./pages/AssistantPage'));

// 홈 · 프로젝트 보드 (M4)
const HomePage = lazyPage(() => import('./pages/HomePage'));
const ProjectsPage = lazyPage(() => import('./pages/project/ProjectsPage'));
const ProjectBoardPage = lazyPage(() => import('./pages/project/ProjectBoardPage'));

// V2-UI-02 디자인 화면 (시안을 옮긴 화면, 데이터는 목업 API)
const NoticeListPage = lazyPage(() => import('./pages/notice/NoticeListPage'));
const NoticeViewPage = lazyPage(() => import('./pages/notice/NoticeViewPage'));
const NoticeWritePage = lazyPage(() => import('./pages/notice/NoticeWritePage'));
const EdocSentPage = lazyPage(() => import('./pages/edoc/EdocSentPage'));
const EdocSignPage = lazyPage(() => import('./pages/edoc/EdocSignPage'));
const EdocInboxPage = lazyPage(() => import('./pages/edoc/EdocInboxPage'));
const EdocTemplatesPage = lazyPage(() => import('./pages/edoc/EdocTemplatesPage'));
const EdocSendPage = lazyPage(() => import('./pages/edoc/EdocSendPage'));
const EdocPreviewPage = lazyPage(() => import('./pages/edoc/EdocPreviewPage'));
const EdocArchivePage = lazyPage(() => import('./pages/edoc/EdocArchivePage'));
const OrgChartPage = lazyPage(() => import('./pages/org/OrgChartPage'));
const OrgListPage = lazyPage(() => import('./pages/org/OrgListPage'));
const ChatPage = lazyPage(() => import('./pages/chat/ChatPage'));
const ProjectListViewPage = lazyPage(() => import('./pages/project/ProjectListPage'));
const ProjectRoadmapPage = lazyPage(() => import('./pages/project/ProjectRoadmapPage'));
const ProjectMeetingsPage = lazyPage(() => import('./pages/project/ProjectMeetingsPage'));
const ProjectFilesPage = lazyPage(() => import('./pages/project/ProjectFilesPage'));
const MeetingDraftPage = lazyPage(() => import('./pages/project/MeetingDraftPage'));
const WeeklyReportPage = lazyPage(() => import('./pages/project/WeeklyReportPage'));
const ApprovalFormEditPage = lazyPage(() => import('./pages/approval/ApprovalFormBuilderPage'));

function App() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <BrowserRouter>
      <Routes>
        {/* 로그인 후: 경로는 역할과 상관없이 하나, 화면마다 권한 확인 */}
        <Route
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route path="/home" element={<HomePage />} />
          <Route path="/dashboard" element={<Navigate to="/home" replace />} />
          <Route path="/assistant" element={<AssistantPage />} />
          {/* 메뉴만 있고 화면은 아직 없는 곳 */}
          {['/soon'].map((path) => (
            <Route key={path} path={path} element={<ComingSoonPage />} />
          ))}

          <Route
            path="/approvals"
            element={
              <RequirePermission menu={MENU.APPROVAL_INBOX}>
                <ApprovalInboxPage />
              </RequirePermission>
            }
          />
          <Route
            path="/approvals/new"
            element={
              <RequirePermission menu={MENU.APPROVAL_DRAFT} action="C">
                <ApprovalDraftPage />
              </RequirePermission>
            }
          />
          <Route path="/approvals/:id" element={<ApprovalDocumentPage />} />
          <Route
            path="/approval-forms"
            element={
              <RequirePermission menu={MENU.APPROVAL_FORM}>
                <ApprovalFormsPage />
              </RequirePermission>
            }
          />
          {/* V2-UI-02: 공지·게시판 · 전자문서 · 조직도 · 채팅 */}
          <Route path="/notices" element={<NoticeListPage />} />
          <Route path="/notices/new" element={<NoticeWritePage />} />
          <Route path="/notices/mine" element={<NoticeListPage board="mine" />} />
          <Route path="/notices/:id" element={<NoticeViewPage />} />
          <Route path="/boards/free" element={<NoticeListPage board="free" />} />
          <Route path="/boards/team" element={<NoticeListPage board="team" />} />
          <Route path="/edocs" element={<EdocSentPage />} />
          <Route path="/edocs/inbox" element={<EdocInboxPage />} />
          <Route path="/edocs/:id/sign" element={<EdocSignPage />} />
          <Route path="/edocs/send" element={<EdocSendPage />} />
          <Route path="/edocs/send/preview" element={<EdocPreviewPage />} />
          <Route path="/edocs/archive" element={<EdocArchivePage />} />
          <Route path="/edocs/templates" element={<EdocTemplatesPage />} />
          <Route path="/org-chart" element={<OrgChartPage />} />
          <Route path="/org-chart/list" element={<OrgListPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route
            path="/projects/:id/list"
            element={
              <RequirePermission menu={MENU.PROJECT}>
                <ProjectListViewPage />
              </RequirePermission>
            }
          />
          <Route
            path="/projects/:id/roadmap"
            element={
              <RequirePermission menu={MENU.PROJECT}>
                <ProjectRoadmapPage />
              </RequirePermission>
            }
          />
          <Route
            path="/projects/:id/meetings"
            element={
              <RequirePermission menu={MENU.PROJECT}>
                <ProjectMeetingsPage />
              </RequirePermission>
            }
          />
          <Route
            path="/projects/:id/meetings/upload"
            element={
              <RequirePermission menu={MENU.PROJECT}>
                <ProjectMeetingsPage upload />
              </RequirePermission>
            }
          />
          <Route
            path="/projects/:id/meetings/:mid/draft"
            element={
              <RequirePermission menu={MENU.PROJECT}>
                <MeetingDraftPage />
              </RequirePermission>
            }
          />
          <Route
            path="/projects/:id/files"
            element={
              <RequirePermission menu={MENU.PROJECT}>
                <ProjectFilesPage />
              </RequirePermission>
            }
          />
          <Route
            path="/projects/:id/reports/new"
            element={
              <RequirePermission menu={MENU.PROJECT}>
                <WeeklyReportPage />
              </RequirePermission>
            }
          />
          <Route
            path="/approval-forms/new"
            element={
              <RequirePermission menu={MENU.APPROVAL_FORM}>
                <ApprovalFormEditPage />
              </RequirePermission>
            }
          />
          <Route
            path="/approval-forms/:code"
            element={
              <RequirePermission menu={MENU.APPROVAL_FORM}>
                <ApprovalFormEditPage />
              </RequirePermission>
            }
          />
          <Route
            path="/work-rules/hours"
            element={
              <RequireAdmin>
                <WorkHoursPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/company/settings"
            element={
              <RequireAdmin>
                <CompanySettingsPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/company/info"
            element={
              <RequireAdmin>
                <CompanyInfoPage />
              </RequireAdmin>
            }
          />
          <Route
            path="/attendance/close"
            element={
              <RequireAdmin>
                <MonthClosePage />
              </RequireAdmin>
            }
          />
          <Route
            path="/ai-usage"
            element={
              <RequireAdmin>
                <AiUsagePage />
              </RequireAdmin>
            }
          />
          <Route path="/attendance/hours" element={<AttendanceHoursPage />} />
          <Route path="/attendance/team-leave" element={<TeamLeavePage />} />
          <Route path="/attendance/requests" element={<AttendanceRequestsPage />} />
          <Route path="/leaves" element={<MyLeavePage />} />
          <Route
            path="/attendance"
            element={
              <RequirePermission menu={MENU.MY_ATTENDANCE}>
                <MyAttendancePage />
              </RequirePermission>
            }
          />
          <Route
            path="/attendance/monthly"
            element={
              <RequirePermission menu={MENU.ATTENDANCE_MONTHLY}>
                <AttendanceMonthlyPage />
              </RequirePermission>
            }
          />
          <Route
            path="/leave/admin"
            element={
              <RequirePermission menu={MENU.LEAVE_ADMIN}>
                <LeaveAdminPage />
              </RequirePermission>
            }
          />
          <Route path="/leaves/new" element={<Navigate to="/approvals/new?form=LEAVE" replace />} />
          <Route path="/calendar" element={<CalendarPage />} />

          <Route
            path="/projects"
            element={
              <RequirePermission menu={MENU.PROJECT}>
                <ProjectsPage />
              </RequirePermission>
            }
          />
          <Route
            path="/projects/:id/board"
            element={
              <RequirePermission menu={MENU.PROJECT}>
                <ProjectBoardPage />
              </RequirePermission>
            }
          />
          {/* 예전 프로젝트·업무 화면 경로 → 새 화면 */}
          {['/projects/new', '/tasks/assign', '/my-tasks', '/project-auth'].map((path) => (
            <Route key={path} path={path} element={<Navigate to="/projects" replace />} />
          ))}

          <Route
            path="/holidays"
            element={
              <RequirePermission menu={MENU.HOLIDAY}>
                <HolidaysPage />
              </RequirePermission>
            }
          />
          <Route
            path="/org/departments"
            element={
              <RequirePermission menu={MENU.DEPARTMENT}>
                <DepartmentsPage />
              </RequirePermission>
            }
          />
          <Route
            path="/org/positions"
            element={
              <RequirePermission menu={MENU.DEPARTMENT}>
                <PositionsPage />
              </RequirePermission>
            }
          />
          <Route
            path="/org/employees"
            element={
              <RequirePermission menu={MENU.EMPLOYEE}>
                <EmployeesPage />
              </RequirePermission>
            }
          />
          <Route
            path="/org/roles"
            element={
              <RequirePermission menu={MENU.ROLE}>
                <RolesPage />
              </RequirePermission>
            }
          />
        </Route>

        {/* 로그인 전 · 비밀번호 */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/find-id" element={<FindIdPage />} />
        <Route path="/find-pw" element={<FindPwPage />} />
        <Route path="/password/setup" element={<PasswordSetupPage />} />
        <Route path="/me/password" element={<ChangePasswordPage />} />
        {/* 회원가입은 없습니다. 사원은 관리자가 등록합니다. */}
        <Route path="/signup" element={<Navigate to="/login" replace />} />

        {/* 예전 역할별 경로 호환 */}
        <Route path="/admin/*" element={<LegacyRedirect area="admin" />} />
        <Route path="/manager/*" element={<LegacyRedirect area="manager" />} />
        <Route path="/user/*" element={<LegacyRedirect area="user" />} />
        <Route path="/project-page" element={<Navigate to="/projects" replace />} />

        <Route path="/" element={<Navigate to={isAuthenticated ? '/home' : '/login'} replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <Toaster />
      <ConfirmDialog />
    </BrowserRouter>
  );
}

export default App;
