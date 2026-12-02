const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const generateAccessToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role,
      type: 'access',
    },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRE || '15m' }
  );
};

const generateRefreshToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role,
      type: 'refresh',
      tokenVersion: user.tokenVersion || 0,
    },
    process.env.JWT_REFRESH_SECRET || process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_REFRESH_EXPIRE || '30d' }
  );
};

const generateToken = (user) => generateAccessToken(user);

const generateSecretLink = () => uuidv4();

const formatResponse = (success, message, data = null, statusCode = 200) => ({
  success,
  message,
  data,
  statusCode,
});

const normalizeEmail = (email) => {
  return typeof email === 'string' ? email.trim().toLowerCase().replace(/\s+/g, '') : '';
};

const validateEmail = (email) => {
  const normalized = normalizeEmail(email);
  return typeof normalized === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) && /@gmail\.com$/i.test(normalized);
};

const validatePassword = (password) => {
  if (!password || typeof password !== 'string') return false;
  if (password.length < 8) return false;
  return /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z\d]).{8,}$/.test(password);
};

const sanitizeUser = (user) => {
  if (!user) return null;

  const userDoc = user.toObject ? user.toObject() : user;
  const { password, refreshToken, resetPasswordToken, verificationToken, loginAttempts, lockUntil, ...safeUser } = userDoc;

  return {
    ...safeUser,
    id: safeUser._id,
    _id: undefined,
  };
};

module.exports = {
  generateToken,
  generateAccessToken,
  generateRefreshToken,
  generateSecretLink,
  formatResponse,
  normalizeEmail,
  validateEmail,
  validatePassword,
  sanitizeUser,
};
