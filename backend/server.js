const dns = require("dns");
const net = require("net");
dns.setDefaultResultOrder("ipv4first");
net.setDefaultAutoSelectFamily(false);

require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

if (!process.env.JWT_SECRET) {
  console.error("JWT_SECRET missing in .env  (copy .env.example to .env)");
}

app.get("/", (req, res) => res.send("Skin Clinic ERP API Running"));

app.use("/api/auth", require("./routes/auth").router);       // login
app.use("/api/patient", require("./routes/portal").router);  // patient portal
app.use("/api/staff", require("./routes/staff"));            // staff / doctor
app.use("/api/ai", require("./routes/ai"));                  // AI assistant

// Saved skin photos ko browser mein dikhane ke liye
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log("Server running on port " + PORT));