(function () {
  const form = document.getElementById("admin-login-form");
  const loginShell = document.getElementById("admin-login-shell");
  const dashboard = document.getElementById("admin-dashboard");
  const errorBox = document.getElementById("admin-error");
  const loginBtn = document.getElementById("admin-login-btn");
  const upcomingList = document.getElementById("upcoming-list");

  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAlert(errorBox);
    const adminPassword = document.getElementById("adminPassword").value;
    if (!adminPassword) return;

    setButtonLoading(loginBtn, true);

    try {
      const res = await fetch("/api/admin/stats", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminPassword }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        showAlert(errorBox, data.error || "Unable to load stats.");
        setButtonLoading(loginBtn, false);
        return;
      }

      renderStats(data.stats);
      loginShell.classList.add("hidden");
      dashboard.classList.remove("hidden");
      dashboard.classList.add("pulse-in");
    } catch (err) {
      console.error(err);
      showAlert(errorBox, "Network error — please try again.");
      setButtonLoading(loginBtn, false);
    }
  });

  function renderStats(stats) {
    document.getElementById("stat-total").textContent = stats.total;
    document.getElementById("stat-locked").textContent = stats.locked;
    document.getElementById("stat-unlocked").textContent = stats.unlocked;
    document.getElementById("stat-opened").textContent = stats.opened;
    document.getElementById("stat-attachments").textContent = stats.withAttachments;

    upcomingList.innerHTML = "";
    if (!stats.upcoming || !stats.upcoming.length) {
      upcomingList.innerHTML = '<p style="color: var(--text-dim);">No upcoming capsules.</p>';
      return;
    }

    stats.upcoming.forEach((c) => {
      const row = document.createElement("div");
      row.className = "upcoming-row";
      row.innerHTML = `
        <span class="upcoming-row__id">${c.capsuleId}</span>
        <span class="upcoming-row__title">${c.title}</span>
        <span class="upcoming-row__date">${formatDate(c.unlockDate)}</span>
      `;
      upcomingList.appendChild(row);
    });
  }
})();
