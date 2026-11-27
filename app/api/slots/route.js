
import pool from "../../../lib/db";

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    const courtId = Number(searchParams.get("courtId"));
    const date = searchParams.get("date");

    if (
      !Number.isSafeInteger(courtId) ||
      courtId <= 0 ||
      !date ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date)
    ) {
      return Response.json(
        { success: false, error: "Invalid court or date" },
        { status: 400 }
      );
    }

    const [rows] = await pool.query(
      `SELECT
        id,
        court_id,
        DATE_FORMAT(slot_date, '%Y-%m-%d') AS slot_date,
        TIME_FORMAT(start_time, '%H:%i') AS start_time,
        TIME_FORMAT(end_time, '%H:%i') AS end_time,
        is_available
       FROM time_slots
       WHERE court_id = ?
         AND slot_date = ?
       ORDER BY start_time ASC`,
      [courtId, date]
    );

    return Response.json({
      success: true,
      total: rows.length,
      slots: rows,
    });
  } catch (error) {
    console.error("SLOTS API ERROR:", error);

    return Response.json(
      { success: false, error: "Failed to load slots" },
      { status: 500 }
    );
  }
}
