
import pool from "../../../lib/db";

export async function GET() {
  try {
    const [rows] = await pool.query(`
      SELECT
        c.id,
        c.owner_id,
        c.name,
        c.location,
        c.price_per_hour,
        c.image_url,
        c.description,
        u.fullname AS owner_name
      FROM courts c
      LEFT JOIN users u
        ON c.owner_id = u.id
      ORDER BY c.id ASC
    `);

    return Response.json({
      success: true,
      total: rows.length,
      courts: rows,
    });
  } catch (error) {
    console.error("COURTS API ERROR:", error);

    return Response.json(
      {
        success: false,
        error: "Failed to load courts",
      },
      { status: 500 }
    );
  }
}
