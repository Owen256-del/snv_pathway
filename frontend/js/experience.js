import { apiRequest } from "./api.js";
import "./guard.js";

const form = document.querySelector("#experienceForm");
const formHeading = document.querySelector("#experienceFormHeading");
const message = document.querySelector("#experienceMessage");
const experiencesContainer = document.querySelector("#experiencesContainer");
const experienceCount = document.querySelector("#experienceCount");
const saveButton = document.querySelector("#saveExperienceButton");
const cancelEditButton = document.querySelector("#cancelEditButton");
const startDateInput = document.querySelector("#experienceStartDate");
const endDateInput = document.querySelector("#experienceEndDate");

let experiences = [];
let editingExperienceId = null;

const experienceTypes = {
  internship: "Internship",
  research: "Research",
  volunteering: "Volunteering",
  part_time: "Part-time",
  employment: "Employment",
  other: "Other",
};

function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[character],
  );
}

function safeURL(value) {
  try {
    const url = new URL(value);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return url.href;
    }
  } catch {
    return null;
  }

  return null;
}

function formatDate(value) {
  if (!value) return "";

  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return date.toLocaleDateString(undefined, {
    month: "short",
    year: "numeric",
  });
}

function setMessage(text, variant = "secondary") {
  message.textContent = text;
  message.className = `mb-3 text-${variant}`;
}

function renderExperiences() {
  experienceCount.textContent = `${experiences.length} ${
    experiences.length === 1 ? "experience" : "experiences"
  }`;

  if (!experiences.length) {
    experiencesContainer.innerHTML = `
      <div class="col-12">
        <div class="card border-0 shadow-sm">
          <div class="card-body text-center py-5">
            <i class="bi bi-briefcase fs-1 text-primary" aria-hidden="true"></i>
            <p class="text-secondary mt-3 mb-0">
              No experience added yet. Add your first experience above.
            </p>
          </div>
        </div>
      </div>
    `;
    return;
  }

  experiencesContainer.innerHTML = experiences
    .map((experience) => {
      const evidenceLink = safeURL(experience.evidence_url);
      const period = [
        formatDate(experience.start_date),
        experience.end_date
          ? formatDate(experience.end_date)
          : experience.status === "in_progress"
            ? "Present"
            : "",
      ]
        .filter(Boolean)
        .join(" – ");

      return `
        <div class="col-12 col-lg-6">
          <article class="card h-100 border-0 shadow-sm">
            <div class="card-body p-4 d-flex flex-column">
              <div class="d-flex justify-content-between align-items-start gap-3 mb-2">
                <div>
                  <span class="badge text-bg-primary mb-2">
                    ${escapeHTML(experienceTypes[experience.experience_type] || "Experience")}
                  </span>
                  <h3 class="h5 card-title mb-1">${escapeHTML(experience.title)}</h3>
                  <p class="text-secondary mb-0">${escapeHTML(experience.organization)}</p>
                </div>
                <span class="badge ${
                  experience.status === "completed"
                    ? "text-bg-success"
                    : "text-bg-info"
                }">
                  ${experience.status === "completed" ? "Completed" : "In progress"}
                </span>
              </div>

              <p class="small text-secondary mb-2">
                <i class="bi bi-calendar3 me-1" aria-hidden="true"></i>
                ${escapeHTML(period || "Dates unavailable")}
                ${
                  experience.location
                    ? `<span class="ms-3"><i class="bi bi-geo-alt me-1" aria-hidden="true"></i>${escapeHTML(experience.location)}</span>`
                    : ""
                }
              </p>

              ${
                experience.description
                  ? `<p class="mb-2">${escapeHTML(experience.description)}</p>`
                  : ""
              }
              ${
                experience.skills_gained
                  ? `<p class="small mb-2"><strong>Skills gained:</strong> ${escapeHTML(experience.skills_gained)}</p>`
                  : ""
              }
              ${
                evidenceLink
                  ? `<p class="mb-3"><a href="${escapeHTML(evidenceLink)}" target="_blank" rel="noopener noreferrer"><i class="bi bi-box-arrow-up-right me-1" aria-hidden="true"></i>View evidence</a></p>`
                  : ""
              }

              <div class="d-flex gap-2 mt-auto pt-2">
                <button type="button" class="btn btn-outline-primary btn-sm" data-action="edit" data-id="${escapeHTML(experience.id)}">
                  <i class="bi bi-pencil me-1" aria-hidden="true"></i>Edit
                </button>
                <button type="button" class="btn btn-outline-danger btn-sm" data-action="delete" data-id="${escapeHTML(experience.id)}">
                  <i class="bi bi-trash me-1" aria-hidden="true"></i>Delete
                </button>
              </div>
            </div>
          </article>
        </div>
      `;
    })
    .join("");
}

