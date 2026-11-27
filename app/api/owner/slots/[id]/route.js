
import pool from "../../../../../lib/db";
import { requireRole } from "../../../../../lib/auth";
import { NextResponse } from "next/server";

function fail(message, status = 400) {
  return NextResponse.json(
    { success: false, error: message },
    { status }
  );
}

export async function DELETE(request, { params }) {
  let connection;

  try {
    // Check owner authentication and role
    const auth = await requireRole(["owner"]);

    if (!auth.success) {
      return fail(auth.error, auth.status);
    }

    const { id } = await params;
    const slotId = Number(id);

    if (!Number.isSafeInteger(slotId) || slotId <= 0) {
      return fail("Invalid time slot ID", 400);
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Find the slot and verify court ownership.
    // Lock court first for consistency with slot creation.
    const [courtRows] = await connection.query(
      `SELECT c.id
       FROM courts c
       JOIN time_slots s ON s.court_id = c.id
       WHERE s.id = ?
         AND c.owner_id = ?
       FOR UPDATE`,
      [slotId, auth.user.id]
    );

    if (courtRows.length === 0) {
      await connection.rollback();

      return fail(
        "Time slot not found or permission denied",
        404
      );
    }

    // Lock the selected time slot.
    const [slotRows] = await connection.query(
      `SELECT id, is_available
       FROM time_slots
       WHERE id = ?
         AND court_id = ?
       FOR UPDATE`,
      [slotId, courtRows[0].id]
    );

    if (slotRows.length === 0) {
      await connection.rollback();
      return fail("Time slot not found", 404);
    }

    // Booked or closed slots cannot be deleted.
    if (!slotRows[0].is_available) {
      await connection.rollback();

      return fail(
        "Unavailable time slots cannot be deleted",
        409
      );
    }

    // Protect ALL booking history,
    // including cancelled bookings.
    const [bookingRows] = await connection.query(
      `SELECT id
       FROM bookings
       WHERE slot_id = ?
       LIMIT 1`,
      [slotId]
    );

    if (bookingRows.length > 0) {
      await connection.rollback();

      return fail(
        "Cannot delete a slot with booking history",
        409
      );
    }

    const [result] = await connection.query(
      `DELETE FROM time_slots
       WHERE id = ?
         AND is_available = 1`,
      [slotId]
    );

    if (result.affectedRows !== 1) {
      await connection.rollback();
      return fail("Time slot could not be deleted", 409);
    }

    await connection.commit();

    return NextResponse.json({
      success: true,
      message: "Time slot deleted successfully",
      slotId,
    });

  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("ROLLBACK ERROR:", rollbackError);
      }
    }

    console.error("OWNER DELETE SLOT ERROR:", error);

    // Foreign key protection in case a booking
    // was created concurrently.
    if (
      error.code === "ER_ROW_IS_REFERENCED_2" ||
      error.code === "ER_ROW_IS_REFERENCED"
    ) {
      return fail(
        "Cannot delete a slot with booking history",
        409
      );
    }

    return fail("Failed to delete time slot", 500);

  } finally {
    if (connection) {
      connection.release();
    }
  }
}
