
/* ==================== PANDUAN CEPAT ====================
   Fail ini ada 6 fungsi:
     1. Menu mobile       : buka dan tutup menu
     2. Tahun             : kemas kini tahun hak cipta
     3. Menu aktif        : tandakan pautan mengikut seksyen
     4. Escape            : tutup menu mobile dan CV dialog
     5. CV Request        : urus borang dan reCAPTCHA
     6. Live Email Check  : semak format dan typo domain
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

  if (!cvSubmit) return;

  cvSubmit.disabled = busy;
  cvSubmit.textContent = busy ? "Sending..." : SUBMIT_LABEL;
  if (!busy) cvSubmit.innerHTML = SUBMIT_LABEL;
}


// ==================== LIVE EMAIL VALIDATION ====================

// Senarai typo domain yang sama dengan Code.gs
const EMAIL_DOMAIN_TYPOS = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.con": "gmail.com",
  "gmaill.com": "gmail.com",

  "hotmial.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "hotmail.co": "hotmail.com",

  "yaho.com": "yahoo.com",
  "yahooo.com": "yahoo.com",
  "yahoo.co": "yahoo.com",

  "outlok.com": "outlook.com",
  "outloook.com": "outlook.com"
};

const emailInput = cvForm
  ? cvForm.querySelector('input[name="email"]')
  : null;

let emailFeedback = null;
let emailValidation = {
  valid: false,
  message: ""
};


// Create feedback area below email input
function createEmailFeedback() {
  if (!emailInput || emailFeedback) return;

  emailFeedback = document.createElement("div");
  emailFeedback.id = "cvEmailFeedback";
  emailFeedback.setAttribute("role", "status");
  emailFeedback.setAttribute("aria-live", "polite");

  emailFeedback.style.marginTop = "7px";
  emailFeedback.style.fontSize = "13px";
  emailFeedback.style.lineHeight = "1.5";

  emailInput.insertAdjacentElement("afterend", emailFeedback);
  emailInput.setAttribute("aria-describedby", "cvEmailFeedback");
}


// Display feedback message
function showEmailFeedback(message, state = "error", suggestion = "") {
  if (!emailFeedback) return;

  emailFeedback.replaceChildren();

  if (!message) {
    emailFeedback.style.display = "none";
    emailInput.removeAttribute("aria-invalid");
    return;
  }

  emailFeedback.style.display = "block";

  const messageText = document.createElement("div");
  messageText.textContent = message;

  const isError = state === "error";

  messageText.style.color = isError ? "#dc2626" : "#15803d";
  emailFeedback.appendChild(messageText);

  emailInput.setAttribute("aria-invalid", String(isError));

  // Clickable domain correction
  if (suggestion) {
    const suggestionText = document.createElement("div");
    suggestionText.textContent = "Did you mean: ";
    suggestionText.style.marginTop = "4px";
    suggestionText.style.color = "inherit";

    const suggestionButton = document.createElement("button");
    suggestionButton.type = "button";
    suggestionButton.textContent = suggestion;

    suggestionButton.style.border = "none";
    suggestionButton.style.background = "none";
    suggestionButton.style.padding = "0";
    suggestionButton.style.color = "#2563eb";
    suggestionButton.style.fontWeight = "600";
    suggestionButton.style.textDecoration = "underline";
    suggestionButton.style.cursor = "pointer";
    suggestionButton.style.font = "inherit";

    suggestionButton.addEventListener("click", () => {
      emailInput.value = suggestion;
      emailInput.dispatchEvent(new Event("input", { bubbles: true }));
      emailInput.focus();
    });

    suggestionText.appendChild(suggestionButton);
    emailFeedback.appendChild(suggestionText);
  }
}


// Validate email format and common domain typos
function validateEmailLive() {
  if (!emailInput) {
    emailValidation = { valid: true, message: "" };
    return emailValidation;
  }

  const email = emailInput.value.trim().toLowerCase();

  // Empty field: let the form's required validation handle it
  if (!email) {
    emailValidation = {
      valid: false,
      message: "Please enter your email address."
    };

    showEmailFeedback("");
    return emailValidation;
  }

  // Basic email format validation
  const emailPattern = /^[a-z0-9._%+\-]+@([a-z0-9\-]+\.)+[a-z]{2,}$/i;

  if (
    !emailPattern.test(email) ||
    email.includes("..")
  ) {
    emailValidation = {
      valid: false,
      message: "Please enter a valid email address."
    };

    showEmailFeedback(emailValidation.message);
    return emailValidation;
  }

  const parts = email.split("@");
  const local = parts[0];
  const domain = parts[1];

  if (
    local.length > 64 ||
    local.startsWith(".") ||
    local.endsWith(".")
  ) {
    emailValidation = {
      valid: false,
      message: "Please enter a valid email address."
    };

    showEmailFeedback(emailValidation.message);
    return emailValidation;
  }

  // Detect common domain spelling mistakes
  const correctedDomain = EMAIL_DOMAIN_TYPOS[domain];

  if (correctedDomain) {
    const suggestion = local + "@" + correctedDomain;

    emailValidation = {
      valid: false,
      message: "Email domain looks incorrect.",
      suggestion: suggestion
    };

    showEmailFeedback(
      emailValidation.message,
      "error",
      suggestion
    );

    return emailValidation;
  }

  // Format is valid and no known typo was detected.
  // Backend will still perform DNS/MX validation.
  emailValidation = {
    valid: true,
    message: ""
  };

  showEmailFeedback("");
  return emailValidation;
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

  // Setup live email validation
  if (emailInput) {
    createEmailFeedback();

    emailInput.addEventListener("input", () => {
      validateEmailLive();
    });

    emailInput.addEventListener("blur", () => {
      validateEmailLive();
    });
  }


  // Open dialog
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


  // Dialog Escape handling
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && cvDialog.open) {
      closeCvDialog();
    }
  });


  // ==================== FORM SUBMISSION (fetch) ====================

  cvForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (cvSubmitting) return;

    // Validate email before CAPTCHA and server request
    const emailResult = validateEmailLive();

    if (!emailResult.valid) {
      setCvStatus(
        emailResult.suggestion
          ? "Please correct your email address before submitting."
          : "Please check your email address before submitting.",
        "is-error"
      );

      emailInput?.focus();
      return;
    }

    const token =
      window.grecaptcha && cvRecaptchaWidgetId !== null
        ? window.grecaptcha.getResponse(cvRecaptchaWidgetId)
        : "";

    if (!token) {
      setCvStatus("Please tick the CAPTCHA checkbox before sending.");
      return;
    }

    setCvBusy(true);

    setCvStatus(
      "Submitting your request. Please wait...",
      "is-pending"
    );

    // Form-encoded body
    const body = new URLSearchParams();

    new FormData(cvForm).forEach((value, key) => {
      if (typeof value === "string") {
        body.append(key, value);
      }
    });

    body.set("g-recaptcha-response", token);

    const controller = new AbortController();

    const timer = setTimeout(() => {
      controller.abort();
    }, 30000);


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
        console.error(
          "[CV request] Non-JSON response:",
          text.slice(0, 300)
        );

        throw new Error("Unexpected response from server.");
      }

      console.info(
        "[CV request] Response:",
        data.ok ? "Success" : "Failed",
        data.message
      );


      if (data.ok) {
        setCvStatus(
          data.message || "Your CV request was successful.",
          "is-success"
        );

        cvForm.reset();

        // Reset live email validation after successful submission
        if (emailInput) {
          validateEmailLive();
        }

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

      // reCAPTCHA token can only be used once
      resetCvRecaptcha();
    }
  });
}
