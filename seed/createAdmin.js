// Run once:  npm run seed:admin
require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

const createAdmin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const email = process.env.ADMIN_EMAIL.toLowerCase();
    const existing = await User.findOne({ email: email });

    if (existing) {
      existing.role = "admin";
      await existing.save();
      console.log("User already existed. Role set to admin:", email);
    } else {
      const hashedPassword = await bcrypt.hash(process.env.ADMIN_PASSWORD, 10);

      await User.create({
        name: process.env.ADMIN_NAME,
        email: email,
        password: hashedPassword,
        role: "admin",
      });

      console.log("Admin created:", email);
    }

    process.exit(0);
  } catch (error) {
    console.log("Error:", error.message);
    process.exit(1);
  }
};

createAdmin();
