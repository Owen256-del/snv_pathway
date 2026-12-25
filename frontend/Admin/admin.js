import { apiRequest } from "../js/api.js";

const page = document.body.dataset.adminPage;
const navigation = document.querySelector("#adminNavigation");
const message = document.querySelector("#adminMessage");
const content = document.querySelector("#adminPageContent");
const accessDenied = document.querySelector("#adminAccessDenied");

let users = [];
let alumniProfiles = [];
let mentorships = [];
let careers = [];
let fields = [];
let opportunities = [];
let skills = [];
let projects = [];
let resources = [];

function getCurrentRole() {
  const token = localStorage.getItem("token");
  const payload = token?.split(".")[1];
  if (!payload) return null;

  try {
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const paddedBase64 = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
    const claims = JSON.parse(atob(paddedBase64));
    return typeof claims.role === "string" ? claims.role.toLowerCase() : null;
  } catch (error) {
    console.error("Could not read the role from the session token.", error);
    return null;
  }
}

const currentRole = getCurrentRole();

const navItems = [
  { page: "dashboard", label: "Overview", href: "index.html", icon: "bi-grid-1x2" },
  { page: "users", label: "Users", href: "users.html", icon: "bi-people" },
  { page: "alumni", label: "Alumni", href: "alumni.html", icon: "bi-mortarboard" },
  { page: "mentorships", label: "Mentorships", href: "mentorships.html", icon: "bi-chat-heart" },
  { page: "fields", label: "Fields", href: "fields.html", icon: "bi-mortarboard" },
  { page: "careers", label: "Careers", href: "careers.html", icon: "bi-compass" },
  { page: "skills", label: "Skills & requirements", href: "skills.html", icon: "bi-list-check" },
  { page: "projects", label: "Projects", href: "projects.html", icon: "bi-kanban" },
  { page: "resources", label: "Learning resources", href: "resources.html", icon: "bi-journal-richtext" },
  { page: "opportunities", label: "Opportunities", href: "opportunities.html", icon: "bi-rocket" },
];

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function renderNavigation() {
  const links = navItems.map((item) => `
    <a class="nav-link ${page === item.page ? "active" : ""}" href="${item.href}"
       ${page === item.page ? 'aria-current="page"' : ""}>
      <i class="bi ${item.icon}" aria-hidden="true"></i><span>${item.label}</span>
    </a>
  `).join("");
  const brand = `
    <a class="admin-sidebar-brand" href="index.html">
      <span class="admin-brand-icon"><i class="bi bi-signpost-split-fill" aria-hidden="true"></i></span>
      <span class="fw-bold">SNV <span class="text-info">Pathway</span></span>
    </a>
  `;
  const linksGroup = `<p class="admin-sidebar-label">Workspace</p><nav class="nav flex-column" aria-label="Admin pages">${links}</nav>`;
  const studentLink = `<a class="btn btn-outline-light btn-sm btn-student-view" href="../dashboard.html"><i class="bi bi-mortarboard me-2" aria-hidden="true"></i>Student view</a>`;
  const logout = `<button type="button" class="btn btn-outline-danger btn-sm" data-admin-logout><i class="bi bi-box-arrow-right me-2" aria-hidden="true"></i>Log out</button>`;

  navigation.innerHTML = `
    <header class="admin-mobile-bar d-xl-none">
      <a class="navbar-brand fw-bold text-decoration-none" href="index.html">SNV <span class="text-info">Admin</span></a>
      <button class="btn btn-outline-light btn-sm" type="button" data-bs-toggle="offcanvas"
              data-bs-target="#adminMobileNavigation" aria-controls="adminMobileNavigation"
              aria-label="Open admin navigation"><i class="bi bi-list fs-5" aria-hidden="true"></i></button>
    </header>
    <aside class="admin-sidebar d-none d-xl-flex" aria-label="Admin sidebar">
      ${brand}
      <div class="admin-sidebar-body">${linksGroup}</div>
      <div class="admin-sidebar-footer">${studentLink}${logout}</div>
    </aside>
    <aside class="offcanvas offcanvas-start admin-mobile-menu d-xl-none" tabindex="-1"
           id="adminMobileNavigation" aria-labelledby="adminMobileNavigationTitle">
      <div class="offcanvas-header border-bottom border-secondary">
        <h2 class="offcanvas-title h5 fw-bold mb-0" id="adminMobileNavigationTitle">${brand}</h2>
        <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close navigation"></button>
      </div>
      <div class="offcanvas-body d-flex flex-column">
        ${linksGroup}
        <div class="mt-auto pt-3 border-top border-secondary d-grid gap-2">${studentLink}${logout}</div>
      </div>
    </aside>
  `;

  document.body.classList.add("has-admin-sidebar");
  navigation.querySelectorAll("[data-admin-logout]").forEach((button) => {
    button.addEventListener("click", () => {
      localStorage.removeItem("token");
      window.location.href = "../logIn.html";
    });
  });
}

function showMessage(text, type = "danger") {
  if (!message) return;
  message.textContent = text;
  message.className = `alert alert-${type} mb-4`;
}

function showStatus(element, text, type = "secondary") {
  if (!element) return;
  element.textContent = text;
  element.className = `small text-${type} mb-2`;
}

function showTableMessage(table, columns, text) {
  if (!table) return;
  table.innerHTML = `<tr><td colspan="${columns}" class="text-secondary">${escapeHTML(text)}</td></tr>`;
}

function formatDate(value) {
  if (!value) return "Not set";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Not set" : date.toLocaleDateString();
}

function handleLoadError(error) {
  console.error("Could not load admin data:", error);
  if (/unauthorized|authentication|token|invalid or expired/i.test(error.message || "")) {
    localStorage.removeItem("token");
    window.location.href = "../logIn.html";
    return;
  }
  if (/admin only|access denied/i.test(error.message || "")) {
    content?.classList.add("d-none");
    accessDenied.className = "alert alert-danger";
    accessDenied.textContent = "You need an administrator account to access this page.";
    return;
  }
  showMessage(error.message || "Could not load this admin page.", "danger");
}

