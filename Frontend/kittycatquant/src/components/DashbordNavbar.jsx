import { Outlet, useNavigate } from "react-router-dom";
import AppLogo from "../components/AppLogo";

export default function DashboardLayout({ logout, identifier }) {
  const nav = useNavigate();

  return (
    <div className="dashShell">
      <aside className="sidebar">
        <div className="sidebarTop">
          <AppLogo />
        </div>

        <div className="sideSearch">
          <input placeholder="Search stock or name" disabled />
          <div style={{ marginTop: 8, fontSize: 12, color: "rgba(231,238,252,.55)" }}>
            Massive plan: delayed + rate-limited updates
          </div>
        </div>

        <div className="sideNav">
          <div className="sideItem" onClick={() => nav("/")}>
            Portfolio
          </div>

          <div className="sideItem" onClick={() => nav("/watchlist")}>
            Watchlist
          </div>

          <div className="sideItem" onClick={() => nav("/BuySell")}>
            Buy and Sell
          </div>

          <div className="sideItem">Orders (soon)</div>
          <div className="sideItem">Predictions (soon)</div>
          {/* <div className="sideItem">Settings (soon)</div> */}
          <div className="sideItem" onClick={() => nav("/Settings")}>
            Settings
          </div>
        </div>

        <div className="sideBottom">
          <div className="sideItem" onClick={logout}>Log out</div>
          <div style={{ padding: "10px 12px", color: "rgba(231,238,252,.55)", fontSize: 12 }}>
            Signed in as <strong>{identifier}</strong>
          </div>
        </div>
      </aside>

      <main className="dashContent">
        <Outlet />
      </main>
    </div>
  );
}
