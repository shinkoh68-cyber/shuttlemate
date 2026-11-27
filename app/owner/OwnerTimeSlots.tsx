
"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";

type Slot = {
  id: number;
  court_id: number;
  slot_date: string;
  start_time: string;
  end_time: string;
  is_available: number | boolean;
};

type Props = {
  courtId: number;
};

function todayInThailand() {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

async function parseResponse(response: Response) {
  const contentType =
    response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    throw new Error(
      `API returned ${response.status}. Check the route file.`
    );
  }

  return response.json();
}

export default function OwnerTimeSlots({ courtId }: Props) {
  const [open, setOpen] = useState(false);
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");

  const [slots, setSlots] = useState<Slot[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(
    null
  );

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const today = todayInThailand();

  const loadSlots = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch(
        `/api/owner/slots?courtId=${courtId}`,
        { cache: "no-store" }
      );

      const data = await parseResponse(response);

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Failed to load time slots"
        );
      }

      setSlots(data.slots);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load time slots"
      );
    } finally {
      setLoading(false);
    }
  }, [courtId]);

  useEffect(() => {
    if (!open) return;
    void loadSlots();
  }, [open, loadSlots]);

  async function addSlot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving || deletingId !== null) return;

    setError("");
    setSuccess("");

    if (!date || date < today) {
      setError("Please select today or a future date.");
      return;
    }

    if (endTime <= startTime) {
      setError("End time must be after start time.");
      return;
    }

    setSaving(true);

    try {
      const response = await fetch("/api/owner/slots", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          courtId,
          date,
          startTime,
          endTime,
        }),
      });

      const data = await parseResponse(response);

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Failed to create time slot"
        );
      }

      setSuccess("Time slot created successfully!");

      await loadSlots();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to create time slot"
      );
    } finally {
      setSaving(false);
    }
  }

  async function deleteSlot(slot: Slot) {
    if (saving || deletingId !== null) return;

    const confirmed = window.confirm(
      `Delete time slot?\n\n` +
      `Date: ${slot.slot_date}\n` +
      `Time: ${slot.start_time} - ${slot.end_time}\n\n` +
      `This action cannot be undone.`
    );

    if (!confirmed) return;

    setDeletingId(slot.id);
    setError("");
    setSuccess("");

    try {
      const response = await fetch(
        `/api/owner/slots/${slot.id}`,
        { method: "DELETE" }
      );

      const data = await parseResponse(response);

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Failed to delete time slot"
        );
      }

      setSlots((previous) =>
        previous.filter((item) => item.id !== slot.id)
      );

      setSuccess("Time slot deleted successfully!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete time slot"
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section className="owner-slots-section">
      <button
        type="button"
        className="owner-slots-toggle"
        aria-expanded={open}
        onClick={() => setOpen((previous) => !previous)}
      >
        📅 {open ? "Hide Time Slots" : "Manage Time Slots"}
      </button>

      {open && (
        <div className="owner-slots-panel">
          <h3>Manage Time Slots</h3>
          <p>
            Add and manage available playing times for
            this court.
          </p>

          <form
            className="owner-slots-form"
            onSubmit={addSlot}
          >
            <div className="owner-form-field">
              <label htmlFor={`slot-date-${courtId}`}>
                Booking Date
              </label>
              <input
                id={`slot-date-${courtId}`}
                type="date"
                min={today}
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div className="owner-slots-times">
              <div className="owner-form-field">
                <label htmlFor={`slot-start-${courtId}`}>
                  Start Time
                </label>
                <input
                  id={`slot-start-${courtId}`}
                  type="time"
                  required
                  value={startTime}
                  onChange={(e) =>
                    setStartTime(e.target.value)
                  }
                />
              </div>

              <div className="owner-form-field">
                <label htmlFor={`slot-end-${courtId}`}>
                  End Time
                </label>
                <input
                  id={`slot-end-${courtId}`}
                  type="time"
                  required
                  value={endTime}
                  onChange={(e) =>
                    setEndTime(e.target.value)
                  }
                />
              </div>
            </div>

            <button
              type="submit"
              className="owner-save-button"
              disabled={saving || deletingId !== null}
            >
              {saving
                ? "Adding Slot..."
                : "+ Add Time Slot"}
            </button>
          </form>

          {error && (
            <p className="auth-message error" role="alert">
              {error}
            </p>
          )}

          {success && (
            <p className="auth-message success" role="status">
              {success}
            </p>
          )}

          <div className="owner-slot-list">
            <div className="owner-slot-list-heading">
              <h3>Existing Time Slots ({slots.length})</h3>

              <button
                type="button"
                className="owner-slot-refresh"
                disabled={loading || saving || deletingId !== null}
                onClick={() => {
                  setError("");
                  setSuccess("");
                  void loadSlots();
                }}
              >
                Refresh
              </button>
            </div>

            {loading ? (
              <p>Loading time slots...</p>
            ) : slots.length === 0 ? (
              <p>No time slots created yet.</p>
            ) : (
              slots.map((slot) => {
                const available = Boolean(slot.is_available);

                return (
                  <div
                    key={slot.id}
                    className="owner-slot-row"
                  >
                    <div>
                      <strong>{slot.slot_date}</strong>
                      <p>
                        {slot.start_time} – {slot.end_time}
                      </p>
                      <small>Slot #{slot.id}</small>
                    </div>

                    <div className="owner-slot-actions">
                      <span
                        className={
                          available
                            ? "owner-slot-available"
                            : "owner-slot-booked"
                        }
                      >
                        {available
                          ? "Available"
                          : "Unavailable"}
                      </span>

                      {available && (
                        <button
                          type="button"
                          className="owner-slot-delete"
                          disabled={
                            deletingId !== null || saving
                          }
                          onClick={() => deleteSlot(slot)}
                        >
                          {deletingId === slot.id
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </section>
  );
}
