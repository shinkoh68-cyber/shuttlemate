
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import pool from "./db";

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();

    const token =
      cookieStore.get("shuttlemate_token")?.value;

    if (!token || !process.env.JWT_SECRET) {
      return null;
    }

    const secret = new TextEncoder().encode(
      process.env.JWT_SECRET
    );

    const { payload } = await jwtVerify(token, secret, {
      algorithms: ["HS256"],
    });

    const userId = Number(payload.sub);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      return null;
    }

    // Always read the current role from MySQL
    const [rows] = await pool.query(
      `SELECT id, fullname, email, role
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [userId]
    );

    if (rows.length === 0) {
      return null;
    }

    return rows[0];
  } catch (error) {
    console.error("AUTH CHECK FAILED:", error);
    return null;
  }
}

export async function requireRole(allowedRoles) {
  const user = await getCurrentUser();

  if (!user) {
    return {
      success: false,
      status: 401,
      error: "Please login first",
    };
  }

  if (!allowedRoles.includes(user.role)) {
    return {
      success: false,
      status: 403,
      error: "You do not have permission",
    };
  }

  return {
    success: true,
    user,
  };
}
