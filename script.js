/* ==================== PANDUAN CEPAT ====================
   Fail ini ada 4 fungsi kecil:
     1. Menu mobile  : buka dan tutup apabila butang menu ditekan
     2. Tahun        : kemas kini tahun hak cipta di footer secara automatik
     3. Menu aktif   : tandakan pautan menu mengikut seksyen yang sedang dilihat
     4. Escape       : tutup menu mobile dengan butang Escape
   ====================================================== */


// Responsive navigation
const menuToggle = document.querySelector(".menu-toggle");
const nav = document.querySelector(".nav-links");

if (menuToggle && nav) {
  menuToggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.setAttribute(
      "aria-label",
      open ? "Close navigation" : "Open navigation"
    );
  });

  nav.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      nav.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });
}

// Automatic copyright year
const year = document.querySelector("#year");

if (year) {
  year.textContent = new Date().getFullYear();
}

// Tandakan pautan menu mengikut seksyen yang sedang dilihat
const spyLinks = [...document.querySelectorAll('.nav-links a[href^="#"]')];
const spyTargets = spyLinks.map((link) => document.querySelector(link.getAttribute("href")));

function updateActiveLink() {
  let current = spyLinks[0];
  let best = -Infinity;

  spyLinks.forEach((link, i) => {
    const target = spyTargets[i];
    if (!target) return;
    const top = target.getBoundingClientRect().top;
    // pilih seksyen paling hampir dengan bawah header (120px)
    if (top <= 120 && top > best) {
      best = top;
      current = link;
    }
  });

  spyLinks.forEach((link) => link.classList.toggle("active", link === current));
}

window.addEventListener("scroll", updateActiveLink, { passive: true });
updateActiveLink();

// Tutup menu mobile dengan butang Escape
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav && nav.classList.contains("open")) {
    nav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.focus();
  }
});

// CV request form
const cvDialog = document.querySelector("#cvRequestDialog");
const openCvRequest = document.querySelector("#openCvRequest");
const closeCvRequest = document.querySelector("#closeCvRequest");
const cancelCvRequest = document.querySelector("#cancelCvRequest");
const cvForm = document.querySelector("#cvRequestForm");
const cvFrame = document.querySelector("#cvRequestFrame");
const cvStatus = document.querySelector("#cvFormStatus");
const cvSubmit = document.querySelector("#submitCvRequest");

const RECAPTCHA_SITE_KEY = "6LcO1UAuAAAAACVy2A7WbXWEpPsMHwh3Q1e9iwRi";
let cvRecaptchaWidgetId = null;
let recaptchaApiReady = false;
let cvCaptchaToken = "";

function setCvStatus(message, state = "is-error") {
  if (!cvStatus) return;
  cvStatus.textContent = message;
  cvStatus.className = "cv-form-status " + state;
}

function renderCvRecaptcha() {
  const container = document.querySelector("#cvRecaptcha");
  if (!recaptchaApiReady || !window.grecaptcha || !container || cvRecaptchaWidgetId !== null) return;

  cvRecaptchaWidgetId = window.grecaptcha.render(container, {
    sitekey: RECAPTCHA_SITE_KEY,
    callback: function (token) {
      cvCaptchaToken = token || "";
      setCvStatus("", "");
    },
    "expired-callback": function () {
      cvCaptchaToken = "";
      setCvStatus("CAPTCHA expired. Please tick the checkbox again.");
    },
    "error-callback": function () {
      cvCaptchaToken = "";
      setCvStatus("CAPTCHA could not load. Please refresh the page and try again.");
    }
  });
}

window.onRecaptchaLoadCallback = function () {
  recaptchaApiReady = true;
  // Render only after the dialog is visible, not while it is hidden.
  if (cvDialog && cvDialog.open) renderCvRecaptcha();
};

// Load the Google API after defining the callback above.
const recaptchaScript = document.createElement("script");
recaptchaScript.src = "https://www.google.com/recaptcha/api.js?onload=onRecaptchaLoadCallback&render=explicit";
recaptchaScript.async = true;
recaptchaScript.defer = true;
document.head.appendChild(recaptchaScript);

if (cvDialog && openCvRequest && cvForm && cvFrame) {
  openCvRequest.addEventListener("click", () => {
    cvStatus.textContent = "";
    cvDialog.showModal();

    // Give the browser a frame to display the dialog before rendering CAPTCHA.
    requestAnimationFrame(() => {
      // First render must not be immediately reset: doing so can invalidate
      // the newly initialized challenge before the visitor interacts with it.
      renderCvRecaptcha();
    });
  });

  const closeCvDialog = () => cvDialog.close();

  cvDialog.addEventListener("close", () => {
    cvCaptchaToken = "";
    if (window.grecaptcha && cvRecaptchaWidgetId !== null) {
      window.grecaptcha.reset(cvRecaptchaWidgetId);
    }
  });
  closeCvRequest?.addEventListener("click", closeCvDialog);
  cancelCvRequest?.addEventListener("click", closeCvDialog);

  cvDialog.addEventListener("click", (event) => {
    if (event.target === cvDialog) closeCvDialog();
  });

  cvForm.addEventListener("submit", (event) => {
    // Prefer Google's solved-checkbox callback token, then query the API.
    const captchaResponse =
      cvCaptchaToken ||
      (window.grecaptcha ? window.grecaptcha.getResponse() : "") ||
      (window.grecaptcha && cvRecaptchaWidgetId !== null
        ? window.grecaptcha.getResponse(cvRecaptchaWidgetId)
        : "");

    if (!captchaResponse) {
      event.preventDefault();
      setCvStatus("Please complete the CAPTCHA verification again.");
      cvSubmit.disabled = false;
      cvSubmit.innerHTML = 'Send Request <span>→</span>';
      return;
    }

    cvSubmit.disabled = true;
    cvSubmit.textContent = "Sending...";
    setCvStatus("Submitting your request. Please wait...", "is-pending");
  });

  window.addEventListener("message", (event) => {
    if (event.source !== cvFrame.contentWindow) return;

    const data = event.data;
    if (!data || data.type !== "CV_REQUEST_RESULT") return;

    cvSubmit.disabled = false;
    cvSubmit.innerHTML = 'Send Request <span>→</span>';

    if (data.ok) {
      setCvStatus(data.message || "Your CV request was successful.", "is-success");
      cvForm.reset();
      cvCaptchaToken = "";
      if (window.grecaptcha && cvRecaptchaWidgetId !== null) {
        window.grecaptcha.reset(cvRecaptchaWidgetId);
      }
    } else {
      cvCaptchaToken = "";
      setCvStatus(data.message || "We couldn't process your request. Please try again.");
      if (window.grecaptcha && cvRecaptchaWidgetId !== null) {
        window.grecaptcha.reset(cvRecaptchaWidgetId);
      }
    }
  });
}
