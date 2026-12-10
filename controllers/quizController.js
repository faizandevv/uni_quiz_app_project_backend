const Quiz = require("../models/Quiz");
const Result = require("../models/Result");

const CATEGORIES = ["Math", "English", "Urdu"];

// GET /api/quizzes?category=Math   (list of quizzes, no questions)
const getQuizzes = async (req, res) => {
  try {
    const filter = {};

    if (req.query.category) {
      filter.category = req.query.category;
    }

    const quizzes = await Quiz.find(filter)
      .select("title category createdAt questions")
      .sort({ createdAt: -1 });

    const list = quizzes.map((quiz) => {
      return {
        _id: quiz._id,
        title: quiz.title,
        category: quiz.category,
        totalQuestions: quiz.questions.length,
        createdAt: quiz.createdAt,
      };
    });

    res.json(list);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/quizzes/:id   (questions WITHOUT correct answers)
const getQuizById = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found." });
    }

    const questions = quiz.questions.map((q) => {
      return {
        _id: q._id,
        questionText: q.questionText,
        options: q.options,
      };
    });

    res.json({
      _id: quiz._id,
      title: quiz.title,
      category: quiz.category,
      questions: questions,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/quizzes/:id/submit   body: { answers: [0, 2, 1, ...] }
const submitQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found." });
    }

    const answers = req.body.answers;

    if (!Array.isArray(answers)) {
      return res.status(400).json({ message: "Answers must be an array." });
    }

    let score = 0;

    const review = quiz.questions.map((question, index) => {
      const selected = answers[index];
      const isCorrect = selected === question.correctAnswer;

      if (isCorrect) {
        score += 1;
      }

      return {
        questionText: question.questionText,
        options: question.options,
        selectedAnswer: selected === undefined ? null : selected,
        correctAnswer: question.correctAnswer,
        isCorrect: isCorrect,
      };
    });

    const totalQuestions = quiz.questions.length;
    const percentage = Math.round((score / totalQuestions) * 100);

    await Result.create({
      user: req.user._id,
      quiz: quiz._id,
      category: quiz.category,
      score: score,
      totalQuestions: totalQuestions,
      percentage: percentage,
    });

    res.json({
      quizTitle: quiz.title,
      category: quiz.category,
      score: score,
      totalQuestions: totalQuestions,
      percentage: percentage,
      review: review,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/quizzes   (admin only)
const createQuiz = async (req, res) => {
  try {
    const { title, category, questions } = req.body;

    if (!title || !category || !questions || questions.length === 0) {
      return res
        .status(400)
        .json({ message: "Title, category and questions are required." });
    }

    if (!CATEGORIES.includes(category)) {
      return res.status(400).json({ message: "Invalid category." });
    }

    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];

      if (!q.questionText || !q.questionText.trim()) {
        return res
          .status(400)
          .json({ message: "Question " + (i + 1) + " text is empty." });
      }

      if (!Array.isArray(q.options) || q.options.length !== 4) {
        return res
          .status(400)
          .json({ message: "Question " + (i + 1) + " needs 4 options." });
      }

      if (q.options.some((option) => !option || !option.trim())) {
        return res
          .status(400)
          .json({ message: "Question " + (i + 1) + " has an empty option." });
      }

      if (![0, 1, 2, 3].includes(q.correctAnswer)) {
        return res.status(400).json({
          message: "Question " + (i + 1) + " needs a correct answer.",
        });
      }
    }

    const quiz = await Quiz.create({
      title: title,
      category: category,
      questions: questions,
      createdBy: req.user._id,
    });

    res.status(201).json(quiz);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/quizzes/:id   (admin only)
const deleteQuiz = async (req, res) => {
  try {
    const quiz = await Quiz.findById(req.params.id);

    if (!quiz) {
      return res.status(404).json({ message: "Quiz not found." });
    }

    await Result.deleteMany({ quiz: quiz._id });
    await quiz.deleteOne();

    res.json({ message: "Quiz deleted." });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getQuizzes,
  getQuizById,
  submitQuiz,
  createQuiz,
  deleteQuiz,
};
