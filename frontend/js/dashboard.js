import { apiRequest } from "./api.js";
import "./guard.js";

function getTokenRole() {
  const token = localStorage.getItem("token");
  const payload = token?.split(".")[1];
  if (!payload) return null;
  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="))).role?.toLowerCase();
  } catch {
    return null;
  }
}

if (getTokenRole() === "alumni") {
  window.location.replace("alumni.html");
}

const welcomeHeading = document.querySelector("#welcomeHeading");
const profileDetails = document.querySelector("#profileDetails");
const careerDetails = document.querySelector("#careerDetails");
const fieldSetupPrompt = document.querySelector("#fieldSetupPrompt");
const roadmapProgressText = document.querySelector("#roadmapProgressText");
const roadmapProgressBar = document.querySelector("#roadmapProgressBar");
const roadmapMessage = document.querySelector("#roadmapMessage");
const roadmapSteps = document.querySelector("#roadmapSteps");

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

function handleAuthorizationError(error) {
  if (/token|unauthorized/i.test(error.message || "")) {
    localStorage.removeItem("token");
    window.location.href = "logIn.html";
  }
}

async function loadProfile() {
  try {
    const user = await apiRequest("/users/profile");

    welcomeHeading.textContent = `Welcome back, ${user.name}!`;

    profileDetails.innerHTML = `
      <p><strong>Email:</strong> ${escapeHTML(user.email)}</p>
      <p><strong>Role:</strong> ${escapeHTML(user.role)}</p>
      <p><strong>Field of study:</strong> ${escapeHTML(user.field || "Not set yet")}</p>
      <p><strong>Career goal:</strong> ${escapeHTML(user.career_goal || "Not set yet")}</p>
    `;

    // Show the setup prompt only if no field has been selected.
    const hasSelectedField = Boolean(user.field_id);

    fieldSetupPrompt.classList.toggle("d-none", hasSelectedField);
    return { user, error: null };
  } catch (error) {
    welcomeHeading.textContent = "Unable to load your profile";
    profileDetails.textContent = error.message;
    handleAuthorizationError(error);
    return { user: null, error };
  }
}

async function loadCareer() {
  try {
    const career = await apiRequest("/users/career");

    careerDetails.innerHTML = `
      <h5>${escapeHTML(career.title)}</h5>
      <p class="text-secondary">
        ${escapeHTML(career.description || "No description available.")}
      </p>
    `;
    return { career, error: null };
  } catch (error) {
    careerDetails.textContent = error.message;
    handleAuthorizationError(error);
    return { career: null, error };
  }
}

async function loadRoadmapEndpoint(endpoint, description, isValid) {
  try {
    const data = await apiRequest(endpoint);
    if (!isValid(data)) {
      throw new Error(`Unexpected response while loading ${description}.`);
    }

    return { data, error: null };
  } catch (error) {
    console.error(`Failed to load ${description}:`, error);
    handleAuthorizationError(error);
    return { data: null, error };
  }
}

function createRoadmapStep({
  title,
  detail,
  href,
  action,
  icon,
  completed = false,
  measurable = true,
  unavailable = false,
  error = null,
  optional = false,
}) {
  return {
    title,
    detail,
    href,
    action,
    icon,
    completed,
    measurable,
    unavailable,
    error,
    optional,
  };
}

