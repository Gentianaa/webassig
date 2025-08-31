// server.js
const express = require("express");
const { MongoClient, ObjectId } = require("mongodb");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const cors = require("cors");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { TwitterApi } = require("twitter-api-v2");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || "supersecret";

// CORS setup
const allowedOrigins = ["http://localhost:5173", "http://localhost:5190"];
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) callback(null, true);
      else callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json());

// Ensure uploads folder exists
const uploadsDir = path.join(__dirname, "uploads");
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);

// Serve uploaded files statically
app.use("/uploads", express.static(uploadsDir));

// MongoDB setup
let db, users;
async function connectDB() {
  try {
    const client = new MongoClient(process.env.MONGO_URI);
    await client.connect();
    db = client.db("myDatabase");
    users = db.collection("users");
    await users.createIndex({ email: 1 }, { unique: true });
    console.log("✅ Connected to MongoDB and index created");
  } catch (err) {
    console.error("❌ MongoDB connection failed:", err);
    process.exit(1);
  }
}

// Auth middleware
function auth(req, res, next) {
  const token = (req.headers.authorization || "").replace("Bearer ", "");
  if (!token) return res.status(401).json({ error: "No token provided" });

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.userId = payload.id;
    next();
  } catch {
    res.status(403).json({ error: "Invalid token" });
  }
}

// Multer setup
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${Date.now()}-${file.originalname}`);
  },
});
const upload = multer({ storage });

// Twitter client (keys matched to .env exactly)
const twitterClient = new TwitterApi({
  appKey: process.env.TWITTER_API_KEY,
  appSecret: process.env.TWITTER_API_SECRET_KEY,
  accessToken: process.env.TWITTER_ACCESS_TOKEN,
  accessSecret: process.env.TWITTER_ACCESS_TOKEN_SECRET,
});

// Routes
app.get("/", (req, res) => res.send("Server is running"));

// Register
app.post("/register", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password)
      return res.status(400).json({ error: "Email and password are required" });
    if (password.length < 4)
      return res.status(400).json({ error: "Password must be at least 4 characters" });

    const hashedPassword = await bcrypt.hash(password, 10);
    const result = await users.insertOne({
      email,
      password: hashedPassword,
      createdAt: new Date(),
    });

    res.json({ message: "User registered successfully", id: result.insertedId });
  } catch (err) {
    if (err.code === 11000)
      return res.status(409).json({ error: "Email already taken" });
    console.error(err);
    res.status(500).json({ error: "Registration failed" });
  }
});

// Login
app.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password)
      return res.status(400).json({ error: "Email and password are required" });

    const user = await users.findOne({ email });
    if (!user) return res.status(400).json({ error: "Invalid credentials" });

    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(400).json({ error: "Invalid credentials" });

    const token = jwt.sign({ id: user._id.toString() }, JWT_SECRET, { expiresIn: "1h" });
    res.json({ token });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Login failed" });
  }
});

// Current user
app.get("/me", auth, async (req, res) => {
  const user = await users.findOne(
    { _id: new ObjectId(req.userId) },
    { projection: { password: 0 } }
  );
  res.json(user);
});

// Upload + Tweet
app.post("/upload", auth, upload.single("media"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "No file uploaded" });

  const filePath = path.join(uploadsDir, req.file.filename);
  const fileUrl = `${req.protocol}://${req.get("host")}/uploads/${req.file.filename}`;

  try {
    console.log("Uploading file:", filePath);

    // Upload media to Twitter
    const mediaId = await twitterClient.v1.uploadMedia(filePath);
    console.log("✅ Media uploaded, ID:", mediaId);

    // Post tweet with media
    const tweet = await twitterClient.v1.tweet("Check out my new upload!", {
      media_ids: [mediaId],
    });
    console.log("✅ Tweet posted, ID:", tweet.id_str);

    res.json({
      message: "✅ File uploaded & Tweet posted successfully!",
      url: fileUrl,
      twitterUrl: `https://twitter.com/${tweet.user?.screen_name}/status/${tweet.id_str}`,
    });
  } catch (err) {
    console.error("❌ Full Upload/Tweet error:", err);

    res.status(500).json({
      message: "Upload/Tweet failed",
      error: err.message,
    });
  }
});

// Dummy auth callback route (so Twitter has somewhere to redirect)
app.get("/auth/callback", (req, res) => {
  res.send("Twitter auth callback reached (not used in this demo).");
});

// Start server
connectDB().then(() =>
  app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`))
);
