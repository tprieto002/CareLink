import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";

function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [error, setError] = useState("");
  const [availableUsers, setAvailableUsers] = useState([]);
  const [linking, setLinking] = useState(false);
  const [usernameToLink, setUsernameToLink] = useState("");
  const [linkError, setLinkError] = useState("");


  const verifyAndAddUser = async () => {
    if (!usernameToLink) return;

    try {
      const res = await fetch(`https://localhost:3000/users/check?username=${usernameToLink}`);
      const data = await res.json();

      if (data.exists) {
        setForm({
          ...form,
          linkedUsers: [...form.linkedUsers, data.userId]
        });
        setUsernameToLink("");
        setLinkError("");
        // preguntar si quiere vincular otro automáticamente
        // se queda en linking = true
      } else {
        setLinkError("Usuario no encontrado");
      }
    } catch (err) {
      console.error(err);
      setLinkError("Error al verificar el usuario");
    }
  };


  const [form, setForm] = useState({
    username: "",
    password: "",
    confirmPassword: "",
    name: "",
    surname: "",
    phone: "",
    email: "",
    role: "",
    age: "",
    height: "",
    weight: "",
    sex: "",
    activityLevel: "",
    linkedUsers: [], // ids de usuarios a vincular (opcional)
  });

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
    maxWidth: "400px",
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
    width: "100%",
  };

  const nextStep = async () => {
    setError("");

    // PASO 1 VALIDACIÓN
    if (step === 1) {
      if (form.username.length < 4) {
        setError("El nombre de usuario debe tener mínimo 4 caracteres.");
        setForm({ ...form, username: "", password: "", confirmPassword: "" });
        return;
      }
      if (form.password.length < 6) {
        setError("La contraseña debe tener mínimo 6 caracteres.");
        setForm({ ...form, password: "", confirmPassword: "" });
        return;
      }
      if (form.password !== form.confirmPassword) {
        setError("Las contraseñas no coinciden.");
        setForm({ ...form, password: "", confirmPassword: "" });
        return;
      }

      // Verificar en la base de datos si el username ya existe
      try {
        const res = await fetch(`https://localhost:3000/users/check?username=${form.username}`);
        const data = await res.json();

        if (data.exists) {
          setError("Este nombre de usuario ya está en uso, elige otro.");
          setForm({ ...form, username: "", password: "", confirmPassword: "" });
          return;
        }
      } catch (err) {
        console.error(err);
        setError("No se pudo verificar el usuario en el servidor.");
        setForm({ ...form, username: "", password: "", confirmPassword: "" });
        return;
      }
    }


    // PASO 2 VALIDACIÓN
    if (step === 2) {
      if (!form.name || !form.surname || !form.phone || !form.email)
        return setError("Completa todos los campos.");

      // Validar email
      if (!form.email.includes("@")) {
        setError("Correo electrónico inválido.");
        setForm({ ...form, email: "" });
        return;
      }

      // Validar teléfono: debe tener exactamente 9 dígitos
      const phoneRegex = /^\d{9}$/;
      if (!phoneRegex.test(form.phone)) {
        setError("El número de teléfono debe tener exactamente 9 dígitos.");
        setForm({ ...form, phone: "" });
        return;
      }
    }

    // PASO 3 VALIDACIÓN
    if (step === 3) {
      if (!form.role) return setError("Selecciona un tipo de usuario.");

      if (form.role === "observador") {
        setStep(5); // Saltamos directamente al step 5
        return;
      }
    }

    setStep(step + 1);
  };

  const handleSubmit = async () => {
    if (form.role === "monitorizado") {
      const ageNum = Number(form.age);
      const heightNum = Number(form.height);
      const weightNum = Number(form.weight);

      if (!form.age || !form.height || !form.weight || !form.sex || !form.activityLevel)
        return setError("Completa todos los datos de salud.");
      if (ageNum < 0 || ageNum > 120) return setError("Edad inválida.");
      if (heightNum < 50 || heightNum > 250) return setError("Altura inválida.");
      if (weightNum < 2 || weightNum > 300) return setError("Peso inválido.");
    }

    try {
      const response = await fetch("https://localhost:3000/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form)
      });

      const data = await response.json();
      if (data.success) navigate("/login");
      else setError(data.error || "Error desconocido");
    } catch (err) {
      console.error(err);
      setError("No se pudo conectar con el servidor");
    }
  };

  useEffect(() => {
    if (step === 5) {
      const targetRole = form.role === "monitorizado" ? "observador" : "monitorizado";
      fetch(`https://localhost:3000/users?role=${targetRole}`)
        .then(res => res.json())
        .then(data => setAvailableUsers(data))
        .catch(err => console.error(err));

      // si el usuario es observador, saltamos directamente al input de vinculación
      //if (form.role === "observador") {
      //setLinking(true);
      //}
    }
  }, [step, form.role]);




  return (
    <div style={containerStyle}>
      <div style={cardStyle}>
        <h2 style={{ textAlign: "center" }}>Registro</h2>

        {error && (
          <div
            style={{
              backgroundColor: "#ffe0e0",
              color: "#c62828",
              padding: "0.7rem",
              borderRadius: "10px",
              textAlign: "center",
            }}
          >
            {error}
          </div>
        )}

        {/* PASO 1 – CUENTA */}
        {step === 1 && (
          <>
            <input
              placeholder="Nombre de usuario"
              style={inputStyle}
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
            />

            <input
              type="password"
              placeholder="Contraseña"
              style={inputStyle}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
            />

            <input
              type="password"
              placeholder="Confirmar contraseña"
              style={inputStyle}
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
            />
            <button onClick={nextStep}>Siguiente</button>
          </>
        )}

        {/* PASO 2 – DATOS PERSONALES */}
        {step === 2 && (
          <>
            <input
              placeholder="Nombre"
              style={inputStyle}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
            <input
              placeholder="Apellidos"
              style={inputStyle}
              value={form.surname}
              onChange={(e) => setForm({ ...form, surname: e.target.value })}
            />
            <input
              placeholder="Teléfono"
              style={inputStyle}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
            <input
              placeholder="Correo electrónico"
              style={inputStyle}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
            <button onClick={nextStep}>Siguiente</button>
          </>
        )}

        {/* PASO 3 – ROL */}
        {step === 3 && (
          <>
            <select
              style={inputStyle}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
            >
              <option value="">Selecciona tipo de usuario</option>
              <option value="monitorizado">Usuario Monitorizado</option>
              <option value="observador">Observador</option>
            </select>
            <button onClick={nextStep}>Siguiente</button>
          </>
        )}


        {/* PASO 4 – DATOS DE SALUD (MONITORIZADO) */}
        {step === 4 && form.role === "monitorizado" && (
          <>
            <input
              type="number"
              placeholder="Edad"
              style={inputStyle}
              onChange={(e) => setForm({ ...form, age: e.target.value })}
            />
            <input
              type="number"
              placeholder="Altura (cm)"
              style={inputStyle}
              onChange={(e) => setForm({ ...form, height: e.target.value })}
            />
            <input
              type="number"
              placeholder="Peso (kg)"
              style={inputStyle}
              onChange={(e) => setForm({ ...form, weight: e.target.value })}
            />
            <select
              style={inputStyle}
              onChange={(e) => setForm({ ...form, sex: e.target.value })}
            >
              <option value="">Sexo</option>
              <option value="male">Masculino</option>
              <option value="female">Femenino</option>
              <option value="other">Otro</option>
            </select>
            <select
              style={inputStyle}
              onChange={(e) => setForm({ ...form, activityLevel: e.target.value })}
            >
              <option value="">Nivel de actividad</option>
              <option value="low">Bajo (sedentario)</option>
              <option value="medium">Medio (actividad moderada)</option>
              <option value="high">Alto (ejercicio frecuente)</option>
            </select>
            <button onClick={nextStep}>Siguiente</button>
          </>
        )}

        {/* PASO 5 – VINCULACIÓN DE USUARIOS */}
        {step === 5 && (
          <>
            {!linking && (
              <>
                <h3>¿Quieres vincularte a algún usuario?</h3>
                <div style={{ display: "flex", gap: "1rem" }}>
                  <button onClick={() => setLinking(true)}>Sí</button>
                  <button onClick={handleSubmit}>Finalizar registro</button>
                </div>
              </>
            )}

            {linking && (
              <>
                <h4>
                  {form.role === "observador"
                    ? "Vincúlate a usuarios monitorizados:"
                    : "Vincúlate a usuarios observadores:"}
                </h4>
                <input
                  type="text"
                  placeholder="Nombre de usuario"
                  style={inputStyle}
                  value={usernameToLink}
                  onChange={(e) => setUsernameToLink(e.target.value)}
                />
                <div style={{ display: "flex", gap: "1rem", marginTop: "0.5rem" }}>
                  <button onClick={verifyAndAddUser}>Vincular</button>
                  <button onClick={handleSubmit}>Finalizar registro</button>
                </div>

                {linkError && (
                  <div style={{ color: "red", marginTop: "0.5rem" }}>{linkError}</div>
                )}

                {form.linkedUsers.length > 0 && (
                  <div style={{ marginTop: "1rem" }}>
                    <strong>Usuarios vinculados:</strong>
                    <ul>
                      {form.linkedUsers.map(id => {
                        const user = availableUsers.find(u => u.id === Number(id));
                        return (
                          <li key={id}>{user ? `${user.name} ${user.surname}` : id}</li>
                        );
                      })}
                    </ul>
                  </div>
                )}
              </>
            )}
          </>
        )}



        <p
          style={{ textAlign: "center", cursor: "pointer", color: "#19d29b" }}
          onClick={() => navigate("/login")}
        >
          ¿Ya tienes cuenta? Inicia sesión
        </p>
      </div>
    </div>
  );
}

export default Register;
