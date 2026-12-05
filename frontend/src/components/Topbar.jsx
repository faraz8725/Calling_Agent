// THIS IS CORRECT AND WORKING GOOD.


/*
import { useLocation, useNavigate } from "react-router-dom";

function Topbar() {
  const location = useLocation();
  const navigate = useNavigate();

  const titles = {
    "/": "Overview",
    "/calls": "Call History",
    "/settings": "Settings",
  };

  const title = location.pathname.startsWith("/calls/")
    ? "Call Details"
    : titles[location.pathname] || "Dashboard";

  const handleLogout = () => {
    localStorage.removeItem("call_china_admin_token");
     window.dispatchEvent(new Event("call-china-auth-change"));
    navigate("/login", { replace: true });
  };

  return (
    <header className="topbar">
      <div>
        <h2>{title}</h2>
        <p>Monitor and manage your AI phone calls</p>
      </div>

      <div className="topbar-right">
        <span className="live-indicator">
          <span className="status-dot"></span>
          System Active
        </span>

        <div className="profile-avatar">AI</div>

        <button
          type="button"
          className="topbar-logout"
          onClick={handleLogout}
        >
          Logout
        </button>
      </div>
    </header>
  );
}

export default Topbar;
*/




import { useLocation, useNavigate } from "react-router-dom";

function Topbar() {
  const location = useLocation();
  const navigate = useNavigate();

  const pageTitles = [
    { path: "/", title: "Dashboard" },
    { path: "/leads", title: "Leads & Customers" },
    { path: "/qualifications", title: "Buyer Qualifications" },
    { path: "/calls", title: "Call History" },
    { path: "/handoffs", title: "Human Handoff" },
    { path: "/test-drives", title: "Test Drive Bookings" },
    { path: "/dealerships", title: "Dealerships" },
    { path: "/vehicles", title: "Car Models & Variants" },
    { path: "/availability", title: "Availability & Slots" },
    { path: "/settings", title: "Settings" },
  ];

  const currentPage = pageTitles.find(
    (page) =>
      page.path === location.pathname ||
      (page.path !== "/" && location.pathname.startsWith(page.path + "/"))
  );

  const title = location.pathname.startsWith("/calls/")
    ? "Call Details"
    : currentPage?.title || "FleetInfo";

  const handleLogout = () => {
    localStorage.removeItem("call_china_admin_token");
    window.dispatchEvent(new Event("call-china-auth-change"));
    navigate("/login", { replace: true });
  };

  return (
    <header className="topbar">
      <div>
        <h2>{title}</h2>
        <p>Monitor and manage your automotive AI sales operations</p>
      </div>

      <div className="topbar-right">
        <span className="live-indicator">
          <span className="status-dot"></span>
          System Active
        </span>

        <div className="profile-avatar">AI</div>

        <button
          type="button"
          className="topbar-logout"
          onClick={handleLogout}
        >
          Logout
        </button>
      </div>
    </header>
  );
}

export default Topbar;

