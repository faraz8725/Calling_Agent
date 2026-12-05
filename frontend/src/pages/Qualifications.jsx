/*
import { useCallback, useEffect, useMemo, useState } from "react";
import "../styles/Qualifications.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function Qualifications() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchQualifications = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("call_china_admin_token");

      const response = await fetch(`${API_URL}/api/leads`, {
        headers: {
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load qualifications.");
      }

      setLeads(Array.isArray(data.leads) ? data.leads : []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQualifications();
  }, [fetchQualifications]);

  const getQualification = (lead) => lead.qualification || {};

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const qualification = getQualification(lead);
      const query = search.trim().toLowerCase();

      const matchesSearch =
        !query ||
        [lead.name, lead.mobile, qualification.carModel, qualification.budget]
          .some((value) => String(value || "").toLowerCase().includes(query));

      const status = qualification.qualificationStatus || "not_started";
      const matchesStatus =
        statusFilter === "all" || status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [leads, search, statusFilter]);

  const counts = useMemo(() => ({
    total: leads.length,
    qualified: leads.filter(
      (lead) => getQualification(lead).qualificationStatus === "qualified"
    ).length,
    inProgress: leads.filter(
      (lead) => getQualification(lead).qualificationStatus === "in_progress"
    ).length,
    notStarted: leads.filter(
      (lead) =>
        !getQualification(lead).qualificationStatus ||
        getQualification(lead).qualificationStatus === "not_started"
    ).length,
  }), [leads]);

  const formatValue = (value) => {
    if (!value) return "Not provided";
    return value;
  };

  const formatLabel = (value) => {
    if (!value) return "Not decided";
    return value.replaceAll("_", " ");
  };

  const formatDate = (value) => {
    if (!value) return "Not updated";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Not updated";

    return date.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <div className="qualifications-page">
      <div className="qualifications-header">
        <div>
          <h1>Buyer Qualifications</h1>
          <p>View customer requirements collected by your AI calling agent.</p>
        </div>

        <button
          className="qualification-refresh"
          onClick={fetchQualifications}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      <div className="qualification-stats">
        <div className="qualification-stat-card">
          <span>Total Customers</span>
          <strong>{counts.total}</strong>
        </div>
        <div className="qualification-stat-card qualified-card">
          <span>Qualified</span>
          <strong>{counts.qualified}</strong>
        </div>
        <div className="qualification-stat-card progress-card">
          <span>In Progress</span>
          <strong>{counts.inProgress}</strong>
        </div>
        <div className="qualification-stat-card pending-card">
          <span>Not Started</span>
          <strong>{counts.notStarted}</strong>
        </div>
      </div>

      <div className="qualification-toolbar">
        <input
          type="text"
          placeholder="Search customer, mobile, car model or budget..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="qualified">Qualified</option>
          <option value="in_progress">In Progress</option>
          <option value="not_started">Not Started</option>
        </select>
      </div>

      {error && (
        <div className="qualification-error">
          {error}
          <button onClick={fetchQualifications}>Try Again</button>
        </div>
      )}

      {loading ? (
        <div className="qualification-empty">Loading customer qualifications...</div>
      ) : !error && filteredLeads.length === 0 ? (
        <div className="qualification-empty">
          <h3>No qualification records found</h3>
          <p>
            Customer details will appear here when leads are added and the AI
            agent collects their requirements.
          </p>
        </div>
      ) : (
        <div className="qualification-list">
          {filteredLeads.map((lead) => {
            const qualification = getQualification(lead);
            const status = qualification.qualificationStatus || "not_started";

            return (
              <article className="qualification-card" key={lead._id}>
                <div className="qualification-customer">
                  <div className="qualification-avatar">
                    {(lead.name || "C").charAt(0).toUpperCase()}
                  </div>

                  <div className="qualification-customer-info">
                    <h3>{lead.name}</h3>
                    <p>{lead.mobile}</p>
                    <small>
                      Added {formatDate(lead.createdAt)}
                    </small>
                  </div>

                  <span className={`qualification-status ${status}`}>
                    {formatLabel(status)}
                  </span>
                </div>

                <div className="qualification-details">
                  <div>
                    <span>Interested Car</span>
                    <strong>{formatValue(qualification.carModel)}</strong>
                  </div>
                  <div>
                    <span>Budget</span>
                    <strong>{formatValue(qualification.budget)}</strong>
                  </div>
                  <div>
                    <span>Vehicle Condition</span>
                    <strong>{formatLabel(qualification.condition)}</strong>
                  </div>
                  <div>
                    <span>Fuel Preference</span>
                    <strong>{formatValue(qualification.fuelPreference)}</strong>
                  </div>
                  <div>
                    <span>Purchase Timeline</span>
                    <strong>{formatValue(qualification.purchaseTimeline)}</strong>
                  </div>
                  <div>
                    <span>Test Drive Interest</span>
                    <strong>{formatLabel(qualification.testDriveInterest)}</strong>
                  </div>
                </div>

                {qualification.additionalRequirements && (
                  <div className="qualification-notes">
                    <span>Additional Requirements</span>
                    <p>{qualification.additionalRequirements}</p>
                  </div>
                )}

                <div className="qualification-footer">
                  <span>
                    Last qualification update:{" "}
                    {formatDate(qualification.lastUpdatedAt)}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Qualifications;
*/





