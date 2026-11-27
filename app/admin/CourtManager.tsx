
"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";

type Court = {
  id: number;
  name: string;
  location: string;
  price_per_hour: number | string;
  image_url: string | null;
  description: string | null;
  owner_id: number | null;
  owner_name: string | null;
};

type CourtForm = {
  name: string;
  location: string;
  price_per_hour: string;
  image_url: string;
  description: string;
};

const emptyForm: CourtForm = {
  name: "",
  location: "",
  price_per_hour: "",
  image_url: "",
  description: "",
};

export default function CourtManager() {
  const [courts, setCourts] = useState<Court[]>([]);
  const [form, setForm] = useState<CourtForm>(emptyForm);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load courts from MySQL
  const loadCourts = useCallback(async () => {
    setLoading(true);

    try {
      const response = await fetch("/api/admin/courts", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || "Failed to load courts");
      }

      setCourts(data.courts);
      setError("");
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

  function updateField(
    field: keyof CourtForm,
    value: string
  ) {
    setForm((current) => ({
      ...current,
      [field]: value,
    }));
  }

  // Edit selected court
  function startEditing(court: Court) {
    setEditingId(court.id);
    setError("");
    setMessage("");

    setForm({
      name: court.name,
      location: court.location,
      price_per_hour: String(court.price_per_hour),
      image_url: court.image_url || "",
      description: court.description || "",
    });

    document
      .getElementById("court-form-section")
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
  }

  function cancelEditing() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setMessage("");
  }

  // Add or update a court
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");
    setMessage("");

    const isEditing = editingId !== null;

    try {
      const url = isEditing
        ? `/api/admin/courts/${editingId}`
        : "/api/admin/courts";

      const response = await fetch(url, {
        method: isEditing ? "PATCH" : "POST",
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
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error ||
            (isEditing
              ? "Failed to update court"
              : "Failed to add court")
        );
      }

      setEditingId(null);
      setForm(emptyForm);

      await loadCourts();

      setMessage(
        isEditing
          ? "Court updated successfully!"
          : "Court added successfully!"
      );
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

  // Delete a court
  async function deleteCourt(court: Court) {
    const confirmed = window.confirm(
      `Delete "${court.name}"?\n\n` +
        "This action cannot be undone.\n" +
        "Courts with bookings or time slots cannot be deleted."
    );

    if (!confirmed) return;

    setDeletingId(court.id);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        `/api/admin/courts/${court.id}`,
        { method: "DELETE" }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Failed to delete court"
        );
      }

      if (editingId === court.id) {
        setEditingId(null);
        setForm(emptyForm);
      }

      await loadCourts();
      setMessage("Court deleted successfully!");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete court"
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="admin-manager">
      {/* Add/Edit Court Form */}
      <section
        id="court-form-section"
        className="admin-management-panel"
      >
        <div className="admin-manager-heading">
          <span>
            {editingId !== null
              ? "EDIT COURT"
              : "COURT MANAGEMENT"}
          </span>

          <h2>
            {editingId !== null
              ? `Edit Court #${editingId}`
              : "Add New Badminton Court"}
          </h2>

          <p>
            {editingId !== null
              ? "Update the information of this court."
              : "Register a new badminton venue in ShuttleMate."}
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="admin-court-form"
        >
          <div className="admin-form-grid">
            <div className="admin-form-field">
              <label htmlFor="court-name">
                Court Name *
              </label>
              <input
                id="court-name"
                type="text"
                required
                maxLength={150}
                placeholder="e.g. Smash Arena"
                value={form.name}
                onChange={(e) =>
                  updateField("name", e.target.value)
                }
              />
            </div>

            <div className="admin-form-field">
              <label htmlFor="court-location">
                Location *
              </label>
              <input
                id="court-location"
                type="text"
                required
                maxLength={255}
                placeholder="e.g. Rangsit, Pathum Thani"
                value={form.location}
                onChange={(e) =>
                  updateField("location", e.target.value)
                }
              />
            </div>

            <div className="admin-form-field">
              <label htmlFor="court-price">
                Price per Hour (THB) *
              </label>
              <input
                id="court-price"
                type="number"
                required
                min="0.01"
                max="99999999.99"
                step="0.01"
                placeholder="200"
                value={form.price_per_hour}
                onChange={(e) =>
                  updateField(
                    "price_per_hour",
                    e.target.value
                  )
                }
              />
            </div>

            <div className="admin-form-field">
              <label htmlFor="court-image">
                Image URL
              </label>
              <input
                id="court-image"
                type="url"
                placeholder="https://example.com/court.jpg"
                value={form.image_url}
                onChange={(e) =>
                  updateField("image_url", e.target.value)
                }
              />
            </div>
          </div>

          <div className="admin-form-field">
            <label htmlFor="court-description">
              Description
            </label>
            <textarea
              id="court-description"
              rows={4}
              placeholder="Describe the court facilities..."
              value={form.description}
              onChange={(e) =>
                updateField("description", e.target.value)
              }
            />
          </div>

          <div className="admin-form-actions">
            <button
              type="submit"
              className="admin-add-button"
              disabled={saving || deletingId !== null}
            >
              {saving
                ? "Saving..."
                : editingId !== null
                ? "Save Changes"
                : "+ Add New Court"}
            </button>

            {editingId !== null && (
              <button
                type="button"
                className="admin-cancel-edit"
                onClick={cancelEditing}
                disabled={saving}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>

        {message && (
          <p
            className="auth-message success"
            role="status"
          >
            {message}
          </p>
        )}

        {error && (
          <p
            className="auth-message error"
            role="alert"
          >
            {error}
          </p>
        )}
      </section>

      {/* All Courts Table */}
      <section className="admin-management-panel">
        <div className="admin-manager-heading">
          <span>ALL VENUES</span>
          <h2>Manage Courts</h2>
          <p>
            {courts.length} badminton courts registered
          </p>
        </div>

        {loading ? (
          <p>Loading courts...</p>
        ) : courts.length === 0 ? (
          <p>No courts found.</p>
        ) : (
          <div className="admin-table-scroll">
            <table className="admin-courts-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Court Name</th>
                  <th>Location</th>
                  <th>Price / Hour</th>
                  <th>Owner</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {courts.map((court) => (
                  <tr key={court.id}>
                    <td>#{court.id}</td>

                    <td>
                      <strong>{court.name}</strong>
                    </td>

                    <td>{court.location}</td>

                    <td>
                      ฿
                      {Number(
                        court.price_per_hour
                      ).toFixed(2)}
                    </td>

                    <td>
                      {court.owner_name || "Unassigned"}
                    </td>

                    <td>
                      <div className="admin-table-actions">
                        <button
                          type="button"
                          className="admin-edit-btn"
                          onClick={() => startEditing(court)}
                          disabled={saving || deletingId !== null}
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          className="admin-delete-btn"
                          onClick={() => deleteCourt(court)}
                          disabled={saving || deletingId !== null}
                        >
                          {deletingId === court.id
                            ? "Deleting..."
                            : "Delete"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
