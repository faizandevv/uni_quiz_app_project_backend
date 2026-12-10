const express = require("express");
const router = express.Router();

const {
  signup,
  login,
  getProfile,
  getLeaderboard,
} = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");

router.post("/signup", signup);
router.post("/login", login);
router.get("/profile", protect, getProfile);
router.get("/leaderboard", protect, getLeaderboard);

module.exports = router;
