import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { Layout } from './components/layout/Layout';
import { ScrollToTop } from './components/layout/ScrollToTop';
import { AuthProvider } from './context/AuthContext';
import { AboutPage } from './pages/AboutPage';
import { AcademyPage } from './pages/AcademyPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { BlogDetailPage } from './pages/BlogDetailPage';
import { BlogPage } from './pages/BlogPage';
import { ContactPage } from './pages/ContactPage';
import { CourseDetailPage } from './pages/CourseDetailPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { PortfolioPage } from './pages/PortfolioPage';
import { PrivacyPage } from './pages/PrivacyPage';
import { ProcessPage } from './pages/ProcessPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { QuotePage } from './pages/QuotePage';
import { RegisterPage } from './pages/RegisterPage';
import { ServiceDetailPage } from './pages/ServiceDetailPage';
import { ServicesPage } from './pages/ServicesPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { TechnologiesPage } from './pages/TechnologiesPage';
import { TermsPage } from './pages/TermsPage';
import { VerifyEmailPage } from './pages/VerifyEmailPage';

function App() {
  return (
    <Router>
      <ScrollToTop />
      <AuthProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/services/:slug" element={<ServiceDetailPage />} />
            <Route path="/technologies" element={<TechnologiesPage />} />
            <Route path="/portfolio" element={<PortfolioPage />} />
            <Route path="/portfolio/:slug" element={<ProjectDetailPage />} />
            <Route path="/process" element={<ProcessPage />} />
            <Route path="/blog" element={<BlogPage />} />
            <Route path="/blog/:slug" element={<BlogDetailPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/get-a-quote" element={<QuotePage />} />
            <Route path="/academy" element={<AcademyPage />} />
            <Route path="/academy/courses/:slug" element={<CourseDetailPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/verify-email" element={<VerifyEmailPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
            <Route path="/terms" element={<TermsPage />} />
            <Route path="/admin/login" element={<LoginPage roleHint="admin" />} />

            <Route element={<ProtectedRoute role="student" />}>
              <Route path="/student" element={<StudentDashboardPage />} />
              <Route path="/student/enrollments" element={<StudentDashboardPage />} />
              <Route path="/student/notes" element={<StudentDashboardPage />} />
              <Route path="/student/submissions" element={<StudentDashboardPage />} />
            </Route>

            <Route element={<ProtectedRoute role="admin" />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/requests" element={<AdminDashboardPage />} />
              <Route path="/admin/courses" element={<AdminDashboardPage />} />
              <Route path="/admin/students" element={<AdminDashboardPage />} />
              <Route path="/admin/enrollments" element={<AdminDashboardPage />} />
              <Route path="/admin/payments" element={<AdminDashboardPage />} />
              <Route path="/admin/notes" element={<AdminDashboardPage />} />
              <Route path="/admin/submissions" element={<AdminDashboardPage />} />
              <Route path="/admin/settings" element={<AdminDashboardPage />} />
              <Route path="/admin/admins" element={<AdminDashboardPage />} />
            </Route>

            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Layout>
      </AuthProvider>
    </Router>
  );
}

export default App;
