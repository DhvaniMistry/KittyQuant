import { useState } from "react";
import { useNavigate } from "react-router-dom";

export default function Dashboard() {
  const [searchTerm, setSearchTerm] = useState("");
  const nav = useNavigate();
  const identifier = localStorage.getItem("kcq_identifier");

  function logout() {
    localStorage.removeItem("kcq_logged_in");
    localStorage.removeItem("kcq_identifier");
    localStorage.removeItem("kcq_token");
    nav("/login");
  }

  return (
    <div style={{ maxWidth: 640, margin: "40px auto", padding: 16 }}>
      <h2>Dashboard</h2>
      <p>Welcome{identifier ? `, ${identifier}` : ""}!</p>
      <button onClick={logout}>Logout</button>
    </div>
  );
}
