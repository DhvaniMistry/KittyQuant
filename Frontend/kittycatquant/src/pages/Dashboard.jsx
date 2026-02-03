import { useNavigate } from "react-router-dom";

export default function Dashboard() {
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
      <p>Welcome{email ? `, ${email}` : ""}!</p>
      <button onClick={logout}>Logout</button>
    </div>
  );
}
