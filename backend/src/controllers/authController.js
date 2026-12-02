const crypto = require('crypto');
const jwt = require('jsonwebtoken');

const User = require('../models/User');
const { sendEmail } = require('../config/email');

const {
  generateAccessToken,
  generateRefreshToken,
  formatResponse,
  validateEmail,
  validatePassword,
  normalizeEmail,
} = require('../utils/helpers');

const normalizeRole = (role) => {
  const value = String(role || '').trim().toLowerCase();
  if (!value) return 'candidate';
  if (value === 'recruiter') return 'interviewer';
  return value;
};

/* =========================================================
   OTP GENERATOR
========================================================= */

const generateOtpCode = () => {
  return String(
    Math.floor(100000 + Math.random() * 900000)
  );
};

/* =========================================================
   SEND VERIFICATION OTP
========================================================= */

const sendVerificationOtp = async (user) => {
  const otp = generateOtpCode();

  user.verificationCode = otp;

  user.otpExpiresAt = new Date(
    Date.now() + 5 * 60 * 1000
  );

  await user.save();

  await sendEmail({
    email: user.email,

    subject: 'Your HireLens Login Verification OTP',

    message: `
      <div style="
        font-family: Arial, sans-serif;
        max-width: 480px;
        margin: 0 auto;
        padding: 24px;
        border: 1px solid #e5e7eb;
        border-radius: 12px;
        background: #f8fafc;
      ">

        <h2 style="
          margin: 0 0 12px;
          color: #111827;
        ">
          HireLens Verification Code
        </h2>

        <p style="
          margin: 0 0 16px;
          color: #374151;
        ">
          Use the following OTP to verify your login.
        </p>

        <div style="
          background: #ffffff;
          border: 1px solid #dbeafe;
          border-radius: 8px;
          padding: 16px;
          text-align: center;
          font-size: 32px;
          font-weight: 700;
          letter-spacing: 6px;
          color: #1d4ed8;
        ">
          ${otp}
        </div>

        <p style="
          margin-top: 16px;
          color: #6b7280;
        ">
          This OTP will expire in 5 minutes.
        </p>

        <p style="
          margin-top: 12px;
          color: #6b7280;
          font-size: 13px;
        ">
          If you did not request this OTP, please ignore this email.
        </p>

        <hr style="
          margin: 24px 0;
          border: none;
          border-top: 1px solid #e5e7eb;
        ">

        <p style="
          margin: 0;
          color: #9ca3af;
          font-size: 12px;
          text-align: center;
        ">
          © ${new Date().getFullYear()} HireLens
        </p>

      </div>
    `,
  })
    .then(() => {
      console.log(`OTP email sent successfully to ${user.email}`);
    })
    .catch((error) => {
      console.error('OTP email delivery failed:', error.message || error);
    });

  return otp;
};

/* =========================================================
   LOGIN RATE LIMIT / LOCK
========================================================= */

const loginRateLimitWindowMs =
  15 * 60 * 1000;

const loginRateLimitAttempts = 5;

const clearLockState = (user) => {
  user.loginAttempts = 0;
  user.lockUntil = null;
};

/* =========================================================
   SIGNUP
========================================================= */

