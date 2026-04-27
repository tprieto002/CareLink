import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { MdVisibility, MdVisibilityOff } from "react-icons/md";

function Login() {
  const navigate = useNavigate();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const containerStyle = {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    minHeight: "100vh",
    background: "linear-gradient(135deg, #19d29b, #3acaa5)",
    padding: "1.5rem",
  };

  const cardStyle = {
    backgroundColor: "white",
    borderRadius: "25px",
    padding: "2.5rem",
    width: "100%",
    maxWidth: "380px",
    boxShadow: "0 15px 35px rgba(0,0,0,0.25)",
    display: "flex",
    flexDirection: "column",
    gap: "1.2rem",
  };

  const inputStyle = {
    padding: "0.9rem",
    borderRadius: "12px",
    border: "1px solid #ddd",
    fontSize: "1rem",
    outline: "none",
    width: "100%",
  };

  const buttonStyle = {
    padding: "1rem",
    borderRadius: "12px",
    border: "none",
    backgroundColor: "#19d29b",
    color: "white",
    fontSize: "1.1rem",
    fontWeight: "bold",
    cursor: "pointer",
    transition: "0.3s",
  };

  const handleLogin = async (e) => {
    e.preventDefault();

    if (username.length < 4) {
      return setError("Introduce un nombre de usuario válido.");
    }

    if (password.length < 6) {
      return setError("La contraseña debe tener al menos 6 caracteres.");
    }

    setError("");

    try {
      const res = await fetch("https://localhost:3000/users/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();

      if (data.success) {
        // Guardamos patientId en localStorage
        localStorage.setItem("patientId", data.userId);

        // Opcional: guardar nombre, rol u otros datos
        localStorage.setItem("username", data.username);
        localStorage.setItem("role", data.role);

        navigate("/dashboard"); // o /home
      } else {
        setError(data.error || "Usuario o contraseña incorrectos");
      }
    } catch (err) {
      console.error(err);
      setError("No se pudo conectar con el servidor");
    }
  };

  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <h2 style={{ textAlign: "center" }}>Iniciar Sesión</h2>

        {error && (
          <div style={{
            backgroundColor: "#ffe0e0",
            color: "#c62828",
            padding: "0.7rem",
            borderRadius: "10px",
            fontSize: "0.9rem",
            textAlign: "center"
          }}>
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>

          <input
            type="text"
            placeholder="Nombre de usuario"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            style={inputStyle}
            required
          />

          <div style={{ position: "relative" }}>
            <input
              type={showPassword ? "text" : "password"}
              placeholder="Contraseña"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={inputStyle}
              required
            />
            <span
              onClick={() => setShowPassword(!showPassword)}
              style={{
                position: "absolute",
                right: "12px",
                top: "50%",
                transform: "translateY(-50%)",
                cursor: "pointer",
                color: "#666"
              }}
            >
              {showPassword ? <MdVisibilityOff size={22} /> : <MdVisibility size={22} />}
            </span>
          </div>

          <button
            type="submit"
            style={buttonStyle}
            onMouseOver={(e) => (e.target.style.backgroundColor = "#15b889")}
            onMouseOut={(e) => (e.target.style.backgroundColor = "#19d29b")}
          >
            Entrar
          </button>
        </form>

        <p
          style={{ textAlign: "center", fontSize: "0.9rem", color: "#19d29b", cursor: "pointer", fontWeight: "bold" }}
          onClick={() => navigate("/register")}
        >
          ¿No tienes cuenta? Regístrate
        </p>
      </div>
    </div>
  );
}

export default Login;