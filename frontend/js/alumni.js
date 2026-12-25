import { apiRequest } from "./api.js";
import { escapeHTML, getTokenRole, safeExternalUrl } from "./alumni-utils.js";
import "./guard.js";

const role = getTokenRole();
const studentView = document.querySelector("#studentAlumniView");
const alumniView = document.querySelector("#alumniView");

if (role === "alumni") {
  alumniView.classList.remove("d-none");
  initAlumniDashboard();
} else {
  studentView.classList.remove("d-none");
  initStudentAlumniView();
}

function initStudentAlumniView() {
  const alumniContainer = document.querySelector("#alumniContainer");
  const alumniMessage = document.querySelector("#alumniMessage");
  const alumniSearch = document.querySelector("#alumniSearch");
  const mentorshipContainer = document.querySelector("#mentorshipContainer");
  const mentorshipMessage = document.querySelector("#mentorshipMessage");

  let alumni = [];
  let myRequests = [];

  function renderAlumni() {
    const searchTerm = alumniSearch.value.trim().toLowerCase();
    const filteredAlumni = alumni.filter((person) =>
      [person.name, person.currentrole, person.organization, person.country, person.bio]
        .some((value) => String(value ?? "").toLowerCase().includes(searchTerm)),
    );

    if (filteredAlumni.length === 0) {
      alumniContainer.innerHTML = "";
      alumniMessage.textContent = alumni.length ? "No alumni match your search." : "No alumni are available yet.";
      return;
    }

    alumniMessage.textContent = `${filteredAlumni.length} alumni found.`;
    alumniContainer.innerHTML = filteredAlumni.map((person) => {
      const existingRequest = myRequests.find(
        (request) =>
          Number(request.alumni_id) === Number(person.id) &&
          ["pending", "accepted"].includes(String(request.status).toLowerCase()),
      );
      const hasRequest = Boolean(existingRequest);
      const acceptingRequests = person.mentorship_available !== false;
      const canRequest = !hasRequest && acceptingRequests;

      return `
        <div class="col-12 col-md-6 col-lg-4">
          <article class="card h-100 border-0 shadow-sm">
            <div class="card-body d-flex flex-column">
              <div class="rounded-circle bg-success-subtle text-success d-flex align-items-center justify-content-center mb-3" style="width:56px;height:56px;">
                <span class="fs-4 fw-bold">${escapeHTML(String(person.name || "?").trim().charAt(0).toUpperCase())}</span>
              </div>
              <h2 class="h5 card-title">${escapeHTML(person.name)}</h2>
              <p class="fw-semibold mb-1">${escapeHTML(person.currentrole || "Role not specified")}</p>
              <p class="text-secondary small mb-2">${escapeHTML(person.organization || "Organization not specified")}</p>
              <p class="small mb-2"><strong>Country:</strong> ${escapeHTML(person.country || "Not specified")}</p>
              <p class="small mb-3"><strong>Graduated:</strong> ${escapeHTML(person.graduation_year || "Not specified")}</p>
              <p class="card-text text-secondary flex-grow-1">${escapeHTML(person.bio || "No biography available.")}</p>
              <button type="button" class="btn ${canRequest ? "btn-success" : "btn-secondary"} mt-3 mentorship-btn" data-alumni-id="${Number(person.id)}" ${canRequest ? "" : "disabled"}>
                ${hasRequest ? "Request Already Sent" : acceptingRequests ? "Request Mentorship" : "Not accepting requests"}
              </button>
            </div>
          </article>
        </div>`;
    }).join("");
  }

  function renderMyRequests() {
    if (myRequests.length === 0) {
      mentorshipMessage.textContent = "You haven't sent any mentorship requests yet.";
      mentorshipMessage.className = "text-secondary mb-3";
      mentorshipContainer.innerHTML = "";
      return;
    }

    mentorshipMessage.textContent = `${myRequests.length} mentorship request(s).`;
    mentorshipMessage.className = "text-secondary mb-3";
    mentorshipContainer.innerHTML = myRequests.map((request) => {
      const status = String(request.status || "pending").toLowerCase();
      const isPending = status === "pending";
      const statusClass = status === "accepted"
        ? "bg-success-subtle text-success"
        : status === "declined" || status === "rejected"
          ? "bg-danger-subtle text-danger"
          : status === "cancelled"
            ? "bg-secondary-subtle text-secondary"
          : "bg-warning-subtle text-dark";

      return `
        <div class="col-12 col-md-6">
          <div class="card border-0 shadow-sm h-100">
            <div class="card-body">
              <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
                <h3 class="h6 mb-0">${escapeHTML(request.alumni_name || `Alumni #${request.alumni_id}`)}</h3>
                <span class="badge ${statusClass}">${escapeHTML(status)}</span>
              </div>
              <p class="small text-secondary mb-2">Your message</p>
              <p class="mb-3">${escapeHTML(request.message || "No message provided.")}</p>
              ${request.response_message ? `<p class="small text-secondary"><strong>Alumni response:</strong> ${escapeHTML(request.response_message)}</p>` : ""}
              ${isPending ? `
                <div class="d-flex gap-2 flex-wrap">
                  <button type="button" class="btn btn-outline-success btn-sm edit-request-btn" data-request-id="${Number(request.id)}" data-message="${escapeHTML(request.message)}">
                    <i class="bi bi-pencil-square"></i> Edit
                  </button>
                  <button type="button" class="btn btn-outline-danger btn-sm delete-request-btn" data-request-id="${Number(request.id)}">
                    <i class="bi bi-trash"></i> Delete
                  </button>
                </div>` : `<p class="small text-secondary mb-0">This request can no longer be edited or deleted.</p>`}
            </div>
          </div>
        </div>`;
    }).join("");
  }

  async function loadAlumni() {
    alumniMessage.textContent = "Loading alumni...";
    try {
      const career = await apiRequest("/users/career");
      if (!career?.id) {
        alumni = [];
        alumniContainer.innerHTML = "";
        alumniMessage.textContent = "Select a career first to discover relevant alumni.";
        return;
      }
      alumni = await apiRequest(`/alumni/career/${career.id}`);
      renderAlumni();
    } catch (error) {
      alumni = [];
      alumniContainer.innerHTML = "";
      alumniMessage.textContent = /no career|career not found|no alumni available/i.test(error.message)
        ? "Select a career first to discover relevant alumni."
        : error.message;
    }
  }

  async function loadMyRequests() {
    try {
      const response = await apiRequest("/mentorship/my-requests");
      myRequests = Array.isArray(response) ? response : (response.data || response.requests || []);
      renderMyRequests();
      renderAlumni();
    } catch (error) {
      mentorshipMessage.textContent = error.message;
      mentorshipMessage.className = "text-danger mb-3";
    }
  }

  alumniSearch.addEventListener("input", renderAlumni);

  alumniContainer.addEventListener("click", async (event) => {
    const button = event.target.closest(".mentorship-btn");
    if (!button || button.disabled) return;
    const message = window.prompt("Write a short message explaining why you would like mentorship:");
    if (message === null) return;
    if (!message.trim()) {
      window.alert("Please enter a mentorship message.");
      return;
    }
    button.disabled = true;
    button.textContent = "Sending...";
    try {
      await apiRequest(`/mentorship/${Number(button.dataset.alumniId)}/mentorship`, {
        method: "POST",
        body: JSON.stringify({ message: message.trim() }),
      });
      await loadMyRequests();
      mentorshipMessage.textContent = "Your mentorship request was sent successfully.";
      mentorshipMessage.className = "text-success mb-3";
    } catch (error) {
      window.alert(error.message || "Could not send your request.");
      button.disabled = false;
      button.textContent = "Request Mentorship";
    }
  });

  mentorshipContainer.addEventListener("click", async (event) => {
    const editButton = event.target.closest(".edit-request-btn");
    if (editButton) {
      const newMessage = window.prompt("Edit your mentorship request message:", editButton.dataset.message || "");
      if (newMessage === null) return;
      if (!newMessage.trim()) {
        window.alert("Your message cannot be empty.");
        return;
      }
      try {
        await apiRequest(`/mentorship/requests/${Number(editButton.dataset.requestId)}`, {
          method: "PATCH",
          body: JSON.stringify({ message: newMessage.trim() }),
        });
        await loadMyRequests();
        mentorshipMessage.textContent = "Your mentorship request was updated successfully.";
        mentorshipMessage.className = "text-success mb-3";
      } catch (error) {
        window.alert(error.message || "Could not update your request.");
      }
      return;
    }

    const deleteButton = event.target.closest(".delete-request-btn");
    if (deleteButton && window.confirm("Delete this mentorship request?")) {
      try {
        await apiRequest(`/mentorship/requests/${Number(deleteButton.dataset.requestId)}`, { method: "DELETE" });
        await loadMyRequests();
        mentorshipMessage.textContent = "Your mentorship request was deleted successfully.";
        mentorshipMessage.className = "text-success mb-3";
      } catch (error) {
        window.alert(error.message || "Could not delete your request.");
      }
    }
  });

  (async () => {
    await loadAlumni();
    await loadMyRequests();
  })();
}

async function initAlumniDashboard() {
  const dashboardMessage = document.querySelector("#dashboardMessage");
  const profileContainer = document.querySelector("#dashboardProfile");
  const latestRequest = document.querySelector("#latestRequest");
  const availabilityBadge = document.querySelector("#availabilityBadge");
  const availabilityDescription = document.querySelector("#availabilityDescription");
  const availabilityToggle = document.querySelector("#availabilityToggle");
  let mentorshipAvailable = true;

  function renderProfile(profile) {
    const linkedInUrl = safeExternalUrl(profile.linkedin);
    document.querySelector("#alumniWelcome").textContent = `Welcome back, ${profile.name || "Alum"}`;
    profileContainer.innerHTML = `
      <h3 class="h5 fw-bold mb-1">${escapeHTML(profile.current_role || "Add your current role")}</h3>
      <p class="text-secondary mb-3">${escapeHTML([profile.organization, profile.country, profile.graduation_year].filter(Boolean).join(" · ") || "Complete your profile to help students find you.")}</p>
      <p class="mb-3">${escapeHTML(profile.bio || "Add a short career story and advice for students.")}</p>
      ${linkedInUrl ? `<a href="${escapeHTML(linkedInUrl)}" target="_blank" rel="noopener noreferrer" class="link-success"><i class="bi bi-linkedin me-1" aria-hidden="true"></i>View LinkedIn profile</a>` : `<a href="alumni-profile.html" class="link-success">Complete your profile <i class="bi bi-arrow-right" aria-hidden="true"></i></a>`}
    `;
    mentorshipAvailable = profile.mentorship_available !== false;
    renderAvailability();
  }

  function renderAvailability() {
    availabilityBadge.className = `badge ${mentorshipAvailable ? "text-bg-success" : "text-bg-secondary"} mb-2`;
    availabilityBadge.textContent = mentorshipAvailable ? "Open to requests" : "Paused";
    availabilityDescription.textContent = mentorshipAvailable
      ? "Students can request a new mentorship connection."
      : "Your profile is still visible, but new requests are paused.";
    availabilityToggle.textContent = mentorshipAvailable ? "Pause new requests" : "Open to requests";
  }

  availabilityToggle.addEventListener("click", async () => {
    availabilityToggle.disabled = true;
    try {
      const result = await apiRequest("/alumni/me", {
        method: "PUT",
        body: JSON.stringify({ mentorship_available: !mentorshipAvailable }),
      });
      mentorshipAvailable = result.profile.mentorship_available;
      renderAvailability();
      dashboardMessage.textContent = mentorshipAvailable
        ? "You’re now open to new mentorship requests."
        : "New mentorship requests are paused.";
      dashboardMessage.className = "alert alert-success";
    } catch (error) {
      dashboardMessage.textContent = error.message;
      dashboardMessage.className = "alert alert-danger";
    } finally {
      availabilityToggle.disabled = false;
    }
  });

  try {
    const [profile, requests] = await Promise.all([
      apiRequest("/alumni/me"),
      apiRequest("/mentorship/alumni-requests"),
    ]);
    renderProfile(profile);
    const items = Array.isArray(requests) ? requests : [];
    document.querySelector("#pendingRequestsCount").textContent =
      items.filter((request) => request.status === "pending").length;
    document.querySelector("#activeMentorshipCount").textContent =
      items.filter((request) => request.status === "accepted").length;
    const latest = items[0];
    latestRequest.innerHTML = latest
      ? `<span class="badge ${latest.status === "pending" ? "text-bg-warning" : latest.status === "accepted" ? "text-bg-success" : "text-bg-secondary"} mb-2">${escapeHTML(latest.status)}</span>
         <h3 class="h5">${escapeHTML(latest.student_name || "Student")}</h3>
         <p class="text-secondary mb-3">${escapeHTML(latest.message || "No message provided.")}</p>
         <a href="alumni-mentorship.html" class="link-success">Review request <i class="bi bi-arrow-right" aria-hidden="true"></i></a>`
      : `<p class="text-secondary mb-0">Your inbox is clear. New requests will appear here.</p>`;
    availabilityToggle.disabled = false;
  } catch (error) {
    dashboardMessage.textContent = error.message;
    dashboardMessage.className = "alert alert-danger";
    profileContainer.innerHTML = "";
    latestRequest.innerHTML = "";
    availabilityToggle.disabled = true;
  }
}
