
import { NextResponse } from "next/server";
import pool from "../../../../lib/db";
import { requireRole } from "../../../../lib/auth";

function errorResponse(message, status = 400) {
  return NextResponse.json(
    {
      success: false,
      error: message,
    },
    { status }
  );
}

// GET - All courts for Admin Dashboard
export async function GET() {
  try {
    const auth = await requireRole(["admin"]);

    if (!auth.success) {
      return errorResponse(
        auth.error || "Access denied",
        auth.status || 403
      );
    }

    const [courts] = await pool.query(
      `SELECT
         id,
         owner_id,
         name,
         location,
         price_per_hour,
         image_url,
         description,
         created_at
       FROM courts
       ORDER BY id DESC`
    );

    return NextResponse.json({
      success: true,
      total: courts.length,
      courts,
    });
  } catch (error) {
    console.error("ADMIN COURTS GET ERROR:", error);

    return errorResponse(
      "Failed to load courts",
      500
    );
  }
}

// POST - Add new badminton court
export async function POST(request) {
  try {
    const auth = await requireRole(["admin"]);

    if (!auth.success) {
      return errorResponse(
        auth.error || "Access denied",
        auth.status || 403
      );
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

    if (!name || name.length > 150) {
      return errorResponse(
        "Court name is required (maximum 150 characters)"
      );
    }

    if (!location || location.length > 255) {
      return errorResponse(
        "Court location is required (maximum 255 characters)"
      );
    }

    if (
      body.price_per_hour === undefined ||
      body.price_per_hour === null ||
      body.price_per_hour === "" ||
      !Number.isFinite(price) ||
      price <= 0 ||
      price > 99999999.99 ||
      !/^\d+(\.\d{1,2})?$/.test(
        String(body.price_per_hour)
      )
    ) {
      return errorResponse(
        "Please enter a valid hourly price"
      );
    }

    if (imageUrl) {
      try {
        const url = new URL(imageUrl);

        if (
          url.protocol !== "http:" &&
          url.protocol !== "https:"
        ) {
          return errorResponse(
            "Image URL must start with http or https"
          );
        }
      } catch {
        return errorResponse("Invalid image URL");
      }
    }

    const [result] = await pool.query(
      `INSERT INTO courts
       (
         owner_id,
         name,
         location,
         price_per_hour,
         image_url,
         description
       )
       VALUES (NULL, ?, ?, ?, ?, ?)`,
      [
        name,
        location,
        price,
        imageUrl || null,
        description || null,
      ]
    );

    return NextResponse.json(
      {
        success: true,
        message: "Court added successfully",
        courtId: result.insertId,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("ADMIN COURTS POST ERROR:", error);

    return errorResponse(
      "Failed to create court",
      500
    );
  }
}
