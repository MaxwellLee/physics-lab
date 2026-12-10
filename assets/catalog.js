(() => {
  const cards = [...document.querySelectorAll(".card")];
  const filters = document.getElementById("filters");
  const result = document.getElementById("result");
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  const motionButton = document.getElementById("cover-motion");
  const stillSources = document.querySelectorAll(".card picture source");
  let playWhenReduced = false;
  try { playWhenReduced = localStorage.getItem("wanxiang.playCovers") === "yes"; } catch {}

  function syncMotionPreference() {
    for (const source of stillSources) {
      source.media = playWhenReduced ? "not all" : preference.media;
    }
    motionButton.hidden = !preference.matches;
    motionButton.textContent = playWhenReduced ? "使用静态封面" : "播放封面动图";
  }
  motionButton.addEventListener("click", () => {
    playWhenReduced = !playWhenReduced;
    try { localStorage.setItem("wanxiang.playCovers", playWhenReduced ? "yes" : "no"); } catch {}
    syncMotionPreference();
  });
  preference.addEventListener("change", syncMotionPreference);
  syncMotionPreference();

  const failedCovers = new Set();
  for (const source of stillSources) {
    const img = source.parentElement.querySelector("img");
    const loop = img.getAttribute("src");
    let retried = false;
    function retry() {
      if (failedCovers.delete(retry)) img.src = loop;
    }
    function showStill() {
      if (img.getAttribute("src") !== loop || (img.currentSrc && img.currentSrc !== img.src)) return;
      img.src = source.getAttribute("srcset");
      failedCovers.add(retry);
      if (!retried) {
        retried = true;
        window.setTimeout(retry, 2000);
      }
    }
    img.addEventListener("error", showStill);
    if (img.complete && img.currentSrc && !img.naturalWidth) showStill();
  }
  window.addEventListener("online", () => failedCovers.forEach(retry => retry()));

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
      }
      result.textContent = subject + "，显示 " + count + " 个实验";
    });
    filters.append(button);
  }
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
