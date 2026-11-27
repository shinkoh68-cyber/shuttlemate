
import { NextResponse } from "next/server";
import pool from "../../../../lib/db";
import { requireRole } from "../../../../lib/auth";

export async function GET() {
  try {
    // Check admin permission
    const auth = await requireRole(["admin"]);

    if (!auth.success) {
      return NextResponse.json(
        {
          success: false,
          error: auth.error,
        },
        { status: auth.status }
      );
    }

    // Get users from MySQL
    const [users] = await pool.query(
      `SELECT
         id,
         fullname,
         email,
         role,
         created_at
       FROM users
       ORDER BY id DESC`
    );

    return NextResponse.json({
      success: true,
      total: users.length,
      users,
    });

  } catch (error) {
    console.error("ADMIN USERS GET ERROR:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to load users",
      },
      { status: 500 }
    );
  }
}
