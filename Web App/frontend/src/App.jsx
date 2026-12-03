import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import LoginPage from './pages/LoginPage';
import ChangePasswordPage from './pages/ChangePasswordPage';
import DashboardPage from './pages/DashboardPage';
import NewPaymentPage from './pages/NewPaymentPage';
import PaymentHistoryPage from './pages/PaymentHistoryPage';
import BalancePage from './pages/BalancePage';
import SettingsPage from './pages/SettingsPage';
import AdminDashboardPage from './pages/AdminDashboardPage';
import AdminPaymentsPage from './pages/AdminPaymentsPage';
import AdminStudentsPage from './pages/AdminStudentsPage';
import AdminFeesPage from './pages/AdminFeesPage';
import StudentPaymentHistoryPage from './pages/StudentPaymentHistoryPage';
import NotFoundPage from './pages/NotFoundPage';
import ProtectedRoute from './components/ProtectedRoute';
import AdminLayout from './components/AdminLayout';
import StudentLayout from './components/StudentLayout';

function App() {
  return (
    <>
      <Router>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/change-password" element={<ProtectedRoute allowMustChange><ChangePasswordPage /></ProtectedRoute>} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute role="Student">
              <StudentLayout>
                <DashboardPage />
              </StudentLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/payments/new"
          element={
            <ProtectedRoute role="Student">
              <StudentLayout>
                <NewPaymentPage />
              </StudentLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/payments/history"
          element={
            <ProtectedRoute role="Student">
              <StudentLayout>
                <PaymentHistoryPage />
              </StudentLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/balance"
          element={
            <ProtectedRoute role="Student">
              <StudentLayout>
                <BalancePage />
              </StudentLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute role="Student">
              <StudentLayout>
                <SettingsPage />
              </StudentLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute role="Admin">
              <AdminLayout>
                <AdminDashboardPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/payments"
          element={
            <ProtectedRoute role="Admin">
              <AdminLayout>
                <AdminPaymentsPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/students"
          element={
            <ProtectedRoute role="Admin">
              <AdminLayout>
                <AdminStudentsPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/fees"
          element={
            <ProtectedRoute role="Admin">
              <AdminLayout>
                <AdminFeesPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/students/:studentId/history"
          element={
            <ProtectedRoute role="Admin">
              <AdminLayout>
                <StudentPaymentHistoryPage />
              </AdminLayout>
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Router>
    <ToastContainer
      position="top-right"
      autoClose={3000}
      hideProgressBar={false}
      newestOnTop={false}
      closeOnClick
      rtl={false}
      pauseOnFocusLoss
      draggable
      pauseOnHover
      theme="light"
    />
    </>
  );
}

export default App;
