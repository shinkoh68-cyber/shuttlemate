
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "../../lib/auth";
import pool from "../../lib/db";

import LogoutButton from "../dashboard/LogoutButton";
import OwnerCourtManager from "./OwnerCourtManager";
import OwnerBookings from "./OwnerBookings";

// Next.js Cache Components support
export const instant = false;

type CountRow = {
  total: number;
};

export default async function OwnerPage() {
  // 1. Verify logged-in user
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  // 2. Check owner role
  if (user.role !== "owner") {
    if (user.role === "admin") {
      redirect("/admin");
    }

    redirect("/dashboard");
  }

  // 3. Count owner's courts
  const [courtRows] = (await pool.query(
    `SELECT COUNT(*) AS total
     FROM courts
     WHERE owner_id = ?`,
    [user.id]
  )) as [CountRow[], unknown];

  // 4. Count all bookings for owner's courts
  const [bookingRows] = (await pool.query(
    `SELECT COUNT(*) AS total
     FROM bookings b
     JOIN courts c ON b.court_id = c.id
     WHERE c.owner_id = ?`,
    [user.id]
  )) as [CountRow[], unknown];

  // 5. Count confirmed bookings
  const [confirmedRows] = (await pool.query(
    `SELECT COUNT(*) AS total
     FROM bookings b
     JOIN courts c ON b.court_id = c.id
     WHERE c.owner_id = ?
       AND b.status = 'confirmed'`,
    [user.id]
  )) as [CountRow[], unknown];

  const totalCourts = Number(courtRows[0]?.total ?? 0);
  const totalBookings = Number(bookingRows[0]?.total ?? 0);
  const confirmedBookings = Number(
    confirmedRows[0]?.total ?? 0
  );

  return (
    <main className="booking-page">
      <div className="dashboard-wrapper">

        {/* Dashboard Header */}
        <div className="dashboard-header">
          <div>
            <span className="dashboard-label">
              SHUTTLEMATE COURT OWNER PORTAL
            </span>

            <h1>Owner Dashboard 🏸</h1>

            <p>
              Welcome, {user.fullname}. Manage your
              badminton courts and reservations.
            </p>
          </div>

          <LogoutButton />
        </div>

        {/* Dashboard Statistics */}
        <section className="admin-stats">
          <div className="admin-stat-card">
            <span>My Courts</span>
            <strong>{totalCourts}</strong>
          </div>

          <div className="admin-stat-card">
            <span>Total Bookings</span>
            <strong>{totalBookings}</strong>
          </div>

          <div className="admin-stat-card">
            <span>Confirmed Bookings</span>
            <strong>{confirmedBookings}</strong>
          </div>
        </section>

        {/* Manage Own Courts */}
        <OwnerCourtManager />

        {/* View Own Court Bookings */}
        <OwnerBookings />

        {/* Bottom Navigation */}
        <div className="owner-bottom-navigation">
          <Link href="/">
            ← Back to Homepage
          </Link>
        </div>

      </div>
    </main>
  );
}
