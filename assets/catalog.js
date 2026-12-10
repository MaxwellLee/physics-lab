(() => {
  const cards = [...document.querySelectorAll(".card")];
  const filters = document.getElementById("filters");
  const result = document.getElementById("result");
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  const visible = new Set();

  function updateCover(card) {
    const img = card.querySelector(".visual");
    const play = !preference.matches && !document.hidden && !card.hidden && visible.has(card);
    const src = play && img.dataset.loop ? img.dataset.loop : img.dataset.still;
    if (img.getAttribute("src") !== src) img.src = src;
  }

  function updateCovers() {
    cards.forEach(updateCover);
  }

  const observer = "IntersectionObserver" in window && new IntersectionObserver(entries => {
    for (const entry of entries) {
      const card = entry.target.closest(".card");
      if (entry.isIntersecting) visible.add(card);
      else visible.delete(card);
      updateCover(card);
    }
  });

  for (const card of cards) {
    const img = card.querySelector(".visual");
    img.dataset.still = img.getAttribute("src");
    img.addEventListener("error", () => {
      if (img.getAttribute("src") === img.dataset.loop) {
        delete img.dataset.loop;
        updateCover(card);
      }
    });
    if (observer) observer.observe(img);
    else visible.add(card);
  }

  const subjects = [...new Set(cards.map(card => card.dataset.subject))];
  for (const subject of ["全部", ...subjects]) {
    const all = subject === "全部";
    const count = all ? cards.length : cards.filter(card => card.dataset.subject === subject).length;
    const button = document.createElement("button");
    button.className = "filter";
    button.type = "button";
    button.setAttribute("aria-pressed", String(all));
    button.setAttribute("aria-label", subject + "，" + count + " 个实验");
    button.append(subject);
    const number = document.createElement("small");
    number.textContent = count;
    button.append(number);
    button.addEventListener("click", () => {
      for (const other of filters.children) other.setAttribute("aria-pressed", String(other === button));
      for (const card of cards) {
        card.hidden = !all && card.dataset.subject !== subject;
        updateCover(card);
      }
      result.textContent = subject + "，显示 " + count + " 个实验";
    });
    filters.append(button);
  }
  preference.addEventListener("change", updateCovers);
  document.addEventListener("visibilitychange", updateCovers);
  updateCovers();
  filters.hidden = false;

  const audio = document.getElementById("soundtrack");
  const toggle = document.getElementById("music-toggle");
  const track = document.getElementById("music-track");
  const status = document.getElementById("music-status");
  audio.volume = 0.65;

  function updatePlayer() {
    const playing = !audio.paused && !audio.error;
    const label = playing ? "关闭音乐" : "开启音乐";
    toggle.querySelector("span").textContent = label;
    toggle.title = label;
    toggle.classList.toggle("is-playing", playing);
  }

  function reportFailure() {
    status.textContent = "播放失败，请重试或换一首。";
    updatePlayer();
  }

  function playSelected() {
    const selected = track.value;
    status.textContent = "";
    if (audio.getAttribute("src") !== selected || audio.error) audio.src = selected;
    audio.play().catch(error => {
      if (error.name !== "AbortError" && track.value === selected) reportFailure();
    });
    updatePlayer();
  }

  toggle.addEventListener("click", () => {
    if (audio.paused || audio.error) playSelected();
    else audio.pause();
  });
  track.addEventListener("change", () => {
    status.textContent = "";
    if (!audio.paused && !audio.error) playSelected();
    else if (audio.hasAttribute("src")) {
      audio.removeAttribute("src");
      audio.load();
    }
  });
  audio.addEventListener("play", updatePlayer);
  audio.addEventListener("pause", updatePlayer);
  audio.addEventListener("error", reportFailure);
  window.addEventListener("pagehide", () => audio.pause());
  document.getElementById("music-player").hidden = false;
})();