function renderRoadmap(steps, errors) {
  const measurableSteps = steps.filter(
    (step) => !step.optional && step.measurable && !step.error,
  );
  const completedCount = measurableSteps.filter(
    (step) => step.completed,
  ).length;
  const progress = measurableSteps.length
    ? Math.round((completedCount / measurableSteps.length) * 100)
    : 0;

  roadmapProgressText.textContent =
    `${completedCount} of ${measurableSteps.length} milestones complete`;
  roadmapProgressBar.style.width = `${progress}%`;
  roadmapProgressBar.setAttribute("aria-valuenow", String(progress));

  if (errors.length) {
    roadmapMessage.textContent =
      `Some progress details could not be loaded: ${errors.join(" ")}`;
    roadmapMessage.className = "alert alert-warning mb-3";
  } else {
    roadmapMessage.textContent = "";
    roadmapMessage.className = "d-none";
  }

  const nextStepIndex = steps.findIndex(
    (step) =>
      !step.optional &&
      step.measurable &&
      !step.completed &&
      !step.error &&
      !step.unavailable,
  );

  const statusDetails = {
    completed: {
      label: "Complete",
      badgeClass: "text-bg-success",
      action: "Review",
      icon: "bi-check-lg",
    },
    next: {
      label: "Next step",
      badgeClass: "text-bg-primary",
      action: "Get started",
    },
    upcoming: {
      label: "Up next",
      badgeClass: "text-bg-light border text-secondary",
      action: "View",
    },
    unavailable: {
      label: "Not available",
      badgeClass: "text-bg-warning",
      action: "Open section",
    },
    recommended: {
      label: "Recommended",
      badgeClass: "text-bg-info",
      action: "Explore",
    },
  };

  let milestoneNumber = 0;
  roadmapSteps.innerHTML = steps
    .map((step, index) => {
      const stepNumber = step.optional ? null : ++milestoneNumber;
      const status = step.error || step.unavailable
        ? "unavailable"
        : step.completed
          ? "completed"
          : step.optional
            ? "recommended"
            : index === nextStepIndex
              ? "next"
              : "upcoming";
      const statusDetail = statusDetails[status];
      const detail = step.error
        ? `${step.detail} ${step.error.message}`
        : step.detail;

      return `
        <li class="roadmap-step roadmap-step-${status}">
          <span class="roadmap-step-icon" aria-hidden="true">
            <i class="bi ${status === "completed" ? statusDetail.icon : step.icon}"></i>
          </span>
          <div class="roadmap-step-content">
            <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
              <span class="roadmap-step-number">
                ${step.optional ? "OPTIONAL" : `STEP ${stepNumber}`}
              </span>
              <h3 class="h6 fw-bold mb-0">${escapeHTML(step.title)}</h3>
              <span class="badge ${statusDetail.badgeClass}">
                ${statusDetail.label}
              </span>
            </div>
            <p class="small text-secondary mb-0">${escapeHTML(detail)}</p>
          </div>
          <a class="btn btn-sm ${
            status === "next" ? "btn-primary" : "btn-outline-primary"
          } roadmap-step-action" href="${escapeHTML(step.href)}">
            ${escapeHTML(step.action || statusDetail.action)}
          </a>
        </li>
      `;
    })
    .join("");
}

