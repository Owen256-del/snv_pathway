import { apiRequest } from "./api.js";
import "./guard.js";

const resourcesContainer = document.querySelector("#resourcesContainer");
const projectsContainer = document.querySelector("#projectsContainer");
const buildMessage = document.querySelector("#buildMessage");
const skillFilterBanner = document.querySelector("#buildSkillFilter");
const skillFilterMessage = document.querySelector("#buildSkillFilterText");
const clearSkillFilterLink = document.querySelector("#clearBuildSkillFilter");

const progressLabel = document.querySelector("#progressLabel");
const progressCount = document.querySelector("#progressCount");
const overallProgress = document.querySelector("#overallProgress");

const completedCount = document.querySelector("#completedCount");
const inProgressCount = document.querySelector("#inProgressCount");
const notStartedCount = document.querySelector("#notStartedCount");

let resources = [];
let projects = [];

const searchParams = new URLSearchParams(window.location.search);
const requestedSkillId = searchParams.get("skillId");
const skillIdFilter =
  requestedSkillId &&
  /^\d+$/.test(requestedSkillId) &&
  Number(requestedSkillId) > 0
    ? String(Number(requestedSkillId))
    : null;
const invalidSkillFilter =
  requestedSkillId !== null && skillIdFilter === null;
const requestedSkillName = searchParams.get("skillName") || "";

const statuses = [
  { value: "not_started", label: "Not Started" },
  { value: "in_progress", label: "In Progress" },
  { value: "completed", label: "Completed" },
];

// Escape database content before inserting it into HTML.
function escapeHTML(value) {
  return String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;",
      })[char],
  );
}

// Display messages.
function showMessage(message, type = "success") {
  buildMessage.innerHTML = `
        <div class="alert alert-${type} alert-dismissible fade show">
            ${escapeHTML(message)}
            <button type="button" class="btn-close"
                data-bs-dismiss="alert"></button>
        </div>
    `;
}

// Status dropdown.
function statusOptions(selectedStatus) {
  return statuses
    .map(
      (status) => `
        <option
            value="${status.value}"
            ${selectedStatus === status.value ? "selected" : ""}
        >
            ${status.label}
        </option>
    `,
    )
    .join("");
}

function getVisibleItems(items) {
  if (!skillIdFilter) return items;

  return items.filter(
    (item) => String(item.skill_id) === skillIdFilter,
  );
}

function getSkillFilterLabel() {
  const linkedItem = [...resources, ...projects].find(
    (item) => String(item.skill_id) === skillIdFilter,
  );

  return (
    requestedSkillName ||
    linkedItem?.skill_name ||
    `skill ${skillIdFilter}`
  );
}

function updateSkillFilterBanner() {
  if (invalidSkillFilter) {
    skillFilterBanner.className = "alert alert-warning mb-4";
    skillFilterMessage.textContent =
      "The skill filter in this link is invalid. Showing all learning activities.";
    return;
  }

  if (!skillIdFilter) return;

  skillFilterBanner.className = "alert alert-primary mb-4";
  skillFilterMessage.textContent =
    `Showing learning resources and projects linked to ${getSkillFilterLabel()}.`;
  clearSkillFilterLink.classList.remove("d-none");
}

// ========================================
// LOAD ALL BUILD DATA
// ========================================

async function loadBuildData() {
  updateSkillFilterBanner();

  try {
    const [resourceData, projectData] = await Promise.all([
      apiRequest("/build/resources"),
      apiRequest("/build/projects"),
    ]);

    if (!Array.isArray(resourceData) || !Array.isArray(projectData)) {
      throw new Error("Unexpected learning activities response from the server.");
    }

    resources = resourceData;
    projects = projectData;

    updateSkillFilterBanner();
    renderResources();
    renderProjects();
    updateProgress();
  } catch (error) {
    console.error("Build loading error:", error);

    resourcesContainer.innerHTML = `
            <div class="col-12">
                <div class="alert alert-danger">
                    Failed to load learning resources.
                </div>
            </div>
        `;

    projectsContainer.innerHTML = `
            <div class="col-12">
                <div class="alert alert-danger">
                    Failed to load practical projects.
                </div>
            </div>
        `;

    showMessage(error.message, "danger");
  }
}

