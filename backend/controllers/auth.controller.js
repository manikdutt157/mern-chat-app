import User from "../models/user.model.js";
import bcrypt from "bcryptjs";
import generateTokenAndSetCookie from "../utils/generateToken.js";

const sanitizeUser = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  username: user.username,
  profilePic: user.profilePic,
});

export const signup = async (req, res) => {
  try {
    const { fullName, username, password, confirmPassword, gender } = req.body;

    if (
      typeof fullName !== "string" ||
      typeof username !== "string" ||
      typeof password !== "string" ||
      typeof confirmPassword !== "string" ||
      typeof gender !== "string"
    ) {
      return res.status(400).json({ error: "All fields are required" });
    }

    const cleanFullName = String(fullName).trim();
    const cleanUsername = String(username).trim().toLowerCase();
    const cleanGender = String(gender).toLowerCase();

    if (cleanFullName.length < 2 || cleanFullName.length > 50) {
      return res.status(400).json({ error: "Full name must be 2-50 characters" });
    }

    if (!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) {
      return res
        .status(400)
        .json({ error: "Username must be 3-20 chars (letters, numbers, underscore)" });
    }

    if (!["male", "female"].includes(cleanGender)) {
      return res.status(400).json({ error: "Invalid gender" });
    }

    if (String(password).length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }

    if (password !== confirmPassword) {
      return res.status(400).json({ error: "Passwords do not match" });
    }

    const existingUser = await User.findOne({ username: cleanUsername });
    if (existingUser) {
      return res.status(400).json({ error: "Username already exists" });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const boyProfilePic = `https://avatar.iran.liara.run/public/boy?username=${encodeURIComponent(cleanUsername)}`;
    const girlProfilePic = `https://avatar.iran.liara.run/public/girl?username=${encodeURIComponent(cleanUsername)}`;

    const newUser = new User({
      fullName: cleanFullName,
      username: cleanUsername,
      password: hashedPassword,
      gender: cleanGender,
      profilePic: cleanGender === "male" ? boyProfilePic : girlProfilePic,
    });

    await newUser.save();
    generateTokenAndSetCookie(newUser._id, res);

    return res.status(201).json(sanitizeUser(newUser));
  } catch (error) {
    console.error("Error in signup controller:", error.message);
    if (error?.code === 11000) {
      return res.status(400).json({ error: "Username already exists" });
    }
    return res.status(500).json({ error: "Internal Server Error" });
  }
};

export const login = async (req, res) => {
  try {
    const { username, password } = req.body;

    if (typeof username !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Username and password are required" });
    }

    const cleanUsername = String(username).trim().toLowerCase();
    const user = await User.findOne({ username: cleanUsername });

    // Always compare to avoid obvious user-enumeration timing differences.
    const isPasswordCorrect = await bcrypt.compare(password, user?.password || "");

    if (!user || !isPasswordCorrect) {
      return res.status(400).json({ error: "Invalid username or password" });
    }

    generateTokenAndSetCookie(user._id, res);
    return res.status(200).json(sanitizeUser(user));
  } catch (error) {
    console.error("Error in login controller:", error.message);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};

export const logout = (req, res) => {
  try {
    const sameSite = process.env.COOKIE_SAMESITE || "strict";
    const secure =
      process.env.COOKIE_SECURE === "true" ||
      (process.env.COOKIE_SECURE !== "false" && process.env.NODE_ENV === "production");

    res.clearCookie("jwt", {
      httpOnly: true,
      sameSite,
      secure,
      path: "/",
    });
    return res.status(200).json({ message: "Logged out successfully" });
  } catch (error) {
    console.error("Error in logout controller:", error.message);
    return res.status(500).json({ error: "Internal Server Error" });
  }
};
