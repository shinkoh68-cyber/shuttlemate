
import pool from "../../../lib/db";

export async function GET() {
  try {
    const [rows] = await pool.query(
      `SELECT
        id,
        name,
        location,
        price_per_hour,
        image_url,
        description
       FROM courts
       ORDER BY id ASC`
    );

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
