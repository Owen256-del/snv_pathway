"use strict";

import { apiRequest } from "./api.js";
import "./guard.js";

const fieldsContainer = document.querySelector("#fieldsContainer");
const fieldsMessage = document.querySelector("#fieldsMessage");
const fieldSearch = document.querySelector("#fieldSearch");

let fields = [];
let selectedFieldId = null;

function renderFields() {
  const searchTerm = fieldSearch.value.trim().toLowerCase();

  const filteredFields = fields
    .filter((field) => field.name.toLowerCase().includes(searchTerm))
    .sort(
      (first, second) =>
        Number(String(second.id) === String(selectedFieldId)) -
        Number(String(first.id) === String(selectedFieldId)),
    );

  if (filteredFields.length === 0) {
    fieldsContainer.innerHTML = `
            <p class="col-12 text-secondary">
                No fields match your search.
            </p>
        `;
    return;
  }

  fieldsContainer.innerHTML = filteredFields
    .map((field) => {
      const isSelected =
        selectedFieldId !== null &&
        String(selectedFieldId) === String(field.id);

      return `
        <div class="col-12 col-md-6 col-lg-4">
            <div class="card h-100 shadow-sm ${
              isSelected ? "border border-2 border-primary" : "border-0"
            }">
                <div class="card-body d-flex flex-column">
                    <div class="d-flex align-items-start justify-content-between gap-2">
                        <h2 class="h5 card-title">${field.name}</h2>
                        ${
                          isSelected
                            ? '<span class="badge text-bg-primary">Selected</span>'
                            : ""
                        }
                    </div>

                    <p class="card-text text-secondary flex-grow-1">
                        ${field.description || "Explore careers related to this field."}
                    </p>

                    <button
                        type="button"
                        class="btn ${isSelected ? "btn-success" : "btn-primary"} select-field-btn"
                        data-field-id="${field.id}"
                        ${isSelected ? "disabled" : ""}
                    >
                        ${isSelected ? "Your Selected Field" : "Select Field"}
                    </button>
                </div>
            </div>
        </div>
    `;
    })
    .join("");
}

async function loadFields() {
  try {
    fieldsContainer.innerHTML = `
            <p class="col-12 text-secondary">Loading fields...</p>
        `;

    const [fieldsData, profile] = await Promise.all([
      apiRequest("/fields"),
      apiRequest("/users/profile"),
    ]);

    fields = fieldsData;
    selectedFieldId = profile.field_id;

    renderFields();
  } catch (error) {
    console.error(error);
    fieldsMessage.textContent = error.message || "Could not load fields.";
    fieldsMessage.className = "text-danger mb-3";
  }
}

fieldSearch.addEventListener("input", renderFields);

fieldsContainer.addEventListener("click", async (event) => {
  const button = event.target.closest(".select-field-btn");

  if (!button) return;

  const fieldId = Number(button.dataset.fieldId);

  button.disabled = true;
  fieldsMessage.textContent = "Saving your selection...";
  fieldsMessage.className = "text-secondary mb-3";

  try {
    await apiRequest("/users/profile", {
      method: "PUT",
      body: JSON.stringify({ field_id: fieldId }),
    });

    selectedFieldId = fieldId;
    renderFields();

    fieldsMessage.innerHTML = `
      Field saved and moved to the top.
      <a href="careers.html" class="btn btn-outline-primary btn-sm ms-2">
        Continue to careers
      </a>
    `;
    fieldsMessage.className = "text-success mb-3";
  } catch (error) {
    fieldsMessage.textContent =
      error.message || "Could not save your selection.";
    fieldsMessage.className = "text-danger mb-3";
    button.disabled = false;
  }
});

loadFields();
