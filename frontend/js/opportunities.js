import { apiRequest } from "./api.js";
import "./guard.js";

const opportunitiesContainer = document.querySelector(
  "#opportunitiesContainer",
);
const opportunitiesMessage = document.querySelector("#opportunitiesMessage");
const opportunitySearch = document.querySelector("#opportunitySearch");
const typeFilter = document.querySelector("#typeFilter");
const countryFilter = document.querySelector("#countryFilter");
let opportunities = [];

// Prevent API text from being interpreted as HTML.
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

// Only allow safe external HTTP or HTTPS links.
function getSafeURL(value) {
  try {
    const url = new URL(value);

    if (url.protocol === "https:" || url.protocol === "http:") {
      return url.href;
    }
  } catch {
    // The URL is invalid.
  }

  return null;
}

function formatDeadline(deadline) {
  if (!deadline) return "No deadline provided";

  const date = new Date(deadline);

  if (Number.isNaN(date.getTime())) {
    return "Deadline unavailable";
  }

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function populateCountries() {
  const countries = [
    ...new Set(opportunities.map((item) => item.country).filter(Boolean)),
  ].sort();

  countryFilter.innerHTML = `
        <option value="">All countries</option>
        ${countries
          .map(
            (country) => `
            <option value="${escapeHTML(country)}">
                ${escapeHTML(country)}
            </option>
        `,
          )
          .join("")}
    `;
}

function renderOpportunities() {
  const searchTerm = opportunitySearch.value.trim().toLowerCase();
  const selectedType = typeFilter.value.toLowerCase();
  const selectedCountry = countryFilter.value.toLowerCase();

  const filteredOpportunities = opportunities.filter((item) => {
    const matchesSearch = [
      item.title,
      item.description,
      item.location,
      item.country,
    ].some((value) =>
      String(value ?? "")
        .toLowerCase()
        .includes(searchTerm),
    );

    const matchesType =
      !selectedType || String(item.type ?? "").toLowerCase() === selectedType;

    const matchesCountry =
      !selectedCountry ||
      String(item.country ?? "").toLowerCase() === selectedCountry;

    return matchesSearch && matchesType && matchesCountry;
  });

  opportunitiesMessage.className = "text-secondary mb-3";

  if (filteredOpportunities.length === 0) {
    opportunitiesMessage.textContent = opportunities.length
      ? "No opportunities match your search and filters."
      : "No opportunities are available yet.";

    opportunitiesContainer.innerHTML = "";
    return;
  }

  opportunitiesMessage.textContent =
    `${filteredOpportunities.length} opportunity` +
    `${filteredOpportunities.length === 1 ? "" : "ies"} found.`;

  opportunitiesContainer.innerHTML = filteredOpportunities
    .map((item) => {
      const safeURL = getSafeURL(item.url);
      const deadlineDate = item.deadline ? new Date(item.deadline) : null;

      const isExpired =
        deadlineDate &&
        !Number.isNaN(deadlineDate.getTime()) &&
        deadlineDate.getTime() < Date.now();

      return `
            <div class="col-12 col-md-6 col-lg-4">
                <article class="card h-100 border-0 shadow-sm">
                    <div class="card-body d-flex flex-column">

                        <div class="d-flex justify-content-between
                                    align-items-start gap-2 mb-3">
                            <span class="badge text-bg-success">
                                ${escapeHTML(item.type || "Opportunity")}
                            </span>

                            ${
                              isExpired
                                ? `<span class="badge text-bg-secondary">
                                       Deadline passed
                                   </span>`
                                : ""
                            }
                        </div>

                        <h2 class="h5 card-title">
                            ${escapeHTML(item.title)}
                        </h2>

                        <p class="card-text text-secondary">
                            ${escapeHTML(item.description)}
                        </p>

                        <div class="small mb-2">
                            <strong>Location:</strong>
                            ${escapeHTML(item.location || "Not specified")}
                        </div>

                        <div class="small mb-2">
                            <strong>Country:</strong>
                            ${escapeHTML(item.country || "Not specified")}
                        </div>

                        <div class="small mb-4">
                            <strong>Deadline:</strong>
                            ${escapeHTML(formatDeadline(item.deadline))}
                        </div>

                        <div class="mt-auto">
                            ${
                              safeURL && !isExpired
                                ? `<a
                                       href="${escapeHTML(safeURL)}"
                                       target="_blank"
                                       rel="noopener noreferrer"
                                       class="btn btn-success w-100"
                                   >
                                       View Opportunity
                                   </a>`
                                : `<button
                                       type="button"
                                       class="btn btn-secondary w-100"
                                       disabled
                                   >
                                       ${
                                         isExpired
                                           ? "Deadline Passed"
                                           : "Link Unavailable"
                                       }
                                   </button>`
                            }
                        </div>

                    </div>
                </article>
            </div>
        `;
    })
    .join("");
}

async function loadOpportunities() {
  opportunitiesMessage.textContent = "Loading opportunities...";
  opportunitiesMessage.className = "text-secondary mb-3";

  try {
    const data = await apiRequest("/opportunities/my-career");

    if (!Array.isArray(data)) {
      throw new Error("Unexpected response from the server.");
    }

    opportunities = data;

    populateCountries();
    renderOpportunities();
  } catch (error) {
    console.error("Failed to load opportunities:", error);

    opportunitiesContainer.innerHTML = "";
    opportunitiesMessage.textContent =
      error.message || "Could not load opportunities.";
    opportunitiesMessage.className = "text-danger mb-3";

    if (
      error.message.toLowerCase().includes("token") ||
      error.message.toLowerCase().includes("unauthorized")
    ) {
      localStorage.removeItem("token");
      window.location.href = "logIn.html";
    }
  }
}

opportunitySearch.addEventListener("input", renderOpportunities);
typeFilter.addEventListener("change", renderOpportunities);
countryFilter.addEventListener("change", renderOpportunities);

loadOpportunities();
