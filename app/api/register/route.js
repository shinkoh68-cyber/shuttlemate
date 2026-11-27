
import pool from "../../../lib/db";
import bcrypt from "bcryptjs";

export async function POST(request) {
  try {
    const body = await request.json();

    const fullname =
      typeof body.fullname === "string"
        ? body.fullname.trim()
        : "";

    const email =
      typeof body.email === "string"
        ? body.email.trim().toLowerCase()
        : "";

    const password = body.password;

    // Validate input
    if (
      !fullname ||
      fullname.length > 150 ||
      !email ||
      email.length > 255 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 72
    ) {
      return Response.json(
        {
          success: false,
          error: "Please enter valid details. Password must be 8-72 characters.",
        },
        { status: 400 }
      );
    }

    // Check existing email
    const [existing] = await pool.query(
      "SELECT id FROM users WHERE email = ? LIMIT 1",
      [email]
    );

    if (existing.length > 0) {
      return Response.json(
        {
          success: false,
          error: "Email already registered",
        },
        { status: 409 }
      );
    }

    // Hash password securely
    const hashedPassword = await bcrypt.hash(
      password,
      12
    );

    // Public registration always creates a Player
    const [result] = await pool.query(
      `INSERT INTO users
       (fullname, email, password, role)
       VALUES (?, ?, ?, 'player')`,
      [fullname, email, hashedPassword]
    );

    return Response.json(
      {
        success: true,
        message: "Account created successfully",
        user: {
          id: result.insertId,
          fullname,
          email,
          role: "player",
        },
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("REGISTER ERROR:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return Response.json(
        {
          success: false,
          error: "Email already registered",
        },
        { status: 409 }
      );
    }

    return Response.json(
      {
        success: false,
        error: "Registration failed",
      },
      { status: 500 }
    );
  }
}
