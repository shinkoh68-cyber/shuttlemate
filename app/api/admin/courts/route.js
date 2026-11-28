
import pool from "../../../../lib/db";
import { requireRole } from "../../../../lib/auth";

// GET: List all courts with owner names
export async function GET() {
  try {
    const auth = await requireRole(["admin"]);

    if (!auth.success) {
      return Response.json(
        { success: false, error: auth.error },
        { status: auth.status }
      );
    }

    const [courts] = await pool.query(`
      SELECT
        c.id,
        c.owner_id,
        c.name,
        c.location,
        c.price_per_hour,
        c.image_url,
        c.description,
        c.created_at,
        u.fullname AS owner_name
      FROM courts c
      LEFT JOIN users u ON c.owner_id = u.id
      ORDER BY c.id DESC
    `);

    return Response.json({
      success: true,
      total: courts.length,
      courts,
    });
  } catch (error) {
    console.error("ADMIN COURTS GET ERROR:", error);

    return Response.json(
      { success: false, error: "Failed to load courts" },
      { status: 500 }
    );
  }
}

// POST: Create a new court
export async function POST(request) {
  try {
    const auth = await requireRole(["admin"]);

    if (!auth.success) {
      return Response.json(
        { success: false, error: auth.error },
        { status: auth.status }
      );
    }

    const body = await request.json();

    const name = String(body.name || "").trim();
    const location = String(body.location || "").trim();
    const price = Number(body.price_per_hour);
    const imageUrl = String(body.image_url || "").trim();
    const description = String(body.description || "").trim();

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

    if (ownerId !== null) {
      if (!Number.isSafeInteger(ownerId) || ownerId <= 0) {
        return Response.json(
          { success: false, error: "Invalid owner ID" },
          { status: 400 }
        );
      }

      const [owners] = await pool.query(
        "SELECT id FROM users WHERE id = ? AND role = 'owner'",
        [ownerId]
      );

      if (owners.length === 0) {
        return Response.json(
          { success: false, error: "Court owner not found" },
          { status: 400 }
        );
      }
    }

    const [result] = await pool.query(
      `INSERT INTO courts
        (owner_id, name, location, price_per_hour, image_url, description)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [ownerId, name, location, price, imageUrl, description]
    );

    return Response.json(
      {
        success: true,
        message: "Court created successfully",
        courtId: result.insertId,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("ADMIN COURTS POST ERROR:", error);

    return Response.json(
      { success: false, error: "Failed to create court" },
      { status: 500 }
    );
  }
}
