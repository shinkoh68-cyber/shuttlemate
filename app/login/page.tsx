
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

type UserRole = "admin" | "owner" | "player";

type LoginResponse = {
  success: boolean;
  message?: string;
  error?: string;
  user?: {
    id: number;
    fullname: string;
    email: string;
    role: UserRole;
  };
};

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(
    event: React.FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "same-origin",
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data: LoginResponse = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.error || "Unable to sign in."
        );
      }

      if (!data.user) {
        throw new Error("User information is missing.");
      }

      // Redirect based on the authenticated user's role
      const role = data.user.role;

      if (role === "admin") {
        router.replace("/admin");
      } else if (role === "owner") {
        router.replace("/owner");
      } else if (role === "player") {
        router.replace("/dashboard");
      } else {
        throw new Error("Unknown account role.");
      }

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Login failed. Please try again."
      );
      setLoading(false);
    }
  }

  return (
    <main className="booking-page">
      <div className="auth-wrapper">

        {/* Back to homepage */}
        <Link href="/" className="booking-back">
          ← Back to ShuttleMate
        </Link>

        {/* Heading */}
        <header className="auth-heading">
          <span>WELCOME BACK</span>

          <h1>Sign In to ShuttleMate</h1>

          <p>
            Login to manage your badminton courts,
            bookings, and account.
          </p>
        </header>

        {/* Login Card */}
        <section className="auth-panel">
          <form onSubmit={handleSubmit}>

            {/* Email */}
            <label htmlFor="email">
              Email Address
            </label>

            <input
              id="email"
              type="email"
              placeholder="you@example.com"
              autoComplete="email"
              required
              maxLength={255}
              value={email}
              onChange={(event) =>
                setEmail(event.target.value)
              }
            />

            {/* Password */}
            <label htmlFor="password">
              Password
            </label>

            <input
              id="password"
              type="password"
              placeholder="Enter your password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) =>
                setPassword(event.target.value)
              }
            />

            {/* Submit */}
            <button
              type="submit"
              className="auth-submit"
              disabled={loading}
            >
              {loading
                ? "Signing In..."
                : "Sign In →"}
            </button>
          </form>

          {/* Error Message */}
          {error && (
            <p
              className="auth-message error"
              role="alert"
            >
              {error}
            </p>
          )}

          {/* Register Link */}
          <div className="auth-bottom">
            Don't have an account?{" "}

            <Link
              href="/register"
              style={{
                color: "#34d399",
                fontWeight: 700,
                textDecoration: "none",
              }}
            >
              Create Account
            </Link>
          </div>
        </section>

        {/* Footer */}
        <p
          style={{
            textAlign: "center",
            color: "#718d9f",
            fontSize: "12px",
            marginTop: "30px",
          }}
        >
          © 2026 ShuttleMate · DIT205 Web Application
        </p>
      </div>
    </main>
  );
}