async function loadDashboard() {
  const statsContainer = document.querySelector("#adminStats");
  const careerTable = document.querySelector("#careerStatsTable");
  const skillsList = document.querySelector("#skillStatsList");
  const stats = await apiRequest("/admin/dashboard/stats");
  if (!stats?.summary || !Array.isArray(stats.careers) || !Array.isArray(stats.skills)) {
    throw new Error("The server returned invalid dashboard statistics.");
  }

  const cards = [
    { label: "Students", value: stats.summary.totalStudents, icon: "bi-people", color: "primary" },
    { label: "Alumni", value: stats.summary.totalAlumni, icon: "bi-mortarboard", color: "success" },
    { label: "Fields", value: stats.summary.totalFields, icon: "bi-journal-bookmark", color: "secondary" },
    { label: "Careers", value: stats.summary.totalCareers, icon: "bi-compass", color: "info" },
    { label: "Skills", value: stats.summary.totalSkills, icon: "bi-bar-chart", color: "warning" },
    { label: "Projects", value: stats.summary.totalProjects, icon: "bi-kanban", color: "primary" },
    { label: "Resources", value: stats.summary.totalResources, icon: "bi-journal-richtext", color: "success" },
    { label: "Opportunities", value: stats.summary.totalOpportunities, icon: "bi-rocket", color: "danger" },
    { label: "Admins", value: stats.summary.totalAdmins, icon: "bi-shield-check", color: "secondary" },
  ];
  statsContainer.innerHTML = cards.map((card) => `
    <div class="col-6 col-md-4 col-xl-3"><div class="card h-100 border-0 shadow-sm"><div class="card-body">
      <div class="d-flex justify-content-between align-items-start gap-2"><span class="small text-secondary">${card.label}</span><i class="bi ${card.icon} text-${card.color}" aria-hidden="true"></i></div>
      <p class="h3 fw-bold mb-0 mt-2">${Number(card.value) || 0}</p>
    </div></div></div>
  `).join("");

  careerTable.innerHTML = stats.careers.length
    ? stats.careers.map((career) => `
      <tr><th scope="row">${escapeHTML(career.title)}</th><td>${escapeHTML(career.field || "Not set")}</td>
      <td>${Number(career.studentCount) || 0}</td><td>${Number(career.requiredSkillCount) || 0}</td>
      <td>${Number(career.opportunityCount) || 0}</td></tr>
    `).join("")
    : '<tr><td colspan="5" class="text-secondary">No career statistics are available yet.</td></tr>';

  const totalStudents = Number(stats.summary.totalStudents) || 0;
  skillsList.innerHTML = stats.skills.length
    ? stats.skills.map((skill) => {
      const assessed = Number(skill.studentsAssessed) || 0;
      const percentage = totalStudents ? Math.min(100, Math.round(assessed / totalStudents * 100)) : 0;
      return `<div><div class="d-flex justify-content-between gap-2 small mb-1"><span class="fw-semibold">${escapeHTML(skill.name)}</span><span class="text-secondary">${assessed} students</span></div>
        <div class="progress" role="progressbar" aria-label="${escapeHTML(skill.name)} assessment activity" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${percentage}"><div class="progress-bar" style="width: ${percentage}%"></div></div></div>`;
    }).join("")
    : '<p class="text-secondary mb-0">No skills are available yet.</p>';
}

function filteredUsers() {
  const search = document.querySelector("#userSearch").value.trim().toLowerCase();
  const role = document.querySelector("#userRoleFilter").value.toLowerCase();
  return users.filter((user) => {
    const matchesText = !search || [user.name, user.email].some((value) =>
      String(value ?? "").toLowerCase().includes(search));
    return matchesText && (!role || String(user.role).toLowerCase() === role);
  });
}

function renderUsers() {
  const table = document.querySelector("#usersTable");
  const visibleUsers = filteredUsers();
  showStatus(document.querySelector("#usersStatus"), `${visibleUsers.length} users shown.`);
  if (!visibleUsers.length) return showTableMessage(table, 6, "No users match these filters.");
  table.innerHTML = visibleUsers.map((user) => {
    const role = String(user.role || "unknown").toLowerCase();
    const badge = role === "superadmin" ? "text-bg-danger" : role === "admin" ? "text-bg-dark" : role === "alumni" ? "text-bg-success" : "text-bg-primary";
    const archiveBadge = user.isAlumniArchived
      ? '<span class="badge text-bg-secondary ms-1">Archived</span>'
      : "";
    const promoteAlumni = role === "student"
      ? `<button type="button" class="btn btn-outline-success btn-sm" data-action="promote-alumni" data-user-id="${escapeHTML(user.id)}">Promote to alumni</button>`
      : "";
    const promoteAdmin = ["student", "alumni"].includes(role)
      ? `<button type="button" class="btn btn-outline-primary btn-sm" data-action="promote-admin" data-user-id="${escapeHTML(user.id)}">Make admin</button>`
      : "";
    const demoteAdmin = currentRole === "superadmin" && role === "admin"
      ? `<button type="button" class="btn btn-outline-danger btn-sm" data-action="demote-admin" data-user-id="${escapeHTML(user.id)}">Demote admin</button>`
      : "";
    return `<tr>
      <td><span class="d-block fw-semibold">${escapeHTML(user.name)}</span><span class="small text-secondary">${escapeHTML(user.email)}</span></td>
      <td><span class="badge ${badge}">${escapeHTML(user.role)}</span>${archiveBadge}</td><td>${escapeHTML(user.field || "Not set")}</td>
      <td>${escapeHTML(user.career || "Not set")}</td><td>${escapeHTML(formatDate(user.created_at))}</td>
      <td><div class="d-flex flex-wrap justify-content-end gap-2"><button type="button" class="btn btn-outline-primary btn-sm" data-action="edit-user" data-user-id="${escapeHTML(user.id)}">Edit</button>${promoteAlumni}${promoteAdmin}${demoteAdmin}</div></td>
    </tr>`;
  }).join("");
}

async function loadUsers() {
  const data = await apiRequest("/admin/users");
  if (!Array.isArray(data)) throw new Error("Unexpected users response.");
  users = data;
  renderUsers();
}

function filteredMentorships() {
  const search = document.querySelector("#mentorshipSearch").value.trim().toLowerCase();
  const status = document.querySelector("#mentorshipStatusFilter").value.toLowerCase();
  return mentorships.filter((mentorship) => {
    const matchesText = !search || [
      mentorship.alumni_name,
      mentorship.alumni_current_role,
      mentorship.alumni_organization,
      mentorship.student_name,
      mentorship.student_career,
    ].some((value) => String(value ?? "").toLowerCase().includes(search));
    return matchesText && (!status || String(mentorship.status).toLowerCase() === status);
  });
}

