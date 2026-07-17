(function () {
  const titleEl = document.getElementById("embed-title");
  const badgeEl = document.getElementById("embed-badge");
  const errorEl = document.getElementById("embed-error");
  const countdownEl = document.getElementById("embed-countdown");

  let interval = null;

  function tick(target) {
    const diff = new Date(target).getTime() - Date.now();
    if (diff <= 0) {
      clearInterval(interval);
      document.getElementById("e-days").textContent = "0";
      document.getElementById("e-hours").textContent = "0";
      document.getElementById("e-mins").textContent = "0";
      document.getElementById("e-secs").textContent = "0";
      badgeEl.textContent = "✅ Ready to unlock";
      badgeEl.className = "badge badge--unlocked";
      return;
    }
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const mins = Math.floor((diff / (1000 * 60)) % 60);
    const secs = Math.floor((diff / 1000) % 60);
    document.getElementById("e-days").textContent = days;
    document.getElementById("e-hours").textContent = hours;
    document.getElementById("e-mins").textContent = mins;
    document.getElementById("e-secs").textContent = secs;
  }

  async function load() {
    try {
      const res = await fetch(`/api/capsules/${encodeURIComponent(CAPSULE_ID)}/status`);
      const data = await res.json();

      if (!res.ok || !data.success) {
        titleEl.textContent = "Capsule not found";
        countdownEl.classList.add("hidden");
        errorEl.textContent = data.error || "This capsule doesn't exist.";
        errorEl.classList.remove("hidden");
        return;
      }

      titleEl.textContent = data.title;

      if (data.isLocked) {
        badgeEl.textContent = "🔒 Locked";
        badgeEl.className = "badge badge--locked";
        tick(data.unlockDate);
        interval = setInterval(() => tick(data.unlockDate), 1000);
      } else {
        countdownEl.classList.add("hidden");
        badgeEl.textContent = data.isOpened ? "📬 Already opened" : "✅ Ready to unlock";
        badgeEl.className = "badge badge--unlocked";
      }
    } catch (err) {
      titleEl.textContent = "Something went wrong";
      countdownEl.classList.add("hidden");
      errorEl.textContent = "Network error.";
      errorEl.classList.remove("hidden");
    }
  }

  load();
})();
