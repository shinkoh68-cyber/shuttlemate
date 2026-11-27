
"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import OwnerTimeSlots from "./OwnerTimeSlots";

type Court = {
  id: number;
  name: string;
  location: string;
  price_per_hour: number | string;
  image_url: string | null;
  description: string | null;
};

type CourtForm = {
  name: string;
  location: string;
  price_per_hour: string;
  image_url: string;
  description: string;
};

export default function OwnerCourtManager() {
  const [courts, setCourts] = useState<Court[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [form, setForm] = useState<CourtForm>({
    name: "",
    location: "",
    price_per_hour: "",
    image_url: "",
    description: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadCourts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/owner/courts", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Failed to load your courts"
        );
      }

      setCourts(data.courts);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load courts"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCourts();
  }, [loadCourts]);

  function startEditing(court: Court) {
    setEditingId(court.id);
    setMessage("");
    setError("");

    setForm({
      name: court.name,
      location: court.location,
      price_per_hour: String(court.price_per_hour),
      image_url: court.image_url || "",
      description: court.description || "",
    });
  }

  function cancelEditing() {
    setEditingId(null);
    setMessage("");
    setError("");
  }

  function updateField(
    field: keyof CourtForm,
    value: string
  ) {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  }

  async function saveCourt(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (editingId === null || saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/owner/courts/${editingId}`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: form.name.trim(),
            location: form.location.trim(),
            price_per_hour: Number(form.price_per_hour),
            image_url: form.image_url.trim(),
            description: form.description.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Failed to update court"
        );
      }

      setEditingId(null);
      await loadCourts();
      setMessage("Court updated successfully!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save court"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="owner-manager">
      <section className="owner-section-heading">
        <span>YOUR BADMINTON VENUES</span>
        <h2>My Courts</h2>
        <p>
          Manage court information and available
          booking times.
        </p>
      </section>

      {message && (
        <p className="auth-message success" role="status">
          {message}
        </p>
      )}

      {error && (
        <p className="auth-message error" role="alert">
          {error}
        </p>
      )}

      {loading ? (
        <div className="owner-empty-state">
          Loading your courts...
        </div>
      ) : courts.length === 0 ? (
        <div className="owner-empty-state">
          <h3>No courts assigned</h3>
          <p>
            Contact the administrator to assign
            a court to your account.
          </p>
        </div>
      ) : (
        <div className="owner-manage-grid">
          {courts.map((court) => (
            <article
              key={court.id}
              className="owner-manage-card"
            >
              <div className="owner-card-heading">
                <div>
                  <span className="owner-court-id">
                    COURT #{court.id}
                  </span>

                  <h3>{court.name}</h3>

                  <p>📍 {court.location}</p>
                </div>

                <span className="owner-price-badge">
                  ฿{Number(court.price_per_hour).toFixed(2)}/hr
                </span>
              </div>

              {court.image_url && (
                <img
                  className="owner-court-image"
                  src={court.image_url}
                  alt={court.name}
                />
              )}

              <p className="owner-court-description">
                {court.description ||
                  "No description available."}
              </p>

              <div className="owner-card-actions">
                <button
                  type="button"
                  className="owner-edit-button"
                  disabled={saving}
                  onClick={() => startEditing(court)}
                >
                  ✏️ Edit Court
                </button>

                <Link
                  href={`/book/${court.id}`}
                  className="owner-view-button"
                >
                  View Booking Page →
                </Link>
              </div>

              {/* Owner time slot form */}
              <OwnerTimeSlots courtId={court.id} />

              {/* Edit court form */}
              {editingId === court.id && (
                <form
                  onSubmit={saveCourt}
                  className="owner-edit-form"
                >
                  <h3>Edit Court Information</h3>

                  <div className="owner-form-grid">
                    <div className="owner-form-field">
                      <label htmlFor={`name-${court.id}`}>
                        Court Name
                      </label>

                      <input
                        id={`name-${court.id}`}
                        required
                        maxLength={150}
                        value={form.name}
                        onChange={(e) =>
                          updateField("name", e.target.value)
                        }
                      />
                    </div>

                    <div className="owner-form-field">
                      <label htmlFor={`location-${court.id}`}>
                        Location
                      </label>

                      <input
                        id={`location-${court.id}`}
                        required
                        maxLength={255}
                        value={form.location}
                        onChange={(e) =>
                          updateField(
                            "location",
                            e.target.value
                          )
                        }
                      />
                    </div>

                    <div className="owner-form-field">
                      <label htmlFor={`price-${court.id}`}>
                        Hourly Price (THB)
                      </label>

                      <input
                        id={`price-${court.id}`}
                        type="number"
                        required
                        min="0.01"
                        max="99999999.99"
                        step="0.01"
                        value={form.price_per_hour}
                        onChange={(e) =>
                          updateField(
                            "price_per_hour",
                            e.target.value
                          )
                        }
                      />
                    </div>

                    <div className="owner-form-field">
                      <label htmlFor={`image-${court.id}`}>
                        Image URL
                      </label>

                      <input
                        id={`image-${court.id}`}
                        type="url"
                        placeholder="https://example.com/court.jpg"
                        value={form.image_url}
                        onChange={(e) =>
                          updateField(
                            "image_url",
                            e.target.value
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="owner-form-field">
                    <label htmlFor={`desc-${court.id}`}>
                      Description
                    </label>

                    <textarea
                      id={`desc-${court.id}`}
                      rows={4}
                      value={form.description}
                      onChange={(e) =>
                        updateField(
                          "description",
                          e.target.value
                        )
                      }
                    />
                  </div>

                  <div className="owner-form-actions">
                    <button
                      type="submit"
                      className="owner-save-button"
                      disabled={saving}
                    >
                      {saving
                        ? "Saving..."
                        : "Save Changes"}
                    </button>

                    <button
                      type="button"
                      className="owner-cancel-button"
                      onClick={cancelEditing}
                      disabled={saving}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
