import { apiRequest } from "./api.js";
import "./guard.js";

const careerTitle = document.querySelector("#careerTitle");
const skillsContainer = document.querySelector("#skillsContainer");
const skillsMessage = document.querySelector("#skillsMessage");
const skillsForm = document.querySelector("#skillsForm");
const skillGapsContainer = document.querySelector("#skillGapsContainer");
const skillTopicsContainer = document.querySelector("#skillTopicsContainer");

let careerId = null;
let careerSkills = [];
let buildActivities = [];
let buildProgressError = null;

const skillLevels = [
  "Not Acquired",
  "Beginner",
  "Intermediate",
  "Advanced",
  "Expert",
];

const topicStatuses = [
  { value: "not_started", label: "Not started" },
  { value: "learning", label: "Learning" },
  { value: "practised", label: "Practised" },
  { value: "independent", label: "Independent" },
];

const topicProgress = {
  not_started: 0,
  learning: 25,
  practised: 60,
  independent: 100,
};

function showMessage(message, type = "danger") {
  skillsMessage.className = `alert alert-${type} mb-3`;
  skillsMessage.textContent = message;
}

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

async function loadSkills() {
  skillsContainer.innerHTML = "<p>Loading your skills...</p>";
  skillGapsContainer.innerHTML = "";
  skillTopicsContainer.innerHTML =
    '<p class="text-secondary mb-0">Loading topic assessments...</p>';

  try {
    const career = await apiRequest("/users/career");
    careerId = career.id;
    careerTitle.textContent = career.title;

    const [gapData] = await Promise.all([
      apiRequest(`/skills/gap/${careerId}`),
      loadBuildProgress(),
    ]);

    careerSkills = Array.isArray(gapData.skills) ? gapData.skills : [];

    if (careerSkills.length === 0) {
      skillsContainer.innerHTML =
        "<p>No skills have been defined for this career yet.</p>";
      renderSkillGaps(gapData);
      renderSkillTopics();
      return;
    }

    renderSkills();
    renderSkillGaps(gapData);
    renderSkillTopics();
  } catch (error) {
    skillsContainer.innerHTML = "";
    skillGapsContainer.innerHTML = "";
    skillTopicsContainer.innerHTML = "";

    careerTitle.textContent = "No career selected";

    if (
      error.message.toLowerCase().includes("no career selected") ||
      error.message.toLowerCase().includes("career not found")
    ) {
      skillsContainer.innerHTML = `
      <div class="text-center py-4">
        <i class="bi bi-compass fs-1 text-primary"></i>
        <h5 class="fw-bold mt-3">Choose your career first</h5>
        <p class="text-secondary">
          Your skills assessment depends on your selected career.
        </p>
        <a href="careers.html" class="btn btn-primary">
          Select My Career
        </a>
      </div>
    `;
      skillTopicsContainer.innerHTML = `
        <p class="text-secondary mb-0">
          Select a career to see topic assessments for its required skills.
        </p>
      `;
      return;
    }

    skillTopicsContainer.innerHTML = `
      <p class="text-danger mb-0">${escapeHTML(error.message || "Could not load topic assessments.")}</p>
    `;
    showMessage(error.message || "Could not load your skills.", "danger");
  }
}

async function loadBuildProgress() {
  try {
    const [resources, projects] = await Promise.all([
      apiRequest("/build/resources"),
      apiRequest("/build/projects"),
    ]);

    if (!Array.isArray(resources) || !Array.isArray(projects)) {
      throw new Error("Unexpected learning progress response from the server.");
    }

    buildActivities = [...resources, ...projects];
    buildProgressError = null;
  } catch (error) {
    console.error("Could not load skill-related Build progress:", error);
    buildActivities = [];
    buildProgressError = error.message || "Build progress is unavailable.";
  }
}

