import { lazy, type ReactNode } from 'react'
import { Route, Routes } from 'react-router-dom'
import { RequireAuth, RequireRole } from './guards'
import { Layout } from './Layout'

const HomePage = lazy(() => import('../features/home/HomePage'))
const OnboardingPage = lazy(() => import('../features/onboarding/OnboardingPage'))
const ChecklistPage = lazy(() => import('../features/checklist/ChecklistPage'))
const InfoIndexPage = lazy(() => import('../features/info/InfoIndexPage'))
const InfoAreaPage = lazy(() => import('../features/info/InfoAreaPage'))
const InfoItemPage = lazy(() => import('../features/info/InfoItemPage'))
const EventsPage = lazy(() => import('../features/events/EventsPage'))
const EventDetailPage = lazy(() => import('../features/events/EventDetailPage'))
const EventLivePage = lazy(() => import('../features/events/EventLivePage'))
const MyEventsPage = lazy(() => import('../features/events/MyEventsPage'))
const FeedbackPage = lazy(() => import('../features/events/FeedbackPage'))
const CertificatePage = lazy(() => import('../features/events/CertificatePage'))
const CommunitiesPage = lazy(() => import('../features/communities/CommunitiesPage'))
const CommunityPage = lazy(() => import('../features/communities/CommunityPage'))
const NotificationsPage = lazy(() => import('../features/notifications/NotificationsPage'))
const SignInPage = lazy(() => import('../features/auth/SignInPage'))
const SignUpPage = lazy(() => import('../features/auth/SignUpPage'))
const InvitePage = lazy(() => import('../features/auth/InvitePage'))
const AccountPage = lazy(() => import('../features/account/AccountPage'))
const OrganiserHomePage = lazy(() => import('../features/organiser/OrganiserHomePage'))
const OrganiserApplyPage = lazy(() => import('../features/organiser/OrganiserApplyPage'))
const OrganiserEventFormPage = lazy(() => import('../features/organiser/OrganiserEventFormPage'))
const OrganiserEventManagePage = lazy(() => import('../features/organiser/OrganiserEventManagePage'))
const AdminHomePage = lazy(() => import('../features/admin/AdminHomePage'))
const AdminEventsPage = lazy(() => import('../features/admin/AdminEventsPage'))
const AdminOrganisersPage = lazy(() => import('../features/admin/AdminOrganisersPage'))
const AdminInfoPage = lazy(() => import('../features/admin/AdminInfoPage'))
const AdminInfoEditPage = lazy(() => import('../features/admin/AdminInfoEditPage'))
const AdminReportsPage = lazy(() => import('../features/admin/AdminReportsPage'))
const SuperUsersPage = lazy(() => import('../features/superadmin/SuperUsersPage'))
const SuperAuditPage = lazy(() => import('../features/superadmin/SuperAuditPage'))
const SuperSettingsPage = lazy(() => import('../features/superadmin/SuperSettingsPage'))
const AccessibilityPage = lazy(() => import('../features/static/AccessibilityPage'))
const PrivacyPage = lazy(() => import('../features/static/PrivacyPage'))
const TermsPage = lazy(() => import('../features/static/TermsPage'))
const SourcesPolicyPage = lazy(() => import('../features/static/SourcesPolicyPage'))
const ContactPage = lazy(() => import('../features/static/ContactPage'))
const NotFoundPage = lazy(() => import('../features/static/NotFoundPage'))

const ADMINS = ['admin', 'super_admin'] as const
// Content admins maintain the information base (D-32): dashboard + information pages only.
const CONTENT_EDITORS = ['content_admin', 'admin', 'super_admin'] as const

/** Every route in BUILD_CONTRACT §3 (+ addendum: /events/:id/live, /my-events/:id/certificate). */
export function AppRoutes() {
  const auth = (el: ReactNode) => <RequireAuth>{el}</RequireAuth>
  const organiser = (el: ReactNode) => <RequireRole roles={['organiser']}>{el}</RequireRole>
  const admin = (el: ReactNode) => <RequireRole roles={[...ADMINS]}>{el}</RequireRole>
  const superAdmin = (el: ReactNode) => <RequireRole roles={['super_admin']}>{el}</RequireRole>
  const contentEditor = (el: ReactNode) => <RequireRole roles={[...CONTENT_EDITORS]}>{el}</RequireRole>

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="start" element={<OnboardingPage />} />
        <Route path="checklist" element={<ChecklistPage />} />
        <Route path="info" element={<InfoIndexPage />} />
        <Route path="info/:areaId" element={<InfoAreaPage />} />
        <Route path="info/:areaId/:slug" element={<InfoItemPage />} />
        <Route path="events" element={<EventsPage />} />
        <Route path="events/:id" element={<EventDetailPage />} />
        <Route path="events/:id/live" element={auth(<EventLivePage />)} />
        <Route path="my-events" element={auth(<MyEventsPage />)} />
        <Route path="my-events/:id/feedback" element={auth(<FeedbackPage />)} />
        <Route path="my-events/:id/certificate" element={auth(<CertificatePage />)} />
        <Route path="groups" element={<CommunitiesPage />} />
        <Route path="groups/:slug" element={<CommunityPage />} />
        <Route path="notifications" element={auth(<NotificationsPage />)} />
        <Route path="sign-in" element={<SignInPage />} />
        <Route path="sign-up" element={<SignUpPage />} />
        <Route path="invite/:token" element={<InvitePage />} />
        <Route path="account" element={auth(<AccountPage />)} />
        {/* Non-organisers see the apply prompt on this page, so it only needs sign-in. */}
        <Route path="organiser" element={auth(<OrganiserHomePage />)} />
        <Route path="organiser/apply" element={auth(<OrganiserApplyPage />)} />
        <Route path="organiser/events/new" element={organiser(<OrganiserEventFormPage />)} />
        <Route path="organiser/events/:id/edit" element={organiser(<OrganiserEventFormPage />)} />
        <Route path="organiser/events/:id" element={organiser(<OrganiserEventManagePage />)} />
        <Route path="admin" element={contentEditor(<AdminHomePage />)} />
        <Route path="admin/events" element={admin(<AdminEventsPage />)} />
        <Route path="admin/organisers" element={admin(<AdminOrganisersPage />)} />
        <Route path="admin/info" element={contentEditor(<AdminInfoPage />)} />
        <Route path="admin/info/:id" element={contentEditor(<AdminInfoEditPage />)} />
        <Route path="admin/reports" element={admin(<AdminReportsPage />)} />
        <Route path="super" element={superAdmin(<SuperUsersPage />)} />
        <Route path="super/audit" element={superAdmin(<SuperAuditPage />)} />
        <Route path="super/settings" element={superAdmin(<SuperSettingsPage />)} />
        <Route path="accessibility" element={<AccessibilityPage />} />
        <Route path="privacy" element={<PrivacyPage />} />
        <Route path="terms" element={<TermsPage />} />
        <Route path="sources-policy" element={<SourcesPolicyPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