exports.signup = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      password,
      role,
      userType,
    } = req.body;

    if (
      !firstName ||
      !lastName ||
      !email ||
      !password
    ) {
      return res
        .status(400)
        .json(
          formatResponse(
            false,
            'All fields are required'
          )
        );
    }

    if (!validateEmail(email)) {
      return res
        .status(400)
        .json(
          formatResponse(
            false,
            'Invalid email format'
          )
        );
    }

    if (!validatePassword(password)) {
      return res
        .status(400)
        .json(
          formatResponse(
            false,
            'Password must be at least 8 chars with uppercase, lowercase, number and symbol'
          )
        );
    }

    const normalizedEmail =
      normalizeEmail(email);

    const existingUser =
      await User.findOne({
        email: normalizedEmail,
      });

    if (existingUser) {
      return res
        .status(409)
        .json(
          formatResponse(
            false,
            'User already exists with this email'
          )
        );
    }

    const safeRole = [
      'candidate',
      'interviewer',
      'recruiter',
      'admin',
    ].includes(role)
      ? normalizeRole(role)
      : 'candidate';

    const user = await User.create({
      firstName: String(firstName).trim(),

      lastName: String(lastName).trim(),

      email: normalizedEmail,

      password,

      role: safeRole,

      userType: userType || 'student',

      isVerified: false,
    });

    return res
      .status(201)
      .json(
        formatResponse(
          true,
          'Account created successfully! Please login to continue.',
          {
            user: {
              id: user._id,
              firstName: user.firstName,
              lastName: user.lastName,
              email: user.email,
              role: user.role,
            },
          }
        )
      );
  } catch (error) {
    console.error(
      'Signup error:',
      error
    );

    return res
      .status(500)
      .json(
        formatResponse(
          false,
          'Signup failed. Please try again.'
        )
      );
  }
};

/* =========================================================
   LOGIN
========================================================= */

exports.login = async (req, res) => {
  try {
    const {
      email,
      password,
    } = req.body;

    if (!email || !password) {
      return res
        .status(400)
        .json(
          formatResponse(
            false,
            'Email and password are required'
          )
        );
    }

    const normalizedEmail =
      normalizeEmail(email);

    const user =
      await User.findOne({
        email: normalizedEmail,
      }).select(
        '+password +refreshToken +verificationCode'
      );

    if (!user) {
      return res
        .status(401)
        .json(
          formatResponse(
            false,
            'Invalid credentials'
          )
        );
    }

    if (user.isBlocked) {
      return res
        .status(403)
        .json(
          formatResponse(
            false,
            'Your account has been blocked'
          )
        );
    }

    if (
      user.lockUntil &&
      user.lockUntil > Date.now()
    ) {
      return res
        .status(423)
        .json(
          formatResponse(
            false,
            'Account temporarily locked due to repeated failed attempts'
          )
        );
    }

    const isPasswordValid =
      await user.matchPassword(password);

    if (!isPasswordValid) {
      user.loginAttempts =
        (user.loginAttempts || 0) + 1;

      if (
        user.loginAttempts >=
        loginRateLimitAttempts
      ) {
        user.lockUntil = new Date(
          Date.now() +
          loginRateLimitWindowMs
        );
      }

      await user.save();

      return res
        .status(401)
        .json(
          formatResponse(
            false,
            'Invalid credentials'
          )
        );
    }

    clearLockState(user);

    /* =====================================================
       OTP VERIFICATION DISABLED FOR NOW
       Uncomment this block if OTP verification is required again.
    ===================================================== */
    // if (!user.isVerified) {
    //   await sendVerificationOtp(user);
    //
    //   return res
    //     .status(200)
    //     .json(
    //       formatResponse(
    //         true,
    //         'OTP sent to your email. Verify to continue.',
    //         {
    //           requiresVerification: true,
    //           email: user.email,
    //           otpExpiresIn: 300,
    //         }
    //       )
    //     );
    // }

    /* =====================================================
       NORMAL LOGIN FOR VERIFIED USER
    ===================================================== */

    user.lastLogin = new Date();

    user.refreshToken = null;

    user.verificationCode = null;

    user.otpExpiresAt = null;

    const accessToken =
      generateAccessToken(user);

    const refreshToken =
      generateRefreshToken(user);

    user.refreshToken =
      refreshToken;

    await user.save();

    return res
      .status(200)
      .json(
        formatResponse(
          true,
          'Login successful',
          {
            user: {
              id: user._id,
              firstName: user.firstName,
              lastName: user.lastName,
              email: user.email,
              role: user.role,
              userType: user.userType,
              profileImage:
                user.profileImage,
              isVerified:
                user.isVerified,
            },

            token: accessToken,

            refreshToken,
          }
        )
      );
  } catch (error) {
    console.error(
      'Login error:',
      error
    );

    return res
      .status(500)
      .json(
        formatResponse(
          false,
          error.message ||
          'Login failed'
        )
      );
  }
};

