/**
 * Karnataka Smart Notes Social Platform
 * Complete Production Engine (OTP, Profile Photo, AI Reader, AI Summarizer, Kannada/English i18n)
 */

// ==========================================================
// 1. I18N DICTIONARY (KANNADA & ENGLISH)
// ==========================================================
const TRANSLATIONS = {
  en: {
    authSub: "Karnataka's Verified Student Learning Platform",
    tabRegister: "Register",
    tabLogin: "Login",
    uploadPhoto: "Upload Photo",
    fullName: "Full Name *",
    email: "Email Address *",
    mobile: "Mobile (OTP Verified) *",
    district: "Karnataka District *",
    targetExam: "Target Exam *",
    college: "College / Institution",
    role: "Account Role *",
    btnSendOtp: "Verify Mobile & Request OTP",
    registeredEmailOrPhone: "Registered Email or Phone",
    btnLogin: "Request Login OTP",
    otpVerification: "Mobile OTP Verification",
    btnConfirmOtp: "Confirm OTP & Enter Platform",
    allNotes: "All Notes",
    uploadNotesTitle: "Share Study Notes",
    uploadNotesSubtitle: "Publish study material and use our AI Summarizer to automatically condense formulas.",
    noteTitle: "Note Title *",
    subject: "Subject *",
    chapter: "Chapter / Topic *",
    language: "Medium of Notes",
    format: "Format",
    noteContent: "Full Notes / Content *",
    resourceLink: "Google Drive / File URL (Optional)",
    btnPublish: "Publish Note (+25 Karma Points)",
    aiVoiceReader: "AI Voice Note Reader (????? & English)",
    aiVoiceSub: "Paste text or select any note below to listen to it read aloud hands-free.",
    createFlashcard: "Create Revision Flashcard",
    studyDeck: "Interactive Flashcard Deck",
    notesUploaded: "Notes Uploaded",
    karmaPoints: "Karma Points",
    discussion: "Peer Doubts",
    navFeed: "Feed",
    navUpload: "Upload",
    navStudy: "Study AI",
    navProfile: "Profile"
  },
  kn: {
    authSub: "???????? ?????????? ?????????? ????? ??????",
    tabRegister: "??? ???? ????????",
    tabLogin: "??????",
    uploadPhoto: "???????? ????",
    fullName: "????? ????? *",
    email: "????? ????? *",
    mobile: "?????? ?????? (OTP ????????) *",
    district: "??????? ?????? *",
    targetExam: "???????? ???? *",
    college: "?????? / ????? ?????",
    role: "????? ????? *",
    btnSendOtp: "OTP ???????? ??????",
    registeredEmailOrPhone: "???????? ????? ???? ??????",
    btnLogin: "?????? OTP ???????",
    otpVerification: "?????? OTP ????????",
    btnConfirmOtp: "OTP ????????? ?????? ???",
    allNotes: "????? ??????????",
    uploadNotesTitle: "?????? ??????????",
    uploadNotesSubtitle: "????????????? ???????? ???? ????? AI ?????? ???? ?????? ??????????? ???????.",
    noteTitle: "?????? ???????? *",
    subject: "???? *",
    chapter: "?????? / ???? *",
    language: "??????",
    format: "??????",
    noteContent: "??????? ?????? / ???? *",
    resourceLink: "?????? ????? (??????)",
    btnPublish: "???????? (+25 ???? ?????????)",
    aiVoiceReader: "AI ?????? ???? ????? (????? ???? ???)",
    aiVoiceSub: "????? ???? ????????????????? ????????????? ?????? ????? ???? ????.",
    createFlashcard: "???????? ?????? ?????",
    studyDeck: "??????????? ???????? ??????????",
    notesUploaded: "???????? ????? ??????",
    karmaPoints: "???? ?????????????",
    discussion: "????? ????? ?????????",
    navFeed: "??????",
    navUpload: "????????",
    navStudy: "????? AI",
    navProfile: "????????"
  }
};

