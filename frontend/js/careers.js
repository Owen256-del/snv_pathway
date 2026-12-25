import { apiRequest } from "./api.js";
import "./guard.js";

const careersContainer = document.querySelector("#careersContainer");
const careersMessage = document.querySelector("#careersMessage");

let careers = [];
let selectedCareerId = null;
let studentProfile = null;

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

function showMessage(message, type = "danger") {
  careersMessage.className = `alert alert-${type} mb-3`;
  careersMessage.textContent = message;
}

function getFieldId(profile) {
  // Prefer the field ID because IDs are more reliable than names.
  if (profile?.field_id != null) {
    return String(profile.field_id);
  }

  if (profile?.fieldId != null) {
    return String(profile.fieldId);
  }

  return null;
}

function renderCareerCard(career) {
  const isSelected = String(career.id) === String(selectedCareerId);

  const studentFieldId = getFieldId(studentProfile);

  const belongsToAnotherField =
    studentFieldId !== null &&
    career.field_id != null &&
    String(career.field_id) !== studentFieldId;

  let buttonText = "Select Career";

  if (isSelected) {
    buttonText = "Selected ✓";
  } else if (belongsToAnotherField) {
    buttonText = `Switch to ${career.field} & Select`;
  }

  return `
    <div class="col-12 col-md-6 col-lg-4">
      <div class="card h-100 shadow-sm border-0">
        <div class="card-body d-flex flex-column">

          <div class="d-flex justify-content-between
                      align-items-start gap-2 mb-2">
            <h5 class="card-title fw-bold mb-0">
              ${escapeHTML(career.title)}
            </h5>

            ${
              belongsToAnotherField
                ? `<span class="badge bg-info-subtle text-info">
                     Other field
                   </span>`
                : ""
            }
          </div>

          <p class="small text-primary fw-semibold mb-2">
            <i class="bi bi-bookmark"></i>
            Field: ${escapeHTML(career.field || "Not specified")}
          </p>

          <p class="card-text text-secondary flex-grow-1">
            ${escapeHTML(career.description || "Explore this career path.")}
          </p>

          <button
            type="button"
            class="btn ${
              isSelected
                ? "btn-success"
                : belongsToAnotherField
                  ? "btn-outline-primary"
                  : "btn-primary"
            } mt-auto select-career-btn"
            data-career-id="${Number(career.id)}"
            ${isSelected ? "disabled" : ""}
          >
            ${escapeHTML(buttonText)}
          </button>

        </div>
      </div>
    </div>
  `;
}

function renderSection(title, description, sectionCareers) {
  if (sectionCareers.length === 0) {
    return "";
  }

  return `
    <section class="mb-5">
      <h2 class="h4 fw-bold mb-2">${escapeHTML(title)}</h2>
      <p class="text-secondary mb-3">${escapeHTML(description)}</p>

      <div class="row g-4">
        ${sectionCareers.map(renderCareerCard).join("")}
      </div>
    </section>
  `;
}