async function loadNextSteps(user, profileError, career, careerError) {
  if (!user) {
    roadmapProgressText.textContent = "Progress unavailable";
    roadmapProgressBar.style.width = "0%";
    roadmapSteps.innerHTML = `
      <li class="text-danger">
        ${escapeHTML(profileError?.message || "Could not load your profile.")}
      </li>
    `;
    return;
  }

  const hasField = Boolean(user.field_id);
  const noCareerSelected =
    /no career selected|career not found/i.test(careerError?.message || "");
  const careerLoadError = careerError && !noCareerSelected ? careerError : null;

  const requests = {
    experience: loadRoadmapEndpoint(
      "/experiences",
      "your experience history",
      Array.isArray,
    ),
  };

  if (career) {
    requests.skills = loadRoadmapEndpoint(
      `/skills/gap/${encodeURIComponent(career.id)}`,
      "your skill assessment",
      (data) =>
        data &&
        Number.isFinite(Number(data.totalSkills)) &&
        Number.isFinite(Number(data.skillsHave)) &&
        Array.isArray(data.skills),
    );
    requests.resources = loadRoadmapEndpoint(
      "/build/resources",
      "learning resources",
      Array.isArray,
    );
    requests.projects = loadRoadmapEndpoint(
      "/build/projects",
      "practical projects",
      Array.isArray,
    );
    requests.opportunities = loadRoadmapEndpoint(
      "/opportunities/my-career",
      "career opportunities",
      Array.isArray,
    );
  }

  const results = Object.fromEntries(
    await Promise.all(
      Object.entries(requests).map(async ([name, request]) => [
        name,
        await request,
      ]),
    ),
  );

  const steps = [];
  const errors = [];

  if (careerLoadError) {
    errors.push(`Career: ${careerLoadError.message}`);
  }

  steps.push(
    createRoadmapStep({
      title: "Choose your field",
      detail: hasField
        ? `Your field is ${user.field || "saved"}.`
        : "Choose your field of study to personalize your career pathway.",
      href: "fields.html",
      action: hasField ? "Review field" : "Choose field",
      icon: "bi-mortarboard",
      completed: hasField,
    }),
    createRoadmapStep({
      title: "Choose a career",
      detail: career
        ? `Your current goal is ${career.title}.`
        : !hasField
          ? "Choose a field first to explore relevant careers."
          : careerLoadError
            ? "Your career goal could not be loaded."
            : "Explore careers related to your field and set a goal.",
      href: "careers.html",
      action: career ? "Review career" : "Explore careers",
      icon: "bi-compass",
      completed: Boolean(career),
      measurable: hasField || Boolean(career) || Boolean(careerLoadError),
      error: careerLoadError,
    }),
  );

  if (career) {
    const skillsResult = results.skills;
    const skillData = skillsResult.data;
    const totalSkills = Number(skillData?.totalSkills) || 0;
    const skillsHave = Number(skillData?.skillsHave) || 0;
    const skillsGap = Number(skillData?.skillsGap) || 0;

    if (skillsResult.error) {
      errors.push(`Skills: ${skillsResult.error.message}`);
    }

    steps.push(
      createRoadmapStep({
        title: "Assess your skills",
        detail: skillsResult.error
          ? "Your skill assessment could not be loaded."
          : totalSkills
            ? `${skillsHave} of ${totalSkills} skill levels recorded; ${skillsGap} skill gaps identified.`
            : "No career skill requirements are available to assess yet.",
        href: "skills.html",
        action: skillsHave ? "Review skills" : "Assess skills",
        icon: "bi-bar-chart",
        completed: totalSkills > 0 && skillsHave >= totalSkills,
        measurable: !skillsResult.error && totalSkills > 0,
        unavailable: !skillsResult.error && totalSkills === 0,
        error: skillsResult.error,
      }),
    );

    const resourcesResult = results.resources;
    const projectsResult = results.projects;
    const buildError = resourcesResult.error || projectsResult.error;
    const activities = [
      ...(resourcesResult.data || []),
      ...(projectsResult.data || []),
    ];
    const completedActivities = activities.filter(
      (activity) => activity.progress_status === "completed",
    ).length;

    if (buildError) {
      errors.push(`Learning plan: ${buildError.message}`);
    }

    steps.push(
      createRoadmapStep({
        title: "Build career-ready skills",
        detail: buildError
          ? "Your learning progress could not be loaded."
          : activities.length
            ? `${completedActivities} of ${activities.length} learning activities completed.`
            : "No learning resources or projects are available for this career yet.",
        href: "build.html",
        action: completedActivities ? "Continue learning" : "View learning plan",
        icon: "bi-lightning-charge",
        completed:
          activities.length > 0 &&
          completedActivities === activities.length,
        measurable: !buildError && activities.length > 0,
        unavailable: !buildError && activities.length === 0,
        error: buildError,
      }),
    );

    if (results.opportunities.error) {
      errors.push(`Opportunities: ${results.opportunities.error.message}`);
    }

    steps.push(
      createRoadmapStep({
        title: "Explore relevant opportunities",
        detail: results.opportunities.error
          ? "Matching opportunities could not be loaded."
          : `${results.opportunities.data.length} opportunities currently match your career.`,
        href: "opportunities.html",
        icon: "bi-rocket",
        measurable: false,
        unavailable: Boolean(results.opportunities.error),
        error: results.opportunities.error,
        optional: true,
      }),
    );
  } else {
    steps.push(
      createRoadmapStep({
        title: "Assess your skills",
        detail: "Choose a career to see its required skills and your skill gaps.",
        href: "skills.html",
        icon: "bi-bar-chart",
        measurable: false,
      }),
      createRoadmapStep({
        title: "Build career-ready skills",
        detail: "Choose a career to get relevant learning resources and projects.",
        href: "build.html",
        icon: "bi-lightning-charge",
        measurable: false,
      }),
    );
  }

  const experienceResult = results.experience;
  if (experienceResult.error) {
    errors.push(`Experience: ${experienceResult.error.message}`);
  }
  const experiences = experienceResult.data || [];

  steps.push(
    createRoadmapStep({
      title: "Record your experience",
      detail: experienceResult.error
        ? "Your experience history could not be loaded."
        : experiences.length
          ? `${experiences.length} experience${experiences.length === 1 ? "" : "s"} in your profile.`
          : "Add internships, projects, volunteering, or work to build your profile.",
      href: "experience.html",
      action: experiences.length ? "Review experience" : "Add experience",
      icon: "bi-briefcase",
      completed: experiences.length > 0,
      measurable: !experienceResult.error,
      error: experienceResult.error,
    }),
    createRoadmapStep({
      title: "Connect with alumni",
      detail: "Ask graduates about their career journeys and request mentorship.",
      href: "alumni.html",
      icon: "bi-people",
      measurable: false,
      optional: true,
    }),
  );

  renderRoadmap(steps, errors);
}

async function loadDashboard() {
  const [profileResult, careerResult] = await Promise.all([
    loadProfile(),
    loadCareer(),
  ]);

  await loadNextSteps(
    profileResult.user,
    profileResult.error,
    careerResult.career,
    careerResult.error,
  );
}

loadDashboard();
