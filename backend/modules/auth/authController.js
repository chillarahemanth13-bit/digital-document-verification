const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { User } = require('../../models/User');
const { verifyFirebaseIdToken } = require('../../config/firebaseAdmin');
const { isSmtpConfigured, sendPasswordResetCode } = require('../../utils/mailer');

function signToken(userId, rememberMe = false) {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: rememberMe ? '30d' : process.env.JWT_EXPIRE || '1d',
  });
}

function formatUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone || '',
    address: user.address || '',
    organization: user.organization || '',
    avatarUrl: user.avatarUrl || '',
    authProvider: user.authProvider || 'local',
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}

function sendAuthResponse(res, statusCode, user, rememberMe = false) {
  const token = signToken(user._id, rememberMe);
  const isProd = process.env.NODE_ENV === 'production';

  const cookieOptions = {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'strict' : 'lax',
  };

  if (rememberMe) {
    cookieOptions.maxAge = 30 * 24 * 60 * 60 * 1000;
  }

  res.cookie('token', token, cookieOptions);

  return res.status(statusCode).json({
    token,
    user: formatUser(user),
  });
}

async function register(req, res, next) {
  try {
    const { name, email, password, phone } = req.body;

    if (!name || !email || !password) {
      res.status(400);
      return next(new Error('Name, email, and password are required.'));
    }

    if (password.length < 6) {
      res.status(400);
      return next(new Error('Password must be at least 6 characters long.'));
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      res.status(409);
      return next(new Error('An account with this email already exists.'));
    }

    // Public registration always assigns 'user' role to prevent privilege escalation.
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: phone ? phone.trim() : '',
      role: 'user',
    });

    return sendAuthResponse(res, 201, user);
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password, rememberMe } = req.body;

    if (!email || !password) {
      res.status(400);
      return next(new Error('Email and password are required.'));
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user || !(await user.matchPassword(password))) {
      res.status(401);
      return next(new Error('Invalid email or password.'));
    }

    if (!user.isActive) {
      res.status(403);
      return next(new Error('Your account has been deactivated. Contact an administrator.'));
    }

    return sendAuthResponse(res, 200, user, Boolean(rememberMe));
  } catch (err) {
    return next(err);
  }
}

function logout(_req, res) {
  res.cookie('token', '', {
    httpOnly: true,
    expires: new Date(0),
    sameSite: process.env.NODE_ENV === 'production' ? 'strict' : 'lax',
    secure: process.env.NODE_ENV === 'production',
  });

  return res.status(200).json({ message: 'Logged out successfully.' });
}

function getMe(req, res) {
  return res.status(200).json({ user: formatUser(req.user) });
}

async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    if (!email) {
      res.status(400);
      return next(new Error('Please provide your account email.'));
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      // Return generic message to prevent email enumeration.
      return res.status(200).json({
        message: 'If an account with that email exists, a 6-digit reset code has been generated.',
      });
    }

    const rawCode = crypto.randomInt(100000, 1000000).toString();
    user.resetPasswordToken = crypto.createHash('sha256').update(rawCode).digest('hex');
    user.resetPasswordExpire = new Date(Date.now() + 15 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    const payload = {
      message: 'If an account with that email exists, a 6-digit reset code has been sent.',
    };

    if (isSmtpConfigured()) {
      await sendPasswordResetCode({
        to: user.email,
        name: user.name,
        code: rawCode,
      });
    } else if (process.env.NODE_ENV === 'development') {
      // Fallback for local testing before SMTP_USER/SMTP_PASS are set in backend/.env.
      payload.devResetCode = rawCode;
      payload.message =
        'SMTP is not configured yet. Use the development reset code below (set SMTP_USER/SMTP_PASS in backend/.env to send real emails).';
    }

    return res.status(200).json(payload);
  } catch (err) {
    return next(err);
  }
}

async function resetPassword(req, res, next) {
  try {
    const { email, code, password } = req.body;

    if (!email || !code || !password) {
      res.status(400);
      return next(new Error('Email, 6-digit verification code, and new password are required.'));
    }

    if (password.length < 6) {
      res.status(400);
      return next(new Error('New password must be at least 6 characters long.'));
    }

    const hashedCode = crypto.createHash('sha256').update(String(code).trim()).digest('hex');
    const user = await User.findOne({
      email: email.toLowerCase().trim(),
      resetPasswordToken: hashedCode,
      resetPasswordExpire: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpire');

    if (!user) {
      res.status(400);
      return next(new Error('Invalid or expired verification code.'));
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    return sendAuthResponse(res, 200, user);
  } catch (err) {
    return next(err);
  }
}

async function googleAuth(req, res, next) {
  try {
    const { idToken, rememberMe } = req.body;
    if (!idToken) {
      res.status(400);
      return next(new Error('Firebase ID token is required.'));
    }

    const decoded = await verifyFirebaseIdToken(idToken);
    if (!decoded.email) {
      res.status(400);
      return next(new Error('Google account did not provide an email address.'));
    }

    const normalizedEmail = decoded.email.toLowerCase().trim();
    let user = await User.findOne({ email: normalizedEmail });

    if (!user) {
      user = await User.create({
        name: decoded.name || normalizedEmail.split('@')[0],
        email: normalizedEmail,
        authProvider: 'google',
        firebaseUid: decoded.uid,
        avatarUrl: decoded.picture || '',
        role: 'user',
      });
    } else {
      if (!user.isActive) {
        res.status(403);
        return next(new Error('Your account has been deactivated. Contact an administrator.'));
      }
      let dirty = false;
      if (!user.firebaseUid) {
        user.firebaseUid = decoded.uid;
        dirty = true;
      }
      if (!user.avatarUrl && decoded.picture) {
        user.avatarUrl = decoded.picture;
        dirty = true;
      }
      if (dirty) await user.save({ validateBeforeSave: false });
    }

    return sendAuthResponse(res, 200, user, Boolean(rememberMe));
  } catch (err) {
    if (err.statusCode) {
      res.status(err.statusCode);
    }
    return next(err);
  }
}

module.exports = {
  register,
  login,
  googleAuth,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
};