function renderSkills() {
  skillsContainer.innerHTML = careerSkills
    .map((skill) => {
      const currentLevel = skill.level ? String(skill.level).toLowerCase() : "";

      const hasSavedLevel = skillLevels.some(
        (level) => level.toLowerCase() === currentLevel,
      );

      const selectedLevel = hasSavedLevel
        ? skillLevels.find((level) => level.toLowerCase() === currentLevel)
        : "Not Acquired";
      const importanceLabel = {
        required: "Required",
        High: "High priority",
        Medium: "Medium priority",
        Low: "Low priority",
      }[skill.importance] || "Required";

      return `
      <div class="card mb-3">
        <div class="card-body">
          <label
            for="skill-${escapeHTML(skill.id)}"
            class="form-label fw-semibold"
          >
            ${escapeHTML(skill.name)}
          </label>

          <p class="text-muted small mb-2">
            Category: ${escapeHTML(skill.category)} ·
            <strong>${escapeHTML(importanceLabel)}</strong>
          </p>

          <select
            class="form-select skill-level"
            id="skill-${escapeHTML(skill.id)}"
            data-skill-id="${escapeHTML(skill.id)}"
            required
          >
            <option value="">Choose your level</option>

            ${skillLevels
              .map(
                (level) => `
              <option
                value="${escapeHTML(level)}"
                ${level === selectedLevel ? "selected" : ""}
              >
                ${
                  level === "Not Acquired"
                    ? "I don't have this skill yet"
                    : level
                }
              </option>
            `,
              )
              .join("")}
          </select>
        </div>
      </div>
    `;
    })
    .join("");
}

function renderSkillGaps(data) {
  const skills = Array.isArray(data.skills) ? data.skills : [];

  skillGapsContainer.innerHTML = `
    <div class="row g-3 mb-4">
      <div class="col-12 col-md-4">
        <div class="card h-100">
          <div class="card-body">
            <p class="text-muted mb-1">Required skills</p>
            <h3>${Number(data.totalSkills) || 0}</h3>
          </div>
        </div>
      </div>

      <div class="col-12 col-md-4">
        <div class="card h-100">
          <div class="card-body">
            <p class="text-muted mb-1">Skills you have</p>
            <h3>${Number(data.skillsHave) || 0}</h3>
          </div>
        </div>
      </div>

      <div class="col-12 col-md-4">
        <div class="card h-100">
          <div class="card-body">
            <p class="text-muted mb-1">Skills to develop</p>
            <h3>${Number(data.skillsGap) || 0}</h3>
          </div>
        </div>
      </div>
    </div>

    ${
      buildProgressError
        ? `<div class="alert alert-warning py-2 mb-3">Build progress could not be loaded: ${escapeHTML(buildProgressError)} Your skills assessment is still available.</div>`
        : ""
    }

    <div class="list-group">
      ${skills
        .map((skill) => {
          const hasSkill = skill.status === "Have";
          const matchingActivities = buildActivities.filter(
            (activity) => String(activity.skill_id) === String(skill.id),
          );
          const completedActivities = matchingActivities.filter(
            (activity) => activity.progress_status === "completed",
          ).length;
          const buildHref =
            `build.html?skillId=${encodeURIComponent(skill.id)}` +
            `&skillName=${encodeURIComponent(skill.name)}`;
          const progressPercentage = matchingActivities.length
            ? Math.round(
                (completedActivities / matchingActivities.length) * 100,
              )
            : 0;

          return `
          <div class="list-group-item">
            <div class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
              <div class="flex-grow-1">
                <div class="d-flex align-items-center gap-2 flex-wrap mb-1">
                  <strong>${escapeHTML(skill.name)}</strong>
                  <span class="badge ${
                    hasSkill ? "text-bg-success" : "text-bg-warning"
                  }">
                    ${hasSkill ? "Have" : "Missing"}
                  </span>
                </div>

                <div class="small text-muted mb-2">
                  ${escapeHTML(skill.category)}
                  ${skill.level ? ` · Level: ${escapeHTML(skill.level)}` : ""}
                </div>

                ${
                  buildProgressError
                    ? '<p class="small text-secondary mb-0">Build activity progress is unavailable.</p>'
                    : matchingActivities.length
                      ? `
                        <div class="d-flex justify-content-between small mb-1">
                          <span>Related Build activities</span>
                          <span>${completedActivities} of ${matchingActivities.length} complete</span>
                        </div>
                        <div
                          class="progress skill-build-progress"
                          role="progressbar"
                          aria-label="${escapeHTML(skill.name)} Build activity progress"
                          aria-valuemin="0"
                          aria-valuemax="100"
                          aria-valuenow="${progressPercentage}"
                        >
                          <div class="progress-bar" style="width: ${progressPercentage}%"></div>
                        </div>
                      `
                      : '<p class="small text-secondary mb-0">No Build activities are currently linked to this skill.</p>'
                }
              </div>

              <a href="${buildHref}" class="btn btn-outline-primary btn-sm flex-shrink-0">
                <i class="bi bi-lightning-charge me-1" aria-hidden="true"></i>
                ${hasSkill ? "Explore Build activities" : "Build this skill"}
              </a>
            </div>
          </div>
        `;
        })
        .join("")}
    </div>
  `;
}

