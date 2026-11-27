
"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

type Slot = {
  id: number;
  court_id: number;
  slot_date: string;
  start_time: string;
  end_time: string;
  is_available: number;
};

export default function BookingPage() {
  const params = useParams();
  const router = useRouter();
  const courtId = String(params.courtId);

  const [date, setDate] = useState("2026-11-20");
  const [slots, setSlots] = useState<Slot[]>([]);
  const [selected, setSelected] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [booking, setBooking] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [bookingId, setBookingId] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    async function loadSlots() {
      setLoading(true);
      setError("");
      setSuccess("");
      setSelected(null);
      setBookingId(null);

      try {
        const query = new URLSearchParams({
          courtId,
          date,
        });

        const response = await fetch(
          `/api/slots?${query.toString()}`,
          { cache: "no-store" }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.error || "Failed to load slots");
        }

        if (active) {
          setSlots(data.slots);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load slots"
          );
          setSlots([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadSlots();

    return () => {
      active = false;
    };
  }, [courtId, date]);

  const chosenSlot = slots.find(
    (slot) => slot.id === selected
  );

  async function confirmBooking() {
    if (!chosenSlot || booking) return;

    setBooking(true);
    setError("");
    setSuccess("");

    try {
      const response = await fetch("/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          courtId: Number(courtId),
          slotId: chosenSlot.id,
        }),
      });

      const data = await response.json();

      if (response.status === 401) {
        router.push("/login");
        return;
      }

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Booking confirmation failed"
        );
      }

      setBookingId(data.booking.id);
      setSuccess("Your booking has been confirmed!");

      // Update the booked slot in the UI
      setSlots((currentSlots) =>
        currentSlots.map((slot) =>
          slot.id === chosenSlot.id
            ? { ...slot, is_available: 0 }
            : slot
        )
      );

      setSelected(null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to confirm booking"
      );
    } finally {
      setBooking(false);
    }
  }

  return (
    <main className="booking-page">
      <div className="booking-wrapper">
        <Link href="/" className="booking-back">
          ← Back to Courts
        </Link>

        <div className="booking-card">
          <h1>🏸 Book Your Badminton Court</h1>
          <p>
            Choose a date and an available time slot.
          </p>

          <div className="booking-date">
            <label htmlFor="booking-date">
              Select Booking Date
            </label>

            <input
              id="booking-date"
              type="date"
              value={date}
              min={new Date().toLocaleDateString("en-CA")}
              disabled={booking}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>

          <h2>Available Time Slots</h2>

          {loading ? (
            <p>Loading available slots...</p>
          ) : slots.length === 0 ? (
            <p>No time slots found for this date.</p>
          ) : (
            <div className="booking-slots">
              {slots.map((slot) => {
                const available = Boolean(slot.is_available);

                return (
                  <button
                    key={slot.id}
                    type="button"
                    disabled={!available || booking || !!success}
                    onClick={() => setSelected(slot.id)}
                    className={`slot-button ${
                      selected === slot.id ? "selected" : ""
                    }`}
                  >
                    {slot.start_time} – {slot.end_time}
                    <small>
                      {available ? "Available" : "Booked"}
                    </small>
                  </button>
                );
              })}
            </div>
          )}

          {chosenSlot && !success && (
            <div className="booking-summary">
              <h3>Booking Summary</h3>

              <p>
                <strong>Court ID:</strong> {courtId}
              </p>
              <p>
                <strong>Date:</strong> {date}
              </p>
              <p>
                <strong>Time:</strong>{" "}
                {chosenSlot.start_time} –{" "}
                {chosenSlot.end_time}
              </p>

              <button
                className="confirm-booking-btn"
                type="button"
                disabled={booking}
                onClick={confirmBooking}
              >
                {booking
                  ? "Confirming Booking..."
                  : "Confirm Booking →"}
              </button>
            </div>
          )}

          {error && (
            <p className="auth-message error" role="alert">
              {error}
            </p>
          )}

          {success && (
            <div className="booking-success" role="status">
              <h2>✅ Booking Confirmed!</h2>
              <p>{success}</p>
              <p>Booking ID: #{bookingId}</p>

              <Link href="/dashboard">
                Go to Dashboard →
              </Link>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
