import { apiRequest } from "./api.js";
import { escapeHTML, getTokenRole } from "./alumni-utils.js";
import "./guard.js";

if (getTokenRole() !== "alumni") {
  window.location.replace("dashboard.html");
} else {
  initMentorshipInbox();
}

async function initMentorshipInbox() {
  const container = document.querySelector("#mentorshipRequests");
  const message = document.querySelector("#mentorshipMessage");
  const filters = [...document.querySelectorAll(".request-filter")];
  let requests = [];
  let activeFilter = "all";

  function getVisibleRequests() {
    if (activeFilter === "closed") {
      return requests.filter((request) => ["declined", "cancelled"].includes(request.status));
    }
    return activeFilter === "all"
      ? requests
      : requests.filter((request) => request.status === activeFilter);
  }

  function render() {
    const pending = requests.filter((request) => request.status === "pending").length;
    const active = requests.filter((request) => request.status === "accepted").length;
    document.querySelector("#pendingCount").textContent = pending;
    document.querySelector("#activeCount").textContent = active;
    document.querySelector("#closedCount").textContent = requests.length - pending - active;
    document.querySelector("#totalCount").textContent = requests.length;

    const visibleRequests = getVisibleRequests();
    if (!visibleRequests.length) {
      container.innerHTML = "";
      message.textContent = requests.length
        ? "No mentorship requests in this view."
        : "Your inbox is clear. New requests will appear here.";
      message.className = "text-secondary mb-3";
      return;
    }

    message.textContent = `${visibleRequests.length} ${visibleRequests.length === 1 ? "connection" : "connections"}`;
    message.className = "text-secondary mb-3";
    container.innerHTML = visibleRequests.map((request) => {
      const status = String(request.status || "pending").toLowerCase();
      const badgeClass = status === "accepted"
        ? "text-bg-success"
        : status === "declined"
          ? "text-bg-danger"
          : status === "cancelled"
            ? "text-bg-secondary"
            : "text-bg-warning";
      const requestDate = request.created_at && !Number.isNaN(Date.parse(request.created_at))
        ? new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(request.created_at))
        : "";
      const actionArea = status === "pending"
        ? `<div class="mt-3">
             <label class="form-label small fw-semibold" for="response-${Number(request.id)}">Optional note to the student</label>
             <textarea id="response-${Number(request.id)}" class="form-control form-control-sm response-note" rows="2" maxlength="1000" placeholder="Add a short reply (optional)"></textarea>
             <div class="d-flex flex-wrap gap-2 mt-3">
               <button type="button" class="btn btn-success btn-sm request-action" data-action="accepted" data-request-id="${Number(request.id)}"><i class="bi bi-check2 me-1" aria-hidden="true"></i>Accept</button>
               <button type="button" class="btn btn-outline-danger btn-sm request-action" data-action="declined" data-request-id="${Number(request.id)}"><i class="bi bi-x-lg me-1" aria-hidden="true"></i>Decline</button>
             </div>
           </div>`
        : status === "accepted"
          ? `<div class="mt-3 border-top pt-3">
               <p class="small text-success mb-2"><i class="bi bi-check-circle me-1" aria-hidden="true"></i>This mentorship is active.</p>
               <button type="button" class="btn btn-outline-danger btn-sm request-action" data-action="cancelled" data-request-id="${Number(request.id)}">Cancel mentorship</button>
             </div>`
          : `<p class="small text-secondary mt-3 mb-0">${status === "cancelled" ? "This mentorship was cancelled." : "This request was declined."}</p>`;

      return `
        <div class="col-12">
          <article class="card border-0 shadow-sm">
            <div class="card-body p-4">
              <div class="d-flex flex-wrap justify-content-between align-items-start gap-3">
                <div class="d-flex align-items-center gap-3">
                  <div class="rounded-circle bg-success-subtle text-success d-flex align-items-center justify-content-center fw-bold fs-5" style="width:48px;height:48px;">
                    ${escapeHTML(String(request.student_name || "S").trim().charAt(0).toUpperCase())}
                  </div>
                  <div>
                    <h2 class="h5 fw-bold mb-1">${escapeHTML(request.student_name || "Student")}</h2>
                    ${request.student_email ? `<a class="small link-secondary" href="mailto:${escapeHTML(request.student_email)}">${escapeHTML(request.student_email)}</a>` : ""}
                  </div>
                </div>
                <div class="text-md-end">
                  <span class="badge ${badgeClass}">${escapeHTML(status)}</span>
                  ${requestDate ? `<p class="small text-secondary mt-2 mb-0">Received ${escapeHTML(requestDate)}</p>` : ""}
                </div>
              </div>
              <div class="bg-light rounded-3 p-3 mt-3">
                <p class="small fw-semibold text-secondary mb-1">Student’s message</p>
                <p class="mb-0 request-message">${escapeHTML(request.message || "No message provided.")}</p>
              </div>
              ${request.response_message ? `<p class="small text-secondary mt-3 mb-0"><strong>Your response:</strong> ${escapeHTML(request.response_message)}</p>` : ""}
              ${actionArea}
            </div>
          </article>
        </div>`;
    }).join("");
  }

  async function loadRequests() {
    message.textContent = "Loading your mentorship inbox...";
    message.className = "text-secondary mb-3";
    try {
      const result = await apiRequest("/mentorship/alumni-requests");
      requests = Array.isArray(result) ? result : [];
      render();
    } catch (error) {
      message.textContent = error.message;
      message.className = "alert alert-danger";
    }
  }

  filters.forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter;
      filters.forEach((filter) => {
        const selected = filter === button;
        filter.classList.toggle("active", selected);
        filter.classList.toggle("btn-success", selected);
        filter.classList.toggle("btn-outline-success", !selected);
        filter.setAttribute("aria-pressed", String(selected));
      });
      render();
    });
  });

  document.querySelector("#refreshRequests").addEventListener("click", loadRequests);

  container.addEventListener("click", async (event) => {
    const button = event.target.closest(".request-action");
    if (!button) return;
    const requestId = Number(button.dataset.requestId);
    const action = button.dataset.action;

    if (action === "cancelled" && !window.confirm("Cancel this active mentorship? The student will see that the connection has ended.")) {
      return;
    }

    button.disabled = true;
    try {
      if (action === "cancelled") {
        await apiRequest(`/mentorship/requests/${requestId}/cancel`, { method: "PATCH" });
      } else {
        const note = container.querySelector(`#response-${requestId}`)?.value.trim();
        await apiRequest(`/mentorship/requests/${requestId}/respond`, {
          method: "PATCH",
          body: JSON.stringify({ status: action, response_message: note || null }),
        });
      }
      await loadRequests();
    } catch (error) {
      button.disabled = false;
      message.textContent = error.message;
      message.className = "alert alert-danger";
    }
  });

  await loadRequests();
}
