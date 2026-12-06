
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
const cvFrame = document.querySelector("#cvRequestFrame");
const cvStatus = document.querySelector("#cvFormStatus");
const cvSubmit = document.querySelector("#submitCvRequest");


// Public reCAPTCHA Site Key
const RECAPTCHA_SITE_KEY = "6Lfe2UAuAAAAABBc0WBDaXOwyJ1MaERGpyd3E48-";

let cvRecaptchaWidgetId = null;
let recaptchaApiReady = false;


function setCvStatus(message, state = "") {
  if (!cvStatus) return;

  cvStatus.textContent = message;
  cvStatus.className =
    "cv-form-status" + (state ? " " + state : "");
}


// ==================== RENDER reCAPTCHA ====================

function renderCvRecaptcha() {
  const container = document.querySelector("#cvRecaptcha");

  if (
    !recaptchaApiReady ||
    !window.grecaptcha ||
    !container ||
    cvRecaptchaWidgetId !== null
  ) {
    return;
  }

  cvRecaptchaWidgetId = window.grecaptcha.render(container, {
    sitekey: RECAPTCHA_SITE_KEY,
    theme: "light",
    size: "normal"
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
  "https://www.google.com/recaptcha/api.js" +
  "?onload=onRecaptchaLoadCallback&render=explicit";

recaptchaScript.async = true;
recaptchaScript.defer = true;

document.head.appendChild(recaptchaScript);


// ==================== CV FORM EVENTS ====================

if (cvDialog && openCvRequest && cvForm && cvFrame) {

  // Open CV request dialog
  openCvRequest.addEventListener("click", () => {
    setCvStatus("");

    cvDialog.showModal();

    requestAnimationFrame(renderCvRecaptcha);
  });


  // Close dialog
  const closeCvDialog = () => {
    cvDialog.close();
  };

  cvDialog.addEventListener("close", () => {

    if (
      window.grecaptcha &&
      cvRecaptchaWidgetId !== null
    ) {
      window.grecaptcha.reset(cvRecaptchaWidgetId);
    }

    setCvStatus("");
  });

  closeCvRequest?.addEventListener("click", closeCvDialog);
  cancelCvRequest?.addEventListener("click", closeCvDialog);


  // Close dialog when clicking outside
  cvDialog.addEventListener("click", (event) => {
    if (event.target === cvDialog) {
      closeCvDialog();
    }
  });


  // ==================== FORM SUBMISSION ====================

  cvForm.addEventListener("submit", (event) => {

    const token =
      window.grecaptcha && cvRecaptchaWidgetId !== null
        ? window.grecaptcha.getResponse(cvRecaptchaWidgetId)
        : "";


    // Diagnostic only: never expose CAPTCHA token
    console.info(
      "[CV request] reCAPTCHA widget:",
      cvRecaptchaWidgetId,
      "API ready:",
      recaptchaApiReady,
      "token present:",
      Boolean(token),
      "token length:",
      token.length
    );


    // Stop submission if CAPTCHA is not completed
    if (!token) {
      event.preventDefault();

      setCvStatus(
        "Google has not supplied a valid CAPTCHA token. Please tick the checkbox again."
      );

      cvSubmit.disabled = false;
      cvSubmit.innerHTML = 'Send Request <span>→</span>';

      return;
    }


    // Update button and status
    cvSubmit.disabled = true;
    cvSubmit.textContent = "Sending...";

    setCvStatus(
      "Submitting your request. Please wait...",
      "is-pending"
    );

  });


  // ==================== RECEIVE APPS SCRIPT RESPONSE ====================

  window.addEventListener("message", (event) => {

    // Accept messages only from the form's target iframe
    if (event.source !== cvFrame.contentWindow) {
      return;
    }


    let data = event.data;


    // IMPORTANT:
    // Code.gs currently sends JSON.stringify(result).
    // Therefore event.data arrives as a STRING.
    // Convert it into a JavaScript object before checking data.type.

    if (typeof data === "string") {
      try {
        data = JSON.parse(data);

      } catch (error) {
        console.error(
          "[CV request] Unable to parse Apps Script response:",
          error
        );

        return;
      }
    }


    // Validate response structure
    if (
      !data ||
      typeof data !== "object" ||
      data.type !== "CV_REQUEST_RESULT"
    ) {
      return;
    }


    console.info(
      "[CV request] Response received:",
      data.ok ? "Success" : "Failed"
    );


    // Re-enable submit button
    cvSubmit.disabled = false;
    cvSubmit.innerHTML = 'Send Request <span>→</span>';


    // Handle successful request
    if (data.ok) {

      setCvStatus(
        data.message || "Your CV request was successful.",
        "is-success"
      );

      cvForm.reset();

      if (
        window.grecaptcha &&
        cvRecaptchaWidgetId !== null
      ) {
        window.grecaptcha.reset(cvRecaptchaWidgetId);
      }

    } else {

      // Handle unsuccessful request
      setCvStatus(
        data.message ||
        "We couldn't process your request. Please try again."
      );

      if (
        window.grecaptcha &&
        cvRecaptchaWidgetId !== null
      ) {
        window.grecaptcha.reset(cvRecaptchaWidgetId);
      }

    }

  });

}
