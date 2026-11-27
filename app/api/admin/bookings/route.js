
import pool from "../../../../lib/db";
import { requireRole } from "../../../../lib/auth";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const auth = await requireRole(["admin"]);

    if (!auth.success) {
      return NextResponse.json(
        {
          success: false,
          error: auth.error,
        },
        { status: auth.status }
      );
    }

    const [bookings] = await pool.query(
      `SELECT
         b.id,
         b.status,
         DATE_FORMAT(
           b.created_at, '%Y-%m-%d %H:%i'
         ) AS created_at,
         u.id AS player_id,
         u.fullname AS player_name,
         u.email AS player_email,
         c.id AS court_id,
         c.name AS court_name,
         c.location AS court_location,
         c.price_per_hour,
         DATE_FORMAT(
           s.slot_date, '%Y-%m-%d'
         ) AS booking_date,
         TIME_FORMAT(
           s.start_time, '%H:%i'
         ) AS start_time,
         TIME_FORMAT(
           s.end_time, '%H:%i'
         ) AS end_time
       FROM bookings b
       INNER JOIN users u ON b.user_id = u.id
       INNER JOIN courts c ON b.court_id = c.id
       INNER JOIN time_slots s ON b.slot_id = s.id
       ORDER BY s.slot_date DESC,
                s.start_time DESC,
                b.id DESC`
    );

    const stats = {
      total: bookings.length,
      confirmed: bookings.filter(
        (booking) => booking.status === "confirmed"
      ).length,
      pending: bookings.filter(
        (booking) => booking.status === "pending"
      ).length,
      cancelled: bookings.filter(
        (booking) => booking.status === "cancelled"
      ).length,
    };

    return NextResponse.json({
      success: true,
      bookings,
      stats,
    });
  } catch (error) {
    console.error("ADMIN BOOKINGS GET ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to load bookings",
      },
      { status: 500 }
    );
  }
}
