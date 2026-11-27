
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

type User = {
  id: number;
  fullname: string;
  email: string;
  role: "admin" | "owner" | "player";
};

export default function AuthNav() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    let active = true;

    async function checkLogin() {
      try {
        const response = await fetch("/api/me", {
          cache: "no-store",
        });

        if (!response.ok) return;

        const data = await response.json();

        if (active && data.success) {
          setUser(data.user);
        }
      } catch {
        // Treat connection errors as unauthenticated.
      } finally {
        if (active) setLoading(false);
      }
    }

    checkLogin();

    return () => {
      active = false;
    };
  }, []);

  async function logout() {
    setLoggingOut(true);

    try {
      const response = await fetch("/api/logout", {
        method: "POST",
      });

      if (!response.ok) {
        throw new Error("Logout failed");
      }

      setUser(null);
      router.refresh();
    } catch {
      alert("Logout failed. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  const dashboardUrl =
    user?.role === "admin"
      ? "/admin"
      : user?.role === "owner"
      ? "/owner"
      : "/dashboard";

  if (loading) {
    return <div className="home-auth-nav">Checking session...</div>;
  }

  return (
    <nav className="home-auth-nav">
      {user ? (
        <>
          <span className="home-auth-user">
            Hi, {user.fullname}
          </span>

          <Link href={dashboardUrl} className="home-auth-login">
            Dashboard
          </Link>

          <button
            type="button"
            className="home-auth-logout"
            onClick={logout}
            disabled={loggingOut}
          >
            {loggingOut ? "Logging out..." : "Logout"}
          </button>
        </>
      ) : (
        <>
          <Link href="/login" className="home-auth-login">
            Login
          </Link>

          <Link href="/register" className="home-auth-register">
            Register
          </Link>
        </>
      )}
    </nav>
  );
}
