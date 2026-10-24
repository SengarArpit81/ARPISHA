
const authService = require("../services/authService");

// ==================== SIGNUP ====================
async function signup(req, res) {
  try {
    const { name, email, password } = req.body;

    // Validate required fields
    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required",
      });
    }

    // Validate name and email length
    if (
      name.trim().length > 100 ||
      email.trim().length > 255
    ) {
      return res.status(400).json({
        success: false,
        message: "Name or email is too long",
      });
    }

    // Validate password length
    if (password.length < 8 || password.length > 72) {
      return res.status(400).json({
        success: false,
        message: "Password must be 8–72 characters long",
      });
    }

    // Create user in database
    const user = await authService.signup({
      name,
      email,
      password,
    });

    // Create authenticated session
    req.session.regenerate((sessionError) => {
      if (sessionError) {
        console.error("Signup session error:", sessionError);

        return res.status(500).json({
          success: false,
          message: "Account created, but session creation failed",
        });
      }

      req.session.user = user;

      req.session.save((saveError) => {
        if (saveError) {
          console.error("Signup session save error:", saveError);

          return res.status(500).json({
            success: false,
            message: "Account created, but session could not be saved",
          });
        }

        return res.status(201).json({
          success: true,
          message: "Account created successfully",
          user,
        });
      });
    });
  } catch (error) {
    // Log the actual error in the backend terminal
    console.error("Signup error:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Email is already registered",
      });
    }

    return res.status(error.status || 500).json({
      success: false,
      message: error.status
        ? error.message
        : "Signup failed",
    });
  }
}

// ==================== LOGIN ====================
async function login(req, res) {
  try {
    const { email, password } = req.body;

    // Validate required fields
    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    // Verify credentials
    const user = await authService.login({
      email,
      password,
    });

    // Regenerate session after authentication
    req.session.regenerate((sessionError) => {
      if (sessionError) {
        console.error("Login session error:", sessionError);

        return res.status(500).json({
          success: false,
          message: "Could not create login session",
        });
      }

      req.session.user = user;

      req.session.save((saveError) => {
        if (saveError) {
          console.error("Login session save error:", saveError);

          return res.status(500).json({
            success: false,
            message: "Could not save login session",
          });
        }

        return res.json({
          success: true,
          message: "Login successful",
          user,
        });
      });
    });
  } catch (error) {
    console.error("Login error:", error);

    return res.status(error.status || 500).json({
      success: false,
      message: error.status
        ? error.message
        : "Login failed",
    });
  }
}

// ==================== CHECK CURRENT USER ====================
function me(req, res) {
  return res.json({
    success: true,
    user: req.session.user || null,
  });
}

// ==================== LOGOUT ====================
function logout(req, res) {
  req.session.destroy((error) => {
    if (error) {
      console.error("Logout error:", error);

      return res.status(500).json({
        success: false,
        message: "Logout failed",
      });
    }

    res.clearCookie("shopkart.sid", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });

    return res.json({
      success: true,
      message: "Logged out successfully",
    });
  });
}

module.exports = {
  signup,
  login,
  me,
  logout,
};
