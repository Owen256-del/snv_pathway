"use strict";

const navbarContainer = document.querySelector("#appNavbar");

if (navbarContainer) {
  const currentPage = window.location.pathname.split("/").pop();
  const sidebarCollapsed =
    localStorage.getItem("snvSidebarCollapsed") === "true";

  function getTokenRole() {
    const token = localStorage.getItem("token");
    const payload = token?.split(".")[1];
    if (!payload) return null;

    try {
      const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
      const paddedBase64 = base64.padEnd(
        Math.ceil(base64.length / 4) * 4,
        "=",
      );
      const claims = JSON.parse(atob(paddedBase64));
      return typeof claims.role === "string" ? claims.role.toLowerCase() : null;
    } catch (error) {
      console.error("Could not read the role from the session token.", error);
      return null;
    }
  }

  const role = getTokenRole();
  const sections =
    role === "alumni"
      ? [
          {
            name: "Alumni",
            links: [
              { name: "Workspace", href: "alumni.html", icon: "bi-grid" },
              { name: "My Profile", href: "alumni-profile.html", icon: "bi-person-badge" },
              { name: "Mentorship Inbox", href: "alumni-mentorship.html", icon: "bi-chat-dots" },
            ],
          },
        ]
      : [
          {
            name: "My pathway",
            links: [
              { name: "Dashboard", href: "dashboard.html", icon: "bi-grid" },
              { name: "My Field", href: "fields.html", icon: "bi-mortarboard" },
              { name: "Careers", href: "careers.html", icon: "bi-compass" },
              { name: "Skills", href: "skills.html", icon: "bi-bar-chart" },
            ],
          },
          {
            name: "Gain experience",
            links: [
              { name: "Opportunities", href: "opportunities.html", icon: "bi-rocket" },
              { name: "My Experience", href: "experience.html", icon: "bi-briefcase" },
              { name: "Build", href: "build.html", icon: "bi-patch-plus" },
            ],
          },
          {
            name: "Community",
            links: [{ name: "Alumni", href: "alumni.html", icon: "bi-people" }],
          },
        ];

  if (["admin", "superadmin"].includes(role)) {
    sections.push({
      name: "Administration",
      links: [{ name: "Admin Dashboard", href: "Admin/index.html", icon: "bi-speedometer2" }],
    });
  }

  const renderLinks = (dismissOnSelect = false) =>
    sections
      .map(
        (section) => `
          <section class="mb-4" aria-label="${section.name}">
            <h2 class="${dismissOnSelect ? "snv-drawer-heading" : "snv-nav-heading"}">${section.name}</h2>
            <nav class="nav flex-column gap-1" aria-label="${section.name}">
              ${section.links
                .map(
                  (link) => `
                <a class="nav-link ${currentPage === link.href ? "active" : ""}"
                   ${currentPage === link.href ? 'aria-current="page"' : ""}
                   href="${link.href}"
                   aria-label="${link.name}"
                   title="${link.name}"
                   ${dismissOnSelect ? 'data-bs-dismiss="offcanvas"' : ""}>
                  <i class="bi ${link.icon} me-2" aria-hidden="true"></i>
                  <span class="snv-link-label">${link.name}</span>
                </a>
              `,
                )
                .join("")}
            </nav>
          </section>
        `,
      )
      .join("");

  const brand = `
    <a class="navbar-brand fw-bold d-flex align-items-center gap-2"
       href="${role === "alumni" ? "alumni.html" : "dashboard.html"}">
      <span class="snv-brand-icon">
        <i class="bi bi-signpost-split-fill" aria-hidden="true"></i>
      </span>
      <span class="snv-brand-label">SNV <span class="snv-brand-accent">Pathway</span></span>
    </a>
  `;

  const logoutButton = `
    <button type="button" class="btn btn-outline-danger w-100 snv-logout" aria-label="Logout" title="Logout">
      <i class="bi bi-box-arrow-right me-2" aria-hidden="true"></i>
      <span class="snv-link-label">Logout</span>
    </button>
  `;

  navbarContainer.innerHTML = `
    <nav class="navbar navbar-dark snv-mobile-navbar d-xl-none">
      <div class="container">
        ${brand}
        <button class="btn snv-menu-toggle"
                type="button"
                data-bs-toggle="offcanvas"
                data-bs-target="#snvNavigation"
                aria-controls="snvNavigation"
                aria-label="Open navigation menu">
          <i class="bi bi-list" aria-hidden="true"></i>
          <span class="d-none d-sm-inline">Menu</span>
        </button>
      </div>
    </nav>

    <aside class="snv-sidebar d-none d-xl-flex" aria-label="Main sidebar">
      <div class="snv-sidebar-brand">${brand}</div>
      <div class="snv-sidebar-toggle-row">
        <button type="button"
                id="snvSidebarToggle"
                class="btn snv-collapse-toggle"
                aria-controls="snvDesktopNavigation"
                aria-expanded="${!sidebarCollapsed}"
                aria-label="${sidebarCollapsed ? "Expand" : "Collapse"} sidebar"
                title="${sidebarCollapsed ? "Expand" : "Collapse"} sidebar">
          <i class="bi ${sidebarCollapsed ? "bi-chevron-bar-right" : "bi-chevron-bar-left"}" aria-hidden="true"></i>
          <span class="snv-link-label">${sidebarCollapsed ? "Expand menu" : "Collapse menu"}</span>
        </button>
      </div>
      <div class="snv-sidebar-content">
        <div id="snvDesktopNavigation">${renderLinks()}</div>
      </div>
      <div class="snv-sidebar-footer">${logoutButton}</div>
    </aside>

    <aside class="offcanvas offcanvas-start snv-drawer d-xl-none"
           tabindex="-1"
           id="snvNavigation"
           aria-labelledby="snvNavigationLabel">
      <div class="offcanvas-header border-bottom">
        <h2 class="offcanvas-title h5 fw-bold mb-0" id="snvNavigationLabel">
          ${brand}
        </h2>
        <button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Close navigation menu"></button>
      </div>
      <div class="offcanvas-body d-flex flex-column">
        ${renderLinks(true)}
        <div class="mt-auto pt-3 border-top">${logoutButton}</div>
      </div>
    </aside>
  `;

  document.body.classList.add("has-snv-sidebar");
  document.body.classList.toggle("snv-sidebar-collapsed", sidebarCollapsed);

  const mainContent = document.querySelector("main");
  if (mainContent) {
    const headings = [...mainContent.querySelectorAll("h1, [data-page-section]")].filter(
      (heading) => !heading.closest(".d-none"),
    );

    headings.forEach((heading, index) => {
      if (heading.id) return;

      const baseId =
        heading.textContent
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "") || `page-section-${index + 1}`;
      let sectionId = baseId;
      let suffix = 2;

      while (document.getElementById(sectionId)) {
        sectionId = `${baseId}-${suffix}`;
        suffix += 1;
      }

      heading.id = sectionId;
    });

    if (headings.length > 1) {
      const pageNavigation = document.createElement("nav");
      pageNavigation.className = "snv-page-nav";
      pageNavigation.setAttribute("aria-label", "On this page");

      const navigationContent = document.createElement("div");
      navigationContent.className = "container snv-page-nav-content";

      const label = document.createElement("span");
      label.className = "snv-page-nav-label";
      label.textContent = "On this page";

      const links = document.createElement("div");
      links.className = "snv-page-nav-links";

      headings.forEach((heading) => {
        const link = document.createElement("a");
        link.href = `#${heading.id}`;
        link.textContent = heading.matches("h1")
          ? "Overview"
          : heading.textContent.trim();
        links.append(link);
      });

      navigationContent.append(label, links);
      pageNavigation.append(navigationContent);
      mainContent.before(pageNavigation);
    }
  }

  const sidebarToggle = document.querySelector("#snvSidebarToggle");
  sidebarToggle.addEventListener("click", () => {
    const collapsed = document.body.classList.toggle("snv-sidebar-collapsed");
    const label = collapsed ? "Expand" : "Collapse";

    sidebarToggle.setAttribute("aria-expanded", String(!collapsed));
    sidebarToggle.setAttribute("aria-label", `${label} sidebar`);
    sidebarToggle.title = `${label} sidebar`;
    sidebarToggle.querySelector("i").className = `bi ${
      collapsed ? "bi-chevron-bar-right" : "bi-chevron-bar-left"
    }`;
    sidebarToggle.querySelector(".snv-link-label").textContent =
      `${label} menu`;
    localStorage.setItem("snvSidebarCollapsed", String(collapsed));
  });

  document.querySelectorAll(".snv-logout").forEach((button) => {
    button.addEventListener("click", () => {
      localStorage.removeItem("token");
      window.location.href = "logIn.html";
    });
  });
}
