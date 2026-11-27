
import pool from "../../../../lib/db";
import { requireRole } from "../../../../lib/auth";
import { NextResponse } from "next/server";

function fail(message, status = 400) {
  return NextResponse.json(
    { success: false, error: message },
    { status }
  );
}

function validId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0
    ? id
    : null;
}

// GET - View slots for owner's court
export async function GET(request) {
  try {
    const auth = await requireRole(["owner"]);

    if (!auth.success) {
      return fail(auth.error, auth.status);
    }

    const { searchParams } = new URL(request.url);
    const courtId = validId(searchParams.get("courtId"));

    if (!courtId) {
      return fail("Valid courtId is required");
    }

    const [courts] = await pool.query(
      `SELECT id, name
       FROM courts
       WHERE id = ? AND owner_id = ?
       LIMIT 1`,
      [courtId, auth.user.id]
    );

    if (courts.length === 0) {
      return fail("Court not found or permission denied", 404);
    }

    const [slots] = await pool.query(
      `SELECT
         id,
         court_id,
         DATE_FORMAT(slot_date, '%Y-%m-%d') AS slot_date,
         TIME_FORMAT(start_time, '%H:%i') AS start_time,
         TIME_FORMAT(end_time, '%H:%i') AS end_time,
         is_available
       FROM time_slots
       WHERE court_id = ?
       ORDER BY slot_date ASC, start_time ASC`,
      [courtId]
    );

    return NextResponse.json({
      success: true,
      court: courts[0],
      total: slots.length,
      slots,
    });
  } catch (error) {
    console.error("OWNER SLOTS GET ERROR:", error);
    return fail("Failed to load time slots", 500);
  }
}

// POST - Create a new time slot
export async function POST(request) {
  let connection;

  try {
    const auth = await requireRole(["owner"]);

    if (!auth.success) {
      return fail(auth.error, auth.status);
    }

    const body = await request.json();

    const courtId = validId(body.courtId);
    const date = body.date;
    const startTime = body.startTime;
    const endTime = body.endTime;

    if (
      !courtId ||
      typeof date !== "string" ||
      typeof startTime !== "string" ||
      typeof endTime !== "string" ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(startTime) ||
      !/^([01]\d|2[0-3]):[0-5]\d$/.test(endTime)
    ) {
      return fail("Invalid date or time slot information");
    }

    const parsedDate = new Date(`${date}T00:00:00Z`);

    if (
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.toISOString().slice(0, 10) !== date
    ) {
      return fail("Invalid booking date");
    }

    if (endTime <= startTime) {
      return fail("End time must be after start time");
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Lock the court to serialize slot creation.
    const [courts] = await connection.query(
      `SELECT id
       FROM courts
       WHERE id = ? AND owner_id = ?
       FOR UPDATE`,
      [courtId, auth.user.id]
    );

    if (courts.length === 0) {
      await connection.rollback();
      return fail("Court not found or permission denied", 404);
    }

    // Check if requested time is in the future.
    const [futureRows] = await connection.query(
      `SELECT
         TIMESTAMP(?, ?) > NOW() AS is_future`,
      [date, `${startTime}:00`]
    );

    if (!futureRows[0].is_future) {
      await connection.rollback();
      return fail("Time slot must be in the future");
    }

    // Prevent overlapping time slots.
    const [overlaps] = await connection.query(
      `SELECT id
       FROM time_slots
       WHERE court_id = ?
         AND slot_date = ?
         AND start_time < ?
         AND end_time > ?
       LIMIT 1`,
      [
        courtId,
        date,
        `${endTime}:00`,
        `${startTime}:00`,
      ]
    );

    if (overlaps.length > 0) {
      await connection.rollback();

      return fail(
        "This time overlaps an existing slot",
        409
      );
    }

    const [result] = await connection.query(
      `INSERT INTO time_slots
       (court_id, slot_date, start_time, end_time, is_available)
       VALUES (?, ?, ?, ?, 1)`,
      [
        courtId,
        date,
        `${startTime}:00`,
        `${endTime}:00`,
      ]
    );

    await connection.commit();

    return NextResponse.json(
      {
        success: true,
        message: "Time slot created successfully",
        slot: {
          id: result.insertId,
          court_id: courtId,
          slot_date: date,
          start_time: startTime,
          end_time: endTime,
          is_available: 1,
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

    console.error("OWNER SLOTS POST ERROR:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return fail("Time slot already exists", 409);
    }

    return fail("Failed to create time slot", 500);
  } finally {
    if (connection) {
      connection.release();
    }
  }
}
