
import pool from "../../../../lib/db";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { NextResponse } from "next/server";

export async function PATCH(request, { params }) {
  let connection;

  try {
    // 1. Check authentication
    const cookieStore = await cookies();
    const token =
      cookieStore.get("shuttlemate_token")?.value;

    if (!token || !process.env.JWT_SECRET) {
      return NextResponse.json(
        {
          success: false,
          error: "Please login first",
        },
        { status: 401 }
      );
    }

    let userId;

    try {
      const secret = new TextEncoder().encode(
        process.env.JWT_SECRET
      );

      const { payload } = await jwtVerify(token, secret, {
        algorithms: ["HS256"],
      });

      userId = Number(payload.sub);

      if (!Number.isSafeInteger(userId) || userId <= 0) {
        throw new Error("Invalid session");
      }
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Session expired. Please login again",
        },
        { status: 401 }
      );
    }

    // 2. Validate booking ID
    const { id } = await params;
    const bookingId = Number(id);

    if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid booking ID",
        },
        { status: 400 }
      );
    }

    // 3. Begin transaction
    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Lock the booking row
    const [rows] = await connection.query(
      `SELECT
         b.id,
         b.slot_id,
         b.status,
         s.slot_date,
         s.start_time,
         TIMESTAMP(s.slot_date, s.start_time) > NOW()
           AS is_future
       FROM bookings b
       JOIN time_slots s ON b.slot_id = s.id
       WHERE b.id = ? AND b.user_id = ?
       FOR UPDATE`,
      [bookingId, userId]
    );

    if (rows.length === 0) {
      await connection.rollback();

      return NextResponse.json(
        {
          success: false,
          error: "Booking not found",
        },
        { status: 404 }
      );
    }

    const booking = rows[0];

    if (booking.status !== "confirmed") {
      await connection.rollback();

      return NextResponse.json(
        {
          success: false,
          error: "Only confirmed bookings can be cancelled",
        },
        { status: 409 }
      );
    }

    if (!booking.is_future) {
      await connection.rollback();

      return NextResponse.json(
        {
          success: false,
          error: "Past bookings cannot be cancelled",
        },
        { status: 409 }
      );
    }

    // 4. Update booking status
    const [updated] = await connection.query(
      `UPDATE bookings
       SET status = 'cancelled'
       WHERE id = ?
         AND user_id = ?
         AND status = 'confirmed'`,
      [bookingId, userId]
    );

    if (updated.affectedRows !== 1) {
      await connection.rollback();

      return NextResponse.json(
        {
          success: false,
          error: "Booking could not be cancelled",
        },
        { status: 409 }
      );
    }

    // 5. Make the slot available again
    await connection.query(
      `UPDATE time_slots
       SET is_available = 1
       WHERE id = ?`,
      [booking.slot_id]
    );

    await connection.commit();

    return NextResponse.json({
      success: true,
      message: "Booking cancelled successfully",
      bookingId,
      status: "cancelled",
    });

  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("ROLLBACK ERROR:", rollbackError);
      }
    }

    console.error("CANCEL BOOKING ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to cancel booking",
      },
      { status: 500 }
    );

  } finally {
    if (connection) {
      connection.release();
    }
  }
}
