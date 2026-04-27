import { Outlet, useLocation, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { FaTachometerAlt, FaChartLine, FaBell, FaCog, FaHome } from "react-icons/fa";

function Layout() {
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showSidebar, setShowSidebar] = useState(false);

  useEffect(() => {
    const sidebarPaths = ["/dashboard", "/realtime", "/notifications", "/settings"];
    setShowSidebar(sidebarPaths.some(p => location.pathname.startsWith(p)));
    if (!sidebarPaths.some(p => location.pathname.startsWith(p))) setSidebarOpen(false);
  }, [location.pathname]);

  const sidebarItems = [
    { name: "Home", path: "/home", icon: <FaHome /> },
    { name: "Dashboard", path: "/dashboard", icon: <FaTachometerAlt /> },
    { name: "Tiempo Real", path: "/realtime", icon: <FaChartLine /> },
    { name: "Notificaciones", path: "/notifications", icon: <FaBell /> },
    { name: "Ajustes", path: "/settings", icon: <FaCog /> },
  ];

  // Filtrar la opción actual (no mostrar la página donde estás)
  const filteredSidebarItems = sidebarItems.filter(item => item.path !== location.pathname);

  return (
    <div style={{ display: "flex" }}>
      {/* Sidebar */}
      {showSidebar && sidebarOpen && (
        <div style={{
          width: "220px",
          backgroundColor: "#19d29b",
          color: "white",
          height: "100vh",
          position: "fixed",
          top: 0,
          left: 0,
          padding: "1rem",
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
          zIndex: 1000
        }}>
          <button onClick={() => setSidebarOpen(false)} style={{ marginBottom: "1rem", background: "none", border: "none", color: "white", cursor: "pointer" }}>❌ Cerrar</button>
          {filteredSidebarItems.map(item => (
            <Link key={item.path} to={item.path} style={{ color: "white", textDecoration: "none", display: "flex", alignItems: "center", gap: "0.5rem" }}>
              {item.icon} {item.name}
            </Link>
          ))}
        </div>
      )}

      <div style={{ flex: 1, marginLeft: sidebarOpen && showSidebar ? "220px" : 0, transition: "margin-left 0.3s" }}>
        {/* Navbar */}
        <nav style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: "#19d29b",
          color: "white",
          padding: "0 1rem",
          height: "60px",
          boxShadow: "0 2px 5px rgba(0,0,0,0.2)"
        }}>
          {showSidebar ? (
            <button onClick={() => setSidebarOpen(true)} style={{ fontSize: "1.5rem", background: "none", border: "none", color: "white", cursor: "pointer" }}>
              ☰
            </button>
          ) : (
            <div style={{ fontWeight: "bold", fontSize: "1.2rem" }}>CareLink</div>
          )}
          <div>👤 Perfil</div>
        </nav>

        <div style={{ padding: "1rem" }}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}

export default Layout;
