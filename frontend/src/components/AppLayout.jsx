import {
  House,
  FileText,
  Microphone,
  SignOut,
  UserCircle,
} from "@phosphor-icons/react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import Brand from "./Brand.jsx";
import { useAuth } from "../context/useAuth.js";

export default function AppLayout({ role }) {
  const { profile, firebaseUser, logout } = useAuth();
  const navigate = useNavigate();
  const isDoctor = role === "doctor";
  const basePath = isDoctor ? "/doctor" : "/patient";
  const displayName = profile?.name || firebaseUser?.email || "Your account";

  async function handleLogout() {
    await logout();
    navigate("/", { replace: true });
  }

  return (
    <div className={`app-shell ${isDoctor ? "app-shell-doctor" : ""}`}>
      <header className="app-header">
        <div className="app-header-inner">
          <Brand />
          <nav className="app-nav" aria-label="Main navigation">
            <NavLink
              className={({ isActive }) => `nav-link${isActive ? " nav-link-active" : ""}`}
              end
              to={basePath}
            >
              <House size={18} />
              Dashboard
            </NavLink>
            {!isDoctor && (
              <>
                <NavLink
                  className={({ isActive }) => `nav-link${isActive ? " nav-link-active" : ""}`}
                  end
                  to="/patient/materials"
                >
                  <FileText size={18} />
                  Materials
                </NavLink>
                <NavLink
                  className={({ isActive }) => `nav-link${isActive ? " nav-link-active" : ""}`}
                  to="/patient/materials/new"
                >
                  <Microphone size={18} />
                  New recording
                </NavLink>
              </>
            )}
            {isDoctor && (
              <NavLink
                className={({ isActive }) => `nav-link${isActive ? " nav-link-active" : ""}`}
                to="/doctor/materials"
              >
                <FileText size={18} />
                Assigned materials
              </NavLink>
            )}
            <NavLink
              className={({ isActive }) => `nav-link${isActive ? " nav-link-active" : ""}`}
              to={`${basePath}/profile`}
            >
              <UserCircle size={18} />
              Profile
            </NavLink>
          </nav>
          <div className="account-actions">
            <span className="account-name">{displayName}</span>
            <button className="icon-button" onClick={handleLogout} type="button" aria-label="Sign out">
              <SignOut size={20} />
            </button>
          </div>
        </div>
      </header>
      <main className="app-main">
        <Outlet />
      </main>
      <footer className="app-footer">
        <span>BhasaCare</span>
        <span>Care that speaks your language.</span>
      </footer>
    </div>
  );
}
