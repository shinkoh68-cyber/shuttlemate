
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type Booking = {
  id: number;
  court_name: string;
  location: string;
  price_per_hour: number | string;
  booking_date: string;
  start_time: string;
  end_time: string;
  status: "pending" | "confirmed" | "cancelled";
};

export default function MyBookingsPage() {
  const router = useRouter();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [cancellingId, setCancellingId] =
    useState<number | null>(null);

  // Load booking history
  useEffect(() => {
    let active = true;

    async function loadBookings() {
      try {
        const response = await fetch("/api/bookings", {
          cache: "no-store",
        });

        if (response.status === 401) {
          router.replace("/login");
          return;
        }

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(
            data.error || "Failed to load bookings"
          );
        }

        if (active) {
          setBookings(data.bookings);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load bookings"
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadBookings();

    return () => {
      active = false;
    };
  }, [router]);

  // Cancel selected booking
  async function cancelBooking(bookingId: number) {
    const confirmed = window.confirm(
      "Are you sure you want to cancel this booking?"
    );

    if (!confirmed) return;

    setCancellingId(bookingId);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/bookings/${bookingId}`,
        {
          method: "PATCH",
        }
      );

      if (response.status === 401) {
        router.replace("/login");
        return;
      }

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Unable to cancel booking"
        );
      }

      setBookings((current) =>
        current.map((booking) =>
          booking.id === bookingId
            ? { ...booking, status: "cancelled" }
            : booking
        )
      );

      setMessage("Booking cancelled successfully.");

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Cancellation failed"
      );
    } finally {
      setCancellingId(null);
    }
  }

  // Check whether booking is in the future
  function isFutureBooking(booking: Booking) {
    const bookingStart = new Date(
      `${booking.booking_date}T${booking.start_time}:00`
    );

    return bookingStart.getTime() > Date.now();
  }

  return (
    <main className="booking-page">
      <div className="my-bookings-wrapper">
        <Link href="/dashboard" className="booking-back">
          ← Back to Dashboard
        </Link>

        <div className="my-bookings-heading">
          <span>MY RESERVATIONS</span>
          <h1>🏸 My Bookings</h1>
          <p>
            View your badminton court reservations
            and manage upcoming bookings.
          </p>
        </div>

        {loading && (
          <p>Loading your bookings...</p>
        )}

        {error && (
          <p className="auth-message error" role="alert">
            {error}
          </p>
        )}

        {message && (
          <p className="auth-message success" role="status">
            {message}
          </p>
        )}

        {!loading && !error && bookings.length === 0 && (
          <div className="my-bookings-empty">
            <h2>No bookings yet</h2>
            <p>
              You haven't booked a badminton court yet.
            </p>
            <Link href="/">
              Explore Courts →
            </Link>
          </div>
        )}

        {!loading && (
          <div className="my-bookings-list">
            {bookings.map((booking) => (
              <article
                key={booking.id}
                className="my-booking-card"
              >
                <div className="my-booking-top">
                  <div>
                    <span className="booking-number">
                      BOOKING #{booking.id}
                    </span>

                    <h2>{booking.court_name}</h2>
                    <p>📍 {booking.location}</p>
                  </div>

                  <span
                    className={`my-booking-status ${booking.status}`}
                  >
                    {booking.status.toUpperCase()}
                  </span>
                </div>

                <div className="my-booking-details">
                  <div>
                    <span>Date</span>
                    <strong>{booking.booking_date}</strong>
                  </div>

                  <div>
                    <span>Time</span>
                    <strong>
                      {booking.start_time} – {booking.end_time}
                    </strong>
                  </div>

                  <div>
                    <span>Hourly Price</span>
                    <strong>
                      ฿{Number(booking.price_per_hour).toFixed(2)}
                    </strong>
                  </div>
                </div>

                {booking.status === "confirmed" &&
                  isFutureBooking(booking) && (
                    <div className="booking-cancel-area">
                      <button
                        type="button"
                        className="booking-cancel-btn"
                        disabled={cancellingId !== null}
                        onClick={() =>
                          cancelBooking(booking.id)
                        }
                      >
                        {cancellingId === booking.id
                          ? "Cancelling..."
                          : "Cancel Booking"}
                      </button>
                    </div>
                  )}
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
