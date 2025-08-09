// server.js
require("dotenv").config();
const express = require("express");
const morgan = require("morgan");
const mongoose = require("mongoose");
const path = require("path");

// ---- config
const PORT = process.env.PORT || 8000;
const MONGODB_URI =
  process.env.MONGODB_URI || "mongodb://localhost:27017/workouts";

// ---- app
const app = express();

app.use(morgan("dev"));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// Health check
app.get("/health", (_req, res) => res.status(200).send("ok"));

// Swagger (if you already set it up elsewhere, keep that; otherwise comment this out)
// const swaggerUi = require("swagger-ui-express");
// const yaml = require("yamljs");
// const spec = yaml.load(path.join(__dirname, "openapi.yaml"));
// app.use("/docs", swaggerUi.serve, swaggerUi.setup(spec));

// ---- routes (your files export a function that takes app)
require("./routes/api-routes")(app);
require("./routes/html-routes")(app);

// ---- db
mongoose.connect(MONGODB_URI);
mongoose.connection.on("connected", () =>
  console.log("✅ MongoDB connected")
);
mongoose.connection.on("error", (err) =>
  console.error("❌ MongoDB error:", err.message)
);

// ---- start (define AFTER app is created and routes mounted)
app.listen(PORT, () =>
  console.log(`Workout Monitor running @ http://localhost:${PORT}`)
);

// Optional: export for tests
module.exports = app;
