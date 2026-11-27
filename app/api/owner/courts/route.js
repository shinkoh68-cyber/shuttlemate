
import pool from "../../../../lib/db";
import { requireRole } from "../../../../lib/auth";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const auth = await requireRole(["owner"]);

    if (!auth.success) {
      return NextResponse.json(
        {
          success: false,
          error: auth.error,
        },
        { status: auth.status }
      );
    }

    const [courts] = await pool.query(
      `SELECT
         id,
         name,
         location,
         price_per_hour,
         image_url,
         description
       FROM courts
       WHERE owner_id = ?
       ORDER BY id DESC`,
      [auth.user.id]
    );

    return NextResponse.json({
      success: true,
      total: courts.length,
      courts,
    });

  } catch (error) {
    console.error("OWNER COURTS ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to load owner courts",
      },
      { status: 500 }
    );
  }
}
