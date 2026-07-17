(function () {
  const form = document.getElementById("create-form");
  const createShell = document.getElementById("create-shell");
  const successShell = document.getElementById("success-shell");
  const submitBtn = document.getElementById("submit-btn");
  const errorBox = document.getElementById("form-error");

  const messageEl = document.getElementById("message");
  const charCountEl = document.getElementById("char-count-value");

  const capsuleIdValueEl = document.getElementById("capsule-id-value");
  const unlockDisplayEl = document.getElementById("unlock-display");
  const copyBtn = document.getElementById("copy-btn");
  const createAnotherBtn = document.getElementById("create-another");
  const shareLinkValueEl = document.getElementById("share-link-value");
  const copyLinkBtn = document.getElementById("copy-link-btn");
  const qrCodeEl = document.getElementById("qr-code");
  const embedCodeValueEl = document.getElementById("embed-code-value");
  const copyEmbedBtn = document.getElementById("copy-embed-btn");

  // ---------------------------------------------------------------------
  // Prefill title if arriving from the "Reply with your own capsule" action
  // ---------------------------------------------------------------------
  try {
    const replyTitle = sessionStorage.getItem("vault_reply_title");
    if (replyTitle) {
      const titleInput = document.getElementById("title");
      if (titleInput) titleInput.value = replyTitle;
      sessionStorage.removeItem("vault_reply_title");
    }
  } catch (e) {
    // sessionStorage unavailable — non-critical
  }

  // ---------------------------------------------------------------------
  // Unlock date minimum
  // ---------------------------------------------------------------------
  const unlockInput = document.getElementById("unlockDate");
  if (unlockInput) {
    const min = new Date(Date.now() + 5 * 60 * 1000);
    min.setSeconds(0, 0);
    unlockInput.min = toLocalInputValue(min);
  }

  function toLocalInputValue(date) {
    const offset = date.getTimezoneOffset();
    const local = new Date(date.getTime() - offset * 60 * 1000);
    return local.toISOString().slice(0, 16);
  }

  if (messageEl && charCountEl) {
    messageEl.addEventListener("input", () => {
      charCountEl.textContent = messageEl.value.length;
    });
  }

  // ---------------------------------------------------------------------
  // Theme picker
  // ---------------------------------------------------------------------
  const themePicker = document.getElementById("theme-picker");
  if (themePicker) {
    themePicker.querySelectorAll(".theme-option").forEach((opt) => {
      opt.addEventListener("click", () => {
        themePicker.querySelectorAll(".theme-option").forEach((o) => o.classList.remove("is-selected"));
        opt.classList.add("is-selected");
      });
    });
  }

  // ---------------------------------------------------------------------
  // Bundled entries (collections)
  // ---------------------------------------------------------------------
  const entriesList = document.getElementById("entries-list");
  const addEntryBtn = document.getElementById("add-entry-btn");
  let entryCount = 0;

  function addEntryRow() {
    if (entryCount >= 10) return;
    entryCount++;
    const row = document.createElement("div");
    row.className = "entry-row";
    row.innerHTML = `
      <input type="text" class="entry-subtitle" maxlength="120" placeholder="Subtitle (optional)" />
      <textarea class="entry-text" rows="3" maxlength="10000" placeholder="Another message to include..."></textarea>
      <button type="button" class="btn btn--ghost btn--sm entry-remove">Remove</button>
    `;
    row.querySelector(".entry-remove").addEventListener("click", () => {
      row.remove();
      entryCount--;
    });
    entriesList.appendChild(row);
  }

  if (addEntryBtn) {
    addEntryBtn.addEventListener("click", addEntryRow);
  }

  function collectEntries() {
    const rows = entriesList.querySelectorAll(".entry-row");
    const entries = [];
    rows.forEach((row) => {
      const text = row.querySelector(".entry-text").value.trim();
      const subtitle = row.querySelector(".entry-subtitle").value.trim();
      if (text) entries.push({ subtitle, text });
    });
    return entries;
  }

  // ---------------------------------------------------------------------
  // Attachment: file picker + audio recording
  // ---------------------------------------------------------------------
  const attachmentInput = document.getElementById("attachment-input");
  const chooseFileBtn = document.getElementById("choose-file-btn");
  const recordAudioBtn = document.getElementById("record-audio-btn");
  const attachmentEmpty = document.getElementById("attachment-empty");
  const attachmentPreview = document.getElementById("attachment-preview");
  const attachmentNameEl = document.getElementById("attachment-name");
  const removeAttachmentBtn = document.getElementById("remove-attachment-btn");
  const recordingUi = document.getElementById("recording-ui");
  const recordingTimerEl = document.getElementById("recording-timer");
  const stopRecordingBtn = document.getElementById("stop-recording-btn");
  const cancelRecordingBtn = document.getElementById("cancel-recording-btn");

  let recordedBlob = null;
  let mediaRecorder = null;
  let recordedChunks = [];
  let recordingInterval = null;
  let recordingSeconds = 0;
  let mediaStream = null;

  function showAttachmentPreview(name) {
    attachmentEmpty.classList.add("hidden");
    recordingUi.classList.add("hidden");
    attachmentPreview.classList.remove("hidden");
    attachmentNameEl.textContent = name;
  }

  function resetAttachmentUi() {
    attachmentInput.value = "";
    recordedBlob = null;
    attachmentPreview.classList.add("hidden");
    recordingUi.classList.add("hidden");
    attachmentEmpty.classList.remove("hidden");
  }

  if (chooseFileBtn) {
    chooseFileBtn.addEventListener("click", () => attachmentInput.click());
  }

  if (attachmentInput) {
    attachmentInput.addEventListener("change", () => {
      if (attachmentInput.files && attachmentInput.files[0]) {
        recordedBlob = null;
        showAttachmentPreview(attachmentInput.files[0].name);
      }
    });
  }

  if (removeAttachmentBtn) {
    removeAttachmentBtn.addEventListener("click", resetAttachmentUi);
  }

  if (recordAudioBtn) {
    recordAudioBtn.addEventListener("click", async () => {
      if (!navigator.mediaDevices || !window.MediaRecorder) {
        showAlert(errorBox, "Voice recording isn't supported in this browser.");
        return;
      }
      try {
        mediaStream = await navigator.mediaDevices.getUserMedia({ audio: true });
        recordedChunks = [];
        mediaRecorder = new MediaRecorder(mediaStream);
        mediaRecorder.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) recordedChunks.push(e.data);
        };
        mediaRecorder.onstop = () => {
          recordedBlob = new Blob(recordedChunks, { type: "audio/webm" });
          attachmentInput.value = "";
          showAttachmentPreview(`Voice message (${recordingSeconds}s)`);
          if (mediaStream) mediaStream.getTracks().forEach((t) => t.stop());
        };
        mediaRecorder.start();

        recordingSeconds = 0;
        recordingTimerEl.textContent = "0:00";
        attachmentEmpty.classList.add("hidden");
        recordingUi.classList.remove("hidden");

        recordingInterval = setInterval(() => {
          recordingSeconds++;
          const m = Math.floor(recordingSeconds / 60);
          const s = String(recordingSeconds % 60).padStart(2, "0");
          recordingTimerEl.textContent = `${m}:${s}`;
        }, 1000);
      } catch (err) {
        console.error(err);
        showAlert(errorBox, "Couldn't access your microphone. Check browser permissions.");
      }
    });
  }

  if (stopRecordingBtn) {
    stopRecordingBtn.addEventListener("click", () => {
      clearInterval(recordingInterval);
      if (mediaRecorder && mediaRecorder.state !== "inactive") mediaRecorder.stop();
    });
  }

  if (cancelRecordingBtn) {
    cancelRecordingBtn.addEventListener("click", () => {
      clearInterval(recordingInterval);
      if (mediaRecorder && mediaRecorder.state !== "inactive") {
        mediaRecorder.onstop = () => {
          if (mediaStream) mediaStream.getTracks().forEach((t) => t.stop());
        };
        mediaRecorder.stop();
      }
      recordedBlob = null;
      resetAttachmentUi();
    });
  }

  // ---------------------------------------------------------------------
  // Submit
  // ---------------------------------------------------------------------
  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      hideAlert(errorBox);

      const title = document.getElementById("title").value.trim();
      const senderName = document.getElementById("senderName").value.trim();
      const message = messageEl.value;
      const unlockDate = unlockInput.value;
      const password = document.getElementById("password").value;
      const confirmPassword = document.getElementById("confirmPassword").value;
      const themeInput = themePicker ? themePicker.querySelector('input[name="theme"]:checked') : null;
      const theme = themeInput ? themeInput.value : "letter";

      if (!title || !message || !unlockDate || !password || !confirmPassword) {
        showAlert(errorBox, "Please fill in all required fields.");
        return;
      }

      if (password !== confirmPassword) {
        showAlert(errorBox, "Passwords do not match.");
        return;
      }

      if (password.length < 4) {
        showAlert(errorBox, "Password must be at least 4 characters.");
        return;
      }

      setButtonLoading(submitBtn, true);

      const formData = new FormData();
      formData.append("title", title);
      formData.append("senderName", senderName);
      formData.append("message", message);
      formData.append("unlockDate", unlockDate);
      formData.append("password", password);
      formData.append("theme", theme);
      formData.append("entries", JSON.stringify(collectEntries()));

      if (recordedBlob) {
        formData.append("attachment", recordedBlob, "voice-message.webm");
      } else if (attachmentInput.files && attachmentInput.files[0]) {
        formData.append("attachment", attachmentInput.files[0]);
      }

      try {
        const res = await fetch("/api/capsules", {
          method: "POST",
          body: formData,
        });

        const data = await res.json();

        if (!res.ok || !data.success) {
          showAlert(errorBox, data.error || "Something went wrong. Please try again.");
          setButtonLoading(submitBtn, false);
          return;
        }

        capsuleIdValueEl.textContent = data.capsuleId;
        unlockDisplayEl.textContent = formatDate(data.unlockDate);

        const shareUrl = `${window.location.origin}/open/${data.capsuleId}`;
        shareLinkValueEl.textContent = shareUrl;

        const embedUrl = `${window.location.origin}/embed/${data.capsuleId}`;
        embedCodeValueEl.textContent = `<iframe src="${embedUrl}" width="340" height="220" style="border:none;"></iframe>`;

        qrCodeEl.innerHTML = "";
        if (window.QRCode) {
          new QRCode(qrCodeEl, {
            text: shareUrl,
            width: 140,
            height: 140,
            colorDark: "#08090d",
            colorLight: "#ffffff",
          });
        }

        createShell.classList.add("hidden");
        successShell.classList.remove("hidden");
        successShell.classList.add("pulse-in");
      } catch (err) {
        console.error(err);
        showAlert(errorBox, "Network error — please check your connection and try again.");
        setButtonLoading(submitBtn, false);
      }
    });
  }

  if (copyBtn) {
    copyBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(capsuleIdValueEl.textContent);
        const original = copyBtn.textContent;
        copyBtn.textContent = "Copied!";
        setTimeout(() => (copyBtn.textContent = original), 1600);
      } catch (err) {
        console.error("Copy failed", err);
      }
    });
  }

  if (copyLinkBtn) {
    copyLinkBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(shareLinkValueEl.textContent);
        const original = copyLinkBtn.textContent;
        copyLinkBtn.textContent = "Copied!";
        setTimeout(() => (copyLinkBtn.textContent = original), 1600);
      } catch (err) {
        console.error("Copy failed", err);
      }
    });
  }

  if (copyEmbedBtn) {
    copyEmbedBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(embedCodeValueEl.textContent);
        const original = copyEmbedBtn.textContent;
        copyEmbedBtn.textContent = "Copied!";
        setTimeout(() => (copyEmbedBtn.textContent = original), 1600);
      } catch (err) {
        console.error("Copy failed", err);
      }
    });
  }

  if (createAnotherBtn) {
    createAnotherBtn.addEventListener("click", (e) => {
      e.preventDefault();
      form.reset();
      charCountEl.textContent = "0";
      entriesList.innerHTML = "";
      entryCount = 0;
      resetAttachmentUi();
      successShell.classList.add("hidden");
      createShell.classList.remove("hidden");
      setButtonLoading(submitBtn, false);
    });
  }
})();
