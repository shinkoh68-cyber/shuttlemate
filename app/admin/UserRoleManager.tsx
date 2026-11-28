
"use client";

import {
  useCallback,
  useEffect,
  useState,
} from "react";

type User = {
  id: number;
  fullname: string;
  email: string;
  role: string;
};

export default function UserRoleManager() {
  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserId, setSelectedUserId] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Load users from the existing Admin API.
  const loadUsers = useCallback(async () => {
    try {
      setLoading(true);

      const response = await fetch("/api/admin/users", {
        cache: "no-store",
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Failed to load users"
        );
      }

      const userList = Array.isArray(data.users)
        ? data.users
        : [];

      setUsers(userList);
      setError("");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load users"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const players = users.filter(
    (user) => user.role === "player"
  );

  const owners = users.filter(
    (user) => user.role === "owner"
  );

  const selectedPlayer = players.find(
    (user) => String(user.id) === selectedUserId
  );

  async function handleChangeRole() {
    if (!selectedPlayer || saving) return;

    const confirmed = window.confirm(
      `Promote ${selectedPlayer.fullname} to Court Owner?\n\n` +
      `Email: ${selectedPlayer.email}`
    );

    if (!confirmed) return;

    setSaving(true);
    setError("");
    setMessage("");

    try {
      const response = await fetch(
        "/api/admin/users/change-role",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            userId: selectedPlayer.id,
            newRole: "owner",
          }),
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Failed to change user role"
        );
      }

      setSelectedUserId("");
      await loadUsers();

      setMessage(
        `${selectedPlayer.fullname} is now a Court Owner!`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update role"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="admin-manager">
      <section className="admin-management-panel">
        <div className="admin-manager-heading">
          <span>USER ROLE MANAGEMENT</span>

          <h2>Change User Role</h2>

          <p>
            Promote registered players to Court Owners.
          </p>
        </div>

        <div
          className="admin-form-grid"
          style={{ marginTop: "20px" }}
        >
          <div className="admin-form-field">
            <label htmlFor="role-user">
              Select Player Account
            </label>

            <select
              id="role-user"
              value={selectedUserId}
              onChange={(event) => {
                setSelectedUserId(event.target.value);
                setMessage("");
                setError("");
              }}
              disabled={loading || saving}
              style={{
                width: "100%",
                padding: "13px",
                borderRadius: "10px",
                background: "#102638",
                color: "#ffffff",
                border: "1px solid #28465a",
              }}
            >
              <option value="">
                -- Select a Player --
              </option>

              {players.map((user) => (
                <option
                  key={user.id}
                  value={String(user.id)}
                >
                  {user.fullname} ({user.email})
                </option>
              ))}
            </select>
          </div>

          <div className="admin-form-field">
            <label htmlFor="new-role">
              New Role
            </label>

            <input
              id="new-role"
              type="text"
              value="Court Owner"
              readOnly
            />
          </div>
        </div>

        {selectedPlayer && (
          <div
            style={{
              background: "#102638",
              border: "1px solid #28465a",
              padding: "16px",
              borderRadius: "12px",
              marginTop: "15px",
            }}
          >
            <p>
              <strong>Name:</strong>{" "}
              {selectedPlayer.fullname}
            </p>

            <p>
              <strong>Email:</strong>{" "}
              {selectedPlayer.email}
            </p>

            <p>
              <strong>Current Role:</strong> Player
            </p>

            <p>
              <strong>New Role:</strong> Court Owner
            </p>
          </div>
        )}

        <div
          className="admin-form-actions"
          style={{ marginTop: "20px" }}
        >
          <button
            type="button"
            className="admin-add-button"
            onClick={handleChangeRole}
            disabled={
              !selectedPlayer || saving || loading
            }
          >
            {saving
              ? "Updating Role..."
              : "Change to Court Owner"}
          </button>

          <button
            type="button"
            className="admin-cancel-edit"
            onClick={() => void loadUsers()}
            disabled={saving || loading}
          >
            Refresh Users
          </button>
        </div>

        {loading && <p>Loading users...</p>}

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

      <section className="admin-management-panel">
        <div className="admin-manager-heading">
          <span>REGISTERED OWNERS</span>

          <h2>Court Owners ({owners.length})</h2>
        </div>

        {owners.length === 0 ? (
          <p>No Court Owners found.</p>
        ) : (
          <div className="admin-table-scroll">
            <table className="admin-courts-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Full Name</th>
                  <th>Email</th>
                  <th>Role</th>
                </tr>
              </thead>

              <tbody>
                {owners.map((user) => (
                  <tr key={user.id}>
                    <td>#{user.id}</td>
                    <td>
                      <strong>{user.fullname}</strong>
                    </td>
                    <td>{user.email}</td>
                    <td>Owner</td>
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
