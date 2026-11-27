
import pool from "../../../../../lib/db";
import { requireRole } from "../../../../../lib/auth";
import { NextResponse } from "next/server";

function fail(message, status) {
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
    // Check current user role
    const auth = await requireRole(["owner"]);

    if (!auth.success) {
      return fail(auth.error, auth.status);
    }

    // Validate court ID
    const { id } = await params;
    const courtId = Number(id);

    if (
      !Number.isSafeInteger(courtId) ||
      courtId <= 0
    ) {
      return fail("Invalid court ID", 400);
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

    const imageUrl =
      typeof body.image_url === "string"
        ? body.image_url.trim()
        : "";

    const description =
      typeof body.description === "string"
        ? body.description.trim()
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
      !/^\d+(\.\d{1,2})?$/.test(
        String(body.price_per_hour)
      )
    ) {
      return fail("Invalid court information", 400);
    }

    if (imageUrl) {
      try {
        const url = new URL(imageUrl);

        if (!["http:", "https:"].includes(url.protocol)) {
          return fail("Invalid image URL", 400);
        }
      } catch {
        return fail("Invalid image URL", 400);
      }
    }

    // Owner can update ONLY their own court
    const [result] = await pool.query(
      `UPDATE courts
       SET
         name = ?,
         location = ?,
         price_per_hour = ?,
         image_url = ?,
         description = ?
       WHERE id = ?
         AND owner_id = ?`,
      [
        name,
        location,
        price,
        imageUrl || null,
        description || null,
        courtId,
        auth.user.id,
      ]
    );

    if (result.affectedRows === 0) {
      return fail(
        "Court not found or you do not own it",
        404
      );
    }

    return NextResponse.json({
      success: true,
      message: "Your court was updated successfully",
      courtId,
    });

  } catch (error) {
    console.error("OWNER UPDATE ERROR:", error);

    return fail("Failed to update court", 500);
  }
}