// ==========================================================
// 2. STATE CONTROLLER (ZERO PRELOADED DUMMY DATA)
// ==========================================================
let currentUser = JSON.parse(localStorage.getItem("kn_active_user")) || null;
let registeredUsers = JSON.parse(localStorage.getItem("kn_registered_users")) || [];
let notesData = JSON.parse(localStorage.getItem("kn_notes_database")) || [];
let flashcardsData = JSON.parse(localStorage.getItem("kn_flashcards_database")) || [];

let generatedOtp = null;
let pendingAuthPayload = null;
let currentExamFilter = "ALL";
let currentFlashcardIndex = 0;
let currentLanguage = "en";
let tempProfilePhotoBase64 = "";

// ==========================================================
// 3. APP INITIALIZATION
// ==========================================================
document.addEventListener("DOMContentLoaded", () => {
  if (currentUser) {
    launchDashboard();
  } else {
    showAuthPortal();
  }
  setupEventListeners();
  setupProfilePhotoUpload();
});

function applyTranslations(lang) {
  currentLanguage = lang;
  const dict = TRANSLATIONS[lang];
  document.querySelectorAll("[data-i18n]").forEach(el => {
    const key = el.getAttribute("data-i18n");
    if (dict[key]) el.innerText = dict[key];
  });
  document.getElementById("currentLangLabel").innerText = lang === "en" ? "?????" : "English";
}

function toggleLanguage() {
  const newLang = currentLanguage === "en" ? "kn" : "en";
  applyTranslations(newLang);
}

// ==========================================================
// 4. AUTHENTICATION & REALISTIC OTP SYSTEM
// ==========================================================
function switchAuthTab(mode) {
  const regForm = document.getElementById("registrationForm");
  const loginForm = document.getElementById("loginForm");
  const tabReg = document.getElementById("tabRegisterBtn");
  const tabLogin = document.getElementById("tabLoginBtn");

  if (mode === "register") {
    regForm.classList.remove("hidden");
    loginForm.classList.add("hidden");
    tabReg.classList.add("active");
    tabLogin.classList.remove("active");
  } else {
    regForm.classList.add("hidden");
    loginForm.classList.remove("hidden");
    tabLogin.classList.add("active");
    tabReg.classList.remove("active");
  }
}

function setupProfilePhotoUpload() {
  const input = document.getElementById("profilePhotoInput");
  const previewBox = document.getElementById("avatarPreviewBox");

  input.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        tempProfilePhotoBase64 = event.target.result;
        previewBox.innerHTML = `<img src="${tempProfilePhotoBase64}" alt="Avatar Preview" />`;
      };
      reader.readAsDataURL(file);
    }
  });
}

function setupEventListeners() {
  // Registration Flow (Trigger OTP)
  document.getElementById("registrationForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = document.getElementById("regName").value.trim();
    const email = document.getElementById("regEmail").value.trim().toLowerCase();
    const phone = document.getElementById("regPhone").value.trim();
    const district = document.getElementById("regDistrict").value;
    const exam = document.getElementById("regTargetExam").value;
    const college = document.getElementById("regCollege").value.trim() || "Karnataka Institution";
    const role = document.getElementById("regRole").value;

    if (phone.length !== 10 || isNaN(phone)) {
      alert("Please enter a valid 10-digit Indian Mobile Number.");
      return;
    }

    // Check unique email and phone
    const emailExists = registeredUsers.some(u => u.email === email);
    const phoneExists = registeredUsers.some(u => u.phone === phone);

    if (emailExists || phoneExists) {
      alert("An account with this Email or Mobile Number already exists! Please login.");
      return;
    }

    pendingAuthPayload = {
      id: "usr-" + Date.now(),
      name,
      email,
      phone,
      district,
      targetExam: exam,
      college,
      role,
      photo: tempProfilePhotoBase64 || "",
      points: 50,
      notesUploaded: 0
    };

    triggerOtpModal(phone);
  });

  // Login Flow (Trigger OTP)
  document.getElementById("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const identifier = document.getElementById("loginIdentifier").value.trim().toLowerCase();
    const user = registeredUsers.find(u => u.email === identifier || u.phone === identifier);

    if (!user) {
      alert("Account not found. Please register first.");
      return;
    }

    pendingAuthPayload = user;
    triggerOtpModal(user.phone);
  });

  // Bottom Navigation
  document.querySelectorAll(".bottom-nav .nav-item").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".bottom-nav .nav-item").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-content").forEach(t => t.classList.remove("active"));
      btn.classList.add("active");
      const target = btn.getAttribute("data-tab");
      document.getElementById(target).classList.add("active");
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  // Exam Filters
  document.querySelectorAll(".exam-pill").forEach(pill => {
    pill.addEventListener("click", () => {
      document.querySelectorAll(".exam-pill").forEach(p => p.classList.remove("active"));
      pill.classList.add("active");
      currentExamFilter = pill.getAttribute("data-exam");
      renderNotesFeed();
    });
  });

  // Search and Sort
  document.getElementById("feedSearchInput").addEventListener("input", renderNotesFeed);
  document.getElementById("feedSortSelect").addEventListener("change", renderNotesFeed);

  // Forms
  document.getElementById("noteUploadForm").addEventListener("submit", handleNoteUpload);
  document.getElementById("createFlashcardForm").addEventListener("submit", handleFlashcardCreate);
  document.getElementById("langToggleBtn").addEventListener("click", toggleLanguage);
}

