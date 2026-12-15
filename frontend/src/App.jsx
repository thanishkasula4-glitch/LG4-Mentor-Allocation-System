import { useCallback, useEffect, useState } from "react";
import {
  apiRequest,
  clearToken,
  getStoredToken,
  parseTokenPayload,
  saveToken,
} from "./api";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import StudentsPage from "./pages/StudentsPage";
import MentorsPage from "./pages/MentorsPage";
import AllocationPage from "./pages/AllocationPage";

const PROTECTED_ROUTES = ["dashboard", "students", "mentors", "allocate"];

function readRouteFromHash() {
  const cleaned = window.location.hash.replace(/^#\/?/, "").trim().toLowerCase();
  if (["login", "register", ...PROTECTED_ROUTES].includes(cleaned)) {
    return cleaned;
  }
  return "login";
}

function setHashRoute(route) {
  const target = `#/${route}`;
  if (window.location.hash !== target) {
    window.location.hash = target;
  }
}

export default function App() {
  const initialToken = getStoredToken();
  const initialUser = parseTokenPayload(initialToken);
  if (initialToken && !initialUser) {
    clearToken();
  }

  const [token, setToken] = useState(initialUser ? initialToken : "");
  const [user, setUser] = useState(initialUser);
  const [route, setRoute] = useState(() => {
    const hashRoute = readRouteFromHash();
    if (!initialUser) {
      return hashRoute === "register" ? "register" : "login";
    }
    return PROTECTED_ROUTES.includes(hashRoute) ? hashRoute : "dashboard";
  });
  const [authNotice, setAuthNotice] = useState(
    initialToken && !initialUser ? "Your session expired. Please sign in again." : ""
  );

  const [students, setStudents] = useState([]);
  const [mentors, setMentors] = useState([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [banner, setBanner] = useState(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navigate = useCallback(
    (nextRoute) => {
      setSidebarOpen(false);
      if (!token && PROTECTED_ROUTES.includes(nextRoute)) {
        setRoute("login");
        setHashRoute("login");
        return;
      }
      if (token && (nextRoute === "login" || nextRoute === "register")) {
        setRoute("dashboard");
        setHashRoute("dashboard");
        return;
      }
      setRoute(nextRoute);
      setHashRoute(nextRoute);
    },
    [token]
  );

  const handleUnauthorized = useCallback((message) => {
    clearToken();
    setToken("");
    setUser(null);
    setStudents([]);
    setMentors([]);
    setBanner(null);
    setAuthNotice(message || "Session expired or invalid. Please log in again.");
    setRoute("login");
    setHashRoute("login");
  }, []);

  const notify = useCallback((type, text) => {
    setBanner({ type, text });
  }, []);

  const fetchPortalData = useCallback(async () => {
    if (!token) return;
    setDataLoading(true);
    try {
      const [studentsData, mentorsData] = await Promise.all([
        apiRequest("/students", { token, onUnauthorized: handleUnauthorized }),
        apiRequest("/mentors", { token, onUnauthorized: handleUnauthorized }),
      ]);
      setStudents(Array.isArray(studentsData) ? studentsData : []);
      setMentors(Array.isArray(mentorsData) ? mentorsData : []);
    } catch (err) {
      if (err.status !== 401) {
        notify("error", err.message);
      }
    } finally {
      setDataLoading(false);
    }
  }, [token, handleUnauthorized, notify]);

  useEffect(() => {
    setHashRoute(route);
  }, [route]);

  useEffect(() => {
    function onHashChange() {
      const target = readRouteFromHash();
      if (!token && PROTECTED_ROUTES.includes(target)) {
        setRoute("login");
        setHashRoute("login");
        return;
      }
      if (token && (target === "login" || target === "register")) {
        setRoute("dashboard");
        setHashRoute("dashboard");
        return;
      }
      setRoute(target);
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [token]);

  useEffect(() => {
    if (token) {
      fetchPortalData();
    }
  }, [token, fetchPortalData]);

  function handleLoginSuccess(newToken) {
    const payload = parseTokenPayload(newToken);
    if (!payload) {
      setAuthNotice("Received an invalid or expired token.");
      return;
    }
    saveToken(newToken);
    setToken(newToken);
    setUser(payload);
    setAuthNotice("");
    setBanner(null);
    setRoute("dashboard");
    setHashRoute("dashboard");
  }

  function handleLogout() {
    clearToken();
    setToken("");
    setUser(null);
    setStudents([]);
    setMentors([]);
    setBanner(null);
    setAuthNotice("You have logged out.");
    setSidebarOpen(false);
    setRoute("login");
    setHashRoute("login");
  }

  if (!token || !user) {
    if (route === "register") {
      return <RegisterPage onGoLogin={() => navigate("login")} />;
    }
    return (
      <LoginPage
        onLoginSuccess={handleLoginSuccess}
        onGoRegister={() => {
          setAuthNotice("");
          navigate("register");
        }}
        notice={authNotice}
      />
    );
  }

  const navItems = [
    { id: "dashboard", label: "Dashboard" },
    { id: "students", label: "Student Management" },
    { id: "mentors", label: "Mentor Management" },
    ...(user.role === "coordinator" ? [{ id: "allocate", label: "Mentor Allocation" }] : []),
  ];

  return (
    <div className="portal-shell">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <span className="brand-badge">LG4</span>
          <div>
            <h1>Mentor Portal</h1>
            <span className="role-tag">
              {user.role === "coordinator" ? "Coordinator" : "Regular User"}
            </span>
          </div>
        </div>

        <nav className="sidebar-nav" aria-label="Primary Navigation">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-link ${route === item.id ? "nav-link-active" : ""}`}
              onClick={() => navigate(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="btn btn-logout btn-full" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </aside>

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      <div className="main-column">
        <header className="topbar">
          <button
            type="button"
            className="menu-toggle"
            aria-label="Toggle navigation"
            onClick={() => setSidebarOpen((open) => !open)}
          >
            ☰
          </button>
          <span className="topbar-title">LG4 – Brief 10 Mentor Allocation System</span>
          <span className="topbar-role">
            Role: <strong>{user.role}</strong>
          </span>
        </header>

        <main className="main-content">
          {banner && (
            <div className={`alert alert-${banner.type} banner-row`} role="status">
              <span>{banner.text}</span>
              <button
                type="button"
                className="banner-close"
                aria-label="Dismiss notification"
                onClick={() => setBanner(null)}
              >
                ×
              </button>
            </div>
          )}

          {dataLoading && students.length === 0 && mentors.length === 0 && (
            <div className="loading-box">Loading portal data from server...</div>
          )}

          {route === "dashboard" && (
            <DashboardPage
              students={students}
              mentors={mentors}
              loading={dataLoading}
              onRefresh={fetchPortalData}
            />
          )}

          {route === "students" && (
            <StudentsPage
              students={students}
              mentors={mentors}
              token={token}
              userRole={user.role}
              onUnauthorized={handleUnauthorized}
              onDataChanged={fetchPortalData}
              onNotify={notify}
            />
          )}

          {route === "mentors" && (
            <MentorsPage
              mentors={mentors}
              students={students}
              token={token}
              userRole={user.role}
              onUnauthorized={handleUnauthorized}
              onDataChanged={fetchPortalData}
              onNotify={notify}
            />
          )}

          {route === "allocate" && (
            <AllocationPage
              students={students}
              mentors={mentors}
              token={token}
              userRole={user.role}
              onUnauthorized={handleUnauthorized}
              onDataChanged={fetchPortalData}
              onNotify={notify}
            />
          )}
        </main>
      </div>
    </div>
  );
}