function renderMentorships() {
  const table = document.querySelector("#mentorshipsTable");
  const visibleMentorships = filteredMentorships();
  const activeCount = mentorships.filter(
    (mentorship) => String(mentorship.status).toLowerCase() === "accepted",
  ).length;
  showStatus(
    document.querySelector("#mentorshipsStatus"),
    `${visibleMentorships.length} mentorship${visibleMentorships.length === 1 ? "" : "s"} shown; ${activeCount} active.`,
  );
  if (!visibleMentorships.length) {
    return showTableMessage(table, 5, "No mentorships match these filters.");
  }

  const statusStyles = {
    accepted: { label: "Active", className: "text-bg-success" },
    pending: { label: "Pending", className: "text-bg-warning" },
    declined: { label: "Declined", className: "text-bg-secondary" },
    cancelled: { label: "Cancelled", className: "text-bg-secondary" },
  };
  table.innerHTML = visibleMentorships.map((mentorship) => {
    const status = String(mentorship.status || "").toLowerCase();
    const statusDisplay = statusStyles[status] || {
      label: status || "Unknown",
      className: "text-bg-secondary",
    };
    const mentorDetails = [
      mentorship.alumni_current_role,
      mentorship.alumni_organization,
    ].filter(Boolean).join(" at ");
    const archivedBadge = mentorship.alumni_archived
      ? '<span class="badge text-bg-secondary ms-1">Archived</span>'
      : "";
    return `<tr>
      <th scope="row"><span class="d-block fw-semibold">${escapeHTML(mentorship.alumni_name || "Unknown alumni")}${archivedBadge}</span><span class="small text-secondary">${escapeHTML(mentorDetails || "Alumni")}</span></th>
      <td>${escapeHTML(mentorship.student_name || "Unknown student")}</td>
      <td>${escapeHTML(mentorship.student_career || "Not set")}</td>
      <td><span class="badge ${statusDisplay.className}">${escapeHTML(statusDisplay.label)}</span></td>
      <td>${escapeHTML(formatDate(mentorship.created_at))}</td>
    </tr>`;
  }).join("");
}

async function loadMentorships() {
  const data = await apiRequest("/admin/mentorships");
  if (!Array.isArray(data)) throw new Error("Unexpected mentorships response.");
  mentorships = data;
  renderMentorships();
}

function setupMentorships() {
  document.querySelector("#mentorshipSearch").addEventListener("input", renderMentorships);
  document.querySelector("#mentorshipStatusFilter").addEventListener("change", renderMentorships);
}

function filteredAdminAlumni() {
  const search = document.querySelector("#alumniSearch").value.trim().toLowerCase();
  const status = document.querySelector("#alumniStatusFilter").value;
  return alumniProfiles.filter((alumnus) => {
    const isArchived = Boolean(alumnus.archived_at);
    const matchesStatus = !status || (status === "archived" ? isArchived : !isArchived);
    const matchesText = !search || [
      alumnus.name,
      alumnus.account_email,
      alumnus.current_role,
      alumnus.organization,
      alumnus.field,
    ].some((value) => String(value ?? "").toLowerCase().includes(search));
    return matchesStatus && matchesText;
  });
}

function renderAdminAlumni() {
  const table = document.querySelector("#alumniTable");
  const visibleAlumni = filteredAdminAlumni();
  const activeCount = alumniProfiles.filter((alumnus) => !alumnus.archived_at).length;
  showStatus(
    document.querySelector("#alumniStatus"),
    `${visibleAlumni.length} profile${visibleAlumni.length === 1 ? "" : "s"} shown; ${activeCount} active.`,
  );
  if (!visibleAlumni.length) {
    return showTableMessage(table, 6, "No alumni profiles match these filters.");
  }

  table.innerHTML = visibleAlumni.map((alumnus) => {
    const archived = Boolean(alumnus.archived_at);
    const account = alumnus.account_email
      ? `${alumnus.account_email} (${alumnus.account_role || "account"})`
      : "No linked account";
    const details = [alumnus.current_role, alumnus.organization].filter(Boolean).join(" at ");
    const action = currentRole === "superadmin"
      ? `<button type="button" class="btn btn-outline-${archived ? "success" : "danger"} btn-sm" data-action="${archived ? "restore-alumni-profile" : "archive-alumni-profile"}" data-alumni-id="${escapeHTML(alumnus.id)}">${archived ? "Restore profile" : "Archive profile"}</button>`
      : "";
    return `<tr>
      <th scope="row"><span class="d-block fw-semibold">${escapeHTML(alumnus.name)}</span><span class="small text-secondary">${escapeHTML(details || "Alumni")}</span></th>
      <td>${escapeHTML(account)}</td>
      <td>${escapeHTML(alumnus.field || "Not set")}</td>
      <td>${Number(alumnus.active_mentorships) || 0}</td>
      <td><span class="badge ${archived ? "text-bg-secondary" : "text-bg-success"}">${archived ? "Archived" : "Active"}</span></td>
      <td><div class="d-flex justify-content-end">${action}</div></td>
    </tr>`;
  }).join("");
}

async function loadAdminAlumni() {
  const data = await apiRequest("/admin/alumni");
  if (!Array.isArray(data)) throw new Error("Unexpected alumni response.");
  alumniProfiles = data;
  renderAdminAlumni();
}

function setupAdminAlumni() {
  document.querySelector("#alumniSearch").addEventListener("input", renderAdminAlumni);
  document.querySelector("#alumniStatusFilter").addEventListener("change", renderAdminAlumni);
  document.querySelector("#alumniTable").addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const alumnus = alumniProfiles.find(
      (profile) => String(profile.id) === button.dataset.alumniId,
    );
    if (!alumnus) return;

    const archived = button.dataset.action === "archive-alumni-profile";
    const confirmation = archived
      ? `Archive ${alumnus.name}? Their profile will no longer appear to students or accept new mentorship requests. Existing mentorships and account data will be preserved.`
      : `Restore ${alumnus.name}'s profile to student discovery?`;
    if (!window.confirm(confirmation)) return;

    runAction(button, async () => {
      await apiRequest(
        `/admin/alumni/${encodeURIComponent(alumnus.id)}/${archived ? "archive" : "restore"}`,
        { method: "PATCH" },
      );
      await loadAdminAlumni();
      showMessage(
        archived
          ? `${alumnus.name}'s alumni profile was archived.`
          : `${alumnus.name}'s alumni profile was restored.`,
        "success",
      );
    });
  });
}

