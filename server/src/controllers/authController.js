import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import User from '../models/User.js';
import { signToken } from '../middleware/authMiddleware.js';

export async function register(req, res, next) {
  try {
    const { name, email, password, role, vehicleNumber, phone } = req.body;

    if (!name || !email || !password) {
      res.status(400);
      throw new Error('Name, email, and password are required.');
    }
    if (password.length < 6) {
      res.status(400);
      throw new Error('Password must be at least 6 characters long.');
    }

    const existing = await User.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      res.status(409);
      throw new Error('An account with this email already exists.');
    }

    const allowedRoles = ['user', 'operator', 'admin'];
    const normalizedRole = allowedRoles.includes(role) ? role : 'user';
    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role: normalizedRole,
      vehicleNumber: (vehicleNumber || '').trim().toUpperCase(),
      phone: (phone || '').trim(),
    });

    const token = signToken(user);
    res.status(201).json({
      success: true,
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      res.status(400);
      throw new Error('Please provide both email and password.');
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      res.status(401);
      throw new Error('Invalid email or password.');
    }

    if (!user.isActive) {
      res.status(403);
      throw new Error('This account has been deactivated. Contact an administrator.');
    }

    const matches = await user.comparePassword(password);
    if (!matches) {
      res.status(401);
      throw new Error('Invalid email or password.');
    }

    const token = signToken(user);
    res.json({
      success: true,
      token,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res) {
  res.json({
    success: true,
    user: req.user.toSafeObject ? req.user.toSafeObject() : req.user,
  });
}

export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400);
      throw new Error('Please enter a valid email address.');
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (user) {
      user.resetToken = crypto.randomBytes(16).toString('hex');
      user.resetTokenExpires = new Date(Date.now() + 30 * 60 * 1000);
      await user.save();
    }

    // Always return non-enumerating success message + simulated demo reset code notice
    res.json({
      success: true,
      message:
        'If an account matches that email, password reset instructions have been generated (Demo simulation: no external email server connected).',
      demoResetHint: user ? `Demo reset reference: ${user.resetToken.slice(0, 8).toUpperCase()}` : null,
    });
  } catch (err) {
    next(err);
  }
}
