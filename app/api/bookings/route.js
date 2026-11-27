
import pool from "../../../lib/db";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { NextResponse } from "next/server";

export async function POST(request) {
  let connection;

  try {
    // 1. Check login session
    const cookieStore = await cookies();
    const token =
      cookieStore.get("shuttlemate_token")?.value;

    if (!token || !process.env.JWT_SECRET) {
      return NextResponse.json(
        {
          success: false,
          error: "Please login before booking",
        },
        { status: 401 }
      );
    }

    let payload;

    try {
      const secret = new TextEncoder().encode(
        process.env.JWT_SECRET
      );

      const verified = await jwtVerify(token, secret, {
        algorithms: ["HS256"],
      });

      payload = verified.payload;
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Session expired. Please login again",
        },
        { status: 401 }
      );
    }

    const userId = Number(payload.sub);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid user session",
        },
        { status: 401 }
      );
    }

    // 2. Validate booking input
    const body = await request.json();
    const courtId = body.courtId;
    const slotId = body.slotId;

    if (
      !Number.isSafeInteger(courtId) ||
      courtId <= 0 ||
      !Number.isSafeInteger(slotId) ||
      slotId <= 0
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid court or time slot",
        },
        { status: 400 }
      );
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // 3. Confirm user is a Player
    const [users] = await connection.query(
      "SELECT role FROM users WHERE id = ? LIMIT 1",
      [userId]
    );

    if (users.length === 0 || users[0].role !== "player") {
      await connection.rollback();

      return NextResponse.json(
        {
          success: false,
          error: "Only players can create bookings",
        },
        { status: 403 }
      );
    }

    // 4. Atomically reserve an available future slot
    const [update] = await connection.query(
      `UPDATE time_slots
       SET is_available = 0
       WHERE id = ?
         AND court_id = ?
         AND is_available = 1
         AND TIMESTAMP(slot_date, start_time) > NOW()`,
      [slotId, courtId]
    );

    if (update.affectedRows !== 1) {
      await connection.rollback();

      return NextResponse.json(
        {
          success: false,
          error:
            "This time slot is unavailable or has already passed",
        },
        { status: 409 }
      );
    }

    // 5. Save confirmed booking in MySQL
    const [result] = await connection.query(
      `INSERT INTO bookings
       (user_id, court_id, slot_id, status)
       VALUES (?, ?, ?, 'confirmed')`,
      [userId, courtId, slotId]
    );

    await connection.commit();

    return NextResponse.json(
      {
        success: true,
        message: "Booking confirmed successfully!",
        booking: {
          id: result.insertId,
          courtId,
          slotId,
          status: "confirmed",
        },
      },
      { status: 201 }
    );

  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("ROLLBACK ERROR:", rollbackError);
      }
    }

    console.error("BOOKING API ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Unable to confirm booking",
      },
      { status: 500 }
    );

  } finally {
    if (connection) {
      connection.release();
    }
  }
}

export async function GET() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("shuttlemate_token")?.value;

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

      const { payload } = await jwtVerify(
        token,
        secret,
        { algorithms: ["HS256"] }
      );

      userId = Number(payload.sub);

      if (!Number.isSafeInteger(userId) || userId <= 0) {
        throw new Error("Invalid user ID");
      }
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid or expired session",
        },
        { status: 401 }
      );
    }

    const [rows] = await pool.query(
      `SELECT
         b.id,
         b.status,
         b.created_at,
         c.name AS court_name,
         c.location,
         c.price_per_hour,
         DATE_FORMAT(s.slot_date, '%Y-%m-%d') AS booking_date,
         TIME_FORMAT(s.start_time, '%H:%i') AS start_time,
         TIME_FORMAT(s.end_time, '%H:%i') AS end_time
       FROM bookings b
       JOIN courts c ON b.court_id = c.id
       JOIN time_slots s ON b.slot_id = s.id
       WHERE b.user_id = ?
       ORDER BY s.slot_date DESC, s.start_time DESC`,
      [userId]
    );

    return NextResponse.json({
      success: true,
      total: rows.length,
      bookings: rows,
    });

  } catch (error) {
    console.error("GET BOOKINGS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to load bookings",
      },
      { status: 500 }
    );
  }
}
