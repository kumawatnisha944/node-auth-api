const express = require("express");
const session = require("express-session");
const multer = require("multer");
const { stringify } = require("csv-stringify");
const app = express();
const PORT = process.env.PORT || 5000;
app.get("/", (req, res) => {
  res.send("Node Auth API is running 🚀");
});
// ============================Middleware============================
app.use(express.json());

app.use(
  session({
    secret: "secret-key",
    resave: false,
    saveUninitialized: true,
  })
);
// ============================In-Memory Database============================
let users = [];
/*
Example user structure
{
 id:1,
 username:"nisha",
 password:"1234",
 profilePic: Buffer
}
*/
//============================Multer Setup (Buffer Storage)============================
const storage = multer.memoryStorage();
const upload = multer({ storage });
// ============================Auth Middleware============================
function authMiddleware(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ message: "Unauthorized. Please login." });
  }
  next();
}
// ============================Register API============================
app.post("/register", (req, res) => {
  const { username, password } = req.body;

  const user = {
    id: Date.now(),
    username,
    password,
  };
  users.push(user);

  res.json({
    message: "User registered successfully",
    user,
  });
});
// ============================Login API============================
app.post("/login", (req, res) => {
  const { username, password } = req.body;
  const user = users.find(
    (u) => u.username === username && u.password === password
  );
  if (!user) {
    return res.status(401).json({ message: "Invalid credentials" });
  }
  req.session.userId = user.id;
  res.json({ message: "Login successful" });
});
// ============================Protected Profile Route============================
app.get("/profile", authMiddleware, (req, res) => {
  const user = users.find((u) => u.id === req.session.userId);
  res.json({
    message: "User profile",
    user,
  });
});
// ============================ Upload Profile Picture============================
app.post(
  "/upload-profile",
  authMiddleware,
  upload.single("photo"),
  (req, res) => {
    const user = users.find((u) => u.id === req.session.userId);
    user.profilePic = req.file.buffer;
    res.json({
      message: "Profile picture uploaded successfully",
    });
  }
);
// ============================Export Users CSV (Streams)============================
app.get("/export-users", (req, res) => {
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=users.csv");
  const stringifier = stringify({
    header: true,
    columns: ["id", "username"],
  });
  stringifier.pipe(res);
  users.forEach((user) => {
    stringifier.write([user.id, user.username]);
  });
  stringifier.end();
});

// ============================Logout API============================
app.get("/logout", (req, res) => {
  req.session.destroy(() => {
    res.json({ message: "Logged out successfully" });
  });
});
// ============================Global Error Handler============================
app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    message: "Something went wrong",
  });
});


// ============================
// Server Start
// ============================

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});