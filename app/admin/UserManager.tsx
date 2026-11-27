
"use client";

import { useCallback, useEffect, useState } from "react";

type User = {
  id: number;
  fullname: string;
  email: string;
  role: "admin" | "owner" | "player";
};

type Court = {
  id: number;
  name: string;
  location: string;
  owner_id: number | null;
};

async function readResponse(response: Response) {
  const contentType =
    response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    throw new Error(
      `API error ${response.status}. Check the route path.`
    );
  }

  return response.json();
}

export default function UserManager() {
  const [users, setUsers] = useState<User[]>([]);
  const [courts, setCourts] = useState<Court[]>([]);

  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<number | null>(
    null
  );

  const [selectedOwners, setSelectedOwners] = useState<
    Record<number, string>
  >({});

  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);

    try {
      const [userResponse, courtResponse] =
        await Promise.all([
          fetch("/api/admin/users", {
            cache: "no-store",
          }),
          fetch("/api/admin/courts", {
            cache: "no-store",
          }),
        ]);

      const userData = await readResponse(userResponse);
      const courtData = await readResponse(courtResponse);

      if (!userResponse.ok || !userData.success) {
        throw new Error(
          userData.error || "Failed to load users"
        );
      }

      if (!courtResponse.ok || !courtData.success) {
        throw new Error(
          courtData.error || "Failed to load courts"
        );
      }

      setUsers(userData.users);
      setCourts(courtData.courts);

      const selections: Record<number, string> = {};

      for (const court of courtData.courts as Court[]) {
        selections[court.id] =
          court.owner_id === null
            ? ""
            : String(court.owner_id);
      }

      setSelectedOwners(selections);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load management data"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const owners = users.filter(
    (user) => user.role === "owner"
  );

  async function assignOwner(courtId: number) {
    if (savingId !== null) return;

    setSavingId(courtId);
    setError("");
    setMessage("");

    const selection = selectedOwners[courtId] ?? "";
    const ownerId =
      selection === "" ? null : Number(selection);

    try {
      const response = await fetch(
        `/api/admin/courts/${courtId}/owner`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ ownerId }),
        }
      );

      const data = await readResponse(response);

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Failed to assign owner"
        );
      }

      setMessage(data.message);
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to update court owner"
      );
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className="admin-user-manager">
      <section className="admin-management-panel">
        <div className="admin-manager-heading">
          <span>ACCOUNT MANAGEMENT</span>
          <h2>Registered Users</h2>
          <p>
            View all registered ShuttleMate accounts.
          </p>
        </div>

        {loading ? (
          <p>Loading users...</p>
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
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>#{user.id}</td>
                    <td>{user.fullname}</td>
                    <td>{user.email}</td>
                    <td>
                      <span
                        className={`admin-user-role ${user.role}`}
                      >
                        {user.role.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="admin-management-panel">
        <div className="admin-manager-heading">
          <span>COURT OWNERSHIP</span>
          <h2>Assign Court Owners</h2>
          <p>
            Select an owner account for each court.
          </p>
        </div>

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

        {loading ? (
          <p>Loading courts...</p>
        ) : courts.length === 0 ? (
          <p>No courts found.</p>
        ) : (
          <div className="admin-owner-list">
            {courts.map((court) => (
              <div
                key={court.id}
                className="admin-owner-row"
              >
                <div>
                  <strong>{court.name}</strong>
                  <p>
                    #{court.id} · {court.location}
                  </p>
                </div>

                <div className="admin-owner-controls">
                  <select
                    aria-label={`Owner for ${court.name}`}
                    value={
                      selectedOwners[court.id] ?? ""
                    }
                    onChange={(event) =>
                      setSelectedOwners((previous) => ({
                        ...previous,
                        [court.id]: event.target.value,
                      }))
                    }
                    disabled={savingId !== null}
                  >
                    <option value="">
                      Unassigned
                    </option>

                    {owners.map((owner) => (
                      <option
                        key={owner.id}
                        value={owner.id}
                      >
                        {owner.fullname}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    className="admin-add-button"
                    disabled={savingId !== null}
                    onClick={() =>
                      assignOwner(court.id)
                    }
                  >
                    {savingId === court.id
                      ? "Saving..."
                      : "Save Owner"}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
