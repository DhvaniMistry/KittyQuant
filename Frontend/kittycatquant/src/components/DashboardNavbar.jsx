import { Outlet, useNavigate, useLocation } from "react-router-dom";
import AppLogo from "./AppLogo";
import ChatbotDrawer from "../components/ChatbotDrawer";

export default function DashboardLayout({ logout, identifier }) {
  const nav = useNavigate();
  const location = useLocation();

  // hide FAB on /chat (and any nested chat routes)
  const path = location.pathname.toLowerCase();
  const hideChatFab = path.startsWith("/chat");


  const isActive = (p) => path === p.toLowerCase();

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

          <div className={`sideItem ${isActive("/stocknews") ? "active" : ""}`} onClick={() => nav("/stocknews")}>
            Stock News
          </div>

          <div className={`sideItem ${isActive("/chat") ? "active" : ""}`} onClick={() => nav("/chat")}>
            KittySayYouDo
          </div>

          <div className={`sideItem ${isActive("/settings") ? "active" : ""}`} onClick={() => nav("/settings")}>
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

      <main className={`dashContent ${hideChatFab ? "noScroll noGutter" : ""}`}>
        <Outlet />
      </main>

      {!hideChatFab && <ChatbotDrawer />}
    </div>
  );
}