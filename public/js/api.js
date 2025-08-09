const API = {
    // Request to retrieve all workouts (sorted from newest to oldest)
    async getAllWorkouts() {
        let res;
        try {
            res = await fetch("/api/workouts");
        } catch (err) {
            console.log(err);
        }
        const json = await res.json();
        return json;
    },

    // Request to retrieve all workouts, grabs the last first one (sorted from newest to oldest)
    async getLastWorkout() {
        let res;
        try {
            res = await fetch("/api/workouts");
        } catch (err) {
            console.log(err)
        }
        const json = await res.json();
        console.log(json);
        return json[0];
    },

    // Request to retrieve all workouts from the past seven days
    async getWorkoutsInRange() {
        const res = await fetch(`/api/workouts/range`);
        const json = await res.json();

        return json;
    },

    // Request to create an empty workout object
    async createWorkout(data = {}) {
        const res = await fetch("/api/workouts", {
            method: "POST",
            body: JSON.stringify(data),
            headers: { "Content-Type": "application/json" }
        });

        const json = await res.json();

        return json;
    },

    // Request to update specified workout to add exercise
    async addExercise(data) {
        const id = location.search.split("=")[1];

        const res = await fetch("/api/workouts/" + id, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(data)
        });

        const json = await res.json();
        console.log(json);
        return json;
    },

    // Request to delete specified workout
    async deleteWorkout(id) {
        const res = await fetch("/api/workouts/" + id, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" }
        });

        const json = await res.json();
        console.log(json);
        return json;
    },

    // Update a specific exercise in a workout
async updateExercise(workoutId, exerciseId, data) {
  const res = await fetch(`/api/workouts/${workoutId}/exercises/${exerciseId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  if (!res.ok) throw new Error(`PATCH failed: ${res.status}`);
  return res.json();
},

// Delete a specific exercise from a workout
async deleteExercise(workoutId, exerciseId) {
  const res = await fetch(`/api/workouts/${workoutId}/exercises/${exerciseId}`, {
    method: "DELETE"
  });
  if (!res.ok) throw new Error(`DELETE failed: ${res.status}`);
  return res.json();
},

};
