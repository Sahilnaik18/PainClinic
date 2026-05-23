import bcrypt from 'bcrypt';
import prismaPkg from '@prisma/client';
import { prisma } from '../utils/prisma.js';
import { cookieOptions, signToken } from '../utils/jwt.js';
import { loginSchema, registerAdminSchema } from '../utils/validation.js';
import { logAudit } from '../services/auditService.js';

const { Role } = prismaPkg;
const cookieName = process.env.COOKIE_NAME || 'spineClinicToken';

const serializeUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
});

export const login = async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const user = await prisma.user.findUnique({
    where: { email: parsed.data.email },
  });

  if (!user) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  const isValid = await bcrypt.compare(parsed.data.password, user.password);
  if (!isValid) {
    return res.status(401).json({ message: 'Invalid email or password.' });
  }

  const token = signToken({ id: user.id, role: user.role, email: user.email, name: user.name });

  res.cookie(cookieName, token, cookieOptions());
  await logAudit({
    userId: user.id,
    action: 'LOGIN',
    entityType: 'USER',
    entityId: user.id,
    details: { email: user.email },
  });

  res.json({
    user: serializeUser(user),
    token,
  });
};

export const registerAdmin = async (req, res) => {
  const parsed = registerAdminSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }

  const userCount = await prisma.user.count();
  const hasValidSecret =
    process.env.INIT_ADMIN_SECRET && req.headers['x-admin-secret'] === process.env.INIT_ADMIN_SECRET;

  if (userCount > 0 && !hasValidSecret) {
    return res.status(403).json({ message: 'Admin registration is disabled without a valid admin secret.' });
  }

  const existingUser = await prisma.user.findUnique({ where: { email: parsed.data.email } });
  if (existingUser) {
    return res.status(409).json({ message: 'User with this email already exists.' });
  }

  const hashedPassword = await bcrypt.hash(parsed.data.password, 10);

  const user = await prisma.user.create({
    data: {
      name: parsed.data.name,
      email: parsed.data.email,
      password: hashedPassword,
      role: Role[parsed.data.role],
    },
  });

  await logAudit({
    userId: req.user?.id,
    action: 'REGISTER_ADMIN',
    entityType: 'USER',
    entityId: user.id,
    details: { role: user.role, email: user.email },
  });

  res.status(201).json({
    user: serializeUser(user),
  });
};

export const me = async (req, res) => {
  if (!req.user?.id) {
    return res.status(401).json({ message: 'Authentication required.' });
  }

  const user = await prisma.user.findUnique({
    where: { id: req.user.id },
  });

  if (!user) {
    res.clearCookie(cookieName, cookieOptions());
    return res.status(401).json({ message: 'User not found.' });
  }

  res.json({ user: serializeUser(user) });
};

export const logout = async (req, res) => {
  if (req.user?.id) {
    await logAudit({
      userId: req.user.id,
      action: 'LOGOUT',
      entityType: 'USER',
      entityId: req.user.id,
      details: { email: req.user.email },
    });
  }

  res.clearCookie(cookieName, cookieOptions());
  res.json({ message: 'Logged out successfully.' });
};
