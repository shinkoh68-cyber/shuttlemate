
import pool from "../../../../../lib/db";
import { requireRole } from "../../../../../lib/auth";

export async function POST(request) {
  try {
    // Only admins can change a user's role.
    const auth = await requireRole(["admin"]);

    if (!auth.success) {
      return Response.json(
        {
          success: false,
          error: auth.error,
        },
        { status: auth.status }
      );
    }

    const body = await request.json();

    const userId = Number(body.userId);
    const newRole = body.newRole;

    // Validate the user ID.
    if (
      !Number.isSafeInteger(userId) ||
      userId <= 0
    ) {
      return Response.json(
        {
          success: false,
          error: "Invalid user ID",
        },
        { status: 400 }
      );
    }

    // For safety, this feature only permits
    // Player -> Owner promotion.
    if (newRole !== "owner") {
      return Response.json(
        {
          success: false,
          error: "Only promotion to Owner is allowed",
        },
        { status: 400 }
      );
    }

    // Fetch the selected user.
    const [users] = await pool.query(
      `SELECT id, fullname, email, role
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [userId]
    );

    if (users.length === 0) {
      return Response.json(
        {
          success: false,
          error: "User not found",
        },
        { status: 404 }
      );
    }

    const user = users[0];

    // Never modify existing Admin accounts.
    if (user.role === "admin") {
      return Response.json(
        {
          success: false,
          error: "Admin roles cannot be changed",
        },
        { status: 403 }
      );
    }

    if (user.role === "owner") {
      return Response.json(
        {
          success: false,
          error: "This user is already an Owner",
        },
        { status: 409 }
      );
    }

    if (user.role !== "player") {
      return Response.json(
        {
          success: false,
          error: "Only Player accounts can be promoted",
        },
        { status: 400 }
      );
    }

    // Conditional update prevents overwriting a
    // role that changed after it was checked.
    const [result] = await pool.query(
      `UPDATE users
       SET role = 'owner'
       WHERE id = ?
         AND role = 'player'`,
      [userId]
    );

    if (result.affectedRows !== 1) {
      return Response.json(
        {
          success: false,
          error: "Role changed. Please refresh and try again.",
        },
        { status: 409 }
      );
    }

    return Response.json({
      success: true,
      message: `${user.fullname} is now a Court Owner`,
      user: {
        id: user.id,
        fullname: user.fullname,
        email: user.email,
        role: "owner",
      },
    });
  } catch (error) {
    console.error("CHANGE USER ROLE ERROR:", error);

    return Response.json(
      {
        success: false,
        error: "Failed to change user role",
      },
      { status: 500 }
    );
  }
}
