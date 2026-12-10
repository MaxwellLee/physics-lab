(() => {
  const cards = [...document.querySelectorAll(".card")];
  const filters = document.getElementById("filters");
  const result = document.getElementById("result");
  const motion = document.getElementById("motion");
  const icon = document.getElementById("motion-icon");
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  const visible = new Set();
  let animate = !preference.matches;

  function updateCover(card) {
    const img = card.querySelector(".visual");
    const play = animate && !document.hidden && !card.hidden && visible.has(card);
    const src = play && img.dataset.loop ? img.dataset.loop : img.dataset.still;
    if (img.getAttribute("src") !== src) img.src = src;
  }

  function updateMotion() {
    motion.querySelector("span").textContent = animate ? "暂停动图" : "播放动图";
    icon.setAttribute("d", animate ? "M5 3h3v14H5zM12 3h3v14h-3z" : "M5 3l12 7-12 7z");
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
  motion.addEventListener("click", () => { animate = !animate; updateMotion(); });
  preference.addEventListener("change", event => { animate = !event.matches; updateMotion(); });
  document.addEventListener("visibilitychange", updateMotion);
  updateMotion();
  filters.hidden = false;
  motion.hidden = false;
})();
