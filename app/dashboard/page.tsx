
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "../../lib/auth";
import LogoutButton from "./LogoutButton";

export const instant = false;

export default async function PlayerDashboard() {
  // Check logged-in user
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  // Role-Based Access Control
  if (user.role === "admin") {
    redirect("/admin");
  }

  if (user.role === "owner") {
    redirect("/owner");
  }

  if (user.role !== "player") {
    redirect("/login");
  }

  return (
    <main className="booking-page">
      <div className="dashboard-wrapper">

        {/* Dashboard Header */}
        <header className="dashboard-header">
          <div>
            <span className="dashboard-label">
              SHUTTLEMATE PLAYER PORTAL
            </span>

            <h1>Player Dashboard 🏸</h1>

            <p>
              Welcome back, {user.fullname}!
              Manage your badminton court bookings.
            </p>
          </div>

          <LogoutButton />
        </header>

        {/* Profile Section */}
        <section className="player-profile-card">
          <div className="player-profile-avatar">
            🏸
          </div>

          <div>
            <span className="dashboard-label">
              PLAYER ACCOUNT
            </span>

            <h2>{user.fullname}</h2>

            <p>
              Role: Player
            </p>
          </div>
        </section>

        {/* Dashboard Features */}
        <section className="player-dashboard-grid">

          {/* Find Courts */}
          <div className="player-dashboard-card">
            <div className="player-dashboard-icon">
              🏸
            </div>

            <h2>Find Badminton Courts</h2>

            <p>
              Explore available courts and book
              your preferred playing time.
            </p>

            <Link
              href="/#courts"
              className="player-dashboard-button"
            >
              Explore Courts →
            </Link>
          </div>

          {/* My Bookings */}
          <div className="player-dashboard-card">
            <div className="player-dashboard-icon">
              📅
            </div>

            <h2>My Bookings</h2>

            <p>
              View your reservations, booking dates,
              times, and current status.
            </p>

            <Link
              href="/my-bookings"
              className="player-dashboard-button"
            >
              View My Bookings →
            </Link>
          </div>

        </section>

        {/* Quick Navigation */}
        <section className="player-dashboard-help">
          <h2>Quick Access</h2>

          <div className="player-quick-links">
            <Link href="/">
              🏠 Homepage
            </Link>

            <Link href="/my-bookings">
              📋 Booking History
            </Link>

            <Link href="/#courts">
              🏸 Book a Court
            </Link>
          </div>
        </section>

      </div>
    </main>
  );
}
