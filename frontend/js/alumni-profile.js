import { apiRequest } from "./api.js";
import { escapeHTML, getTokenRole, safeExternalUrl } from "./alumni-utils.js";
import "./guard.js";

if (getTokenRole() !== "alumni") {
  window.location.replace("dashboard.html");
} else {
  initAlumniProfile();
}

async function initAlumniProfile() {
  const form = document.querySelector("#alumniProfileForm");
  const message = document.querySelector("#profileMessage");
  const saveButton = document.querySelector("#saveProfileButton");
  const previewInitial = document.querySelector("#profileInitial");
  const previewName = document.querySelector("#previewName");
  const previewRole = document.querySelector("#previewRole");
  const previewOrganization = document.querySelector("#previewOrganization");
  const previewBio = document.querySelector("#previewBio");
  const previewLinkedin = document.querySelector("#previewLinkedin");

  function renderPreview(profile) {
    const name = profile.name || "Alumni";
    previewInitial.textContent = name.trim().charAt(0).toUpperCase() || "A";
    previewName.textContent = name;
    previewRole.textContent = profile.current_role || "Add your current role";
    previewOrganization.textContent = [
      profile.organization,
      profile.country,
      profile.graduation_year && `Class of ${profile.graduation_year}`,
    ].filter(Boolean).join(" · ") || "Add your organization and location.";
    previewBio.textContent = profile.bio || "Your career story will appear here to students exploring alumni mentors.";
    const linkedInUrl = safeExternalUrl(profile.linkedin);
    previewLinkedin.innerHTML = linkedInUrl
      ? `<a href="${escapeHTML(linkedInUrl)}" target="_blank" rel="noopener noreferrer" class="link-success"><i class="bi bi-linkedin me-1" aria-hidden="true"></i>View LinkedIn profile</a>`
      : "";
  }

  try {
    const profile = await apiRequest("/alumni/me");
    form.elements.graduation_year.value = profile.graduation_year || "";
    form.elements.currentrole.value = profile.current_role || "";
    form.elements.organization.value = profile.organization || "";
    form.elements.country.value = profile.country || "";
    form.elements.linkedin.value = profile.linkedin || "";
    form.elements.bio.value = profile.bio || "";
    form.elements.mentorship_available.checked = profile.mentorship_available !== false;
    renderPreview(profile);
    message.textContent = "";
  } catch (error) {
    message.textContent = error.message;
    message.className = "alert alert-danger";
  }

  form.addEventListener("input", () => {
    renderPreview({
      name: previewName.textContent === "Your profile preview" ? "Alumni" : previewName.textContent,
      current_role: form.elements.currentrole.value.trim(),
      organization: form.elements.organization.value.trim(),
      country: form.elements.country.value.trim(),
      graduation_year: form.elements.graduation_year.value,
      bio: form.elements.bio.value.trim(),
      linkedin: form.elements.linkedin.value.trim(),
    });
  });

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    saveButton.disabled = true;
    saveButton.innerHTML = '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Saving...';
    const graduationYear = form.elements.graduation_year.value;
    const payload = {
      graduation_year: graduationYear ? Number(graduationYear) : null,
      currentrole: form.elements.currentrole.value.trim() || null,
      organization: form.elements.organization.value.trim() || null,
      country: form.elements.country.value.trim() || null,
      linkedin: form.elements.linkedin.value.trim() || null,
      bio: form.elements.bio.value.trim() || null,
      mentorship_available: form.elements.mentorship_available.checked,
    };

    try {
      const result = await apiRequest("/alumni/me", {
        method: "PUT",
        body: JSON.stringify(payload),
      });
      renderPreview(result.profile);
      message.textContent = "Your profile has been updated.";
      message.className = "alert alert-success";
    } catch (error) {
      message.textContent = error.message;
      message.className = "alert alert-danger";
    } finally {
      saveButton.disabled = false;
      saveButton.innerHTML = '<i class="bi bi-check2-circle me-1" aria-hidden="true"></i>Save profile';
    }
  });
}
