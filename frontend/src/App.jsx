import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "./components/AppLayout.jsx";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import DoctorMaterialDetailsPage from "./pages/DoctorMaterialDetailsPage.jsx";
import DoctorMaterialsPage from "./pages/DoctorMaterialsPage.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import MaterialDetailsPage from "./pages/MaterialDetailsPage.jsx";
import MaterialsPage from "./pages/MaterialsPage.jsx";
import NewMaterialPage from "./pages/NewMaterialPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import { ServiceStatusProvider } from "./context/ServiceStatusContext.jsx";

function RoleLayout({ role }) {
  return (
    <ProtectedRoute role={role}>
      <AppLayout role={role} />
    </ProtectedRoute>
  );
}

function App() {
  return (
    <ServiceStatusProvider>
      <AuthProvider>
        <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register/patient" element={<RegisterPage role="patient" />} />
          <Route path="/register/doctor" element={<RegisterPage role="doctor" />} />
          <Route element={<RoleLayout role="patient" />}>
            <Route path="/patient" element={<DashboardPage role="patient" />} />
            <Route path="/patient/materials" element={<MaterialsPage />} />
            <Route path="/patient/materials/new" element={<NewMaterialPage />} />
            <Route path="/patient/materials/:materialId" element={<MaterialDetailsPage />} />
            <Route path="/patient/profile" element={<ProfilePage />} />
          </Route>
          <Route element={<RoleLayout role="doctor" />}>
            <Route path="/doctor" element={<DashboardPage role="doctor" />} />
            <Route path="/doctor/materials" element={<DoctorMaterialsPage />} />
            <Route path="/doctor/materials/:materialId" element={<DoctorMaterialDetailsPage />} />
            <Route path="/doctor/profile" element={<ProfilePage />} />
          </Route>
          <Route path="/dashboard" element={<Navigate to="/" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ServiceStatusProvider>
  );
}

export default App;
