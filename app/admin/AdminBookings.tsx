
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

type BookingStatus =
  | "pending"
  | "confirmed"
  | "cancelled";

type Booking = {
  id: number;
  status: BookingStatus;
  created_at: string;
  player_id: number;
  player_name: string;
  player_email: string;
  court_id: number;
  court_name: string;
  court_location: string;
  price_per_hour: number | string;
  booking_date: string;
  start_time: string;
  end_time: string;
};

type BookingStats = {
  total: number;
  confirmed: number;
  pending: number;
  cancelled: number;
};

type StatusFilter = "all" | BookingStatus;

const emptyStats: BookingStats = {
  total: 0,
  confirmed: 0,
  pending: 0,
  cancelled: 0,
};

export default function AdminBookings() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [stats, setStats] = useState(emptyStats);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<StatusFilter>("all");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadBookings = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch(
        "/api/admin/bookings",
        { cache: "no-store" }
      );

      const contentType =
        response.headers.get("content-type") || "";

      if (!contentType.includes("application/json")) {
        throw new Error(
          `API returned ${response.status}. Check route.js`
        );
      }

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Failed to load bookings"
        );
      }

      setBookings(
        Array.isArray(data.bookings)
          ? data.bookings
          : []
      );

      setStats(data.stats || emptyStats);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load bookings"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookings();
  }, [loadBookings]);

  const filteredBookings = useMemo(() => {
    const keyword = search.trim().toLowerCase();

    return bookings.filter((booking) => {
      const matchesStatus =
        statusFilter === "all" ||
        booking.status === statusFilter;

      const searchableText = [
        String(booking.id),
        booking.player_name,
        booking.player_email,
        booking.court_name,
        booking.court_location,
        booking.booking_date,
      ]
        .join(" ")
        .toLowerCase();

      return (
        matchesStatus &&
        searchableText.includes(keyword)
      );
    });
  }, [bookings, search, statusFilter]);

  return (
    <section className="admin-bookings-section">
      <div className="admin-bookings-header">
        <div>
          <span className="admin-bookings-eyebrow">
            RESERVATION MANAGEMENT
          </span>

          <h2>📋 All Court Bookings</h2>

          <p>
            Monitor reservations across every
            badminton court.
          </p>
        </div>

        <button
          type="button"
          className="admin-bookings-refresh"
          disabled={loading}
          onClick={() => void loadBookings()}
        >
          {loading ? "Loading..." : "↻ Refresh"}
        </button>
      </div>

      {/* Booking statistics */}
      <div className="admin-booking-stats">
        <div>
          <span>Total</span>
          <strong>{stats.total}</strong>
        </div>

        <div>
          <span>Confirmed</span>
          <strong>{stats.confirmed}</strong>
        </div>

        <div>
          <span>Pending</span>
          <strong>{stats.pending}</strong>
        </div>

        <div>
          <span>Cancelled</span>
          <strong>{stats.cancelled}</strong>
        </div>
      </div>

      {/* Search and filter */}
      <div className="admin-bookings-toolbar">
        <input
          type="search"
          value={search}
          placeholder="Search player, court, date..."
          aria-label="Search bookings"
          onChange={(event) =>
            setSearch(event.target.value)
          }
        />

        <select
          value={statusFilter}
          aria-label="Filter booking status"
          onChange={(event) =>
            setStatusFilter(
              event.target.value as StatusFilter
            )
          }
        >
          <option value="all">All Statuses</option>
          <option value="confirmed">Confirmed</option>
          <option value="pending">Pending</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {error && (
        <p className="admin-bookings-error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="admin-bookings-empty">
          Loading bookings...
        </div>
      ) : !error && filteredBookings.length === 0 ? (
        <div className="admin-bookings-empty">
          No bookings found.
        </div>
      ) : !error ? (
        <>
          <p className="admin-bookings-result-count">
            Showing {filteredBookings.length} of{" "}
            {bookings.length} bookings
          </p>

          <div className="admin-bookings-table-wrapper">
            <table className="admin-bookings-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Player</th>
                  <th>Court</th>
                  <th>Date</th>
                  <th>Time</th>
                  <th>Price/hr</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {filteredBookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>#{booking.id}</td>

                    <td>
                      <strong>
                        {booking.player_name}
                      </strong>
                      <small>
                        {booking.player_email}
                      </small>
                    </td>

                    <td>
                      <strong>
                        {booking.court_name}
                      </strong>
                      <small>
                        {booking.court_location}
                      </small>
                    </td>

                    <td>{booking.booking_date}</td>

                    <td>
                      {booking.start_time} –{" "}
                      {booking.end_time}
                    </td>

                    <td>
                      ฿
                      {Number(
                        booking.price_per_hour
                      ).toFixed(2)}
                    </td>

                    <td>
                      <span
                        className={
                          "admin-booking-status " +
                          booking.status
                        }
                      >
                        {booking.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </section>
  );
}
