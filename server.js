
const express = require("express");
const multer = require("multer");
const mongoose = require("mongoose");
const session = require("express-session");
const fs = require("fs");
const bodyParser = require("body-parser");
const path = require("path");
const Tesseract = require("tesseract.js");
const generatePetition = require("./petitionTemplate");

const app = express();
const PORT = 3000;

const IPC = require("./ipcModel");
const upload = multer({ dest: "uploads/" });

app.use(express.static("public"));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.json());
app.use(session({
  secret: "bail-secret",
  resave: false,
  saveUninitialized: true,
}));

mongoose.connect("mongodb://127.0.0.1:27017/bailreckoner", {
  useNewUrlParser: true,
  useUnifiedTopology: true,
}).then(() => console.log("✅ MongoDB connected"))
  .catch(err => console.error("❌ MongoDB error:", err));

let users = [];
if (fs.existsSync("users.json")) {
  users = JSON.parse(fs.readFileSync("users.json"));
}

app.post("/signup", (req, res) => {
  const { username, password, role } = req.body;
  if (users.find(u => u.username === username)) {
    return res.send("Username already exists");
  }
  users.push({ username, password, role });
  fs.writeFileSync("users.json", JSON.stringify(users));
  res.redirect("/index.html");
});

app.post("/login", (req, res) => {
  const { username, password } = req.body;
  const user = users.find(u => u.username === username && u.password === password);
  if (!user) return res.send("Invalid credentials");
  req.session.user = user;
  res.redirect("/dashboard.html");
});

app.get("/dashboard", (req, res) => {
  if (!req.session.user) return res.redirect("/index.html");
  res.sendFile(path.join(__dirname, "public", "dashboard.html"));
});

app.post("/check", upload.single("fir"), async (req, res) => {
  if (!req.session.user) return res.status(401).send("Login required");
  const role = req.session.user.role;
  if (role !== "undertrial") {
    return res.status(403).send("Access denied: Only undertrial users can check eligibility.");
  }

  let ipcSection = req.body.ipc;

  if (req.file) {
    const imagePath = req.file.path;
    const ocrResult = await Tesseract.recognize(imagePath, 'eng');
    const text = ocrResult.data.text;
    const match = text.match(/IPC\s*(\d+)/i);
    if (match) {
      ipcSection = match[1];
    }
  }

  const record = await IPC.findOne({ section: ipcSection });
  if (!record) {
    return res.json({ result: "❓ IPC section not found in database." });
  }

  let petition = "";
  try {
    petition = generatePetition(
      ipcSection,
      record.caseName,
      record.isBailable,
      req.session.user.username
    );
  } catch (e) {
    console.error("Petition generation error:", e);
    petition = "Could not generate petition.";
  }

  res.json({
    result: record.isBailable
      ? `✅ Bailable – ${record.caseName}`
      : `❌ Not Bailable – ${record.caseName}`,
    petition
  });
});


app.get("/seed100", async (req, res) => {
  const data = JSON.parse(fs.readFileSync("ipc_seed_100.json"));
  await IPC.insertMany(data);
  res.send("✅ 100+ IPC sections seeded into database.");
});
app.get("/dashboard", (req, res) => {
  if (!req.session.user) return res.redirect("/index.html");
  const role = req.session.user.role;

  if (role === "undertrial") {
    return res.sendFile(path.join(__dirname, "public", "dashboard.html"));
  } else if (role === "legal") {
    return res.sendFile(path.join(__dirname, "public", "legal.html"));
  } else if (role === "judge") {
    return res.sendFile(path.join(__dirname, "public", "judge.html"));
  } else {
    return res.status(403).send("Unknown role.");
  }
});


app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
