
import Link from "next/link";
import { redirect } from "next/navigation";

import { getCurrentUser } from "../../lib/auth";

import UserManager from "./UserManager";
import UserRoleManager from "./UserRoleManager";
import CourtManager from "./CourtManager";
import AdminBookings from "./AdminBookings";


export const instant = false;


export default async function AdminPage() {
  // Check the logged-in user.
  const user = await getCurrentUser();

  // Guests must log in first.
  if (!user) {
    redirect("/login");
  }

  // Only Admin accounts can access this page.
  if (user.role !== "admin") {
    redirect("/dashboard");
  }

  return (
    <main
      className="admin-dashboard"
      style={{
        minHeight: "100vh",
        background: "#081724",
        color: "#ffffff",
        padding: "32px 20px 70px",
      }}
    >
      <div
        style={{
          maxWidth: "1200px",
          margin: "0 auto",
        }}
      >
        {/* Dashboard Header */}
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: "16px",
            marginBottom: "30px",
          }}
        >
          <div>
            <p
              style={{
                color: "#34d399",
                fontWeight: 700,
                fontSize: "13px",
                letterSpacing: "2px",
                marginBottom: "8px",
              }}
            >
              SHUTTLEMATE ADMINISTRATION
            </p>

            <h1
              style={{
                fontSize: "32px",
                fontWeight: 800,
                marginBottom: "8px",
              }}
            >
              Admin Dashboard
            </h1>

            <p style={{ color: "#94a3b8" }}>
              Welcome back, {user.fullname}
            </p>
          </div>

          <Link
            href="/"
            style={{
              textDecoration: "none",
              background: "#102638",
              border: "1px solid #28465a",
              color: "#ffffff",
              padding: "12px 20px",
              borderRadius: "12px",
              fontWeight: 600,
            }}
          >
            Back to Homepage
          </Link>
        </header>

        {/* Navigation */}
        <nav
          style={{
            display: "flex",
            gap: "10px",
            flexWrap: "wrap",
            marginBottom: "28px",
          }}
        >
          <a href="#manage-users" style={navStyle}>
            Manage Users
          </a>

          <a href="#change-role" style={navStyle}>
            Change Role
          </a>

          <a href="#manage-courts" style={navStyle}>
            Manage Courts
          </a>

          <a href="#manage-bookings" style={navStyle}>
            Bookings
          </a>
        </nav>

        {/* User Management */}
        <section
          id="manage-users"
          style={sectionStyle}
        >
          <UserManager />
        </section>

        {/* NEW: User Role Management */}
        <section
          id="change-role"
          style={sectionStyle}
        >
          <UserRoleManager />
        </section>

        {/* Court Management */}
        <section
          id="manage-courts"
          style={sectionStyle}
        >
          <CourtManager />
        </section>

        {/* Booking Management */}
        <section
          id="manage-bookings"
          style={sectionStyle}
        >
          <AdminBookings />
        </section>
      </div>
    </main>
  );
}

const navStyle = {
  display: "inline-block",
  textDecoration: "none",
  padding: "11px 17px",
  borderRadius: "10px",
  border: "1px solid #28465a",
  background: "#102638",
  color: "#ffffff",
  fontSize: "14px",
  fontWeight: 600,
};

const sectionStyle = {
  marginBottom: "34px",
  scrollMarginTop: "24px",
};
