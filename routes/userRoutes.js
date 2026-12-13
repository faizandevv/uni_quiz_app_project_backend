const express = require("express");
const router = express.Router();

const {
  signup,
  login,
  getProfile,
  getLeaderboard,
} = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");
const { authLimiter } = require("../middleware/rateLimitMiddleware");

router.post("/signup", authLimiter, signup);
router.post("/login", authLimiter, login);
router.get("/profile", protect, getProfile);
router.get("/leaderboard", protect, getLeaderboard);

module.exports = router;
