(function () {
  const form = document.getElementById("open-form");
  const openShell = document.getElementById("open-shell");
  const lockedShell = document.getElementById("locked-shell");
  const revealedShell = document.getElementById("revealed-shell");
  const deletedShell = document.getElementById("deleted-shell");
  const openBtn = document.getElementById("open-btn");
  const errorBox = document.getElementById("open-error");

  const modeToggle = document.getElementById("mode-toggle");
  const deleteWarning = document.getElementById("delete-warning");
  const pageHeading = document.getElementById("page-heading");
  const pageSub = document.getElementById("page-sub");
  const btnLabel = openBtn.querySelector(".btn-label");

  const lockedTitle = document.getElementById("locked-title");
  const lockedName = document.getElementById("locked-name");
  const lockedDate = document.getElementById("locked-date");
  const lockedBackBtn = document.getElementById("locked-back-btn");

  const revealedTitle = document.getElementById("revealed-title");
  const revealedSender = document.getElementById("revealed-sender");
  const revealedCreated = document.getElementById("revealed-created");
  const revealedMessage = document.getElementById("revealed-message");
  const revealedEntries = document.getElementById("revealed-entries");
  const revealedAttachment = document.getElementById("revealed-attachment");
  const replyBtn = document.getElementById("reply-btn");

  let countdownInterval = null;
  let mode = "unlock"; // "unlock" | "delete"

  function showShell(shell) {
    [openShell, lockedShell, revealedShell, deletedShell].forEach((s) => s.classList.add("hidden"));
    shell.classList.remove("hidden");
    shell.classList.add("pulse-in");
  }

  // ---------------------------------------------------------------------
  // Mode toggle (Unlock vs Delete)
  // ---------------------------------------------------------------------
  if (modeToggle) {
    modeToggle.querySelectorAll(".mode-toggle__btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        mode = btn.dataset.mode;
        modeToggle.querySelectorAll(".mode-toggle__btn").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");

        if (mode === "delete") {
          pageHeading.textContent = "Delete a capsule";
          pageSub.textContent = "Enter the Capsule ID and password to permanently delete it.";
          deleteWarning.classList.remove("hidden");
          btnLabel.textContent = "Delete Capsule";
        } else {
          pageHeading.textContent = "Unlock a capsule";
          pageSub.textContent = "Enter the Capsule ID and password you set when it was created.";
          deleteWarning.classList.add("hidden");
          btnLabel.textContent = "Unlock Capsule";
        }
      });
    });
  }

  // ---------------------------------------------------------------------
  // Countdown for locked capsules
  // ---------------------------------------------------------------------
  function startCountdown(targetDate) {
    clearInterval(countdownInterval);

    function tick() {
      const diff = new Date(targetDate).getTime() - Date.now();
      if (diff <= 0) {
        clearInterval(countdownInterval);
        document.getElementById("cd-days").textContent = "0";
        document.getElementById("cd-hours").textContent = "0";
        document.getElementById("cd-mins").textContent = "0";
        document.getElementById("cd-secs").textContent = "0";
        lockedTitle.textContent = "This capsule just unlocked!";
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      const secs = Math.floor((diff / 1000) % 60);

      document.getElementById("cd-days").textContent = days;
      document.getElementById("cd-hours").textContent = hours;
      document.getElementById("cd-mins").textContent = mins;
      document.getElementById("cd-secs").textContent = secs;
    }

    tick();
    countdownInterval = setInterval(tick, 1000);
  }

  // ---------------------------------------------------------------------
  // Render attachment (image / audio / video)
  // ---------------------------------------------------------------------
  function renderAttachment(attachment) {
    if (!attachment || !attachment.path) {
      revealedAttachment.classList.add("hidden");
      revealedAttachment.innerHTML = "";
      return;
    }
    revealedAttachment.classList.remove("hidden");
    if (attachment.kind === "image") {
      revealedAttachment.innerHTML = `<img src="${attachment.path}" alt="Capsule attachment" class="attachment-media" />`;
    } else if (attachment.kind === "audio") {
      revealedAttachment.innerHTML = `<audio controls src="${attachment.path}" class="attachment-media"></audio>`;
    } else if (attachment.kind === "video") {
      revealedAttachment.innerHTML = `<video controls src="${attachment.path}" class="attachment-media"></video>`;
    } else {
      revealedAttachment.classList.add("hidden");
    }
  }

  function renderEntries(entries) {
    revealedEntries.innerHTML = "";
    if (!entries || !entries.length) return;
    entries.forEach((entry) => {
      const block = document.createElement("div");
      block.className = "revealed-entry";
      if (entry.subtitle) {
        const h = document.createElement("h4");
        h.textContent = entry.subtitle;
        block.appendChild(h);
      }
      const p = document.createElement("p");
      p.textContent = entry.text;
      block.appendChild(p);
      revealedEntries.appendChild(block);
    });
  }

  // ---------------------------------------------------------------------
  // Submit (unlock or delete depending on mode)
  // ---------------------------------------------------------------------
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      hideAlert(errorBox);

      const rawId = document.getElementById("capsuleId").value.trim();
      const password = document.getElementById("openPassword").value;

      if (!rawId || !password) {
        showAlert(errorBox, "Please enter both the Capsule ID and password.");
        return;
      }

      const capsuleId = rawId.toUpperCase();

      if (mode === "delete") {
        const confirmed = window.confirm(`Permanently delete capsule ${capsuleId}? This cannot be undone.`);
        if (!confirmed) return;
      }

      setButtonLoading(openBtn, true);

      try {
        if (mode === "delete") {
          const res = await fetch(`/api/capsules/${encodeURIComponent(capsuleId)}`, {
            method: "DELETE",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ password }),
          });
          const data = await res.json();

          if (!res.ok || !data.success) {
            showAlert(errorBox, data.error || "Unable to delete this capsule.");
            setButtonLoading(openBtn, false);
            return;
          }

          showShell(deletedShell);
          setButtonLoading(openBtn, false);
          return;
        }

        // Unlock mode
        const res = await fetch(`/api/capsules/${encodeURIComponent(capsuleId)}/open`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ password }),
        });

        const data = await res.json();

        if (res.status === 423 && data.isLocked) {
          lockedName.textContent = capsuleId;
          lockedDate.textContent = formatDate(data.unlockDate);
          lockedTitle.textContent = "This capsule is still sealed";
          startCountdown(data.unlockDate);
          showShell(lockedShell);
          setButtonLoading(openBtn, false);
          return;
        }

        if (!res.ok || !data.success) {
          showAlert(errorBox, data.error || "Unable to open this capsule.");
          setButtonLoading(openBtn, false);
          return;
        }

        revealedTitle.textContent = data.title;
        revealedSender.textContent = data.senderName ? data.senderName : "Anonymous";
        revealedCreated.textContent = formatDate(data.createdAt);
        revealedMessage.textContent = data.message;
        renderAttachment(data.attachment);
        renderEntries(data.entries);

        replyBtn.dataset.title = data.title;
        replyBtn.dataset.sender = data.senderName || "";

        showShell(revealedShell);
        setButtonLoading(openBtn, false);
      } catch (err) {
        console.error(err);
        showAlert(errorBox, "Network error — please check your connection and try again.");
        setButtonLoading(openBtn, false);
      }
    });
  }

  if (lockedBackBtn) {
    lockedBackBtn.addEventListener("click", () => {
      clearInterval(countdownInterval);
      document.getElementById("open-form").reset();
      showShell(openShell);
    });
  }

  if (replyBtn) {
    replyBtn.addEventListener("click", () => {
      const originalTitle = replyBtn.dataset.title || "";
      try {
        sessionStorage.setItem("vault_reply_title", `Re: ${originalTitle}`);
      } catch (e) {
        // sessionStorage unavailable — non-critical, just skip prefill
      }
      window.location.href = "/create";
    });
  }
})();
