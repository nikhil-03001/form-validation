/* =====================================================
   Patel's Club sign-up: form validation
   Every validator returns "" when the value is fine,
   or an error message string when it is not.
   ===================================================== */

// The five required fields, in the order they appear on the page
const FIELD_IDS = ["fullName", "email", "phone", "password", "confirmPassword"];

// ---------- Small helpers ----------

// Read a field's current value
function getValue(id) {
  return document.getElementById(id).value;
}

// Is this character a digit 0-9?
function isDigit(ch) {
  return ch >= "0" && ch <= "9";
}

// Is this character a letter (works for any alphabet)?
function isLetter(ch) {
  return ch.toLowerCase() !== ch.toUpperCase();
}

// ---------- One validator per field ----------

// FULL NAME: at least 5 characters, letters/spaces only
function checkName() {
  const name = getValue("fullName").trim();

  if (name === "") return "Enter your full name.";
  if (name.length < 5) return "Name must be at least 5 characters long.";

  // Loop through every character and reject anything unusual
  for (let i = 0; i < name.length; i++) {
    const ch = name[i];
    if (!isLetter(ch) && ch !== " " && ch !== "." && ch !== "'" && ch !== "-") {
      return "Name can only contain letters and spaces.";
    }
  }
  return "";
}

// EMAIL: must have exactly one @, text before it, and a dot after it
function checkEmail() {
  const email = getValue("email").trim();

  if (email === "") return "Enter your email address.";

  // Count the @ characters with a loop
  let atCount = 0;
  for (let i = 0; i < email.length; i++) {
    if (email[i] === "@") atCount++;
    if (email[i] === " ") return "Email cannot contain spaces.";
  }
  if (atCount === 0) return "Enter a correct email: it must contain @.";
  if (atCount > 1) return "Enter a correct email: use only one @.";

  const atPos = email.indexOf("@");
  const domain = email.slice(atPos + 1);
  const dotPos = domain.indexOf(".");

  if (atPos === 0) return "Add the part of the email before @.";
  if (dotPos < 1 || dotPos === domain.length - 1) {
    return "Enter a correct email, like name@example.com.";
  }
  return "";
}

// PHONE: exactly 10 digits, not 123456789 / 1234567890, not one repeated digit
function checkPhone() {
  const phone = getValue("phone").trim();

  if (phone === "") return "Enter your phone number.";

  // Digits only
  for (let i = 0; i < phone.length; i++) {
    if (!isDigit(phone[i])) return "Phone number can only contain digits.";
  }

  if (phone.length !== 10) return "Phone number must be exactly 10 digits.";

  // Blocked obvious fakes
  if (phone === "1234567890" || phone === "0123456789") {
    return "That number looks fake. Enter your real phone number.";
  }

  // Reject numbers like 9999999999 (every digit the same)
  let allSame = true;
  for (let i = 1; i < phone.length; i++) {
    if (phone[i] !== phone[0]) {
      allSame = false;
      break;
    }
  }
  if (allSame) return "That number looks fake. Enter your real phone number.";

  return "";
}

// Score a password from 0 to 4 (used by the meter and the strength rule)
function passwordScore(pw) {
  let hasLower = false, hasUpper = false, hasDigit = false, hasSymbol = false;

  for (let i = 0; i < pw.length; i++) {
    const ch = pw[i];
    if (isDigit(ch)) hasDigit = true;
    else if (isLetter(ch) && ch === ch.toLowerCase()) hasLower = true;
    else if (isLetter(ch)) hasUpper = true;
    else hasSymbol = true;
  }

  let score = 0;
  if (hasLower && hasUpper) score++;   // mixed case
  if (hasDigit) score++;               // has a number
  if (hasSymbol) score++;              // has a symbol
  if (pw.length >= 12) score++;        // long
  return score;
}

// PASSWORD: 8+ characters, not "password", not the user's name, reasonably strong
function checkPassword() {
  const pw = getValue("password");
  const name = getValue("fullName").trim().toLowerCase();

  if (pw === "") return "Enter a password.";
  if (pw.length < 8) return "Password must be at least 8 characters long.";
  if (pw.toLowerCase() === "password") return "Password cannot be the word 'password'.";

  // Compare against the full name, the name without spaces, and each word of it
  if (name !== "") {
    const nameWords = name.split(" ");
    const candidates = [name, name.replace(/ /g, "")].concat(nameWords);
    for (let i = 0; i < candidates.length; i++) {
      if (candidates[i].length >= 3 && pw.toLowerCase() === candidates[i]) {
        return "Password cannot be your name.";
      }
    }
  }

  // Strength rule: needs a number plus a letter
  let hasDigit = false, hasLetter = false;
  for (let i = 0; i < pw.length; i++) {
    if (isDigit(pw[i])) hasDigit = true;
    if (isLetter(pw[i])) hasLetter = true;
  }
  if (!hasDigit || !hasLetter) {
    return "Password is not strong. Mix letters and numbers.";
  }
  return "";
}

