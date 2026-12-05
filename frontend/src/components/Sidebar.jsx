
//THIS IS VERY GOOD AND WORKING PROPERLY
/*
import { NavLink } from "react-router-dom";

function Sidebar() {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">C</div>

        <div>
          <h2>Call_China</h2>
          <span>AI Calling Platform</span>
        </div>
      </div>

      <div className="sidebar-menu">
        <p className="menu-label">WORKSPACE</p>

        <NavLink to="/" end className="nav-item">
          <span>▦</span> Overview
        </NavLink>

        <NavLink to="/calls" className="nav-item">
          <span>◷</span> Call History
        </NavLink>

        <NavLink to="/leads" className="nav-item">
          <span>♙</span> Leads
        </NavLink>

        <NavLink to="/handoffs" className="nav-item">
          <span>♧</span> Human Handoff
        </NavLink>

        <p className="menu-label">PREFERENCES</p>

        <NavLink to="/settings" className="nav-item">
          <span>⚙</span> Settings
        </NavLink>
      </div>

      <div className="sidebar-bottom">
        <div className="agent-status">
          <span className="status-dot"></span>

          <div>
            <strong>AI Agent</strong>
            <small>Calling system active</small>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
*/


//THIS IS WHAT AFTER ADDING DELEASHIP AND MODELS OPTIONS

/*

import { NavLink } from "react-router-dom";

function Sidebar() {
  const navClass = ({ isActive }) =>
    `nav-item ${isActive ? "active" : ""}`;

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">F</div>

        <div>
          <h2>FleetInfo</h2>
          <span>Automotive AI Platform</span>
        </div>
      </div>

      <div className="sidebar-menu">
        <p className="menu-label">WORKSPACE</p>

        <NavLink to="/" end className={navClass}>
          <span>▦</span> Dashboard
        </NavLink>

        <NavLink to="/leads" className={navClass}>
          <span>♙</span> Leads & Customers
        </NavLink>

        <NavLink to="/qualifications" className={navClass}>
          <span>✓</span> Qualifications
        </NavLink>

        <NavLink to="/calls" className={navClass}>
          <span>◷</span> Call History
        </NavLink>

        <NavLink to="/handoffs" className={navClass}>
          <span>♧</span> Human Handoff
        </NavLink>

        <p className="menu-label">SALES & BOOKINGS</p>

        <NavLink to="/test-drives" className={navClass}>
          <span>▣</span> Test Drive Bookings
        </NavLink>

        <p className="menu-label">INVENTORY & MANAGEMENT</p>

        <NavLink to="/dealerships" className={navClass}>
          <span>⌖</span> Dealerships
        </NavLink>

        <NavLink to="/vehicles" className={navClass}>
          <span>🚘</span> Car Models & Variants
        </NavLink>

        <NavLink to="/availability" className={navClass}>
          <span>▦</span> Availability & Slots
        </NavLink>

        <p className="menu-label">PREFERENCES</p>

        <NavLink to="/settings" className={navClass}>
          <span>⚙</span> Settings
        </NavLink>
      </div>

      <div className="sidebar-bottom">
        <div className="agent-status">
          <span className="status-dot"></span>

          <div>
            <strong>AI Agent</strong>
            <small>Calling system active</small>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
*/


//THIS IS NEW WORKING COMAPIGN AND DEALERSHIP OPTION

import { NavLink } from "react-router-dom";

function Sidebar() {
  const navClass = ({ isActive }) =>
    `nav-item ${isActive ? "active" : ""}`;

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">F</div>

        <div>
          <h2>FleetInfo</h2>
          <span>Automotive AI Platform</span>
        </div>
      </div>

      <div className="sidebar-menu">
        <p className="menu-label">WORKSPACE</p>

        <NavLink to="/" end className={navClass}>
          <span>▦</span> Dashboard
        </NavLink>

        <NavLink to="/leads" className={navClass}>
          <span>♙</span> Leads & Customers
        </NavLink>

        <NavLink to="/qualifications" className={navClass}>
          <span>✓</span> Qualifications
        </NavLink>

        <NavLink to="/calls" className={navClass}>
          <span>◷</span> Call History
        </NavLink>

        <NavLink to="/handoffs" className={navClass}>
          <span>♧</span> Human Handoff
        </NavLink>

        <p className="menu-label">CAMPAIGN MANAGEMENT</p>

        <NavLink to="/campaigns" className={navClass}>
          <span>🚘</span> Campaigns
        </NavLink>

        <p className="menu-label">SALES & BOOKINGS</p>

        <NavLink to="/test-drives" className={navClass}>
          <span>▣</span> Test Drive Bookings
        </NavLink>

        <p className="menu-label">PREFERENCES</p>

        <NavLink to="/settings" className={navClass}>
          <span>⚙</span> Settings
        </NavLink>
      </div>

      <div className="sidebar-bottom">
        <div className="agent-status">
          <span className="status-dot"></span>

          <div>
            <strong>AI Agent</strong>
            <small>Calling system active</small>
          </div>
        </div>
      </div>
    </aside>
  );
}

export default Sidebar;
