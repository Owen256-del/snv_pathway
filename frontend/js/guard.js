const token = localStorage.getItem("token"); // Retrieve the token from local storage

if (!token) {
  window.location.href = "logIn.html"; // Redirect to login page if token is not found
} else {
  try {
    const payload = token.split(".")[1];
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")));
    const role = typeof claims.role === "string" ? claims.role.toLowerCase() : null;
    const currentPage = window.location.pathname.split("/").pop();
    const alumniPages = ["alumni.html", "alumni-profile.html", "alumni-mentorship.html"];

    if (role === "alumni" && !alumniPages.includes(currentPage)) {
      window.location.replace("alumni.html");
    } else if (role !== "alumni" && ["alumni-profile.html", "alumni-mentorship.html"].includes(currentPage)) {
      window.location.replace("dashboard.html");
    }
  } catch (error) {
    console.error("Could not validate the session role.", error);
  }
}