function renderCareers() {
  const table = document.querySelector("#careersTable");
  const status = document.querySelector("#careersStatus");
  showStatus(status, `${careers.length} career${careers.length === 1 ? "" : "s"}.`);
  if (!careers.length) return showTableMessage(table, 4, "No careers have been created yet.");
  table.innerHTML = careers.map((career) => `
    <tr><th scope="row">${escapeHTML(career.title)}</th><td>${escapeHTML(career.field || "Not set")}</td>
    <td class="text-secondary">${escapeHTML(career.description || "No description")}</td>
    <td><div class="d-flex justify-content-end gap-2">
      <button type="button" class="btn btn-outline-primary btn-sm" data-action="edit-career" data-career-id="${escapeHTML(career.id)}">Edit</button>
      <button type="button" class="btn btn-outline-danger btn-sm" data-action="delete-career" data-career-id="${escapeHTML(career.id)}">Delete</button>
    </div></td></tr>
  `).join("");
}

function renderFields(selectedId = "") {
  const select = document.querySelector("#careerField");
  if (!select) return;
  select.innerHTML = `<option value="">Choose a field</option>${fields.map((field) =>
    `<option value="${escapeHTML(field.id)}">${escapeHTML(field.name)}</option>`).join("")}`;
  select.value = String(selectedId || "");
  select.disabled = fields.length === 0;
  document.querySelector("#addCareerButton").disabled = fields.length === 0;
}

async function loadCareers() {
  const [careerData, fieldData] = await Promise.all([
    apiRequest("/admin/careers"),
    apiRequest("/fields"),
  ]);
  if (!Array.isArray(careerData) || !Array.isArray(fieldData)) {
    throw new Error("Unexpected careers or fields response.");
  }
  careers = careerData;
  fields = fieldData;
  renderCareers();
  renderFields();
}

function renderOpportunities() {
  const table = document.querySelector("#opportunitiesTable");
  const status = document.querySelector("#opportunitiesStatus");
  showStatus(status, `${opportunities.length} opportunit${opportunities.length === 1 ? "y" : "ies"}.`);
  if (!opportunities.length) return showTableMessage(table, 6, "No opportunities have been created yet.");
  table.innerHTML = opportunities.map((opportunity) => `
    <tr><th scope="row">${escapeHTML(opportunity.title)}</th><td>${escapeHTML(opportunity.career || "General")}</td>
    <td>${escapeHTML(opportunity.type || "Not set")}</td><td>${escapeHTML(opportunity.organization || "Not set")}</td>
    <td>${escapeHTML(formatDate(opportunity.deadline))}</td><td><div class="d-flex justify-content-end gap-2">
      <button type="button" class="btn btn-outline-primary btn-sm" data-action="edit-opportunity" data-opportunity-id="${escapeHTML(opportunity.id)}">Edit</button>
      <button type="button" class="btn btn-outline-danger btn-sm" data-action="delete-opportunity" data-opportunity-id="${escapeHTML(opportunity.id)}">Delete</button>
    </div></td></tr>
  `).join("");
}

async function loadOpportunities() {
  const [opportunityData, careerData] = await Promise.all([
    apiRequest("/admin/opportunities"),
    apiRequest("/admin/careers"),
  ]);
  if (!Array.isArray(opportunityData) || !Array.isArray(careerData)) {
    throw new Error("Unexpected opportunities or careers response.");
  }
  opportunities = opportunityData;
  careers = careerData;
  document.querySelector("#opportunityCareer").innerHTML =
    '<option value="">General / no specific career</option>' +
    careers.map((career) => `<option value="${escapeHTML(career.id)}">${escapeHTML(career.title)}</option>`).join("");
  renderOpportunities();
}

function openModal(id) {
  bootstrap.Modal.getOrCreateInstance(document.querySelector(id)).show();
}

function clearModalError(modal) {
  modal.querySelector(".admin-modal-error")?.remove();
}

function showModalError(modal, text) {
  let alert = modal.querySelector(".admin-modal-error");
  if (!alert) {
    alert = document.createElement("div");
    alert.className = "alert alert-danger mx-3 mt-3 mb-0 admin-modal-error";
    alert.setAttribute("role", "alert");
    modal.querySelector(".modal-header").after(alert);
  }
  alert.textContent = text;
}

function openUserModal(user) {
  clearModalError(document.querySelector("#userModal"));
  document.querySelector("#userId").value = user.id;
  document.querySelector("#userName").value = user.name || "";
  document.querySelector("#userEmail").value = user.email || "";
  openModal("#userModal");
}

function openAdminDemotionModal(user) {
  const modal = document.querySelector("#demoteAdminModal");
  clearModalError(modal);
  document.querySelector("#demoteAdminUserId").value = user.id;
  document.querySelector("#demoteAdminUserName").textContent = user.name;
  const targetRole = document.querySelector("#demoteAdminTargetRole");
  targetRole.innerHTML = user.hasAlumniProfile
    ? '<option value="alumni">Alumni</option>'
    : '<option value="student">Student</option><option value="alumni">Alumni</option>';
  const note = document.querySelector("#demoteAdminProfileNote");
  note.className = user.hasAlumniProfile ? "alert alert-info mb-0" : "small text-secondary mb-0";
  note.textContent = user.hasAlumniProfile
    ? "This account has an existing alumni profile. It will be preserved by returning the role to alumni."
    : "If you choose alumni, an alumni profile will be created and the user's career will be linked.";
  openModal("#demoteAdminModal");
}

function openCareerModal(career = null) {
  clearModalError(document.querySelector("#careerModal"));
  document.querySelector("#careerForm").reset();
  document.querySelector("#careerId").value = career?.id || "";
  document.querySelector("#careerModalTitle").textContent = career ? "Edit career" : "Add career";
  document.querySelector("#careerTitle").value = career?.title || "";
  document.querySelector("#careerDescription").value = career?.description || "";
  renderFields(career?.field_id || "");
  openModal("#careerModal");
}

function openOpportunityModal(opportunity = null) {
  clearModalError(document.querySelector("#opportunityModal"));
  document.querySelector("#opportunityForm").reset();
  document.querySelector("#opportunityId").value = opportunity?.id || "";
  document.querySelector("#opportunityModalTitle").textContent = opportunity ? "Edit opportunity" : "Add opportunity";
  document.querySelector("#opportunityTitle").value = opportunity?.title || "";
  document.querySelector("#opportunityType").value = opportunity?.type || "";
  document.querySelector("#opportunityOrganization").value = opportunity?.organization || "";
  document.querySelector("#opportunityCareer").value = opportunity?.career_id || "";
  document.querySelector("#opportunityLocation").value = opportunity?.location || "";
  document.querySelector("#opportunityCountry").value = opportunity?.country || "";
  document.querySelector("#opportunityDeadline").value = opportunity?.deadline?.slice(0, 10) || "";
  document.querySelector("#opportunityUrl").value = opportunity?.url || "";
  document.querySelector("#opportunityDescription").value = opportunity?.description || "";
  openModal("#opportunityModal");
}

