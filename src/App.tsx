import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import { SiteProvider } from './context/SiteContext.tsx';
import { AboutPastorPage } from './pages/AboutPastorPage.tsx';
import { ContactPage } from './pages/ContactPage.tsx';
import { EventsPage } from './pages/EventsPage.tsx';
import { GalleryPage } from './pages/GalleryPage.tsx';
import { HelpPage } from './pages/HelpPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { InvitePastorPage } from './pages/InvitePastorPage.tsx';
import { MessageDetailPage } from './pages/MessageDetailPage.tsx';
import { MessagesPage } from './pages/MessagesPage.tsx';
import { MinistryPage } from './pages/MinistryPage.tsx';
import { NotFoundPage } from './pages/NotFoundPage.tsx';
import { PrayerRequestPage } from './pages/PrayerRequestPage.tsx';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage.tsx';
import { UpdateDetailPage } from './pages/UpdateDetailPage.tsx';
import { UpdatesPage } from './pages/UpdatesPage.tsx';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage.tsx';

export default function App() {
  return (
    <BrowserRouter>
      <SiteProvider>
        <AuthProvider>
          <Routes>
            {/* Private single-admin dashboard — completely separate shell */}
            <Route path="/admin" element={<AdminDashboardPage />} />
            <Route path="/admin/*" element={<AdminDashboardPage />} />

            {/* All 12 independent public routes + detail pages */}
            <Route
              path="/"
              element={
                <Layout>
                  <HomePage />
                </Layout>
              }
            />
            <Route
              path="/about-pastor"
              element={
                <Layout>
                  <AboutPastorPage />
                </Layout>
              }
            />
            <Route
              path="/ministry"
              element={
                <Layout>
                  <MinistryPage />
                </Layout>
              }
            />
            <Route
              path="/messages"
              element={
                <Layout>
                  <MessagesPage />
                </Layout>
              }
            />
            <Route
              path="/messages/:slug"
              element={
                <Layout>
                  <MessageDetailPage />
                </Layout>
              }
            />
            <Route
              path="/gallery"
              element={
                <Layout>
                  <GalleryPage />
                </Layout>
              }
            />
            <Route
              path="/updates"
              element={
                <Layout>
                  <UpdatesPage />
                </Layout>
              }
            />
            <Route
              path="/updates/:slug"
              element={
                <Layout>
                  <UpdateDetailPage />
                </Layout>
              }
            />
            <Route
              path="/events"
              element={
                <Layout>
                  <EventsPage />
                </Layout>
              }
            />
            <Route
              path="/help"
              element={
                <Layout>
                  <HelpPage />
                </Layout>
              }
            />
            <Route
              path="/prayer-request"
              element={
                <Layout>
                  <PrayerRequestPage />
                </Layout>
              }
            />
            <Route
              path="/invite-pastor"
              element={
                <Layout>
                  <InvitePastorPage />
                </Layout>
              }
            />
            <Route
              path="/contact"
              element={
                <Layout>
                  <ContactPage />
                </Layout>
              }
            />
            <Route
              path="/privacy-policy"
              element={
                <Layout>
                  <PrivacyPolicyPage />
                </Layout>
              }
            />
            <Route
              path="*"
              element={
                <Layout>
                  <NotFoundPage />
                </Layout>
              }
            />
          </Routes>
        </AuthProvider>
      </SiteProvider>
    </BrowserRouter>
  );
}
