import { verifyToken } from '../utils/jwt.js';

export const requireAuth = (req, res, next) => {
  try {
    const header = req.headers.authorization;
    const bearerToken = header?.startsWith('Bearer ') ? header.split(' ')[1] : null;
    const token = req.cookies?.[process.env.COOKIE_NAME || 'spineClinicToken'] || bearerToken;

    if (!token) {
      return res.status(401).json({ message: 'Authentication required.' });
    }

    req.user = verifyToken(token);
    next();
  } catch (error) {
    return res.status(401).json({ message: 'Invalid or expired token.' });
  }
};

export const requireAdminOrReception = (req, res, next) => {
  if (!req.user || !['ADMIN', 'RECEPTIONIST'].includes(req.user.role)) {
    return res.status(403).json({ message: 'You do not have access to this resource.' });
  }

  next();
};