// ========================================
// RENDER LEARNING RESOURCES
// ========================================

function renderResources() {
  const visibleResources = getVisibleItems(resources);

  if (!visibleResources.length) {
    resourcesContainer.innerHTML = `
            <div class="col-12">
                <div class="alert alert-light">
                    ${
                      skillIdFilter
                        ? `No learning resources are linked to ${escapeHTML(getSkillFilterLabel())} yet.`
                        : "No learning resources available for your career yet."
                    }
                </div>
            </div>
        `;
    return;
  }

  resourcesContainer.innerHTML = visibleResources
    .map(
      (resource) => `
        <div class="col-md-6 col-lg-4">
            <div class="card h-100 shadow-sm border-0">

                <div class="card-body d-flex flex-column">

                    <span class="badge bg-info text-dark align-self-start mb-3">
                        ${escapeHTML(resource.resource_type)}
                    </span>

                    <h5 class="fw-bold">
                        ${escapeHTML(resource.title)}
                    </h5>

                    <p class="text-secondary">
                        ${escapeHTML(resource.description)}
                    </p>

                    <p class="small text-secondary mt-auto mb-3">
                        <i class="bi bi-lightbulb"></i>
                        Skill: ${escapeHTML(resource.skill_name || "General")}
                    </p>

                    <div class="mb-3">
                        <label class="form-label small fw-semibold">
                            Your progress
                        </label>

                        <select
                            class="form-select resource-status"
                            data-resource-id="${resource.id}"
                            ${!resource.url ? "disabled" : ""}
                        >
                            ${statusOptions(resource.progress_status)}
                        </select>
                    </div>

                    ${
                      resource.url
                        ? `<a
                                href="${escapeHTML(resource.url)}"
                                target="_blank"
                                rel="noopener noreferrer"
                                class="btn btn-outline-primary w-100">
                                Open Resource
                                <i class="bi bi-box-arrow-up-right"></i>
                            </a>`
                        : `<button class="btn btn-secondary w-100" disabled>
                                Resource link unavailable
                               </button>`
                    }

                </div>
            </div>
        </div>
    `,
    )
    .join("");
}

// ========================================
// RENDER PRACTICAL PROJECTS
// ========================================

function renderProjects() {
  const visibleProjects = getVisibleItems(projects);

  if (!visibleProjects.length) {
    projectsContainer.innerHTML = `
            <div class="col-12">
                <div class="alert alert-light">
                    ${
                      skillIdFilter
                        ? `No practical projects are linked to ${escapeHTML(getSkillFilterLabel())} yet.`
                        : "No practical projects available for your career yet."
                    }
                </div>
            </div>
        `;
    return;
  }

  projectsContainer.innerHTML = visibleProjects
    .map(
      (project) => `
        <div class="col-md-6 col-lg-4">
            <div class="card h-100 shadow-sm border-0">

                <div class="card-body d-flex flex-column">

                    <span class="badge bg-dark align-self-start mb-3">
                        ${escapeHTML(project.difficulty)}
                    </span>

                    <h5 class="fw-bold">
                        ${escapeHTML(project.title)}
                    </h5>

                    <p class="text-secondary">
                        ${escapeHTML(project.description)}
                    </p>

                    <div class="bg-light rounded p-3 mb-3">
                        <h6 class="fw-bold">Project Instructions</h6>
                        <p class="small mb-0">
                            ${escapeHTML(project.instructions)}
                        </p>
                    </div>

                    <p class="small text-secondary">
                        <i class="bi bi-lightbulb"></i>
                        Skill: ${escapeHTML(project.skill_name || "General")}
                    </p>

                    <div class="mt-auto">

                        <label class="form-label fw-semibold">
                            Project Status
                        </label>

                        <select
                            class="form-select project-status mb-3"
                            data-project-id="${project.id}"
                        >
                            ${statusOptions(project.progress_status)}
                        </select>

                        <label class="form-label fw-semibold">
                            Evidence / GitHub Link
                        </label>

                        <input
                            type="url"
                            class="form-control project-evidence mb-3"
                            data-project-id="${project.id}"
                            placeholder="https://github.com/..."
                            value="${escapeHTML(project.evidence_url || "")}"
                        >

                        <button
                            class="btn btn-primary w-100 save-project"
                            data-project-id="${project.id}"
                        >
                            Save Project Progress
                        </button>

                    </div>

                </div>
            </div>
        </div>
    `,
    )
    .join("");
}

