
import { cookies } from "next/headers";
import { unstable_rethrow } from "next/navigation";
import { jwtVerify } from "jose";
import pool from "./db";

// Get currently logged-in user
export async function getCurrentUser() {
  try {
    // Read authentication cookie
    const cookieStore = await cookies();

    const token =
      cookieStore.get("shuttlemate_token")?.value;

    // Not logged in
    if (!token) {
      return null;
    }

    // Verify JWT secret
    const jwtSecret = process.env.JWT_SECRET;

    if (!jwtSecret) {
      console.error("JWT_SECRET is not configured");
      return null;
    }

    const secret = new TextEncoder().encode(jwtSecret);

    // Verify JWT token
    const { payload } = await jwtVerify(
      token,
      secret,
      {
        algorithms: ["HS256"],
      }
    );

    // Support user ID stored in common JWT fields
    const rawUserId =
      payload.userId ??
      payload.id ??
      payload.sub;

    const userId = Number(rawUserId);

    if (
      !Number.isSafeInteger(userId) ||
      userId <= 0
    ) {
      return null;
    }

    // Always read current user information
    // from database to verify role and account
    const [users] = await pool.query(
      `SELECT
         id,
         fullname,
         email,
         role
       FROM users
       WHERE id = ?
       LIMIT 1`,
      [userId]
    );

    if (users.length === 0) {
      return null;
    }

    const user = users[0];

    return {
      id: user.id,
      fullname: user.fullname,
      email: user.email,
      role: user.role,
    };
  } catch (error) {
    // Allow Next.js to handle prerendering
    // and other internal framework errors.
    unstable_rethrow(error);

    // Do not print expired or invalid JWT details.
    if (
      error?.code === "ERR_JWT_EXPIRED" ||
      error?.code === "ERR_JWS_SIGNATURE_VERIFICATION_FAILED" ||
      error?.code === "ERR_JWS_INVALID" ||
      error?.code === "ERR_JWT_INVALID"
    ) {
      return null;
    }

    console.error("AUTH CHECK FAILED:", error);
    return null;
  }
}

// Role-Based Access Control
export async function requireRole(allowedRoles = []) {
  const user = await getCurrentUser();

  // User is not logged in
  if (!user) {
    return {
      success: false,
      status: 401,
      error: "Unauthorized. Please log in.",
      user: null,
    };
  }

  // Check requested roles
  if (
    !Array.isArray(allowedRoles) ||
    !allowedRoles.includes(user.role)
  ) {
    return {
      success: false,
      status: 403,
      error: "Forbidden. You do not have permission.",
      user: null,
    };
  }

  // Access granted
  return {
    success: true,
    status: 200,
    error: null,
    user,
  };
}