function renderSkillTopics() {
  if (careerSkills.length === 0) {
    skillTopicsContainer.innerHTML = `
      <p class="text-secondary mb-0">
        No skill topics are available for this career yet.
      </p>
    `;
    return;
  }

  skillTopicsContainer.innerHTML = careerSkills
    .map(
      (skill) => `
        <details
          class="skill-topic-card card border-0 shadow-sm mb-3"
          data-skill-id="${escapeHTML(skill.id)}"
        >
          <summary class="skill-topic-summary card-header d-flex justify-content-between align-items-center gap-3">
            <span>
              <span class="d-block fw-semibold">${escapeHTML(skill.name)}</span>
              <span class="small text-secondary">${escapeHTML(skill.category || "Career skill")}</span>
            </span>
            <i class="bi bi-chevron-down skill-topic-chevron" aria-hidden="true"></i>
          </summary>
          <div class="card-body skill-assessment-content">
            <p class="text-secondary mb-0">
              Open to load this skill's topics and progress.
            </p>
          </div>
        </details>
      `,
    )
    .join("");

  skillTopicsContainer
    .querySelectorAll(".skill-topic-card")
    .forEach((details) => {
      details.addEventListener("toggle", () => {
        if (
          details.open &&
          details.dataset.loaded !== "true" &&
          details.dataset.loading !== "true"
        ) {
          loadSkillAssessment(details);
        }
      });
    });
}

