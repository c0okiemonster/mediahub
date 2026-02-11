import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

const DATA_DIR = process.env.AUTH_DATA_DIR || './data';
const USERS_FILE = join(DATA_DIR, 'users.json');
const JWT_SECRET = process.env.JWT_SECRET || 'mediahub-default-secret-change-me';
const JWT_EXPIRY = '7d';

function readUsers() {
  try {
    return JSON.parse(readFileSync(USERS_FILE, 'utf-8'));
  } catch {
    return [];
  }
}

function writeUsers(users) {
  mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

export function initAuth() {
  mkdirSync(DATA_DIR, { recursive: true });
  if (!existsSync(USERS_FILE)) {
    const hash = bcrypt.hashSync('admin', 10);
    writeUsers([
      { id: 1, username: 'admin', password: hash, role: 'admin', createdAt: new Date().toISOString() }
    ]);
    console.log('Created default admin account (admin/admin)');
  }
}

export async function loginUser(username, password) {
  const users = readUsers();
  const user = users.find(u => u.username === username);
  if (!user) return null;

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return null;

  const token = jwt.sign(
    { id: user.id, username: user.username, role: user.role },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRY }
  );

  return { token, user: { id: user.id, username: user.username, role: user.role } };
}

export function verifyToken(token) {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
}

export function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'No token provided' });
  }

  const token = authHeader.slice(7);
  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  req.user = decoded;
  next();
}

export function getUsers() {
  return readUsers().map(({ password, ...u }) => u);
}

export async function createUser(username, passwordRaw, role = 'user') {
  const users = readUsers();
  if (users.find(u => u.username === username)) {
    throw new Error('Username already exists');
  }
  const hash = await bcrypt.hash(passwordRaw, 10);
  const newUser = {
    id: users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1,
    username,
    password: hash,
    role,
    createdAt: new Date().toISOString()
  };
  users.push(newUser);
  writeUsers(users);
  const { password, ...safe } = newUser;
  return safe;
}

export async function changePassword(userId, newPassword) {
  const users = readUsers();
  const user = users.find(u => u.id === userId);
  if (!user) throw new Error('User not found');
  user.password = await bcrypt.hash(newPassword, 10);
  writeUsers(users);
}

export function deleteUser(userId) {
  const users = readUsers();
  const idx = users.findIndex(u => u.id === userId);
  if (idx === -1) throw new Error('User not found');
  if (users[idx].role === 'admin' && users.filter(u => u.role === 'admin').length === 1) {
    throw new Error('Cannot delete the last admin');
  }
  users.splice(idx, 1);
  writeUsers(users);
}
