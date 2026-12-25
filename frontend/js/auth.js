"use strict";

import { apiRequest } from "./api.js";

const registerForm = document.querySelector("#registerForm");
const loginForm = document.querySelector("#loginForm");

function showMessage(elementId, message, type = "danger") {
  const element = document.querySelector(`#${elementId}`);

  if (!element) return;

  element.textContent = message;
  element.className = `alert alert-${type}`;
}

if (registerForm) {
  registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const name = registerForm.elements.name.value.trim();
    const email = registerForm.elements.email.value.trim();
    const password = registerForm.elements.password.value;

    try {
      const data = await apiRequest("/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password }),
      });

      showMessage(
        "registerMessage",
        data.message || "Account created successfully! You can now log in.",
        "success",
      );

      registerForm.reset();
    } catch (error) {
      showMessage("registerMessage", error.message);
    }
  });
}

if (loginForm) {
  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = loginForm.elements.email.value.trim();
    const password = loginForm.elements.password.value;

    try {
      const data = await apiRequest("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });

      localStorage.setItem("token", data.token);
      showMessage(
        "loginMessage",
        data.message || "Login successful!",
        "success",
      );

      loginForm.reset();
      const payload = data.token.split(".")[1];
      let role = "";
      try {
        const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
        role = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="))).role?.toLowerCase();
      } catch {
        role = "";
      }
      window.location.href = role === "alumni" ? "alumni.html" : "dashboard.html";
    } catch (error) {
      showMessage("loginMessage", error.message);
    }
  });
}
