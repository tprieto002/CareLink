import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MdSpaceDashboard, MdAccessTime, MdNotifications, MdSettings } from "react-icons/md";

function Home() {
  const navigate = useNavigate();
  const [hovered, setHovered] = useState(null); // Para manejar hover

  const buttons = [
    { name: "Dashboard", path: "/dashboard", icon: <MdSpaceDashboard size={50} />, color: "#FF6B6B" },
    { name: "Tiempo Real", path: "/realtime", icon: <MdAccessTime size={50} />, color: "#4e94ff" },
    { name: "Notificaciones", path: "/notifications", icon: <MdNotifications size={50} />, color: "#FFD93D" },
    { name: "Ajustes", path: "/settings", icon: <MdSettings size={50} />, color: "#c14adc" },
  ];

  const containerStyle = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    minHeight: "100vh",
    padding: "2rem",
    background: "linear-gradient(135deg, #19d29b, #3acaa5)", // verde principal degradado
  };

  const cardStyle = (color, isHovered) => ({
    backgroundColor: "white",
    borderRadius: "20px",
    width: "100%",
    maxWidth: "350px",
    padding: "2rem",
    marginBottom: "1.5rem",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "1rem",
    cursor: "pointer",
    fontWeight: "bold",
    fontSize: "1.2rem",
    color: color,
    boxShadow: isHovered ? "0 12px 30px rgba(0,0,0,0.35)" : "0 8px 20px rgba(0,0,0,0.25)",
    transform: isHovered ? "scale(1.05)" : "scale(1)",
    transition: "all 0.3s ease",
  });

  return (
    <div style={containerStyle}>
      {buttons.map((btn, index) => (
        <div
          key={btn.name}
          style={cardStyle(btn.color, hovered === index)}
          onClick={() => navigate(btn.path)}
          onMouseEnter={() => setHovered(index)}
          onMouseLeave={() => setHovered(null)}
        >
          <div style={{ color: btn.color }}>{btn.icon}</div>
          <div>{btn.name}</div>
        </div>
      ))}
    </div>
  );
}

export default Home;