/* =========================================================
   VERIFY OTP
   OTP verification is temporarily disabled.
   This function is intentionally commented out.
========================================================= */

// exports.verifyOTP = async (
//   req,
//   res
// ) => {
//   try {
//     const {
//       email,
//       otp,
//     } = req.body;
//
//     if (!email || !otp) {
//       return res
//         .status(400)
//         .json(
//           formatResponse(
//             false,
//             'Email and OTP are required'
//           )
//         );
//     }
//
//     const normalizedEmail =
//       normalizeEmail(email);
//
//     const user =
//       await User.findOne({
//         email: normalizedEmail,
//       }).select(
//         '+verificationCode'
//       );
//
//     if (!user) {
//       return res
//         .status(401)
//         .json(
//           formatResponse(
//             false,
//             'Invalid OTP request'
//           )
//         );
//     }
//
//     if (
//       !user.verificationCode ||
//       !user.otpExpiresAt ||
//       new Date(user.otpExpiresAt) <
//       new Date()
//     ) {
//       return res
//         .status(401)
//         .json(
//           formatResponse(
//             false,
//             'OTP expired or invalid'
//           )
//         );
//     }
//
//     if (
//       String(user.verificationCode) !==
//       String(otp).trim()
//     ) {
//       return res
//         .status(401)
//         .json(
//           formatResponse(
//             false,
//             'Invalid OTP'
//           )
//         );
//     }
//
//     user.isVerified = true;
//
//     user.verificationCode = null;
//
//     user.otpExpiresAt = null;
//
//     user.lastLogin = new Date();
//
//     user.loginAttempts = 0;
//
//     user.lockUntil = null;
//
//     const accessToken =
//       generateAccessToken(user);
//
//     const refreshToken =
//       generateRefreshToken(user);
//
//     user.refreshToken =
//       refreshToken;
//
//     await user.save();
//
//     return res
//       .status(200)
//       .json(
//         formatResponse(
//           true,
//           'OTP verified successfully',
//           {
//             user: {
//               id: user._id,
//               firstName: user.firstName,
//               lastName: user.lastName,
//               email: user.email,
//               role: user.role,
//               userType: user.userType,
//               profileImage:
//                 user.profileImage,
//               isVerified:
//                 user.isVerified,
//             },
//
//             token: accessToken,
//
//             refreshToken,
//           }
//         )
//       );
//   } catch (error) {
//     console.error(
//       'Verify OTP error:',
//       error
//     );
//
//     return res
//       .status(500)
//       .json(
//         formatResponse(
//           false,
//           'OTP verification failed'
//         )
//       );
//   }
// };

/* =========================================================
   REFRESH TOKEN
========================================================= */

exports.refreshToken = async (
  req,
  res
) => {
  try {
    const {
      refreshToken,
    } = req.body;

    if (!refreshToken) {
      return res
        .status(401)
        .json(
          formatResponse(
            false,
            'Refresh token required'
          )
        );
    }

    const decoded =
      jwt.verify(
        refreshToken,
        process.env.JWT_REFRESH_SECRET ||
        process.env.JWT_SECRET
      );

    if (
      decoded.type !==
      'refresh'
    ) {
      return res
        .status(401)
        .json(
          formatResponse(
            false,
            'Invalid refresh token type'
          )
        );
    }

    const user =
      await User.findById(
        decoded.id
      ).select(
        '+refreshToken'
      );

    if (
      !user ||
      !user.refreshToken ||
      user.refreshToken !==
      refreshToken
    ) {
      return res
        .status(401)
        .json(
          formatResponse(
            false,
            'Refresh token is invalid or expired'
          )
        );
    }

    const newAccessToken =
      generateAccessToken(user);

    const newRefreshToken =
      generateRefreshToken(user);

    user.refreshToken =
      newRefreshToken;

    await user.save();

    return res
      .status(200)
      .json(
        formatResponse(
          true,
          'Token refreshed',
          {
            token:
              newAccessToken,

            refreshToken:
              newRefreshToken,
          }
        )
      );
  } catch (error) {
    console.error(
      'Refresh token error:',
      error
    );

    return res
      .status(401)
      .json(
        formatResponse(
          false,
          'Invalid or expired refresh token'
        )
      );
  }
};

