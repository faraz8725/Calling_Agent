import { useCallback, useEffect, useState } from "react";
import API from "../config/api";
import "../styles/TestDriveBookings.css";

function TestDriveBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState("");

  const request = useCallback(async (endpoint, options = {}) => {
    const token = localStorage.getItem("call_china_admin_token");

    const response = await fetch(`${API}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...options.headers,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || "Request failed.");
    }

    return data;
  }, []);

  const loadBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const params = new URLSearchParams();

      if (statusFilter !== "all") params.set("status", statusFilter);
      if (dateFilter) params.set("date", dateFilter);

      const query = params.toString();
      const data = await request(
        `/test-drives${query ? `?${query}` : ""}`
      );

      setBookings(Array.isArray(data.bookings) ? data.bookings : []);
    } catch (err) {
      setError(err.message || "Unable to load bookings.");
    } finally {
      setLoading(false);
    }
  }, [request, statusFilter, dateFilter]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const updateStatus = async (bookingId, status) => {
    const action = status === "cancelled" ? "cancel" : status;

    if (!window.confirm(`Are you sure you want to ${action} this booking?`)) {
      return;
    }

    try {
      await request(`/test-drives/${bookingId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });

      await loadBookings();
    } catch (err) {
      alert(err.message || "Unable to update booking.");
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return "—";

    const date = new Date(`${dateString}T00:00:00`);
    return date.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatTime = (time) => {
    if (!time) return "—";

    const [hours, minutes] = time.split(":").map(Number);
    const date = new Date();
    date.setHours(hours, minutes, 0, 0);

    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const counts = {
    total: bookings.length,
    confirmed: bookings.filter((item) => item.status === "confirmed").length,
    completed: bookings.filter((item) => item.status === "completed").length,
    cancelled: bookings.filter((item) => item.status === "cancelled").length,
  };

  return (
    <div className="test-drive-page">
      <div className="test-drive-header">
        <div>
          <span className="test-drive-eyebrow">FLEETINFO MANAGEMENT</span>
          <h1>Test Drive Bookings</h1>
          <p>View and manage customer test-drive appointments.</p>
        </div>

        <button
          className="td-refresh-btn"
          onClick={loadBookings}
          disabled={loading}
        >
          {loading ? "Refreshing..." : "↻ Refresh"}
        </button>
      </div>

      <div className="td-stats">
        <div className="td-stat-card">
          <span>Filtered Bookings</span>
          <strong>{counts.total}</strong>
        </div>
        <div className="td-stat-card">
          <span>Confirmed</span>
          <strong>{counts.confirmed}</strong>
        </div>
        <div className="td-stat-card">
          <span>Completed</span>
          <strong>{counts.completed}</strong>
        </div>
        <div className="td-stat-card">
          <span>Cancelled</span>
          <strong>{counts.cancelled}</strong>
        </div>
      </div>

      <div className="td-toolbar">
        <div className="td-filter">
          <label htmlFor="td-status">Booking Status</label>
          <select
            id="td-status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All bookings</option>
            <option value="confirmed">Confirmed</option>
            <option value="completed">Completed</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="td-filter">
          <label htmlFor="td-date">Booking Date</label>
          <input
            id="td-date"
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
        </div>

        <button
          className="td-clear-btn"
          onClick={() => {
            setStatusFilter("all");
            setDateFilter("");
          }}
        >
          Clear Filters
        </button>
      </div>

      {error && <div className="td-error">{error}</div>}

      <div className="td-table-container">
        {loading ? (
          <div className="td-state">Loading test drive bookings...</div>
        ) : bookings.length === 0 ? (
          <div className="td-state">
            <div className="td-empty-icon">🚘</div>
            <h3>No bookings found</h3>
            <p>Bookings will appear here after customers confirm a test-drive slot.</p>
          </div>
        ) : (
          <div className="td-table-scroll">
            <table className="td-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Car Model</th>
                  <th>Showroom</th>
                  <th>Date & Time</th>
                  <th>Campaign</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking._id}>
                    <td>
                      <strong>{booking.customerName || "—"}</strong>
                      <small>{booking.customerPhone || "—"}</small>
                    </td>

                    <td>
                      <strong>{booking.carModel || "—"}</strong>
                    </td>

                    <td>
                      <strong>{booking.showroomName || "—"}</strong>
                      <small>{booking.timezone || "Asia/Kolkata"}</small>
                    </td>

                    <td>
                      <strong>{formatDate(booking.localDate)}</strong>
                      <small>
                        {formatTime(booking.startTime)} – {formatTime(booking.endTime)}
                      </small>
                    </td>

                    <td>
                      {booking.campaignId?.name || "—"}
                    </td>

                    <td>
                      <span className={`td-status ${booking.status}`}>
                        {booking.status}
                      </span>
                    </td>

                    <td>
                      <div className="td-actions">
                        {booking.status === "confirmed" && (
                          <>
                            <button
                              className="td-complete-btn"
                              onClick={() => updateStatus(booking._id, "completed")}
                            >
                              Complete
                            </button>
                            <button
                              className="td-cancel-btn"
                              onClick={() => updateStatus(booking._id, "cancelled")}
                            >
                              Cancel
                            </button>
                          </>
                        )}

                        {booking.status === "cancelled" && (
                          <span className="td-muted">Slot released</span>
                        )}

                        {booking.status === "completed" && (
                          <span className="td-muted">Completed</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default TestDriveBookings;