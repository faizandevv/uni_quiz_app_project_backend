const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Result = require("../models/Result");

const createToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || "7d",
  });
};

// POST /api/users/signup
const signup = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ message: "All fields are required." });
    }

    if (password.length < 6) {
      return res
        .status(400)
        .json({ message: "Password must be at least 6 characters." });
    }

    const existingUser = await User.findOne({ email: email.toLowerCase() });

    if (existingUser) {
      return res.status(400).json({ message: "Email already registered." });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // role is always "user" on signup. Admin is created using the seed script.
    const user = await User.create({
      name: name,
      email: email,
      password: hashedPassword,
      role: "user",
    });

    res.status(201).json({
      token: createToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/users/login
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email and password required." });
    }

    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      return res.status(400).json({ message: "Invalid email or password." });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password." });
    }

    res.json({
      token: createToken(user._id),
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/users/profile  (profile info + quiz history + stats)
const getProfile = async (req, res) => {
  try {
    const history = await Result.find({ user: req.user._id })
      .populate("quiz", "title category")
      .sort({ createdAt: -1 });

    const totalQuizzes = history.length;
    let totalScore = 0;
    let totalPercentage = 0;
    let bestPercentage = 0;
    const byCategory = {};

    history.forEach((item) => {
      totalScore += item.score;
      totalPercentage += item.percentage;

      if (item.percentage > bestPercentage) {
        bestPercentage = item.percentage;
      }

      if (!byCategory[item.category]) {
        byCategory[item.category] = { attempts: 0, totalPercentage: 0 };
      }

      byCategory[item.category].attempts += 1;
      byCategory[item.category].totalPercentage += item.percentage;
    });

    const categoryProgress = Object.keys(byCategory).map((name) => {
      return {
        category: name,
        attempts: byCategory[name].attempts,
        averagePercentage: Math.round(
          byCategory[name].totalPercentage / byCategory[name].attempts
        ),
      };
    });

    const averagePercentage =
      totalQuizzes > 0 ? Math.round(totalPercentage / totalQuizzes) : 0;

    res.json({
      user: req.user,
      stats: {
        totalQuizzes: totalQuizzes,
        totalScore: totalScore,
        averagePercentage: averagePercentage,
        bestPercentage: bestPercentage,
        categoryProgress: categoryProgress,
      },
      history: history,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/users/leaderboard  (ranked by total score)
const getLeaderboard = async (req, res) => {
  try {
    const leaderboard = await Result.aggregate([
      {
        $group: {
          _id: "$user",
          totalScore: { $sum: "$score" },
          quizzesTaken: { $sum: 1 },
          averagePercentage: { $avg: "$percentage" },
        },
      },
      { $sort: { totalScore: -1, averagePercentage: -1 } },
      { $limit: 50 },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "userInfo",
        },
      },
      { $unwind: "$userInfo" },
      {
        $project: {
          _id: 0,
          userId: "$_id",
          name: "$userInfo.name",
          totalScore: 1,
          quizzesTaken: 1,
          averagePercentage: { $round: ["$averagePercentage", 0] },
        },
      },
    ]);

    res.json(leaderboard);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = { signup, login, getProfile, getLeaderboard };
