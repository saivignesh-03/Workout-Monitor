/* global API */

// ---- helpers ----
function $container() {
  // Your CSS shows .history-content — render there first, fall back if missing
  return (
    document.querySelector(".history-content") ||
    document.querySelector("#workoutHistory") ||
    document.querySelector("main") ||
    document.body
  );
}


function fmtDate(iso) {
  try {
    const d = new Date(iso);
    return d.toLocaleString();
  } catch {
    return new Date().toLocaleString();
  }
}

// Build one exercise block (styled for your CSS)
function renderExercise(ex, workoutId, isLast) {
  const wrap = document.createElement("div");
  if (isLast) wrap.classList.add("last-exercise");

  // name header
  const name = document.createElement("div");
  name.className = "exercise-name";
  name.innerHTML = `<span class="exercise-name-span">${ex.name ?? "(unnamed)"}</span>`;
  wrap.appendChild(name);

  // values table-ish block
  const tbl = document.createElement("div");
  tbl.className = "exercise-table";

  const rows = [];
  rows.push(["Type", ex.type ?? "-"]);
  if (ex.duration != null) rows.push(["Duration", `${ex.duration} min`]);
  if (ex.weight != null)   rows.push(["Weight", `${ex.weight} kg`]);
  if (ex.reps != null)     rows.push(["Reps", `${ex.reps}`]);
  if (ex.sets != null)     rows.push(["Sets", `${ex.sets}`]);
  if (ex.distance != null) rows.push(["Distance", `${ex.distance} km`]);

  rows.forEach(([k, v]) => {
    const row = document.createElement("div");
    row.style.display = "grid";
    row.style.gridTemplateColumns = "1fr 1fr";
    row.style.margin = "4px 0";

    const key = document.createElement("div");
    key.className = "exercise-keys";
    key.textContent = `${k}:`;

    const val = document.createElement("div");
    val.className = "exercise-values";
    val.textContent = v;

    row.appendChild(key);
    row.appendChild(val);
    tbl.appendChild(row);
  });

  // buttons row
  const btns = document.createElement("div");
  btns.className = "exercise-btn-div";
  btns.innerHTML = `
    <button class="edit-exercise-btn" data-workout="${workoutId}" data-ex="${ex._id}">Edit</button>
    <button class="delete-exercise-btn" data-workout="${workoutId}" data-ex="${ex._id}">Delete</button>
  `;

  wrap.appendChild(tbl);
  wrap.appendChild(btns);

  return wrap;
}

function renderWorkoutCard(w) {
  const card = document.createElement("div");
  card.className = "workout-div";
  card.setAttribute("data-workout-card", w._id)

  const dateDiv = document.createElement("div");
  dateDiv.className = "workout-date-div";
  dateDiv.textContent = fmtDate(w.day);
  card.appendChild(dateDiv);

  const exs = Array.isArray(w.exercises) ? w.exercises : [];
  exs.forEach((ex, idx) => {
    const last = idx === exs.length - 1;
    card.appendChild(renderExercise(ex, w._id, last));
  });

  // whole workout delete button
  const delBtn = document.createElement("button");
  delBtn.className = "delete-workout-btn";
  delBtn.textContent = "Delete Workout";
  delBtn.addEventListener("click", async () => {
    if (!confirm("Delete this workout?")) return;
    try {
      await API.deleteWorkout(w._id);
      await initHistory();
    } catch (err) {
      console.error(err);
      alert("Failed to delete workout.");
    }
  });
  card.appendChild(delBtn);

  return card;
}
function populateWorkoutSelect(workouts) {
  const sel = document.getElementById("history-search-select");
  if (!sel) return;

  // Clear existing (keep first disabled option)
  sel.querySelectorAll("option:not([disabled])").forEach(o => o.remove());

  workouts.forEach(w => {
    const opt = document.createElement("option");
    const when = w.day ? new Date(w.day).toLocaleString() : "(no date)";
    opt.value = w._id;
    opt.textContent = when;
    sel.appendChild(opt);
  });
}


// ---- page init ----
async function initHistory() {
  const container = $container();
  container.innerHTML = "";

  let workouts = [];
  try {
    workouts = await API.getAllWorkouts();
  } catch (e) {
    console.error(e);
  }

  // Empty state
  if (!Array.isArray(workouts) || workouts.length === 0) {
    const empty = document.querySelector("#no-workout-history");
    if (empty) empty.style.display = "block";
    else {
      const p = document.createElement("p");
      p.textContent = "No workouts found.";
      container.appendChild(p);
    }
    return;
  }

  // Hide empty banner if present
  const empty = document.querySelector("#no-workout-history");
  if (empty) empty.style.display = "none";

  // Populate the dropdown
  populateWorkoutSelect(workouts);

  // Render newest → oldest (API already sorts desc)
  workouts.forEach((w) => {
    container.appendChild(renderWorkoutCard(w)); // renderWorkoutCard sets data-workout-card
  });
}

// ---- edit/delete exercise handlers (event delegation) ----
document.addEventListener("click", async (e) => {
  const editBtn = e.target.closest(".edit-exercise-btn");
  const deleteBtn = e.target.closest(".delete-exercise-btn");

  // EDIT exercise
  if (editBtn) {
    const workoutId = editBtn.dataset.workout;
    const exerciseId = editBtn.dataset.ex;

    const payload = {};
    const fields = [
      { key: "name",     label: "Name (text)" },
      { key: "type",     label: "Type (resistance/cardio)" },
      { key: "duration", label: "Duration (minutes, integer)", parse: (v) => parseInt(v, 10) },
      { key: "weight",   label: "Weight (kg, integer)",        parse: (v) => parseInt(v, 10) },
      { key: "reps",     label: "Reps (integer)",              parse: (v) => parseInt(v, 10) },
      { key: "sets",     label: "Sets (integer)",              parse: (v) => parseInt(v, 10) },
      { key: "distance", label: "Distance (km, number)",       parse: (v) => parseFloat(v) },
    ];

    try {
      for (const f of fields) {
        const val = window.prompt(`Update ${f.label}? Leave blank to skip.`);
        if (val === null) continue;       // Cancel
        if (val.trim() === "") continue;  // Skip empty
        payload[f.key] = f.parse ? f.parse(val) : val.trim();
      }
      if (Object.keys(payload).length === 0) return;

      await API.updateExercise(workoutId, exerciseId, payload);
      alert("Exercise updated.");
      await initHistory();
    } catch (err) {
      console.error(err);
      alert("Failed to update exercise. See console.");
    }
  }

  // DELETE exercise
  if (deleteBtn) {
    const workoutId = deleteBtn.dataset.workout;
    const exerciseId = deleteBtn.dataset.ex;
    if (!confirm("Delete this exercise?")) return;

    try {
      await API.deleteExercise(workoutId, exerciseId);
      alert("Exercise deleted.");
      await initHistory();
    } catch (err) {
      console.error(err);
      alert("Failed to delete exercise. See console.");
    }
  }
});

// run on load
document.addEventListener("DOMContentLoaded", initHistory);
document.addEventListener("change", (e) => {
  if (e.target && e.target.id === "history-search-select") {
    const id = e.target.value;
    if (!id || id === "default-option") return;
    const el = document.querySelector(`[data-workout-card="${id}"]`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

document.getElementById("history-search-btn")?.addEventListener("click", () => {
  window.scrollTo({ top: 0, behavior: "smooth" });
});

