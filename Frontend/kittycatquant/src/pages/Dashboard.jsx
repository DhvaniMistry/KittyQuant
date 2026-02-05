import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
  const [searchTerm, setSearchTerm] = useState("");
  const nav = useNavigate();

  const email = localStorage.getItem("kcq_email");
  const loggedIn = localStorage.getItem("kcq_logged_in") === "true";

  if (!loggedIn) {
    nav("/login");
    return null;
  }

  function logout() {
    localStorage.removeItem("kcq_logged_in");
    localStorage.removeItem("kcq_email");
    nav("/login");
  }

  return (
    <div style={{ maxWidth: 640, margin: "40px auto", padding: 16 }}>
      <h2>Dashboard</h2>

      <input
        type="text"
        placeholder="Search..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        style={{ width: "100%", padding: "8px", margin: "20px 0" }}
      />

      <p>Welcome{email ? `, ${email}` : ""}!</p>
      <button onClick={logout}>Logout</button>
    </div>
  );
}