function triggerOtpModal(phone) {
  // Generate 6-digit OTP
  generatedOtp = Math.floor(100000 + Math.random() * 900000).toString();
  document.getElementById("simulatedOtpCode").innerText = generatedOtp;
  document.getElementById("otpInstruction").innerText = `Enter the verification OTP sent to +91 ${phone}`;
  document.getElementById("otpEnteredInput").value = "";
  document.getElementById("otpModal").classList.remove("hidden");
}

function closeOtpModal() {
  document.getElementById("otpModal").classList.add("hidden");
}

function verifyAndCompleteAuth() {
  const entered = document.getElementById("otpEnteredInput").value.trim();

  if (entered === generatedOtp) {
    closeOtpModal();
    // Check if new user or existing login
    const exists = registeredUsers.some(u => u.id === pendingAuthPayload.id);
    if (!exists) {
      registeredUsers.push(pendingAuthPayload);
    }
    currentUser = pendingAuthPayload;
    saveToStorage();
    launchDashboard();
  } else {
    alert("Invalid OTP code! Please enter the correct 6-digit code shown.");
  }
}

function showAuthPortal() {
  document.getElementById("authOverlay").classList.remove("hidden");
  document.getElementById("appContainer").classList.add("hidden");
}

function launchDashboard() {
  document.getElementById("authOverlay").classList.add("hidden");
  document.getElementById("appContainer").classList.remove("hidden");

  // Profile Header Avatar
  const avatarBox = document.getElementById("headerUserAvatar");
  if (currentUser.photo) {
    avatarBox.innerHTML = `<img src="${currentUser.photo}" alt="Profile Avatar" />`;
  } else {
    avatarBox.innerHTML = `<i class="fa-solid fa-graduation-cap"></i>`;
  }

  document.getElementById("headerWelcome").innerText = `Welcome, ${currentUser.name} (${currentUser.district})`;
  document.getElementById("userPoints").innerText = currentUser.points;

  // Role Badge
  const roleIndicator = document.getElementById("roleIndicator");
  if (currentUser.role === "admin") {
    roleIndicator.className = "badge-role admin";
    roleIndicator.innerHTML = `<i class="fa-solid fa-shield-halved"></i> Admin Control`;
  } else {
    roleIndicator.className = "badge-role user";
    roleIndicator.innerHTML = `<i class="fa-solid fa-user-graduate"></i> Student`;
  }

  updateProfileTab();
  renderNotesFeed();
  updateFlashcardView();
}

function logoutUser() {
  if (confirm("Are you sure you want to sign out?")) {
    localStorage.removeItem("kn_active_user");
    currentUser = null;
    showAuthPortal();
  }
}

function saveToStorage() {
  if (currentUser) localStorage.setItem("kn_active_user", JSON.stringify(currentUser));
  localStorage.setItem("kn_registered_users", JSON.stringify(registeredUsers));
  localStorage.setItem("kn_notes_database", JSON.stringify(notesData));
  localStorage.setItem("kn_flashcards_database", JSON.stringify(flashcardsData));
}