/* =========================================================
   GET CURRENT USER
========================================================= */

exports.getCurrentUser = async (
  req,
  res
) => {
  try {
    const user =
      await User.findById(
        req.userId
      );

    if (!user) {
      return res
        .status(404)
        .json(
          formatResponse(
            false,
            'User not found'
          )
        );
    }

    return res
      .status(200)
      .json(
        formatResponse(
          true,
          'User retrieved successfully',
          {
            user: {
              id: user._id,
              firstName:
                user.firstName,
              lastName:
                user.lastName,
              email:
                user.email,
              phone:
                user.phone,
              role:
                user.role,
              userType:
                user.userType,
              profileImage:
                user.profileImage,
              company:
                user.company,
              designation:
                user.designation,
              skills:
                user.skills,
              bio:
                user.bio,
              github:
                user.github,
              linkedin:
                user.linkedin,
              portfolio:
                user.portfolio,
              isVerified:
                user.isVerified,
              profileCompletion:
                user.profileCompletion,
            },
          }
        )
      );
  } catch (error) {
    console.error(
      'Get current user error:',
      error
    );

    return res
      .status(500)
      .json(
        formatResponse(
          false,
          'Failed to fetch user'
        )
      );
  }
};

/* =========================================================
   UPDATE PROFILE
========================================================= */

exports.updateProfile = async (
  req,
  res
) => {
  try {
    const {
      firstName,
      lastName,
      phone,
      company,
      designation,
      skills,
      bio,
      github,
      linkedin,
      portfolio,
    } = req.body;

    const normalizedSocial = {
      github: github === undefined ? undefined : (typeof github === 'string' ? github.trim() || null : github),
      linkedin: linkedin === undefined ? undefined : (typeof linkedin === 'string' ? linkedin.trim() || null : linkedin),
      portfolio: portfolio === undefined ? undefined : (typeof portfolio === 'string' ? portfolio.trim() || null : portfolio),
    };

    const user =
      await User.findByIdAndUpdate(
        req.userId,
        {
          firstName:
            firstName?.trim() || undefined,

          lastName:
            lastName?.trim() || undefined,

          phone: phone === undefined ? undefined : (typeof phone === 'string' ? phone.trim() || null : phone),

          company: company === undefined ? undefined : (typeof company === 'string' ? company.trim() || null : company),

          designation: designation === undefined ? undefined : (typeof designation === 'string' ? designation.trim() || null : designation),

          skills: skills === undefined ? undefined : Array.isArray(skills) ? skills : skills.split(',').map((skill) => skill.trim()).filter(Boolean),

          bio: bio === undefined ? undefined : (typeof bio === 'string' ? bio.trim() || null : bio),

          github: normalizedSocial.github,

          linkedin: normalizedSocial.linkedin,

          portfolio: normalizedSocial.portfolio,

          updatedAt:
            new Date(),
        },
        {
          new: true,
        }
      );

    return res
      .status(200)
      .json(
        formatResponse(
          true,
          'Profile updated successfully',
          {
            user,
          }
        )
      );
  } catch (error) {
    console.error(
      'Update profile error:',
      error
    );

    return res
      .status(500)
      .json(
        formatResponse(
          false,
          'Failed to update profile'
        )
      );
  }
};

/* =========================================================
   FORGOT PASSWORD
========================================================= */

