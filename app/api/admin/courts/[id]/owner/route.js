
import pool from "../../../../../../lib/db";
import { requireRole } from "../../../../../../lib/auth";
import { NextResponse } from "next/server";

function fail(message, status = 400) {
  return NextResponse.json(
    {
      success: false,
      error: message,
    },
    { status }
  );
}

export async function PATCH(request, { params }) {
  try {
    const auth = await requireRole(["admin"]);

    if (!auth.success) {
      return fail(auth.error, auth.status);
    }

    const { id } = await params;
    const courtId = Number(id);

    if (
      !Number.isSafeInteger(courtId) ||
      courtId <= 0
    ) {
      return fail("Invalid court ID");
    }

    const body = await request.json();

    // null means unassign owner
    const ownerId = body.ownerId;

    if (
      ownerId !== null &&
      (
        !Number.isSafeInteger(ownerId) ||
        ownerId <= 0
      )
    ) {
      return fail("Invalid owner ID");
    }

    // Verify selected user really is an owner
    if (ownerId !== null) {
      const [owners] = await pool.query(
        `SELECT id
         FROM users
         WHERE id = ?
           AND role = 'owner'
         LIMIT 1`,
        [ownerId]
      );

      if (owners.length === 0) {
        return fail(
          "Selected account is not a court owner",
          400
        );
      }
    }

    const [result] = await pool.query(
      `UPDATE courts
       SET owner_id = ?
       WHERE id = ?`,
      [ownerId, courtId]
    );

    if (result.affectedRows === 0) {
      return fail("Court not found", 404);
    }

    return NextResponse.json({
      success: true,
      message:
        ownerId === null
          ? "Court owner unassigned successfully"
          : "Court owner assigned successfully",
      courtId,
      ownerId,
    });

  } catch (error) {
    console.error("ASSIGN OWNER ERROR:", error);

    return fail("Failed to update court owner", 500);
  }
}
