
import Link from "next/link";
import { redirect } from "next/navigation";

import { getCurrentUser } from "../../lib/auth";
import pool from "../../lib/db";

import LogoutButton from "../dashboard/LogoutButton";
import CourtManager from "./CourtManager";
import UserManager from "./UserManager";
import AdminBookings from "./AdminBookings";

// For the existing Next.js Cache Components setup
export const instant = false;

type CountRow = {
  total: number;
};

export default async function AdminPage() {
  // Verify login
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  // Role-Based Access Control
  if (user.role !== "admin") {
    if (user.role === "owner") {
      redirect("/owner");
    }

    redirect("/dashboard");
  }

  // Dashboard statistics
  const [
    [userRows],
    [courtRows],
    [bookingRows],
  ] = await Promise.all([
    pool.query(
      "SELECT COUNT(*) AS total FROM users"
    ),
    pool.query(
      "SELECT COUNT(*) AS total FROM courts"
    ),
    pool.query(
      "SELECT COUNT(*) AS total FROM bookings"
    ),
  ]) as [
    [CountRow[], unknown],
    [CountRow[], unknown],
    [CountRow[], unknown]
  ];

  const totalUsers = Number(
    userRows[0]?.total ?? 0
  );

  const totalCourts = Number(
    courtRows[0]?.total ?? 0
  );

  const totalBookings = Number(
    bookingRows[0]?.total ?? 0
  );

  return (
    <main className="booking-page">
      <div className="dashboard-wrapper">

        {/* Header */}
        <header className="dashboard-header">
          <div>
            <span className="dashboard-label">
              SHUTTLEMATE ADMIN PORTAL
            </span>

            <h1>Admin Dashboard 🛡️</h1>

            <p>
              Welcome, {user.fullname}.
              Manage badminton courts, users,
              owners, and bookings.
            </p>
          </div>

          <LogoutButton />
        </header>

        {/* Main statistics */}
        <section className="admin-stats">
          <div className="admin-stat-card">
            <span>Total Users</span>
            <strong>{totalUsers}</strong>
          </div>

          <div className="admin-stat-card">
            <span>Total Courts</span>
            <strong>{totalCourts}</strong>
          </div>

          <div className="admin-stat-card">
            <span>Total Bookings</span>
            <strong>{totalBookings}</strong>
          </div>
        </section>

        {/* Add, Edit and Delete Courts */}
        <CourtManager />

        {/* Registered Users and Court Ownership */}
        <UserManager />

        {/* All Booking Records */}
        <AdminBookings />

        {/* Navigation */}
        <footer className="owner-bottom-navigation">
          <Link href="/">
            ← Back to ShuttleMate Homepage
          </Link>
        </footer>

      </div>
    </main>
  );
}
