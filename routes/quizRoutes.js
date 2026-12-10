const express = require("express");
const router = express.Router();

const {
  getQuizzes,
  getQuizById,
  submitQuiz,
  createQuiz,
  deleteQuiz,
} = require("../controllers/quizController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

// logged-in users
router.get("/", protect, getQuizzes);
router.get("/:id", protect, getQuizById);
router.post("/:id/submit", protect, submitQuiz);

// admin only
router.post("/", protect, adminOnly, createQuiz);
router.delete("/:id", protect, adminOnly, deleteQuiz);

module.exports = router;
