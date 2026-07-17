(function () {
  const form = document.getElementById("checker-form");
  const input = document.getElementById("checker-id");
  const btn = document.getElementById("checker-btn");
  const resultBox = document.getElementById("checker-result");
  const emptyBox = document.getElementById("checker-empty");
  const errorBox = document.getElementById("checker-error");

  const titleEl = document.getElementById("checker-title");
  const badgeEl = document.getElementById("checker-badge");
  const dateLabelEl = document.getElementById("checker-date-label");
  const dateEl = document.getElementById("checker-date");
  const openLinkEl = document.getElementById("checker-open-link");

  if (!form) return;

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    hideAlert(errorBox);
    const id = input.value.trim().toUpperCase();
    if (!id) return;

    btn.disabled = true;
    btn.textContent = "Checking…";

    try {
      const res = await fetch(`/api/capsules/${encodeURIComponent(id)}/status`);
      const data = await res.json();

      if (!res.ok || !data.success) {
        emptyBox.classList.add("hidden");
        resultBox.classList.add("hidden");
        showAlert(errorBox, data.error || "No capsule found with that ID.");
        return;
      }

      emptyBox.classList.add("hidden");
      errorBox.classList.add("hidden");
      resultBox.classList.remove("hidden");

      titleEl.textContent = data.title;
      openLinkEl.href = `/open/${id}`;

      if (data.isLocked) {
        badgeEl.textContent = "🔒 Locked";
        badgeEl.className = "badge badge--locked";
        dateLabelEl.textContent = "Unlocks on";
        dateEl.textContent = formatDate(data.unlockDate);
      } else {
        badgeEl.textContent = data.isOpened ? "📬 Already opened" : "✅ Ready to unlock";
        badgeEl.className = "badge badge--unlocked";
        dateLabelEl.textContent = "Unlocked on";
        dateEl.textContent = formatDate(data.unlockDate);
      }
    } catch (err) {
      console.error(err);
      emptyBox.classList.add("hidden");
      resultBox.classList.add("hidden");
      showAlert(errorBox, "Network error — please try again.");
    } finally {
      btn.disabled = false;
      btn.textContent = "Check";
    }
  });
})();
