import { Route, Routes } from 'react-router-dom';
import DashboardLayout from './admin/DashboardLayout';
import DashboardOverview from './admin/DashboardOverview';
import DashboardSettings from './admin/DashboardSettings';
import AppointmentsPage from './admin/AppointmentsPage';
import CalendarPage from './admin/CalendarPage';
import FollowUpsPage from './admin/FollowUpsPage';
import HolidaysPage from './admin/HolidaysPage';
import LoginPage from './admin/LoginPage';
import PatientsPage from './admin/PatientsPage';
import SlotsPage from './admin/SlotsPage';
import FloatingActions from './components/FloatingActions';
import Footer from './components/Footer';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import ScrollToTop from './components/ScrollToTop';
import AboutPage from './pages/AboutPage';
import AppointmentPage from './pages/AppointmentPage';
import ContactPage from './pages/ContactPage';
import FAQPage from './pages/FAQPage';
import HomePage from './pages/HomePage';
import NotFoundPage from './pages/NotFoundPage';
import PrivacyPage from './pages/PrivacyPage';
import ServicesPage from './pages/ServicesPage';

const PublicLayout = ({ children }) => (
  <div className="min-h-screen bg-brand-background">
    <Navbar />
    {children}
    <Footer />
    <FloatingActions />
  </div>
);

const App = () => (
  <>
    <ScrollToTop />
    <Routes>
      <Route path="/admin/login" element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/admin" element={<DashboardLayout />}>
          <Route index element={<DashboardOverview />} />
          <Route path="appointments" element={<AppointmentsPage mode="all" />} />
          <Route path="today" element={<AppointmentsPage mode="today" />} />
          <Route path="calendar" element={<CalendarPage />} />
          <Route path="pending" element={<AppointmentsPage mode="pending" />} />
          <Route path="completed" element={<AppointmentsPage mode="status" fixedStatus="COMPLETED" />} />
          <Route path="rejected" element={<AppointmentsPage mode="status" fixedStatus="REJECTED" />} />
          <Route path="patients" element={<PatientsPage />} />
          <Route path="follow-ups" element={<FollowUpsPage />} />
          <Route path="slots" element={<SlotsPage />} />
          <Route path="holidays" element={<HolidaysPage />} />
          <Route path="settings" element={<DashboardSettings />} />
        </Route>
      </Route>

      <Route path="/" element={<PublicLayout><HomePage /></PublicLayout>} />
      <Route path="/services" element={<PublicLayout><ServicesPage /></PublicLayout>} />
      <Route path="/about" element={<PublicLayout><AboutPage /></PublicLayout>} />
      <Route path="/appointment" element={<PublicLayout><AppointmentPage /></PublicLayout>} />
      <Route path="/contact" element={<PublicLayout><ContactPage /></PublicLayout>} />
      <Route path="/faq" element={<PublicLayout><FAQPage /></PublicLayout>} />
      <Route path="/privacy-policy" element={<PublicLayout><PrivacyPage /></PublicLayout>} />
      <Route path="*" element={<PublicLayout><NotFoundPage /></PublicLayout>} />
    </Routes>
  </>
);

export default App;
