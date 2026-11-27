
import pool from "../../../../../lib/db";
import { requireRole } from "../../../../../lib/auth";
import { NextResponse } from "next/server";

function errorResponse(message, status) {
  return NextResponse.json(
    { success: false, error: message },
    { status }
  );
}

function getCourtId(value) {
  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0
    ? id
    : null;
}

// PATCH - Edit a court
export async function PATCH(request, { params }) {
  try {
    const auth = await requireRole(["admin"]);

    if (!auth.success) {
      return errorResponse(auth.error, auth.status);
    }

    const { id } = await params;
    const courtId = getCourtId(id);

    if (!courtId) {
      return errorResponse("Invalid court ID", 400);
    }

    const body = await request.json();

    const name =
      typeof body.name === "string"
        ? body.name.trim()
        : "";

    const location =
      typeof body.location === "string"
        ? body.location.trim()
        : "";

    const description =
      typeof body.description === "string"
        ? body.description.trim()
        : "";

    const imageUrl =
      typeof body.image_url === "string"
        ? body.image_url.trim()
        : "";

    const price = Number(body.price_per_hour);

    if (
      !name ||
      name.length > 150 ||
      !location ||
      location.length > 255 ||
      body.price_per_hour === "" ||
      body.price_per_hour == null ||
      !Number.isFinite(price) ||
      price <= 0 ||
      price > 99999999.99 ||
      Math.round(price * 100) !== price * 100
    ) {
      return errorResponse(
        "Please enter valid court information",
        400
      );
    }

    if (imageUrl) {
      try {
        const url = new URL(imageUrl);

        if (!["http:", "https:"].includes(url.protocol)) {
          return errorResponse("Invalid image URL", 400);
        }
      } catch {
        return errorResponse("Invalid image URL", 400);
      }
    }

    const [result] = await pool.query(
      `UPDATE courts
       SET
         name = ?,
         location = ?,
         price_per_hour = ?,
         image_url = ?,
         description = ?
       WHERE id = ?`,
      [
        name,
        location,
        price,
        imageUrl || null,
        description || null,
        courtId,
      ]
    );

    if (result.affectedRows === 0) {
      return errorResponse("Court not found", 404);
    }

    return NextResponse.json({
      success: true,
      message: "Court updated successfully",
      court: {
        id: courtId,
        name,
        location,
        price_per_hour: price,
        image_url: imageUrl || null,
        description: description || null,
      },
    });
  } catch (error) {
    console.error("ADMIN EDIT COURT ERROR:", error);

    return errorResponse("Failed to update court", 500);
  }
}

// DELETE - Delete a court only if it has no
// bookings and no time slots
export async function DELETE(request, { params }) {
  let connection;

  try {
    const auth = await requireRole(["admin"]);

    if (!auth.success) {
      return errorResponse(auth.error, auth.status);
    }

    const { id } = await params;
    const courtId = getCourtId(id);

    if (!courtId) {
      return errorResponse("Invalid court ID", 400);
    }

    connection = await pool.getConnection();
    await connection.beginTransaction();

    // Lock the court to serialize deletion with
    // operations that reference the court.
    const [courts] = await connection.query(
      `SELECT id FROM courts
       WHERE id = ?
       FOR UPDATE`,
      [courtId]
    );

    if (courts.length === 0) {
      await connection.rollback();
      return errorResponse("Court not found", 404);
    }

    const [bookings] = await connection.query(
      `SELECT COUNT(*) AS total
       FROM bookings
       WHERE court_id = ?`,
      [courtId]
    );

    const [slots] = await connection.query(
      `SELECT COUNT(*) AS total
       FROM time_slots
       WHERE court_id = ?`,
      [courtId]
    );

    if (
      Number(bookings[0].total) > 0 ||
      Number(slots[0].total) > 0
    ) {
      await connection.rollback();

      return errorResponse(
        "Cannot delete a court with existing bookings or time slots",
        409
      );
    }

    await connection.query(
      "DELETE FROM courts WHERE id = ?",
      [courtId]
    );

    await connection.commit();

    return NextResponse.json({
      success: true,
      message: "Court deleted successfully",
      courtId,
    });
  } catch (error) {
    if (connection) {
      try {
        await connection.rollback();
      } catch (rollbackError) {
        console.error("ROLLBACK ERROR:", rollbackError);
      }
    }

    console.error("ADMIN DELETE COURT ERROR:", error);

    if (error.code === "ER_ROW_IS_REFERENCED_2") {
      return errorResponse(
        "Court is referenced by another record and cannot be deleted",
        409
      );
    }

    return errorResponse("Failed to delete court", 500);
  } finally {
    if (connection) {
      connection.release();
    }
  }
}