// CONFIRM PASSWORD: must match the password
function checkConfirm() {
  const confirm = getValue("confirmPassword");
  if (confirm === "") return "Type your password again to confirm it.";
  if (confirm !== getValue("password")) return "Passwords do not match.";
  return "";
}

// Map each field id to its validator so we can loop over them
const validators = {
  fullName: checkName,
  email: checkEmail,
  phone: checkPhone,
  password: checkPassword,
  confirmPassword: checkConfirm
};

// ---------- Showing results on screen ----------

// Show an error (or the valid state) under one field
function showResult(id, message) {
  const input = document.getElementById(id);
  const msgBox = document.getElementById(id + "-msg");

  msgBox.textContent = message;
  if (message === "") {
    input.classList.remove("is-invalid");
    input.classList.add("is-valid");
  } else {
    input.classList.remove("is-valid");
    input.classList.add("is-invalid");
  }
}

// Validate one field and show the result. Returns true when valid.
// Runs from onchange (when the user leaves the field) and on submit.
function validateField(id) {
  const message = validators[id]();
  showResult(id, message);
  updateChecklist();

  // If name or password changed, the confirm field may now be out of date
  if ((id === "password" || id === "fullName") && getValue("confirmPassword") !== "") {
    showResult("confirmPassword", checkConfirm());
    if (id === "fullName" && getValue("password") !== "") {
      showResult("password", checkPassword());
    }
    updateChecklist();
  }
  return message === "";
}

// Runs on every keystroke (oninput): only clears old errors and updates the
// checklist, so people are not shouted at before they finish typing.
function liveUpdate(id) {
  const input = document.getElementById(id);
  if (input.classList.contains("is-invalid") && validators[id]() === "") {
    showResult(id, "");
  }
  if (id === "password") updateMeter();
  updateChecklist();
}

// Tick off the rules in the left panel and update the counter
function updateChecklist() {
  const items = document.querySelectorAll("#rulesList li");
  let passed = 0;

  for (let i = 0; i < items.length; i++) {
    const field = items[i].getAttribute("data-field");
    const ok = getValue(field) !== "" && validators[field]() === "";
    items[i].classList.toggle("met", ok);
    if (ok) passed++;
  }
  document.getElementById("passedCount").textContent = passed;
}

// Fill the strength meter bars
function updateMeter() {
  const pw = getValue("password");
  const meter = document.getElementById("meter");
  const label = document.getElementById("meterLabel");
  const names = ["", "Weak", "Fair", "Good", "Strong"];

  // Short passwords never score above "Weak"
  let level = pw === "" ? 0 : passwordScore(pw);
  if (pw !== "" && pw.length < 8) level = Math.min(level, 1);
  if (pw !== "" && level === 0) level = 1;

  meter.setAttribute("data-level", level);
  label.textContent = names[level];
}

// Show or hide both password fields
function togglePassword() {
  const pw = document.getElementById("password");
  const confirm = document.getElementById("confirmPassword");
  const btn = document.getElementById("toggleBtn");
  const show = pw.type === "password";

  pw.type = show ? "text" : "password";
  confirm.type = show ? "text" : "password";
  btn.textContent = show ? "Hide" : "Show";
}

// ---------- Submit ----------

// Runs from onsubmit on the <form> tag
function handleSubmit(event) {
  event.preventDefault(); // stop the page from reloading

  // Honeypot: a real person never sees this field
  if (getValue("website") !== "") {
    return; // quietly ignore bots
  }

  // Check every field, remembering the first one that fails
  let firstBad = null;
  for (let i = 0; i < FIELD_IDS.length; i++) {
    const ok = validateField(FIELD_IDS[i]);
    if (!ok && firstBad === null) firstBad = FIELD_IDS[i];
  }

  if (firstBad !== null) {
    // Move focus to the first problem and shake the form once
    document.getElementById(firstBad).focus();
    const form = document.getElementById("signupForm");
    form.classList.remove("shake");
    void form.offsetWidth; // restart the animation
    form.classList.add("shake");
    return;
  }

  // Everything passed: show the success message
  const firstName = getValue("fullName").trim().split(" ")[0];
  document.getElementById("successTitle").textContent = "Welcome aboard, " + firstName;
  document.getElementById("successEmail").textContent = getValue("email").trim();
  document.getElementById("signupForm").classList.add("d-none");
  document.getElementById("successBox").classList.remove("d-none");
}

// Go back to an empty form
function resetForm() {
  const form = document.getElementById("signupForm");
  form.reset();
  for (let i = 0; i < FIELD_IDS.length; i++) {
    showResult(FIELD_IDS[i], "");
    document.getElementById(FIELD_IDS[i]).classList.remove("is-valid");
  }
  updateMeter();
  updateChecklist();
  form.classList.remove("d-none");
  document.getElementById("successBox").classList.add("d-none");
}
