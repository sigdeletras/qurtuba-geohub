(function () {
  const slides = Array.from(document.querySelectorAll(".slide"));
  const stage = document.getElementById("stage");
  const progress = document.getElementById("progressBar");
  const counter = document.getElementById("counter");
  const notesPanel = document.getElementById("notesPanel");
  const notesBody = document.getElementById("notesBody");
  const notesTitle = document.getElementById("notesTitle");
  const help = document.getElementById("help");
  let current = 0;

  function readHash() {
    const match = location.hash.match(/^#(\d+)$/);
    if (!match) return 0;
    return Math.min(slides.length - 1, Math.max(0, Number(match[1]) - 1));
  }

  function show(next, updateHash = true) {
    current = Math.min(slides.length - 1, Math.max(0, next));
    slides.forEach((slide, index) => slide.classList.toggle("active", index === current));
    counter.textContent = String(current + 1).padStart(2, "0") + " / " + String(slides.length).padStart(2, "0");
    progress.style.width = ((current + 1) / slides.length) * 100 + "%";
    const notes = slides[current].querySelector(".notes");
    notesTitle.textContent = "Guión · " + (slides[current].dataset.title || "Diapositiva " + (current + 1));
    notesBody.innerHTML = notes ? notes.innerHTML : "<p>Sin guión para esta diapositiva.</p>";
    if (updateHash) history.replaceState(null, "", "#" + (current + 1));
  }

  function fit() {
    const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
    stage.style.setProperty("--scale", String(scale));
  }

  function toggleNotes(force) {
    const open = typeof force === "boolean" ? force : !notesPanel.classList.contains("open");
    notesPanel.classList.toggle("open", open);
    notesPanel.setAttribute("aria-hidden", String(!open));
  }

  function toggleHelp(force) {
    const open = typeof force === "boolean" ? force : !help.classList.contains("open");
    help.classList.toggle("open", open);
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  document.getElementById("prevBtn").addEventListener("click", () => show(current - 1));
  document.getElementById("nextBtn").addEventListener("click", () => show(current + 1));
  document.getElementById("notesBtn").addEventListener("click", () => toggleNotes());
  document.getElementById("closeNotes").addEventListener("click", () => toggleNotes(false));
  document.getElementById("fullBtn").addEventListener("click", toggleFullscreen);
  document.getElementById("helpBtn").addEventListener("click", () => toggleHelp(true));
  help.addEventListener("click", (event) => {
    if (event.target === help) toggleHelp(false);
  });

  document.addEventListener("keydown", (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key;
    if (key === "ArrowRight" || key === "PageDown" || key === " " || key === "Enter") {
      event.preventDefault();
      show(current + 1);
    } else if (key === "ArrowLeft" || key === "PageUp") {
      event.preventDefault();
      show(current - 1);
    } else if (key === "Home") {
      event.preventDefault();
      show(0);
    } else if (key === "End") {
      event.preventDefault();
      show(slides.length - 1);
    } else if (key === "n" || key === "N" || key === "s" || key === "S") {
      toggleNotes();
    } else if (key === "f" || key === "F") {
      toggleFullscreen();
    } else if (key === "?" || key === "h" || key === "H") {
      toggleHelp();
    } else if (key === "Escape") {
      toggleNotes(false);
      toggleHelp(false);
    } else if (/^[0-9]$/.test(key)) {
      const target = key === "0" ? 9 : Number(key) - 1;
      if (target < slides.length) show(target);
    }
  });

  window.addEventListener("resize", fit);
  window.addEventListener("hashchange", () => show(readHash(), false));

  let touchStartX = null;
  document.addEventListener("touchstart", (event) => {
    touchStartX = event.changedTouches[0]?.clientX ?? null;
  }, { passive: true });
  document.addEventListener("touchend", (event) => {
    if (touchStartX === null) return;
    const delta = (event.changedTouches[0]?.clientX ?? touchStartX) - touchStartX;
    if (Math.abs(delta) > 60) show(current + (delta < 0 ? 1 : -1));
    touchStartX = null;
  }, { passive: true });

  fit();
  show(readHash(), false);
})();
