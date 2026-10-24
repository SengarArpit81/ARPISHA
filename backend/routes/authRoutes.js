
const express = require("express");
const router = express.Router();

const {
  signup,
  login,
  me,
  logout,
} = require("../controllers/authController");

router.post("/signup", signup);
router.post("/login", login);
router.get("/me", me);
router.get("/test", (req, res) => {
  res.json({ success: true, message: "Auth routes are working" });
});
router.post("/logout", logout);

module.exports = router;
