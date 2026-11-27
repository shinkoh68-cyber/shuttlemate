
"use client";

import { useEffect, useState } from "react";

type Booking = {
  id: number;
  status: "pending" | "confirmed" | "cancelled";
  player_name: string;
  court_name: string;
  court_id: number;
  booking_date: string;
  start_time: string;
  end_time: string;
  price_per_hour: number | string;
};

export default function OwnerBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  async function loadBookings() {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/owner/bookings", {
        cache: "no-store",
      });

      const contentType =
        response.headers.get("content-type") || "";

      if (!contentType.includes("application/json")) {
        throw new Error(
          `API error ${response.status}. Check route.js`
        );
      }

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Unable to load bookings"
        );
      }

      setBookings(data.bookings);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load bookings"
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadBookings();
  }, []);

  const filteredBookings = bookings.filter(
    (booking) =>
      filter === "all" || booking.status === filter
  );

  return (
    <section className="owner-bookings-panel">
      <div className="owner-bookings-header">
        <div>
          <span>RESERVATION MANAGEMENT</span>
          <h2>📋 Court Bookings</h2>
          <p>
            View reservations for your badminton courts.
          </p>
        </div>

        <button
          type="button"
          className="owner-bookings-refresh"
          onClick={loadBookings}
          disabled={loading}
        >
          Refresh
        </button>
      </div>

      <div className="owner-bookings-filter">
        <label htmlFor="owner-booking-filter">
          Filter by Status
        </label>

        <select
          id="owner-booking-filter"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          <option value="all">All Bookings</option>
          <option value="confirmed">Confirmed</option>
          <option value="pending">Pending</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {error && (
        <p role="alert" className="auth-message error">
          {error}
        </p>
      )}

      {loading ? (
        <p>Loading bookings...</p>
      ) : filteredBookings.length === 0 ? (
        <div className="owner-empty-state">
          No bookings found.
        </div>
      ) : (
        <div className="admin-table-scroll">
          <table className="admin-courts-table">
            <thead>
              <tr>
                <th>Booking</th>
                <th>Player</th>
                <th>Court</th>
                <th>Date</th>
                <th>Time</th>
                <th>Status</th>
              </tr>
            </thead>

            <tbody>
              {filteredBookings.map((booking) => (
                <tr key={booking.id}>
                  <td>#{booking.id}</td>

                  <td>{booking.player_name}</td>

                  <td>{booking.court_name}</td>

                  <td>{booking.booking_date}</td>

                  <td>
                    {booking.start_time}–
                    {booking.end_time}
                  </td>

                  <td>
                    <span
                      className={`my-booking-status ${booking.status}`}
                    >
                      {booking.status.toUpperCase()}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
