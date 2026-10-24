
const pool = require("../db");
const bcrypt = require("bcrypt");

async function signup({ name, email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const [existingUsers] = await pool.execute(
    "SELECT id FROM users WHERE email = ?",
    [normalizedEmail]
  );

  if (existingUsers.length > 0) {
    const error = new Error("Email is already registered");
    error.status = 409;
    throw error;
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const [result] = await pool.execute(
    `INSERT INTO users (name, email, password_hash)
     VALUES (?, ?, ?)`,
    [name.trim(), normalizedEmail, passwordHash]
  );

  return {
    id: result.insertId,
    name: name.trim(),
    email: normalizedEmail,
    role: "customer",
  };
}

async function login({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const [users] = await pool.execute(
    `SELECT id, name, email, password_hash, role
     FROM users
     WHERE email = ?`,
    [normalizedEmail]
  );

  if (users.length === 0) {
    const error = new Error("Invalid email or password");
    error.status = 401;
    throw error;
  }

  const user = users[0];
  const passwordMatches = await bcrypt.compare(
    password,
    user.password_hash
  );

  if (!passwordMatches) {
    const error = new Error("Invalid email or password");
    error.status = 401;
    throw error;
  }

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  };
}

module.exports = { signup, login };
