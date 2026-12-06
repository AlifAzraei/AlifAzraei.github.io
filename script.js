/* ==================== PANDUAN CEPAT ====================
   Fail ini ada 5 fungsi:
     1. Menu mobile  : buka dan tutup apabila butang menu ditekan
     2. Tahun        : kemas kini tahun hak cipta secara automatik
     3. Menu aktif   : tandakan pautan menu mengikut seksyen
     4. Escape       : tutup menu mobile dengan butang Escape
     5. CV Request   : urus borang permintaan CV dan reCAPTCHA
   ====================================================== */


// ==================== RESPONSIVE NAVIGATION ====================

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


// ==================== AUTOMATIC COPYRIGHT YEAR ====================

const year = document.querySelector("#year");

if (year) {
  year.textContent = new Date().getFullYear();
}


// ==================== ACTIVE NAVIGATION LINK ====================

const spyLinks = [
  ...document.querySelectorAll('.nav-links a[href^="#"]')
];

const spyTargets = spyLinks.map((link) =>
  document.querySelector(link.getAttribute("href"))
);

function updateActiveLink() {
  let current = spyLinks[0];
  let best = -Infinity;

  spyLinks.forEach((link, i) => {
    const target = spyTargets[i];

    if (!target) return;

    const top = target.getBoundingClientRect().top;

    // Pilih seksyen paling hampir dengan bawah header (120px)
    if (top <= 120 && top > best) {
      best = top;
      current = link;
    }
  });

  spyLinks.forEach((link) => {
    link.classList.toggle("active", link === current);
  });
}

window.addEventListener("scroll", updateActiveLink, {
  passive: true
});

updateActiveLink();


// ==================== CLOSE MOBILE MENU WITH ESCAPE ====================

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && nav && nav.classList.contains("open")) {
    nav.classList.remove("open");

    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.focus();
  }
});


// ==================== CV REQUEST FORM ====================

const cvDialog = document.querySelector("#cvRequestDialog");
const openCvRequest = document.querySelector("#openCvRequest");
const closeCvRequest = document.querySelector("#closeCvRequest");
const cancelCvRequest = document.querySelector("#cancelCvRequest");
const cvForm = document.querySelector("#cvRequestForm");
const cvStatus = document.querySelector("#cvFormStatus");
const cvSubmit = document.querySelector("#submitCvRequest");

// Public reCAPTCHA Site Key
const RECAPTCHA_SITE_KEY = "6Lfe2UAuAAAAABBc0WBDaXOwyJ1MaERGpyd3E48-";

let cvRecaptchaWidgetId = null;
let recaptchaApiReady = false;
let cvSubmitting = false;

const SUBMIT_LABEL = 'Send Request <span>→</span>';


function setCvStatus(message, state = "") {
  if (!cvStatus) return;
  cvStatus.textContent = message;
  cvStatus.className = "cv-form-status" + (state ? " " + state : "");
}

function resetCvRecaptcha() {
  if (window.grecaptcha && cvRecaptchaWidgetId !== null) {
    window.grecaptcha.reset(cvRecaptchaWidgetId);
  }
}

function setCvBusy(busy) {
  cvSubmitting = busy;
  cvSubmit.disabled = busy;
  if (busy) {
    cvSubmit.textContent = "Sending...";
  } else {
    cvSubmit.innerHTML = SUBMIT_LABEL;
  }
}


// ==================== RENDER reCAPTCHA ====================

function renderCvRecaptcha() {
  const container = document.querySelector("#cvRecaptcha");

  if (!recaptchaApiReady || !window.grecaptcha || !container || cvRecaptchaWidgetId !== null) {
    return;
  }

  cvRecaptchaWidgetId = window.grecaptcha.render(container, {
    sitekey: RECAPTCHA_SITE_KEY,
    theme: "light",
    size: "normal",
    "expired-callback": () => {
      setCvStatus("CAPTCHA expired. Please tick the checkbox again.");
    },
    "error-callback": () => {
      setCvStatus("CAPTCHA error. Please check your connection and try again.");
    }
  });
}

// Google reCAPTCHA API callback
window.onRecaptchaLoadCallback = function () {
  recaptchaApiReady = true;

  if (cvDialog && cvDialog.open) {
    renderCvRecaptcha();
  }
};

// Load Google's reCAPTCHA API
const recaptchaScript = document.createElement("script");
recaptchaScript.src =
  "https://www.google.com/recaptcha/api.js?onload=onRecaptchaLoadCallback&render=explicit";
recaptchaScript.async = true;
recaptchaScript.defer = true;
document.head.appendChild(recaptchaScript);


// ==================== CV FORM EVENTS ====================

if (cvDialog && openCvRequest && cvForm && cvSubmit) {

  // Open dialog.
  // PENTING: guna show() (bukan showModal()) supaya cabaran reCAPTCHA
  // yang dilukis Google di luar dialog boleh dilihat dan diklik.
  openCvRequest.addEventListener("click", () => {
    setCvStatus("");
    cvDialog.show();
    requestAnimationFrame(renderCvRecaptcha);
  });

  const closeCvDialog = () => cvDialog.close();

  cvDialog.addEventListener("close", () => {
    resetCvRecaptcha();
    setCvStatus("");
  });

  closeCvRequest?.addEventListener("click", closeCvDialog);
  cancelCvRequest?.addEventListener("click", closeCvDialog);

  // Dialog bukan modal tidak ditutup oleh Escape secara automatik
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && cvDialog.open) {
      closeCvDialog();
    }
  });


  // ==================== FORM SUBMISSION (fetch) ====================

  cvForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (cvSubmitting) return;

    const token =
      window.grecaptcha && cvRecaptchaWidgetId !== null
        ? window.grecaptcha.getResponse(cvRecaptchaWidgetId)
        : "";

    if (!token) {
      setCvStatus("Please tick the CAPTCHA checkbox before sending.");
      return;
    }

    setCvBusy(true);
    setCvStatus("Submitting your request. Please wait...", "is-pending");

    // Form-encoded body (simple request, tiada CORS preflight)
    const body = new URLSearchParams();
    new FormData(cvForm).forEach((value, key) => {
      if (typeof value === "string") body.append(key, value);
    });
    body.set("g-recaptcha-response", token);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 30000);

    try {
      const response = await fetch(cvForm.action, {
        method: "POST",
        body,
        redirect: "follow",
        signal: controller.signal
      });

      const text = await response.text();
      let data;

      try {
        data = JSON.parse(text);
      } catch (parseError) {
        console.error("[CV request] Non-JSON response:", text.slice(0, 300));
        throw new Error("Unexpected response from server.");
      }

      console.info("[CV request] Response:", data.ok ? "Success" : "Failed", data.message);

      if (data.ok) {
        setCvStatus(data.message || "Your CV request was successful.", "is-success");
        cvForm.reset();
      } else {
        setCvStatus(
          data.message || "We couldn't process your request. Please try again.",
          "is-error"
        );
      }

    } catch (error) {
      console.error("[CV request] Failed:", error);

      setCvStatus(
        error.name === "AbortError"
          ? "The server took too long to respond. Please try again."
          : "Could not reach the server. Please try again.",
        "is-error"
      );

    } finally {
      clearTimeout(timer);
      setCvBusy(false);
      resetCvRecaptcha();   // token hanya sekali guna
    }
  });
}