// ==========================================================
// 5. AI SUMMARIZER & TEXT-TO-SPEECH READER
// ==========================================================
function runAiSummarizer() {
  const content = document.getElementById("noteContent").value.trim();
  if (!content || content.length < 30) {
    alert("Please write at least 30 characters in the notes body before generating an AI summary.");
    return;
  }

  const box = document.getElementById("aiSummaryBox");
  const textEl = document.getElementById("aiSummaryText");

  // Heuristic NLP extractor for quick formulas & sentences
  const sentences = content.split(/[\n.]+/).filter(s => s.trim().length > 5);
  const keyBulletPoints = sentences.slice(0, 3).map((s, idx) => `• Key Point ${idx + 1}: ${s.trim()}`).join("\n");
  
  textEl.innerText = `${keyBulletPoints}\n• Exam Formula Insight: Prioritize definitions & units associated with this chapter.`;
  box.classList.remove("hidden");
}

function playAiSpeech(customText) {
  const text = customText || document.getElementById("aiSpeechInput").value.trim();
  if (!text) {
    alert("Please enter text or choose a note to read aloud.");
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  // Detect Kannada or English
  const isKannada = /[\u0C80-\u0CFF]/.test(text);
  utterance.lang = isKannada ? "kn-IN" : "en-IN";
  utterance.rate = 0.95;
  window.speechSynthesis.speak(utterance);
}

function stopAiSpeech() {
  window.speechSynthesis.cancel();
}

// ==========================================================
// 6. NOTES FEED & PEER DOUBTS
// ==========================================================
function handleNoteUpload(e) {
  e.preventDefault();
  const title = document.getElementById("noteTitle").value.trim();
  const exam = document.getElementById("noteExam").value;
  const subject = document.getElementById("noteSubject").value.trim();
  const chapter = document.getElementById("noteChapter").value.trim();
  const language = document.getElementById("noteLanguage").value;
  const format = document.querySelector('input[name="noteFormat"]:checked').value;
  const content = document.getElementById("noteContent").value.trim();
  const link = document.getElementById("noteLink").value.trim();

  const newNote = {
    id: "note-" + Date.now(),
    title,
    exam,
    subject,
    chapter,
    language,
    format,
    authorName: currentUser.name,
    authorDistrict: currentUser.district,
    authorPhoto: currentUser.photo,
    authorId: currentUser.id,
    content,
    link,
    likes: 0,
    likedBy: [],
    comments: [],
    timestamp: Date.now()
  };

  notesData.unshift(newNote);
  currentUser.points += 25;
  currentUser.notesUploaded += 1;

  saveToStorage();
  document.getElementById("userPoints").innerText = currentUser.points;
  document.getElementById("noteUploadForm").reset();
  document.getElementById("aiSummaryBox").classList.add("hidden");

  alert("Note published successfully! (+25 Karma Points)");
  document.querySelector('.bottom-nav .nav-item[data-tab="feedTab"]').click();
  renderNotesFeed();
}

function renderNotesFeed() {
  const container = document.getElementById("notesContainer");
  const query = document.getElementById("feedSearchInput").value.toLowerCase().trim();
  const sortMode = document.getElementById("feedSortSelect").value;

  let filtered = notesData.filter(note => {
    if (currentExamFilter !== "ALL" && note.exam !== currentExamFilter) return false;
    if (query) {
      const match = note.title.toLowerCase().includes(query) ||
                    note.subject.toLowerCase().includes(query) ||
                    note.chapter.toLowerCase().includes(query) ||
                    note.content.toLowerCase().includes(query);
      if (!match) return false;
    }
    return true;
  });

  if (sortMode === "likes") {
    filtered.sort((a, b) => b.likes - a.likes);
  } else {
    filtered.sort((a, b) => b.timestamp - a.timestamp);
  }

  // Clean empty state
  if (filtered.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <i class="fa-solid fa-folder-open"></i>
        <h3>No Study Notes Uploaded Yet</h3>
        <p>Be the first verified student from Karnataka to contribute notes!</p>
        <button class="btn-primary-sm" onclick="document.querySelector('.bottom-nav .nav-item[data-tab=\\'uploadTab\\']').click()">
          <i class="fa-solid fa-plus"></i> Upload First Note
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = filtered.map(note => `
    <article class="note-card">
      <div>
        <div class="note-top-meta">
          <span class="tag-exam">${note.exam}</span>
          <span class="tag-format"><i class="fa-solid fa-file"></i> ${note.format}</span>
        </div>

        <h3 class="note-title" onclick="openNoteModal('${note.id}')">${note.title}</h3>
        <span class="note-subject-tag">?? ${note.subject} • ${note.chapter} (${note.language})</span>
        <p class="note-snippet">${note.content.slice(0, 100)}...</p>
      </div>

      <div>
        <div class="note-author-row">
          <div class="author-avatar-sm">
            ${note.authorPhoto ? `<img src="${note.authorPhoto}" />` : '<i class="fa-solid fa-user"></i>'}
          </div>
          <span>Shared by <strong>${note.authorName}</strong> (${note.authorDistrict})</span>
        </div>

        <div class="note-footer">
          <div class="interactive-actions">
            <button class="action-btn" onclick="likeNote('${note.id}')">
              <i class="fa-solid fa-heart" style="${note.likedBy && note.likedBy.includes(currentUser.id) ? 'color:var(--danger)' : ''}"></i> 
              <span>${note.likes}</span>
            </button>
            <button class="action-btn" onclick="openNoteModal('${note.id}')">
              <i class="fa-solid fa-comment"></i> 
              <span>${note.comments ? note.comments.length : 0}</span>
            </button>
            <button class="action-btn" onclick="playAiSpeech('${note.content.replace(/'/g, "\\'")}')" title="AI Read Aloud">
              <i class="fa-solid fa-volume-high"></i>
            </button>
          </div>

          ${currentUser.role === 'admin' ? `
            <button class="admin-delete-btn" onclick="adminDeleteNote('${note.id}')">
              <i class="fa-solid fa-trash"></i> Delete
            </button>
          ` : ''}
        </div>
      </div>
    </article>
  `).join("");
}

function likeNote(noteId) {
  const note = notesData.find(n => n.id === noteId);
  if (!note) return;
  if (!note.likedBy) note.likedBy = [];

  if (note.likedBy.includes(currentUser.id)) {
    note.likes -= 1;
    note.likedBy = note.likedBy.filter(id => id !== currentUser.id);
  } else {
    note.likes += 1;
    note.likedBy.push(currentUser.id);
    currentUser.points += 2;
  }

  saveToStorage();
  renderNotesFeed();
}

function openNoteModal(noteId) {
  const note = notesData.find(n => n.id === noteId);
  if (!note) return;

  document.getElementById("modalNoteTitle").innerText = note.title;
  document.getElementById("modalNoteBody").innerHTML = `
    <div style="margin-bottom:10px;">
      <span class="tag-exam">${note.exam}</span>
      <span class="tag-meta">${note.subject}</span>
      <span style="font-size:0.75rem; color:#64748b; margin-left:6px;">By ${note.authorName} (${note.authorDistrict})</span>
    </div>
    <div style="background:#f8fafc; padding:12px; border-radius:8px; border:1px solid #e2e8f0; margin-bottom:10px;">
      <p style="white-space: pre-line;">${note.content}</p>
    </div>
    <div style="display:flex; gap:8px; margin-bottom:8px;">
      <button class="btn-primary-sm" onclick="playAiSpeech('${note.content.replace(/'/g, "\\'")}')"><i class="fa-solid fa-volume-high"></i> Listen With AI</button>
      ${note.link ? `<a href="${note.link}" target="_blank" class="btn-outline-sm" style="text-decoration:none;"><i class="fa-solid fa-arrow-up-right-from-square"></i> Open Attachment</a>` : ''}
    </div>
  `;

  renderComments(note);

  document.getElementById("modalCommentForm").onsubmit = (e) => {
    e.preventDefault();
    const input = document.getElementById("modalCommentInput");
    if (!input.value.trim()) return;

    if (!note.comments) note.comments = [];
    note.comments.push({
      author: currentUser.name,
      text: input.value.trim()
    });

    currentUser.points += 5;
    input.value = "";
    saveToStorage();
    renderComments(note);
    renderNotesFeed();
  };

  document.getElementById("noteModal").classList.remove("hidden");
}

function renderComments(note) {
  document.getElementById("modalCommentCount").innerText = note.comments ? note.comments.length : 0;
  const container = document.getElementById("modalCommentsList");
  if (!note.comments || note.comments.length === 0) {
    container.innerHTML = `<span style="font-size:0.75rem; color:#94a3b8;">No doubts or comments yet. Ask the first question!</span>`;
    return;
  }
  container.innerHTML = note.comments.map(c => `
    <div class="comment-entry">
      <strong>${c.author}:</strong> ${c.text}
    </div>
  `).join("");
}

function closeModal() {
  document.getElementById("noteModal").classList.add("hidden");
}

function adminDeleteNote(noteId) {
  if (confirm("ADMIN ACTION: Delete this post permanently from Karnataka Smart Notes?")) {
    notesData = notesData.filter(n => n.id !== noteId);
    saveToStorage();
    renderNotesFeed();
    alert("Post removed successfully by Admin.");
  }
}

// ==========================================================
// 7. FLASHCARDS & PROFILE
// ==========================================================
function handleFlashcardCreate(e) {
  e.preventDefault();
  const category = document.getElementById("fcCategory").value.trim();
  const q = document.getElementById("fcQuestion").value.trim();
  const a = document.getElementById("fcAnswer").value.trim();

  flashcardsData.push({ category, q, a });
  saveToStorage();

  document.getElementById("createFlashcardForm").reset();
  currentFlashcardIndex = flashcardsData.length - 1;
  updateFlashcardView();
  alert("Flashcard added to your deck!");
}

function updateFlashcardView() {
  const qEl = document.getElementById("flashcardQuestion");
  const aEl = document.getElementById("flashcardAnswer");
  const catEl = document.getElementById("flashcardCategory");
  const progEl = document.getElementById("flashcardProgress");
  const cardBox = document.getElementById("flashcardElement");

  cardBox.classList.remove("flipped");

  if (flashcardsData.length === 0) {
    catEl.innerText = "Deck Empty";
    qEl.innerText = "Create your first revision card using the form above!";
    aEl.innerText = "Answers will appear here.";
    progEl.innerText = "0 / 0";
    return;
  }

  const card = flashcardsData[currentFlashcardIndex];
  catEl.innerText = card.category;
  qEl.innerText = card.q;
  aEl.innerText = card.a;
  progEl.innerText = `${currentFlashcardIndex + 1} / ${flashcardsData.length}`;
}

function flipCard() {
  if (flashcardsData.length > 0) {
    document.getElementById("flashcardElement").classList.toggle("flipped");
  }
}

function nextCard() {
  if (flashcardsData.length > 0) {
    currentFlashcardIndex = (currentFlashcardIndex + 1) % flashcardsData.length;
    updateFlashcardView();
  }
}

function prevCard() {
  if (flashcardsData.length > 0) {
    currentFlashcardIndex = (currentFlashcardIndex - 1 + flashcardsData.length) % flashcardsData.length;
    updateFlashcardView();
  }
}

function updateProfileTab() {
  if (!currentUser) return;
  const avatarBox = document.getElementById("profAvatarDisplay");
  if (currentUser.photo) {
    avatarBox.innerHTML = `<img src="${currentUser.photo}" alt="Profile Photo" />`;
  } else {
    avatarBox.innerHTML = `<i class="fa-solid fa-user-graduate"></i>`;
  }

  document.getElementById("profName").innerText = currentUser.name;
  document.getElementById("profDetails").innerText = `Target: ${currentUser.targetExam} • ${currentUser.district}`;
  document.getElementById("profContact").innerText = `?? +91 ${currentUser.phone} • ?? ${currentUser.email}`;
  document.getElementById("profNotesCount").innerText = currentUser.notesUploaded;
  document.getElementById("profKarmaCount").innerText = currentUser.points;
}