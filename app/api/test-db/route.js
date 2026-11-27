
import pool from "../../../lib/db";

export async function GET() {
  try {
    const [rows] = await pool.query(
      "SELECT DATABASE() AS database_name, COUNT(*) AS total_courts FROM courts"
    );

    return Response.json({
      success: true,
      message: "ShuttleMate database connected!",
      database: rows[0].database_name,
      totalCourts: rows[0].total_courts,
    });
  } catch (error) {
    console.error("Database connection error:", error);

    return Response.json(
      {
        success: false,
        error: "Database connection failed",
      },
      { status: 500 }
    );
  }
}
