require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const userRoutes = require("./routes/userRoutes");
const quizRoutes = require("./routes/quizRoutes");
const { apiLimiter } = require("./middleware/rateLimitMiddleware");

const app = express();

app.set("trust proxy", 1);

connectDB();

app.use(
  cors({
    origin: process.env.CLIENT_URL,
  })
);
app.use(express.json());
app.use("/api", apiLimiter);

app.get("/", (req, res) => {
  res.send("Quiz API is running");
});

app.use("/api/users", userRoutes);
app.use("/api/quizzes", quizRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log("Server running on port " + PORT);
});