import { useCallback, useEffect, useMemo, useState } from "react";
import "../styles/Qualifications.css";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

function Qualifications() {
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const fetchQualifications = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const token = localStorage.getItem("call_china_admin_token");

      const response = await fetch(
        `${API_URL.replace(/\/api\/?$/, "")}/api/leads`,
        {
          headers: {
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Could not load qualifications.");
      }

      setLeads(Array.isArray(data.leads) ? data.leads : []);
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQualifications();
  }, [fetchQualifications]);

  const getQualification = (lead) => lead.qualification || {};

  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      const qualification = getQualification(lead);
      const query = search.trim().toLowerCase();

      const matchesSearch =
        !query ||
        [lead.name, lead.mobile, qualification.carModel, qualification.budget]
          .some((value) => String(value || "").toLowerCase().includes(query));

      const status = qualification.qualificationStatus || "not_started";
      const matchesStatus =
        statusFilter === "all" || status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [leads, search, statusFilter]);

  const counts = useMemo(() => ({
    total: leads.length,
    qualified: leads.filter(
      (lead) => getQualification(lead).qualificationStatus === "qualified"
    ).length,
    inProgress: leads.filter(
      (lead) => getQualification(lead).qualificationStatus === "in_progress"
    ).length,
    notStarted: leads.filter(
      (lead) =>
        !getQualification(lead).qualificationStatus ||
        getQualification(lead).qualificationStatus === "not_started"
    ).length,
  }), [leads]);

  const formatValue = (value) => {
    if (!value) return "Not provided";
    return value;
  };

  const formatLabel = (value) => {
    if (!value) return "Not decided";
    return value.replaceAll("_", " ");
  };

  const formatDate = (value) => {
    if (!value) return "Not updated";

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Not updated";

    return date.toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  };

  return (
    <div className="qualifications-page">
      <div className="qualifications-header">
        <div>
          <h1>Buyer Qualifications</h1>
          <p>View customer requirements collected by your AI calling agent.</p>
        </div>

        <button
          className="qualification-refresh"
          onClick={fetchQualifications}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      <div className="qualification-stats">
        <div className="qualification-stat-card">
          <span>Total Customers</span>
          <strong>{counts.total}</strong>
        </div>

        <div className="qualification-stat-card qualified-card">
          <span>Qualified</span>
          <strong>{counts.qualified}</strong>
        </div>

        <div className="qualification-stat-card progress-card">
          <span>In Progress</span>
          <strong>{counts.inProgress}</strong>
        </div>

        <div className="qualification-stat-card pending-card">
          <span>Not Started</span>
          <strong>{counts.notStarted}</strong>
        </div>
      </div>

      <div className="qualification-toolbar">
        <input
          type="text"
          placeholder="Search customer, mobile, car model or budget..."
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />

        <select
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
        >
          <option value="all">All Statuses</option>
          <option value="qualified">Qualified</option>
          <option value="in_progress">In Progress</option>
          <option value="not_started">Not Started</option>
        </select>
      </div>

      {error && (
        <div className="qualification-error">
          {error}
          <button onClick={fetchQualifications}>Try Again</button>
        </div>
      )}

      {loading ? (
        <div className="qualification-empty">
          Loading customer qualifications...
        </div>
      ) : !error && filteredLeads.length === 0 ? (
        <div className="qualification-empty">
          <h3>No qualification records found</h3>
          <p>
            Customer details will appear here when leads are added and the AI
            agent collects their requirements.
          </p>
        </div>
      ) : (
        <div className="qualification-list">
          {filteredLeads.map((lead) => {
            const qualification = getQualification(lead);
            const status = qualification.qualificationStatus || "not_started";

            return (
              <article className="qualification-card" key={lead._id}>
                <div className="qualification-customer">
                  <div className="qualification-avatar">
                    {(lead.name || "C").charAt(0).toUpperCase()}
                  </div>

                  <div className="qualification-customer-info">
                    <h3>{lead.name}</h3>
                    <p>{lead.mobile}</p>
                    <small>
                      Added {formatDate(lead.createdAt)}
                    </small>
                  </div>

                  <span className={`qualification-status ${status}`}>
                    {formatLabel(status)}
                  </span>
                </div>

                <div className="qualification-details">
                  <div>
                    <span>Interested Car</span>
                    <strong>{formatValue(qualification.carModel)}</strong>
                  </div>

                  <div>
                    <span>Budget</span>
                    <strong>{formatValue(qualification.budget)}</strong>
                  </div>

                  <div>
                    <span>Vehicle Condition</span>
                    <strong>{formatLabel(qualification.condition)}</strong>
                  </div>

                  <div>
                    <span>Fuel Preference</span>
                    <strong>{formatValue(qualification.fuelPreference)}</strong>
                  </div>

                  <div>
                    <span>Purchase Timeline</span>
                    <strong>{formatValue(qualification.purchaseTimeline)}</strong>
                  </div>

                  <div>
                    <span>Test Drive Interest</span>
                    <strong>{formatLabel(qualification.testDriveInterest)}</strong>
                  </div>
                </div>

                {qualification.additionalRequirements && (
                  <div className="qualification-notes">
                    <span>Additional Requirements</span>
                    <p>{qualification.additionalRequirements}</p>
                  </div>
                )}

                <div className="qualification-footer">
                  <span>
                    Last qualification update:{" "}
                    {formatDate(qualification.lastUpdatedAt)}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Qualifications;