function renderSkillAssessment(details, assessment, savedMessage = "") {
  const content = details.querySelector(".skill-assessment-content");
  const percentage = Math.max(
    0,
    Math.min(100, Math.round(Number(assessment.percentage) || 0)),
  );
  const topics = assessment.topics;

  content.innerHTML = `
    ${
      savedMessage
        ? `<div class="alert alert-success py-2" role="status">${escapeHTML(savedMessage)}</div>`
        : ""
    }

    <div class="mb-4">
      <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">
        <div>
          <h4 class="h6 fw-bold mb-1">Overall topic progress</h4>
          <p class="small text-secondary mb-0">
            Suggested proficiency:
            <strong>${escapeHTML(assessment.suggestedLevel || "Not available")}</strong>
          </p>
        </div>
        <span class="fw-bold text-primary">${percentage}%</span>
      </div>
      <div
        class="progress skill-topic-progress"
        role="progressbar"
        aria-label="${escapeHTML(assessment.skillName || "Skill")} topic progress"
        aria-valuemin="0"
        aria-valuemax="100"
        aria-valuenow="${percentage}"
      >
        <div class="progress-bar" style="width: ${percentage}%"></div>
      </div>
      <p class="small text-secondary mt-2 mb-0">
        ${Number(assessment.startedTopics) || 0} of ${Number(assessment.totalTopics) || topics.length} topics started ·
        ${Number(assessment.completedTopics) || 0} completed independently
      </p>
    </div>

    <div class="d-grid gap-3">
      ${topics
        .map((topic) => {
          const topicId = topic.topic_id ?? topic.id;
          const status = topicStatuses.some(
            (item) => item.value === topic.status,
          )
            ? topic.status
            : "not_started";
          const progress = Math.max(
            0,
            Math.min(
              100,
              Number.isFinite(Number(topic.progress))
                ? Number(topic.progress)
                : topicProgress[status],
            ),
          );
          const statusId = `topic-status-${assessment.skillId}-${topicId}`;
          const noteId = `topic-note-${assessment.skillId}-${topicId}`;

          return `
            <article class="topic-assessment-item border rounded-3 p-3">
              <div class="d-flex justify-content-between align-items-start gap-3 mb-2">
                <div>
                  <h5 class="h6 fw-bold mb-1">${escapeHTML(topic.title)}</h5>
                  ${
                    topic.description
                      ? `<p class="small text-secondary mb-0">${escapeHTML(topic.description)}</p>`
                      : ""
                  }
                </div>
                <span class="badge text-bg-light border text-dark">
                  ${escapeHTML(status.replace(/_/g, " "))}
                </span>
              </div>

              <div
                class="progress skill-topic-progress mb-3"
                role="progressbar"
                aria-label="${escapeHTML(topic.title)} progress"
                aria-valuemin="0"
                aria-valuemax="100"
                aria-valuenow="${progress}"
              >
                <div class="progress-bar" style="width: ${progress}%"></div>
              </div>

              <div class="row g-3 align-items-end">
                <div class="col-12 col-md-5">
                  <label for="${statusId}" class="form-label small fw-semibold">
                    Progress status
                  </label>
                  <select
                    id="${statusId}"
                    class="form-select form-select-sm topic-progress-status"
                    data-topic-id="${escapeHTML(topicId)}"
                  >
                    ${topicStatuses
                      .map(
                        (item) => `
                          <option value="${item.value}" ${
                            status === item.value ? "selected" : ""
                          }>
                            ${item.label}
                          </option>
                        `,
                      )
                      .join("")}
                  </select>
                </div>
                <div class="col-12 col-md-7">
                  <label for="${noteId}" class="form-label small fw-semibold">
                    Evidence or learning notes
                  </label>
                  <textarea
                    id="${noteId}"
                    class="form-control form-control-sm topic-evidence-note"
                    data-topic-id="${escapeHTML(topicId)}"
                    rows="2"
                    maxlength="2000"
                    placeholder="Add a short note about your practice or evidence"
                  >${escapeHTML(topic.evidence_note || "")}</textarea>
                </div>
              </div>

              <div class="d-flex justify-content-between align-items-center gap-2 mt-3">
                <p class="topic-save-message small mb-0" role="status" aria-live="polite"></p>
                <button
                  type="button"
                  class="btn btn-outline-primary btn-sm save-topic-progress"
                  data-topic-id="${escapeHTML(topicId)}"
                >
                  <i class="bi bi-check2 me-1" aria-hidden="true"></i>
                  Save topic progress
                </button>
              </div>
            </article>
          `;
        })
        .join("")}
    </div>
  `;
}