function resetForm() {
  form.reset();
  editingExperienceId = null;
  formHeading.textContent = "Add an experience";
  saveButton.innerHTML = '<i class="bi bi-plus-lg me-1" aria-hidden="true"></i>Add experience';
  cancelEditButton.classList.add("d-none");
  endDateInput.removeAttribute("min");
  startDateInput.removeAttribute("max");
}

function startEditing(experience) {
  editingExperienceId = experience.id;
  formHeading.textContent = "Edit experience";
  saveButton.innerHTML = '<i class="bi bi-check-lg me-1" aria-hidden="true"></i>Save changes';
  cancelEditButton.classList.remove("d-none");

  for (const [field, value] of Object.entries(experience)) {
    const input = form.elements.namedItem(field);
    if (input) {
      input.value =
        field === "start_date" || field === "end_date"
          ? String(value ?? "").slice(0, 10)
          : value ?? "";
    }
  }

  updateDateLimits();
  form.scrollIntoView({ behavior: "smooth", block: "start" });
  document.querySelector("#experienceTitle").focus({ preventScroll: true });
}

function updateDateLimits() {
  endDateInput.min = startDateInput.value;
  startDateInput.max = endDateInput.value;
}

async function loadExperiences() {
  experiencesContainer.innerHTML =
    '<p class="col-12 text-secondary">Loading your experience...</p>';

  try {
    const data = await apiRequest("/experiences");
    if (!Array.isArray(data)) {
      throw new Error("Unexpected response from the server.");
    }

    experiences = data;
    renderExperiences();
  } catch (error) {
    console.error("Failed to load experience:", error);
    experiencesContainer.innerHTML = "";
    setMessage(error.message || "Could not load your experience.", "danger");

    if (/token|unauthorized/i.test(error.message || "")) {
      localStorage.removeItem("token");
      window.location.href = "logIn.html";
    }
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  updateDateLimits();

  if (!form.reportValidity()) return;

  const formData = new FormData(form);
  const experience = Object.fromEntries(formData.entries());
  for (const key of ["location", "description", "skills_gained", "end_date", "evidence_url"]) {
    experience[key] = experience[key].trim() || null;
  }

  saveButton.disabled = true;
  setMessage(editingExperienceId ? "Saving changes..." : "Adding experience...");

  try {
    const endpoint = editingExperienceId
      ? `/experiences/${encodeURIComponent(editingExperienceId)}`
      : "/experiences";
    const response = await apiRequest(endpoint, {
      method: editingExperienceId ? "PUT" : "POST",
      body: JSON.stringify(experience),
    });

    if (!response.experience) {
      throw new Error("The server did not return the saved experience.");
    }

    const savedExperience = response.experience;
    if (editingExperienceId) {
      experiences = experiences.map((item) =>
        String(item.id) === String(editingExperienceId) ? savedExperience : item,
      );
    } else {
      experiences = [savedExperience, ...experiences];
    }

    renderExperiences();
    resetForm();
    setMessage(response.message || "Experience saved.", "success");
  } catch (error) {
    console.error("Failed to save experience:", error);
    setMessage(error.message || "Could not save your experience.", "danger");

    if (/token|unauthorized/i.test(error.message || "")) {
      localStorage.removeItem("token");
      window.location.href = "logIn.html";
    }
  } finally {
    saveButton.disabled = false;
  }
});

experiencesContainer.addEventListener("click", async (event) => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;

  const experience = experiences.find(
    (item) => String(item.id) === button.dataset.id,
  );
  if (!experience) return;

  if (button.dataset.action === "edit") {
    startEditing(experience);
    return;
  }

  if (button.dataset.action !== "delete") return;
  if (!window.confirm(`Delete "${experience.title}" from your experience history?`)) {
    return;
  }

  button.disabled = true;
  setMessage("Deleting experience...");

  try {
    const response = await apiRequest(
      `/experiences/${encodeURIComponent(experience.id)}`,
      { method: "DELETE" },
    );

    experiences = experiences.filter(
      (item) => String(item.id) !== String(experience.id),
    );
    if (String(editingExperienceId) === String(experience.id)) resetForm();
    renderExperiences();
    setMessage(response.message || "Experience deleted.", "success");
  } catch (error) {
    console.error("Failed to delete experience:", error);
    setMessage(error.message || "Could not delete this experience.", "danger");
    button.disabled = false;

    if (/token|unauthorized/i.test(error.message || "")) {
      localStorage.removeItem("token");
      window.location.href = "logIn.html";
    }
  }
});

cancelEditButton.addEventListener("click", resetForm);
startDateInput.addEventListener("change", updateDateLimits);
endDateInput.addEventListener("change", updateDateLimits);

loadExperiences();
