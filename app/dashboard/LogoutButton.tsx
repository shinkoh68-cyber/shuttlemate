
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LogoutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);

    try {
      const response = await fetch("/api/logout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Logout failed");
      }

      router.replace("/login");
      router.refresh();
    } catch {
      alert("Unable to log out. Please try again.");
      setLoading(false);
    }
  }

  return (
    <button
      className="dashboard-logout"
      onClick={handleLogout}
      disabled={loading}
    >
      {loading ? "Logging Out..." : "Log Out"}
    </button>
  );
}