async function loadSkillAssessment(details, savedMessage = "") {
  const skillId = details.dataset.skillId;
  const content = details.querySelector(".skill-assessment-content");

  details.dataset.loading = "true";
  content.innerHTML = `
    <p class="text-secondary mb-0">
      <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
      Loading topic assessment...
    </p>
  `;

  try {
    const assessment = await apiRequest(`/skills/assessment/${encodeURIComponent(skillId)}`);

    if (
      !assessment ||
      !Array.isArray(assessment.topics) ||
      !Number.isFinite(Number(assessment.percentage))
    ) {
      throw new Error("Unexpected skill assessment response from the server.");
    }

    renderSkillAssessment(details, assessment, savedMessage);
    details.dataset.loaded = "true";
  } catch (error) {
    console.error(`Could not load skill assessment ${skillId}:`, error);
    const hasNoTopics = /no topics|topics were not found/i.test(
      error.message || "",
    );
    const savedNotice = savedMessage
      ? `<div class="alert alert-success py-2" role="status">${escapeHTML(savedMessage)}</div>`
      : "";

    content.innerHTML = `
      ${savedNotice}
      <div class="alert ${hasNoTopics ? "alert-light" : "alert-danger"} mb-0">
        ${hasNoTopics
          ? "Topic assessments are not available for this skill yet."
          : `Could not load topic assessment: ${escapeHTML(error.message || "Please try again.")}`}
        ${
          hasNoTopics
            ? ""
            : `<button type="button" class="btn btn-outline-danger btn-sm ms-2 retry-skill-assessment" data-skill-id="${escapeHTML(skillId)}">Retry</button>`
        }
      </div>
    `;

    details.dataset.loaded = hasNoTopics ? "true" : "false";
  } finally {
    details.dataset.loading = "false";
  }
}

skillTopicsContainer.addEventListener("click", async (event) => {
  const retryButton = event.target.closest(".retry-skill-assessment");
  if (retryButton) {
    const details = retryButton.closest(".skill-topic-card");
    if (details) await loadSkillAssessment(details);
    return;
  }

  const saveButton = event.target.closest(".save-topic-progress");
  if (!saveButton) return;

  const topicId = saveButton.dataset.topicId;
  const details = saveButton.closest(".skill-topic-card");
  const topic = saveButton.closest(".topic-assessment-item");
  const status = topic.querySelector(".topic-progress-status").value;
  const evidenceNote = topic.querySelector(".topic-evidence-note").value.trim();
  const feedback = topic.querySelector(".topic-save-message");

  saveButton.disabled = true;
  feedback.textContent = "Saving...";
  feedback.className = "topic-save-message small text-secondary mb-0";

  try {
    const response = await apiRequest(
      `/skills/topics/${encodeURIComponent(topicId)}/progress`,
      {
        method: "PUT",
        body: JSON.stringify({
          status,
          evidence_note: evidenceNote,
        }),
      },
    );

    await loadSkillAssessment(
      details,
      response.message || "Topic progress saved.",
    );
  } catch (error) {
    console.error(`Could not save topic progress ${topicId}:`, error);
    feedback.textContent =
      error.message || "Could not save topic progress. Please try again.";
    feedback.className = "topic-save-message small text-danger mb-0";
    saveButton.disabled = false;
  }
});

skillsForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (!careerId) {
    showMessage("Please select a career before assessing your skills.");
    return;
  }

  const selects = [...skillsForm.querySelectorAll(".skill-level")];

  if (selects.length === 0) {
    showMessage("There are no skills to save.");
    return;
  }

  // Ensure the student has assessed every required skill.
  const unanswered = selects.filter((select) => !select.value);

  if (unanswered.length > 0) {
    showMessage("Please choose a level for every skill.");
    unanswered[0].focus();
    return;
  }

  const saveButton = skillsForm.querySelector('button[type="submit"]');

  saveButton.disabled = true;
  saveButton.textContent = "Saving...";

  selects.forEach((select) => {
    select.disabled = true;
  });

  try {
    // Send each skill to the existing single-skill endpoint.
    for (const select of selects) {
      const skill = {
        skill_id: Number(select.dataset.skillId),
        level: select.value,
      };

      await apiRequest("/skills/current-skills", {
        method: "POST",
        body: JSON.stringify(skill),
      });
    }

    showMessage("Your skills assessment has been saved!", "success");

    // Reload the latest levels and gap statistics.
    await loadSkills();
  } catch (error) {
    showMessage(
      error.message || "Could not save all your skills. Please try again.",
      "danger",
    );

    // Reload from the server to reflect any changes already saved.
    await loadSkills();
  } finally {
    saveButton.disabled = false;
    saveButton.textContent = "Save My Skills";

    skillsForm.querySelectorAll(".skill-level").forEach((select) => {
      select.disabled = false;
    });
  }
});

loadSkills();
