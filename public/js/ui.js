(() => {
  // Persist theme
  const root = document.documentElement;
  const saved = localStorage.getItem("theme");
  if (saved === "light") root.classList.add("light");

  // Click handler for toggle
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-theme-toggle]");
    if (!t) return;
    root.classList.toggle("light");
    localStorage.setItem("theme", root.classList.contains("light") ? "light" : "dark");
  });

  // Mark active nav link
  const here = location.pathname.replace(/\/+$/, "");
  document.querySelectorAll(".nav-links a").forEach(a => {
    const href = a.getAttribute("href")?.replace(/\/+$/, "");
    if (href && (href === here || (href === "/" && here === ""))) {
      a.classList.add("active");
    }
  });
})();