// ========================================
// UPDATE OVERALL PROGRESS
// ========================================

function updateProgress() {
  const activities = [
    ...getVisibleItems(resources),
    ...getVisibleItems(projects),
  ];

  const total = activities.length;

  const completed = activities.filter(
    (item) => item.progress_status === "completed",
  ).length;

  const inProgress = activities.filter(
    (item) => item.progress_status === "in_progress",
  ).length;

  const notStarted = total - completed - inProgress;

  const percentage = total ? Math.round((completed / total) * 100) : 0;

  progressLabel.textContent = `${percentage}% completed`;
  progressCount.textContent = `${completed} of ${total} activities`;

  overallProgress.style.width = `${percentage}%`;
  overallProgress.setAttribute("aria-valuenow", percentage);

  completedCount.textContent = completed;
  inProgressCount.textContent = inProgress;
  notStartedCount.textContent = notStarted;
}

// ========================================
// UPDATE RESOURCE PROGRESS
// ========================================

resourcesContainer.addEventListener("change", async (event) => {
  if (!event.target.classList.contains("resource-status")) return;

  const resourceId = event.target.dataset.resourceId;
  const status = event.target.value;

  event.target.disabled = true;

  try {
    await apiRequest(`/build/resources/${resourceId}/progress`, {
      method: "PUT",
      body: JSON.stringify({ status }),
    });

    const resource = resources.find(
      (item) => String(item.id) === String(resourceId),
    );

    if (resource) {
      resource.progress_status = status;
    }

    updateProgress();
    showMessage("Learning progress updated successfully.");
  } catch (error) {
    showMessage(error.message, "danger");
    await loadBuildData();
  } finally {
    event.target.disabled = false;
  }
});

// ========================================
// SAVE PROJECT PROGRESS
// ========================================

projectsContainer.addEventListener("click", async (event) => {
  const button = event.target.closest(".save-project");

  if (!button) return;

  const projectId = button.dataset.projectId;

  const statusSelect = projectsContainer.querySelector(
    `.project-status[data-project-id="${projectId}"]`,
  );

  const evidenceInput = projectsContainer.querySelector(
    `.project-evidence[data-project-id="${projectId}"]`,
  );

  const status = statusSelect.value;
  const evidence_url = evidenceInput.value.trim();

  if (evidence_url) {
    try {
      const parsedURL = new URL(evidence_url);

      if (!["http:", "https:"].includes(parsedURL.protocol)) {
        throw new Error("Invalid URL");
      }
    } catch {
      showMessage("Please enter a valid project link.", "danger");
      return;
    }
  }

  button.disabled = true;
  button.textContent = "Saving...";

  try {
    await apiRequest(`/build/projects/${projectId}/progress`, {
      method: "PUT",
      body: JSON.stringify({
        status,
        evidence_url,
      }),
    });

    const project = projects.find(
      (item) => String(item.id) === String(projectId),
    );

    if (project) {
      project.progress_status = status;
      project.evidence_url = evidence_url || null;
    }

    updateProgress();
    showMessage("Project progress saved successfully.");
  } catch (error) {
    showMessage(error.message, "danger");
  } finally {
    button.disabled = false;
    button.textContent = "Save Project Progress";
  }
});

// ========================================
// INITIALIZE PAGE
// ========================================

loadBuildData();
