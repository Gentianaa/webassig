import { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";

export default function Register() {
  const [email, setEmail] = useState(""); // ✅ Changed from username
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(""); // ✅ Track success message

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");

    try {
      const response = await axios.post(`${import.meta.env.VITE_API_BASE_URL}/register`, { email, password });

      
      // ✅ Show success message
      setSuccess(`User "${email}" registered successfully!`);
      
      // ✅ Optionally clear form
      setEmail("");
      setPassword("");
      
    } catch (err) {
      setError(err.response?.data?.error || "Registration failed");
    }
  }

  return (
    <div>
      <h2>Register</h2>

      {/* ✅ Show error message */}
      {error && <p style={{ color: "red" }}>{error}</p>}
      
      {/* ✅ Show success message */}
      {success && <p style={{ color: "green" }}>{success}</p>}

      <form onSubmit={handleSubmit}>
        <input
          type="email" // ✅ Changed input type to email
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        /><br/>
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
        /><br/>
        <button type="submit">Register</button>
      </form>

      <p>Already registered? <Link to="/login">Login</Link></p>
    </div>
  );
}