function renderCareers() {
  if (careers.length === 0) {
    careersContainer.innerHTML = `
      <div class="col-12">
        <p class="text-secondary">No careers are available yet.</p>
      </div>
    `;
    return;
  }

  const studentFieldId = getFieldId(studentProfile);

  let recommended = [];
  let otherCareers = careers;

  if (studentFieldId !== null) {
    recommended = careers.filter(
      (career) =>
        career.field_id != null && String(career.field_id) === studentFieldId,
    );

    otherCareers = careers.filter(
      (career) =>
        career.field_id == null || String(career.field_id) !== studentFieldId,
    );
  } else if (studentProfile?.field) {
    // Fallback for profile endpoints that return the field name only.
    recommended = careers.filter(
      (career) =>
        career.field &&
        career.field.toLowerCase() === studentProfile.field.toLowerCase(),
    );

    otherCareers = careers.filter(
      (career) =>
        !career.field ||
        career.field.toLowerCase() !== studentProfile.field.toLowerCase(),
    );
  }

  if (recommended.length === 0) {
    careersContainer.innerHTML = `
      <div class="alert alert-info mb-4">
        ${
          studentProfile?.field
            ? `We couldn't find careers linked to your field (${escapeHTML(studentProfile.field)}). You can explore all available careers below.`
            : "Add your field of study to your profile to receive personalized career recommendations."
        }
      </div>
      ${renderSection(
        "Explore Careers",
        "Discover different career paths and choose the one that interests you.",
        careers,
      )}
    `;
    return;
  }

  careersContainer.innerHTML = `
    ${renderSection(
      "Recommended for Your Field",
      `Career paths related to ${studentProfile.field || "your field of study"}.`,
      recommended,
    )}

    ${renderSection(
      "Explore Other Careers",
      "You can explore opportunities outside your field too.",
      otherCareers,
    )}
  `;
}

async function loadCareers() {
  careersContainer.innerHTML = `
    <div class="col-12 text-secondary">Loading careers...</div>
  `;

  careersMessage.className = "mb-3";
  careersMessage.textContent = "";

  try {
    const [careerData, profileData] = await Promise.all([
      apiRequest("/careers"),
      apiRequest("/users/profile"),
    ]);

    careers = Array.isArray(careerData) ? careerData : careerData.careers;

    if (!Array.isArray(careers)) {
      throw new Error("Unexpected careers response format.");
    }

    studentProfile = profileData;

    // Retrieve the student's currently selected career.
    try {
      const selectedCareer = await apiRequest("/users/career");
      selectedCareerId = selectedCareer.id;
    } catch (error) {
      if (error.message.toLowerCase().includes("no career selected")) {
        selectedCareerId = null;
      } else {
        throw error;
      }
    }

    renderCareers();
  } catch (error) {
    careersContainer.innerHTML = "";
    showMessage(error.message || "Could not load careers.", "danger");
  }
}

careersContainer.addEventListener("click", async (event) => {
  const button = event.target.closest(".select-career-btn");

  if (!button || button.disabled) return;

  const careerId = Number(button.dataset.careerId);

  if (!Number.isInteger(careerId) || careerId <= 0) {
    showMessage("Invalid career selected.");
    return;
  }

  const career = careers.find((item) => Number(item.id) === careerId);

  if (!career) {
    showMessage("Career not found.");
    return;
  }

  const currentFieldId = getFieldId(studentProfile);

  const isDifferentField =
    currentFieldId !== null && String(career.field_id) !== currentFieldId;

  // Ask for confirmation before changing fields.
  if (isDifferentField) {
    const confirmed = window.confirm(
      `This career belongs to ${career.field}.\n\n` +
        `Your current field is ${studentProfile.field || "another field"}.\n\n` +
        `Do you want to switch your field to ${career.field} ` +
        `and select ${career.title}?`,
    );

    if (!confirmed) return;
  }

  button.disabled = true;
  button.textContent = "Saving...";

  careersMessage.className = "mb-3";
  careersMessage.textContent = "";

  try {
    const data = await apiRequest("/users/career", {
      method: "PUT",
      body: JSON.stringify({
        career_id: careerId,
      }),
    });

    if (!data.user) {
      throw new Error("Unexpected response from the server.");
    }

    // Update selected career.
    selectedCareerId = data.user.career_id;

    // Update the student's local profile.
    studentProfile.field_id = data.user.field_id;
    studentProfile.field = data.user.field;
    studentProfile.career_goal = data.user.career_goal;

    // Re-render recommendations using the new field.
    renderCareers();

    showMessage(
      "Career selected successfully! Opening your dashboard...",
      "success",
    );

    window.location.href = "dashboard.html";
  } catch (error) {
    showMessage(
      error.message || "Could not save your career selection.",
      "danger",
    );

    button.disabled = false;
    button.textContent = isDifferentField
      ? `Switch to ${career.field} & Select`
      : "Select Career";
  }
});

loadCareers();