async function runAction(button, action) {
  button.disabled = true;
  try {
    await action();
  } catch (error) {
    console.error("Admin action failed:", error);
    if (/unauthorized|authentication|token|invalid or expired/i.test(error.message || "")) {
      localStorage.removeItem("token");
      window.location.href = "../logIn.html";
      return;
    }
    const modal = button.closest(".modal");
    if (modal) {
      showModalError(modal, error.message || "The action could not be completed.");
    } else {
      showMessage(error.message || "The action could not be completed.");
    }
  } finally {
    button.disabled = false;
  }
}

function setupUsers() {
  document.querySelector("#userSearch").addEventListener("input", renderUsers);
  document.querySelector("#userRoleFilter").addEventListener("change", renderUsers);
  document.querySelector("#usersTable").addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const user = users.find((item) => String(item.id) === button.dataset.userId);
    if (!user) return;
    if (button.dataset.action === "edit-user") return openUserModal(user);
    if (button.dataset.action === "demote-admin") return openAdminDemotionModal(user);
    if (button.dataset.action === "promote-alumni" && window.confirm(`Promote ${user.name} to alumni?`)) {
      runAction(button, async () => {
        await apiRequest(`/admin/users/${encodeURIComponent(user.id)}/promote-to-alumni`, { method: "PATCH" });
        await loadUsers();
        showMessage(`${user.name} was promoted to alumni.`, "success");
      });
    }
    if (button.dataset.action === "promote-admin" && window.confirm(`Grant ${user.name} administrator access? They will be able to manage users and pathway content.`)) {
      runAction(button, async () => {
        await apiRequest(`/admin/users/${encodeURIComponent(user.id)}/promote-to-admin`, { method: "PATCH" });
        await loadUsers();
        showMessage(`${user.name} is now an admin. They should sign in again to refresh their account role.`, "success");
      });
    }
  });
  document.querySelector("#userForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('[type="submit"]');
    const id = document.querySelector("#userId").value;
    runAction(button, async () => {
      await apiRequest(`/admin/users/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({
          name: document.querySelector("#userName").value.trim(),
          email: document.querySelector("#userEmail").value.trim(),
        }),
      });
      bootstrap.Modal.getInstance(document.querySelector("#userModal")).hide();
      await loadUsers();
      showMessage("User details were updated.", "success");
    });
  });
  document.querySelector("#demoteAdminForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('[type="submit"]');
    const userId = document.querySelector("#demoteAdminUserId").value;
    const targetRole = document.querySelector("#demoteAdminTargetRole").value;
    runAction(button, async () => {
      await apiRequest(`/admin/users/${encodeURIComponent(userId)}/demote-admin`, {
        method: "PATCH",
        body: JSON.stringify({ target_role: targetRole }),
      });
      bootstrap.Modal.getInstance(document.querySelector("#demoteAdminModal")).hide();
      await loadUsers();
      showMessage(`Admin access removed. User is now ${targetRole}.`, "success");
    });
  });
}

function setupCareers() {
  document.querySelector("#addCareerButton").addEventListener("click", () => openCareerModal());
  document.querySelector("#careersTable").addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const career = careers.find((item) => String(item.id) === button.dataset.careerId);
    if (!career) return;
    if (button.dataset.action === "edit-career") return openCareerModal(career);
    if (button.dataset.action === "delete-career" && window.confirm(`Delete the ${career.title} career?`)) {
      runAction(button, async () => {
        await apiRequest(`/admin/careers/${encodeURIComponent(career.id)}`, { method: "DELETE" });
        await loadCareers();
        showMessage(`${career.title} was deleted.`, "success");
      });
    }
  });
  document.querySelector("#careerForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('[type="submit"]');
    const id = document.querySelector("#careerId").value;
    const payload = {
      title: document.querySelector("#careerTitle").value.trim(),
      description: document.querySelector("#careerDescription").value.trim(),
      field_id: Number(document.querySelector("#careerField").value),
    };
    runAction(button, async () => {
      await apiRequest(id ? `/admin/careers/${encodeURIComponent(id)}` : "/admin/careers", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      bootstrap.Modal.getInstance(document.querySelector("#careerModal")).hide();
      await loadCareers();
      showMessage(id ? "Career updated." : "Career created.", "success");
    });
  });
}

function setupOpportunities() {
  document.querySelector("#addOpportunityButton").addEventListener("click", () => openOpportunityModal());
  document.querySelector("#opportunitiesTable").addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const opportunity = opportunities.find((item) => String(item.id) === button.dataset.opportunityId);
    if (!opportunity) return;
    if (button.dataset.action === "edit-opportunity") return openOpportunityModal(opportunity);
    if (button.dataset.action === "delete-opportunity" && window.confirm(`Delete the ${opportunity.title} opportunity?`)) {
      runAction(button, async () => {
        await apiRequest(`/admin/opportunities/${encodeURIComponent(opportunity.id)}`, { method: "DELETE" });
        await loadOpportunities();
        showMessage(`${opportunity.title} was deleted.`, "success");
      });
    }
  });
  document.querySelector("#opportunityForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('[type="submit"]');
    const id = document.querySelector("#opportunityId").value;
    const careerId = document.querySelector("#opportunityCareer").value;
    const payload = {
      title: document.querySelector("#opportunityTitle").value.trim(),
      type: document.querySelector("#opportunityType").value.trim(),
      organization: document.querySelector("#opportunityOrganization").value.trim(),
      career_id: careerId ? Number(careerId) : null,
      location: document.querySelector("#opportunityLocation").value.trim(),
      country: document.querySelector("#opportunityCountry").value.trim(),
      deadline: document.querySelector("#opportunityDeadline").value || null,
      url: document.querySelector("#opportunityUrl").value.trim() || null,
      description: document.querySelector("#opportunityDescription").value.trim(),
    };
    runAction(button, async () => {
      await apiRequest(id ? `/admin/opportunities/${encodeURIComponent(id)}` : "/admin/opportunities", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      bootstrap.Modal.getInstance(document.querySelector("#opportunityModal")).hide();
      await loadOpportunities();
      showMessage(id ? "Opportunity updated." : "Opportunity created.", "success");
    });
  });
}

function openFieldModal(field = null) {
  const modal = document.querySelector("#fieldModal");
  clearModalError(modal);
  document.querySelector("#fieldForm").reset();
  document.querySelector("#fieldId").value = field?.id || "";
  document.querySelector("#fieldModalTitle").textContent = field ? "Edit field" : "Add field";
  document.querySelector("#fieldName").value = field?.name || "";
  document.querySelector("#fieldDescription").value = field?.description || "";
  openModal("#fieldModal");
}

function renderFieldsAdmin() {
  const table = document.querySelector("#fieldsTable");
  const status = document.querySelector("#fieldsStatus");
  showStatus(status, `${fields.length} field${fields.length === 1 ? "" : "s"}.`);
  if (!fields.length) return showTableMessage(table, 3, "No fields have been created yet.");
  table.innerHTML = fields.map((field) => `
    <tr><th scope="row">${escapeHTML(field.name)}</th>
      <td class="text-secondary">${escapeHTML(field.description || "No description")}</td>
      <td><div class="d-flex justify-content-end gap-2">
        <button type="button" class="btn btn-outline-primary btn-sm" data-action="edit-field" data-field-id="${escapeHTML(field.id)}">Edit</button>
        <button type="button" class="btn btn-outline-danger btn-sm" data-action="delete-field" data-field-id="${escapeHTML(field.id)}">Delete</button>
      </div></td>
    </tr>
  `).join("");
}

async function loadFieldsAdmin() {
  const data = await apiRequest("/admin/fields");
  if (!Array.isArray(data)) throw new Error("Unexpected fields response.");
  fields = data;
  renderFieldsAdmin();
}

function setupFields() {
  document.querySelector("#addFieldButton").addEventListener("click", () => openFieldModal());
  document.querySelector("#fieldsTable").addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const field = fields.find((item) => String(item.id) === button.dataset.fieldId);
    if (!field) return;
    if (button.dataset.action === "edit-field") return openFieldModal(field);
    if (button.dataset.action === "delete-field" && window.confirm(`Delete the ${field.name} field? Fields linked to users or careers cannot be deleted.`)) {
      runAction(button, async () => {
        await apiRequest(`/admin/fields/${encodeURIComponent(field.id)}`, { method: "DELETE" });
        await loadFieldsAdmin();
        showMessage(`${field.name} was deleted.`, "success");
      });
    }
  });
  document.querySelector("#fieldForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('[type="submit"]');
    const id = document.querySelector("#fieldId").value;
    const payload = {
      name: document.querySelector("#fieldName").value.trim(),
      description: document.querySelector("#fieldDescription").value.trim(),
    };
    runAction(button, async () => {
      await apiRequest(id ? `/admin/fields/${encodeURIComponent(id)}` : "/admin/fields", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      bootstrap.Modal.getInstance(document.querySelector("#fieldModal")).hide();
      await loadFieldsAdmin();
      showMessage(id ? "Field updated." : "Field created.", "success");
    });
  });
}

function renderSkillCatalog() {
  const table = document.querySelector("#skillsTable");
  showStatus(document.querySelector("#skillsStatus"), `${skills.length} skill${skills.length === 1 ? "" : "s"}.`);
  if (!skills.length) return showTableMessage(table, 4, "No skills have been created yet.");
  table.innerHTML = skills.map((skill) => `
    <tr><th scope="row">${escapeHTML(skill.name)}</th><td>${escapeHTML(skill.category || "Not set")}</td>
      <td>${Number(skill.careerCount) || 0}</td>
      <td><div class="d-flex justify-content-end gap-2">
        <button type="button" class="btn btn-outline-primary btn-sm" data-action="edit-skill" data-skill-id="${escapeHTML(skill.id)}">Edit</button>
        <button type="button" class="btn btn-outline-danger btn-sm" data-action="delete-skill" data-skill-id="${escapeHTML(skill.id)}">Delete</button>
      </div></td>
    </tr>
  `).join("");
}

function renderRequirements(assignments = []) {
  const table = document.querySelector("#requirementsTable");
  const careerId = document.querySelector("#requirementsCareer").value;
  const saveButton = document.querySelector("#saveRequirementsButton");
  if (!careerId) {
    showTableMessage(table, 4, "Create a career before assigning skill requirements.");
    showStatus(document.querySelector("#requirementsStatus"), "No careers available.");
    saveButton.disabled = true;
    return;
  }
  const selectedSkills = new Map(assignments.map((item) => [String(item.id), item.importance]));
  showStatus(document.querySelector("#requirementsStatus"), `${selectedSkills.size} of ${skills.length} skills selected.`);
  saveButton.disabled = skills.length === 0;
  if (!skills.length) return showTableMessage(table, 4, "Add skills to the catalog before assigning requirements.");
  table.innerHTML = skills.map((skill) => {
    const importance = selectedSkills.get(String(skill.id)) || "required";
    const isSelected = selectedSkills.has(String(skill.id));
    const importanceOptions = [
      ["required", "Required"],
      ["High", "High priority"],
      ["Medium", "Medium priority"],
      ["Low", "Low priority"],
    ].map(([value, label]) => `<option value="${value}" ${importance === value ? "selected" : ""}>${label}</option>`).join("");
    return `<tr>
      <td><input class="form-check-input career-skill-toggle" type="checkbox" value="${escapeHTML(skill.id)}" aria-label="Include ${escapeHTML(skill.name)}" ${isSelected ? "checked" : ""}></td>
      <th scope="row">${escapeHTML(skill.name)}</th><td>${escapeHTML(skill.category || "Not set")}</td>
      <td><select class="form-select form-select-sm career-skill-importance" aria-label="${escapeHTML(skill.name)} importance" ${isSelected ? "" : "disabled"}>${importanceOptions}</select></td>
    </tr>`;
  }).join("");
}

function openSkillModal(skill = null) {
  const modal = document.querySelector("#skillModal");
  clearModalError(modal);
  document.querySelector("#skillForm").reset();
  document.querySelector("#skillId").value = skill?.id || "";
  document.querySelector("#skillModalTitle").textContent = skill ? "Edit skill" : "Add skill";
  document.querySelector("#skillName").value = skill?.name || "";
  document.querySelector("#skillCategory").value = skill?.category || "";
  openModal("#skillModal");
}

async function loadSkillsAdmin() {
  const data = await apiRequest("/admin/skills");
  if (!Array.isArray(data)) throw new Error("Unexpected skills response.");
  skills = data;
  renderSkillCatalog();
}

async function loadCareerRequirements() {
  const careerId = document.querySelector("#requirementsCareer").value;
  if (!careerId) {
    renderRequirements();
    return;
  }
  const data = await apiRequest(`/admin/careers/${encodeURIComponent(careerId)}/skills`);
  if (!Array.isArray(data.skills)) throw new Error("Unexpected career skill requirements response.");
  renderRequirements(data.skills);
}

async function loadSkillsPage() {
  const [skillData, careerData] = await Promise.all([
    apiRequest("/admin/skills"),
    apiRequest("/admin/careers"),
  ]);
  if (!Array.isArray(skillData) || !Array.isArray(careerData)) {
    throw new Error("Unexpected skills or careers response.");
  }
  skills = skillData;
  careers = careerData;
  renderSkillCatalog();

  const careerSelect = document.querySelector("#requirementsCareer");
  const selectedCareerId = careerSelect.value;
  careerSelect.innerHTML = careers.map((career) =>
    `<option value="${escapeHTML(career.id)}">${escapeHTML(career.title)}</option>`).join("");
  if (careers.some((career) => String(career.id) === selectedCareerId)) {
    careerSelect.value = selectedCareerId;
  }
  if (!careers.length) {
    renderRequirements();
    return;
  }
  await loadCareerRequirements();
}

function setupSkills() {
  document.querySelector("#addSkillButton").addEventListener("click", () => openSkillModal());
  document.querySelector("#skillsTable").addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const skill = skills.find((item) => String(item.id) === button.dataset.skillId);
    if (!skill) return;
    if (button.dataset.action === "edit-skill") return openSkillModal(skill);
    if (button.dataset.action === "delete-skill" && window.confirm(`Delete ${skill.name}? Skills assigned to careers or student profiles cannot be deleted.`)) {
      runAction(button, async () => {
        await apiRequest(`/admin/skills/${encodeURIComponent(skill.id)}`, { method: "DELETE" });
        await loadSkillsPage();
        showMessage(`${skill.name} was deleted.`, "success");
      });
    }
  });
  document.querySelector("#skillForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('[type="submit"]');
    const id = document.querySelector("#skillId").value;
    const payload = {
      name: document.querySelector("#skillName").value.trim(),
      category: document.querySelector("#skillCategory").value.trim(),
    };
    runAction(button, async () => {
      await apiRequest(id ? `/admin/skills/${encodeURIComponent(id)}` : "/admin/skills", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      bootstrap.Modal.getInstance(document.querySelector("#skillModal")).hide();
      await loadSkillsPage();
      showMessage(id ? "Skill updated." : "Skill created.", "success");
    });
  });
  const requirementsTable = document.querySelector("#requirementsTable");
  requirementsTable.addEventListener("change", (event) => {
    if (!event.target.matches(".career-skill-toggle")) return;
    event.target.closest("tr").querySelector(".career-skill-importance").disabled = !event.target.checked;
  });
  document.querySelector("#requirementsCareer").addEventListener("change", () => {
    loadCareerRequirements().catch(handleLoadError);
  });
  document.querySelector("#saveRequirementsButton").addEventListener("click", (event) => {
    const button = event.currentTarget;
    const careerId = document.querySelector("#requirementsCareer").value;
    const assignments = [...requirementsTable.querySelectorAll(".career-skill-toggle:checked")].map((checkbox) => ({
      skill_id: Number(checkbox.value),
      importance: checkbox.closest("tr").querySelector(".career-skill-importance").value,
    }));
    runAction(button, async () => {
      await apiRequest(`/admin/careers/${encodeURIComponent(careerId)}/skills`, {
        method: "PUT",
        body: JSON.stringify({ skills: assignments }),
      });
      await loadCareerRequirements();
      showMessage("Career skill requirements saved.", "success");
    });
  });
}

function setContentOptions(select, rows, emptyLabel) {
  select.innerHTML = `<option value="">${emptyLabel}</option>${rows.map((row) =>
    `<option value="${escapeHTML(row.id)}">${escapeHTML(row.title || row.name)}</option>`).join("")}`;
}

async function loadContentOptions() {
  const [careerData, skillData] = await Promise.all([
    apiRequest("/admin/careers"),
    apiRequest("/admin/skills"),
  ]);
  if (!Array.isArray(careerData) || !Array.isArray(skillData)) {
    throw new Error("Unexpected career or skill options response.");
  }
  careers = careerData;
  skills = skillData;
  const careerSelect = document.querySelector("#projectCareer, #resourceCareer");
  const skillSelect = document.querySelector("#projectSkill, #resourceSkill");
  if (careerSelect) setContentOptions(careerSelect, careers, "General / no specific career");
  if (skillSelect) setContentOptions(skillSelect, skills, "General / no specific skill");
}

function renderProjects() {
  const table = document.querySelector("#projectsTable");
  showStatus(document.querySelector("#projectsStatus"), `${projects.length} project${projects.length === 1 ? "" : "s"}.`);
  if (!projects.length) return showTableMessage(table, 5, "No practical projects have been created yet.");
  table.innerHTML = projects.map((project) => `
    <tr><th scope="row">${escapeHTML(project.title)}</th><td>${escapeHTML(project.career || "General")}</td>
      <td>${escapeHTML(project.skill_name || "General")}</td><td>${escapeHTML(project.difficulty || "Beginner")}</td>
      <td><div class="d-flex justify-content-end gap-2">
        <button type="button" class="btn btn-outline-primary btn-sm" data-action="edit-project" data-project-id="${escapeHTML(project.id)}">Edit</button>
        <button type="button" class="btn btn-outline-danger btn-sm" data-action="delete-project" data-project-id="${escapeHTML(project.id)}">Delete</button>
      </div></td>
    </tr>
  `).join("");
}

async function loadProjects() {
  const [projectData] = await Promise.all([
    apiRequest("/admin/projects"),
    loadContentOptions(),
  ]);
  if (!Array.isArray(projectData)) throw new Error("Unexpected projects response.");
  projects = projectData;
  renderProjects();
}

function openProjectModal(project = null) {
  const modal = document.querySelector("#projectModal");
  clearModalError(modal);
  document.querySelector("#projectForm").reset();
  document.querySelector("#projectId").value = project?.id || "";
  document.querySelector("#projectModalTitle").textContent = project ? "Edit project" : "Add project";
  document.querySelector("#projectTitle").value = project?.title || "";
  document.querySelector("#projectDifficulty").value = project?.difficulty || "Beginner";
  document.querySelector("#projectCareer").value = project?.career_id || "";
  document.querySelector("#projectSkill").value = project?.skill_id || "";
  document.querySelector("#projectDescription").value = project?.description || "";
  document.querySelector("#projectInstructions").value = project?.instructions || "";
  openModal("#projectModal");
}

function setupProjects() {
  document.querySelector("#addProjectButton").addEventListener("click", () => openProjectModal());
  document.querySelector("#projectsTable").addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const project = projects.find((item) => String(item.id) === button.dataset.projectId);
    if (!project) return;
    if (button.dataset.action === "edit-project") return openProjectModal(project);
    if (button.dataset.action === "delete-project" && window.confirm(`Delete ${project.title}? Projects with recorded student progress cannot be deleted.`)) {
      runAction(button, async () => {
        await apiRequest(`/admin/projects/${encodeURIComponent(project.id)}`, { method: "DELETE" });
        await loadProjects();
        showMessage(`${project.title} was deleted.`, "success");
      });
    }
  });
  document.querySelector("#projectForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('[type="submit"]');
    const id = document.querySelector("#projectId").value;
    const careerId = document.querySelector("#projectCareer").value;
    const skillId = document.querySelector("#projectSkill").value;
    const payload = {
      title: document.querySelector("#projectTitle").value.trim(),
      difficulty: document.querySelector("#projectDifficulty").value,
      career_id: careerId ? Number(careerId) : null,
      skill_id: skillId ? Number(skillId) : null,
      description: document.querySelector("#projectDescription").value.trim(),
      instructions: document.querySelector("#projectInstructions").value.trim(),
    };
    runAction(button, async () => {
      await apiRequest(id ? `/admin/projects/${encodeURIComponent(id)}` : "/admin/projects", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      bootstrap.Modal.getInstance(document.querySelector("#projectModal")).hide();
      await loadProjects();
      showMessage(id ? "Project updated." : "Project created.", "success");
    });
  });
}

function renderResources() {
  const table = document.querySelector("#resourcesTable");
  showStatus(document.querySelector("#resourcesStatus"), `${resources.length} learning resource${resources.length === 1 ? "" : "s"}.`);
  if (!resources.length) return showTableMessage(table, 5, "No learning resources have been created yet.");
  table.innerHTML = resources.map((resource) => `
    <tr><th scope="row">${escapeHTML(resource.title)}</th><td>${escapeHTML(resource.resource_type)}</td>
      <td>${escapeHTML(resource.career || "General")}</td><td>${escapeHTML(resource.skill_name || "General")}</td>
      <td><div class="d-flex justify-content-end gap-2">
        <button type="button" class="btn btn-outline-primary btn-sm" data-action="edit-resource" data-resource-id="${escapeHTML(resource.id)}">Edit</button>
        <button type="button" class="btn btn-outline-danger btn-sm" data-action="delete-resource" data-resource-id="${escapeHTML(resource.id)}">Delete</button>
      </div></td>
    </tr>
  `).join("");
}

async function loadResources() {
  const [resourceData] = await Promise.all([
    apiRequest("/admin/resources"),
    loadContentOptions(),
  ]);
  if (!Array.isArray(resourceData)) throw new Error("Unexpected learning resources response.");
  resources = resourceData;
  renderResources();
}

function openResourceModal(resource = null) {
  const modal = document.querySelector("#resourceModal");
  clearModalError(modal);
  document.querySelector("#resourceForm").reset();
  document.querySelector("#resourceId").value = resource?.id || "";
  document.querySelector("#resourceModalTitle").textContent = resource ? "Edit resource" : "Add resource";
  document.querySelector("#resourceTitle").value = resource?.title || "";
  document.querySelector("#resourceType").value = resource?.resource_type || "";
  document.querySelector("#resourceCareer").value = resource?.career_id || "";
  document.querySelector("#resourceSkill").value = resource?.skill_id || "";
  document.querySelector("#resourceUrl").value = resource?.url || "";
  document.querySelector("#resourceDescription").value = resource?.description || "";
  openModal("#resourceModal");
}

function setupResources() {
  document.querySelector("#addResourceButton").addEventListener("click", () => openResourceModal());
  document.querySelector("#resourcesTable").addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const resource = resources.find((item) => String(item.id) === button.dataset.resourceId);
    if (!resource) return;
    if (button.dataset.action === "edit-resource") return openResourceModal(resource);
    if (button.dataset.action === "delete-resource" && window.confirm(`Delete ${resource.title}? Resources with recorded student progress cannot be deleted.`)) {
      runAction(button, async () => {
        await apiRequest(`/admin/resources/${encodeURIComponent(resource.id)}`, { method: "DELETE" });
        await loadResources();
        showMessage(`${resource.title} was deleted.`, "success");
      });
    }
  });
  document.querySelector("#resourceForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('[type="submit"]');
    const id = document.querySelector("#resourceId").value;
    const careerId = document.querySelector("#resourceCareer").value;
    const skillId = document.querySelector("#resourceSkill").value;
    const payload = {
      title: document.querySelector("#resourceTitle").value.trim(),
      resource_type: document.querySelector("#resourceType").value.trim(),
      career_id: careerId ? Number(careerId) : null,
      skill_id: skillId ? Number(skillId) : null,
      url: document.querySelector("#resourceUrl").value.trim() || null,
      description: document.querySelector("#resourceDescription").value.trim(),
    };
    runAction(button, async () => {
      await apiRequest(id ? `/admin/resources/${encodeURIComponent(id)}` : "/admin/resources", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      bootstrap.Modal.getInstance(document.querySelector("#resourceModal")).hide();
      await loadResources();
      showMessage(id ? "Learning resource updated." : "Learning resource created.", "success");
    });
  });
}

function showAccessDenied(error) {
  handleLoadError(error);
}

async function init() {
  renderNavigation();
  if (!localStorage.getItem("token")) {
    window.location.href = "../logIn.html";
    return;
  }

  try {
    if (page === "dashboard") {
      await loadDashboard();
      document.querySelector("#refreshDashboard").addEventListener("click", async (event) => {
        const button = event.currentTarget;
        button.disabled = true;
        try {
          await loadDashboard();
          showMessage("Dashboard refreshed.", "success");
        } catch (error) {
          handleLoadError(error);
        } finally {
          button.disabled = false;
        }
      });
    } else if (page === "users") {
      setupUsers();
      await loadUsers();
    } else if (page === "alumni") {
      setupAdminAlumni();
      await loadAdminAlumni();
    } else if (page === "mentorships") {
      setupMentorships();
      await loadMentorships();
    } else if (page === "careers") {
      setupCareers();
      await loadCareers();
    } else if (page === "fields") {
      setupFields();
      await loadFieldsAdmin();
    } else if (page === "skills") {
      setupSkills();
      await loadSkillsPage();
    } else if (page === "projects") {
      setupProjects();
      await loadProjects();
    } else if (page === "resources") {
      setupResources();
      await loadResources();
    } else if (page === "opportunities") {
      setupOpportunities();
      await loadOpportunities();
    }
  } catch (error) {
    showAccessDenied(error);
  }
}

init();
