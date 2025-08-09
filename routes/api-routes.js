const db = require("../models");

// OPTIONAL validation (only if you added middleware/validation earlier)
let validate, exerciseSchema;
try {
  validate = require("../middleware/validate");
  ({ exerciseSchema } = require("../validation/workoutValidation"));
} catch (_) {
  validate = () => (_req, _res, next) => next();
}

module.exports = (app) => {
  // Get all workouts, add totalDuration, newest first
  app.get("/api/workouts", async (req, res) => {
    try {
      const result = await db.Workout.aggregate([
        { $addFields: { totalDuration: { $sum: "$exercises.duration" } } },
        { $sort: { day: -1 } }
      ]);
      res.status(200).json(result);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch workouts", error: String(err) });
    }
  });

  // Get last 7 workouts for charts (oldest→newest)
  app.get("/api/workouts/range", async (req, res) => {
    try {
      const result = await db.Workout.aggregate([
        { $addFields: { totalDuration: { $sum: "$exercises.duration" } } },
        { $sort: { day: -1 } },
        { $limit: 7 },
        { $sort: { day: 1 } }
      ]);
      res.status(200).json(result);
    } catch (err) {
      res.status(500).json({ message: "Failed to fetch workouts (range)", error: String(err) });
    }
  });

  // Create workout
  app.post("/api/workouts", async (req, res) => {
    try {
      const newWorkout = await db.Workout.create(req.body || {});
      res.status(201).json(newWorkout);
    } catch (err) {
      res.status(500).json({ message: "Failed to create workout", error: String(err) });
    }
  });

  // Add exercise to workout
  app.put("/api/workouts/:id", validate(exerciseSchema || {}), async (req, res) => {
    try {
      const updated = await db.Workout.findOneAndUpdate(
        { _id: req.params.id },
        { $push: { exercises: req.body } },
        { new: true }
      );
      if (!updated) return res.status(404).json({ message: "Workout not found" });
      res.status(200).json(updated);
    } catch (err) {
      res.status(500).json({ message: "Failed to add exercise", error: String(err) });
    }
  });

  // Delete workout
  app.delete("/api/workouts/:id", async (req, res) => {
    try {
      const result = await db.Workout.deleteOne({ _id: req.params.id });
      if (result.deletedCount === 0) return res.status(404).json({ message: "Workout not found" });
      res.status(200).json({ ok: true });
    } catch (err) {
      res.status(500).json({ message: "Failed to delete workout", error: String(err) });
    }
  });

  // --- NEW: Update a single exercise by its _id inside a workout ---
  app.patch("/api/workouts/:workoutId/exercises/:exerciseId", async (req, res) => {
    try {
      const { workoutId, exerciseId } = req.params;
      const allowed = ["type", "name", "duration", "weight", "reps", "sets", "distance"];
      const $set = {};
      for (const k of allowed) if (Object.prototype.hasOwnProperty.call(req.body, k)) {
        $set[`exercises.$.${k}`] = req.body[k];
      }

      const doc = await db.Workout.findOneAndUpdate(
        { _id: workoutId, "exercises._id": exerciseId },
        { $set },
        { new: true }
      );

      if (!doc) return res.status(404).json({ message: "Workout or exercise not found" });
      res.status(200).json(doc);
    } catch (err) {
      res.status(500).json({ message: "Failed to update exercise", error: String(err) });
    }
  });

  // --- NEW: Delete a single exercise by its _id inside a workout ---
  app.delete("/api/workouts/:workoutId/exercises/:exerciseId", async (req, res) => {
    try {
      const { workoutId, exerciseId } = req.params;
      const doc = await db.Workout.findOneAndUpdate(
        { _id: workoutId },
        { $pull: { exercises: { _id: exerciseId } } },
        { new: true }
      );

      if (!doc) return res.status(404).json({ message: "Workout not found" });
      res.status(200).json(doc);
    } catch (err) {
      res.status(500).json({ message: "Failed to delete exercise", error: String(err) });
    }
  });
};
