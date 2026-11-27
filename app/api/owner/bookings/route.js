
import pool from "../../../../lib/db";
import { requireRole } from "../../../../lib/auth";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const auth = await requireRole(["owner"]);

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
        b.created_at,
        u.fullname AS player_name,
        c.name AS court_name,
        c.id AS court_id,
        DATE_FORMAT(s.slot_date, '%Y-%m-%d')
          AS booking_date,
        TIME_FORMAT(s.start_time, '%H:%i')
          AS start_time,
        TIME_FORMAT(s.end_time, '%H:%i')
          AS end_time,
        c.price_per_hour
       FROM bookings b
       JOIN users u ON b.user_id = u.id
       JOIN courts c ON b.court_id = c.id
       JOIN time_slots s ON b.slot_id = s.id
       WHERE c.owner_id = ?
       ORDER BY s.slot_date DESC, s.start_time DESC`,
      [auth.user.id]
    );

    return NextResponse.json({
      success: true,
      total: bookings.length,
      bookings,
    });

  } catch (error) {
    console.error("OWNER BOOKINGS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to load owner bookings",
      },
      { status: 500 }
    );
  }
}
