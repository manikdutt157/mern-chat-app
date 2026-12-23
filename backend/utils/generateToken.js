import jwt from "jsonwebtoken";

const generateTokenAndSetCookie = (userId, res) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  const token = jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: "15d",
  });

  const sameSite = process.env.COOKIE_SAMESITE || "strict";
  const secure =
    process.env.COOKIE_SECURE === "true" ||
    (process.env.COOKIE_SECURE !== "false" && process.env.NODE_ENV === "production");

  res.cookie("jwt", token, {
    maxAge: 15 * 24 * 60 * 60 * 1000, // MS
    httpOnly: true, // prevent XSS access
    sameSite, // "strict" for same-site/proxy setups, "none" for cross-site deployments
    secure, // required when sameSite is "none"
    path: "/",
  });
};

export default generateTokenAndSetCookie;
