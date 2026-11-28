
import pool from "../../../../../lib/db";
import { requireRole } from "../../../../../lib/auth";

async function checkAdmin() {
  return requireRole(["admin"]);
}

function unauthorized(auth) {
  return Response.json(
    { success: false, error: auth.error },
    { status: auth.status }
  );
}

async function getCourtId(context) {
  const params = await context.params;
  const id = Number(params.id);

  if (!Number.isSafeInteger(id) || id <= 0) {
    return null;
  }

  return id;
}

// PATCH: Update court details and owner
export async function PATCH(request, context) {
  try {
    const auth = await checkAdmin();

    if (!auth.success) {
      return unauthorized(auth);
    }

    const courtId = await getCourtId(context);

    if (!courtId) {
      return Response.json(
        { success: false, error: "Invalid court ID" },
        { status: 400 }
      );
    }

    const body = await request.json();

    const name = String(body.name || "").trim();
    const location = String(body.location || "").trim();
    const price = Number(body.price_per_hour);
    const imageUrl = String(body.image_url || "").trim();
    const description = String(body.description || "").trim();

    const ownerProvided = Object.prototype.hasOwnProperty.call(
      body,
      "owner_id"
    );

    const ownerId =
      body.owner_id === null ||
      body.owner_id === undefined ||
      body.owner_id === ""
        ? null
        : Number(body.owner_id);

    if (
      !name ||
      !location ||
      !Number.isFinite(price) ||
      price <= 0 ||
      price > 99999999.99
    ) {
      return Response.json(
        { success: false, error: "Invalid court details" },
        { status: 400 }
      );
    }

    const [existing] = await pool.query(
      "SELECT id, owner_id FROM courts WHERE id = ? LIMIT 1",
      [courtId]
    );

    if (existing.length === 0) {
      return Response.json(
        { success: false, error: "Court not found" },
        { status: 404 }
      );
    }

    // Preserve the current owner if owner_id was not provided.
    const finalOwnerId = ownerProvided
      ? ownerId
      : existing[0].owner_id;

    if (finalOwnerId !== null) {
      if (
        !Number.isSafeInteger(Number(finalOwnerId)) ||
        Number(finalOwnerId) <= 0
      ) {
        return Response.json(
          { success: false, error: "Invalid owner ID" },
          { status: 400 }
        );
      }

      const [owners] = await pool.query(
        "SELECT id FROM users WHERE id = ? AND role = 'owner'",
        [finalOwnerId]
      );

      if (owners.length === 0) {
        return Response.json(
          { success: false, error: "Selected owner does not exist" },
          { status: 400 }
        );
      }
    }

    await pool.query(
      `UPDATE courts
       SET
         name = ?,
         location = ?,
         price_per_hour = ?,
         image_url = ?,
         description = ?,
         owner_id = ?
       WHERE id = ?`,
      [
        name,
        location,
        price,
        imageUrl,
        description,
        finalOwnerId,
        courtId,
      ]
    );

    return Response.json({
      success: true,
      message: "Court updated successfully",
    });
  } catch (error) {
    console.error("ADMIN COURT PATCH ERROR:", error);

    return Response.json(
      { success: false, error: "Failed to update court" },
      { status: 500 }
    );
  }
}

// DELETE: Remove a court
export async function DELETE(request, context) {
  try {
    const auth = await checkAdmin();

    if (!auth.success) {
      return unauthorized(auth);
    }

    const courtId = await getCourtId(context);

    if (!courtId) {
      return Response.json(
        { success: false, error: "Invalid court ID" },
        { status: 400 }
      );
    }

    const [relatedBookings] = await pool.query(
      "SELECT id FROM bookings WHERE court_id = ? LIMIT 1",
      [courtId]
    );

    const [relatedSlots] = await pool.query(
      "SELECT id FROM time_slots WHERE court_id = ? LIMIT 1",
      [courtId]
    );

    if (
      relatedBookings.length > 0 ||
      relatedSlots.length > 0
    ) {
      return Response.json(
        {
          success: false,
          error: "Cannot delete a court with existing bookings or time slots",
        },
        { status: 409 }
      );
    }

    const [result] = await pool.query(
      "DELETE FROM courts WHERE id = ?",
      [courtId]
    );

    if (result.affectedRows === 0) {
      return Response.json(
        { success: false, error: "Court not found" },
        { status: 404 }
      );
    }

    return Response.json({
      success: true,
      message: "Court deleted successfully",
    });
  } catch (error) {
    console.error("ADMIN COURT DELETE ERROR:", error);

    return Response.json(
      { success: false, error: "Failed to delete court" },
      { status: 500 }
    );
  }
}
