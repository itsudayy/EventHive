import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { pool } from "../../config/db";
import { env } from "../../config/env";
import type { JwtUserPayload, PublicUser, User } from "../../types";
import { AppError } from "../../utils/AppError";

interface SignupPayload {
  name?: string;
  email?: string;
  password?: string;
  role?: string;
}

interface LoginPayload {
  email?: string;
  password?: string;
}

const signup = async (payload: SignupPayload): Promise<PublicUser> => {
  const { name, email, password, role } = payload ?? {};

  if (typeof password !== "string" || !password) {
    throw new AppError(400, "password is required");
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const userRole = role === undefined ? "attendee" : role;

  const result = await pool.query<PublicUser>(
    `INSERT INTO users (name, email, password, role)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, role, created_at, updated_at`,
    [name ?? null, email ?? null, hashedPassword, userRole]
  );

  return result.rows[0];
};

const login = async (payload: LoginPayload) => {
  const { email, password } = payload ?? {};

  if (typeof email !== "string" || !email || typeof password !== "string" || !password) {
    throw new AppError(400, "Email and password are required");
  }

  const result = await pool.query<User>(
    `SELECT id, name, email, password, role FROM users WHERE email = $1`,
    [email]
  );

  if (result.rowCount === 0) {
    throw new AppError(401, "Invalid email or password");
  }

  const user = result.rows[0];
  const isPasswordMatch = await bcrypt.compare(password, user.password);

  if (!isPasswordMatch) {
    throw new AppError(401, "Invalid email or password");
  }

  const jwtPayload: JwtUserPayload = {
    id: user.id,
    role: user.role,
  };

  const token = jwt.sign(jwtPayload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
  });

  return {
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
};

export const authService = {
  signup,
  login,
};