exports.forgotPassword = async (
  req,
  res
) => {
  try {
    const { email } =
      req.body;

    if (!email) {
      return res
        .status(400)
        .json(
          formatResponse(
            false,
            'Email is required'
          )
        );
    }

    const normalizedEmail =
      normalizeEmail(email);

    const user =
      await User.findOne({
        email: normalizedEmail,
      });

    if (!user) {
      return res
        .status(200)
        .json(
          formatResponse(
            true,
            'If that email exists, a reset link has been sent.'
          )
        );
    }

    const token =
      crypto
        .randomBytes(32)
        .toString('hex');

    user.resetPasswordToken =
      token;

    user.resetPasswordExpires =
      new Date(
        Date.now() +
        60 * 60 * 1000
      );

    await user.save();

    const frontendUrl =
      process.env.FRONTEND_URL ||
      'https://hire-lens-pi-lime.vercel.app';

    await sendEmail({
      email: user.email,

      subject:
        'Reset your HireLens password',

      message: `
        <div style="
          font-family: Arial, sans-serif;
          max-width: 480px;
          margin: 0 auto;
          padding: 24px;
          border: 1px solid #e5e7eb;
          border-radius: 12px;
          background: #f8fafc;
        ">

          <h2 style="
            margin: 0 0 12px;
            color: #111827;
          ">
            Reset your HireLens Password
          </h2>

          <p style="
            color: #374151;
          ">
            Use the button below to create a new HireLens password.
            This link expires in one hour.
          </p>

          <a
            href="${frontendUrl}/reset-password?token=${encodeURIComponent(token)}"
            style="
              display: inline-block;
              padding: 12px 18px;
              border-radius: 8px;
              color: #ffffff;
              background: #5b35e8;
              text-decoration: none;
              font-weight: 700;
            "
          >
            Reset Password
          </a>

          <p style="
            color: #6b7280;
            font-size: 12px;
            margin-top: 20px;
          ">
            If you did not request this, you can ignore this email.
          </p>

        </div>
      `,
    });

    return res
      .status(200)
      .json(
        formatResponse(
          true,
          'If that email exists, a reset link has been sent.'
        )
      );
  } catch (error) {
    console.error(
      'Forgot password error:',
      error
    );

    return res
      .status(500)
      .json(
        formatResponse(
          false,
          'Unable to process password reset'
        )
      );
  }
};

/* =========================================================
   RESET PASSWORD
========================================================= */

exports.resetPassword = async (
  req,
  res
) => {
  try {
    const {
      token,
      password,
    } = req.body;

    if (!token || !password) {
      return res
        .status(400)
        .json(
          formatResponse(
            false,
            'Reset token and new password are required'
          )
        );
    }

    if (!validatePassword(password)) {
      return res
        .status(400)
        .json(
          formatResponse(
            false,
            'Password must be at least 8 chars with uppercase, lowercase, number and symbol'
          )
        );
    }

    const user =
      await User.findOne({
        resetPasswordToken:
          token,

        resetPasswordExpires: {
          $gt: Date.now(),
        },
      });

    if (!user) {
      return res
        .status(400)
        .json(
          formatResponse(
            false,
            'Password reset link is invalid or expired'
          )
        );
    }

    user.password =
      password;

    user.resetPasswordToken =
      null;

    user.resetPasswordExpires =
      null;

    user.loginAttempts =
      0;

    user.lockUntil =
      null;

    await user.save();

    return res
      .status(200)
      .json(
        formatResponse(
          true,
          'Password reset successful'
        )
      );
  } catch (error) {
    console.error(
      'Reset password error:',
      error
    );

    return res
      .status(500)
      .json(
        formatResponse(
          false,
          'Failed to reset password'
        )
      );
  }
};

/* =========================================================
   LOGOUT
========================================================= */

exports.logout = async (
  req,
  res
) => {
  try {
    const user =
      await User.findById(
        req.userId
      ).select(
        '+refreshToken'
      );

    if (user) {
      user.refreshToken =
        null;

      user.loginAttempts =
        0;

      user.lockUntil =
        null;

      await user.save();
    }

    return res
      .status(200)
      .json(
        formatResponse(
          true,
          'Logged out successfully'
        )
      );
  } catch (error) {
    console.error(
      'Logout error:',
      error
    );

    return res
      .status(500)
      .json(
        formatResponse(
          false,
          'Logout failed'
        )
      );
  }
};