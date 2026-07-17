// Shared helpers used across pages

/**
 * Format a Date/ISO string into a friendly display string.
 */
function formatDate(dateInput) {
  const d = new Date(dateInput);
  return d.toLocaleString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Toggle a button's loading state (spinner + disabled)
 */
function setButtonLoading(btn, loading) {
  if (!btn) return;
  const label = btn.querySelector(".btn-label");
  const spinner = btn.querySelector(".btn-spinner");
  btn.disabled = loading;
  if (label) label.style.opacity = loading ? "0" : "1";
  if (spinner) spinner.classList.toggle("hidden", !loading);
}

/**
 * Show an inline alert box with a message
 */
function showAlert(el, message) {
  if (!el) return;
  el.textContent = message;
  el.classList.remove("hidden");
  el.classList.remove("shake");
  void el.offsetWidth; // restart animation
  el.classList.add("shake");
}

function hideAlert(el) {
  if (!el) return;
  el.classList.add("hidden");
}

// Smooth reveal for elements with .fade-in already handled via CSS animation on load.
