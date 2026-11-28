import { useState } from "react";
import { loginUser, registerUser } from "../api";

export default function AuthForm({ onAuth }) {
  const [mode, setMode] = useState("login"); // "login" or "register"
  const [form, setForm] = useState({ name: "", email: "", age: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const isRegister = mode === "register";

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const switchMode = () => {
    setMode(isRegister ? "login" : "register");
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = isRegister
        ? await registerUser(form)
        : await loginUser({ email: form.email, password: form.password });
      onAuth(res.data.token, res.data.user);
    } catch (err) {
      setError(err.response?.data?.error || "Cannot reach the server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="form">
      <h2>{isRegister ? "Create an account" : "Log in"}</h2>

      {isRegister && (
        <label>Full name
          <input type="text" name="name" value={form.name} onChange={handleChange}
            autoComplete="name" minLength="2" maxLength="60" required />
        </label>
      )}

      <label>Email
        <input type="email" name="email" value={form.email} onChange={handleChange}
          autoComplete="email" required />
      </label>

      {isRegister && (
        <label>Age
          <input type="number" name="age" min="18" max="70" value={form.age}
            onChange={handleChange} required />
          <small className="hint">You must be 18 to 70 years old.</small>
        </label>
      )}

      <label>Password
        <input type="password" name="password" value={form.password} onChange={handleChange}
          autoComplete={isRegister ? "new-password" : "current-password"}
          minLength={isRegister ? 8 : undefined} required />
        {isRegister && <small className="hint">At least 8 characters.</small>}
      </label>

      {error && <p className="error">{error}</p>}

      <button type="submit" disabled={loading}>
        {loading ? "Please wait..." : isRegister ? "Register" : "Log in"}
      </button>

      <button type="button" className="link" onClick={switchMode}>
        {isRegister ? "Already have an account? Log in" : "New here? Create an account"}
      </button>
    </form>
  );
}