let cachedPortfolioData = null;
let activeProjectFilter = "All";

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function toParagraphHtml(blockText) {
  const text = (blockText || "").trim();
  if (!text) {
    return "<p></p>";
  }

  return text
    .split(/\n\s*\n/)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

async function getPortfolioData() {
  if (cachedPortfolioData) {
    return cachedPortfolioData;
  }

  const response = await fetch("./data.json");
  if (!response.ok) {
    throw new Error(`Failed to load data.json (${response.status})`);
  }

  cachedPortfolioData = await response.json();
  return cachedPortfolioData;
}

function attachProjectToggleBehavior(panel, triggerButton) {
  const isExpanded = triggerButton.getAttribute("aria-expanded") === "true";
  if (isExpanded) {
    panel.style.maxHeight = "0px";
    triggerButton.setAttribute("aria-expanded", "false");
    return;
  }

  panel.style.maxHeight = `${panel.scrollHeight}px`;
  triggerButton.setAttribute("aria-expanded", "true");
}

function createProjectCard(project, index) {
  const article = document.createElement("article");
  article.className = "project";

  const panelId = `project-panel-${index}`;
  const summaryBtn = document.createElement("button");
  summaryBtn.type = "button";
  summaryBtn.className = "project-summary";
  summaryBtn.setAttribute("aria-expanded", "false");
  summaryBtn.setAttribute("aria-controls", panelId);
  summaryBtn.innerHTML = `
    <p class="project-category">${escapeHtml(project.category)}</p>
    <h3>${escapeHtml(project.title)}</h3>
    <p><span class="label">Problem</span>${escapeHtml(project.problem)}</p>
  `;

  const panel = document.createElement("div");
  panel.className = "project-panel";
  panel.id = panelId;
  panel.innerHTML = `
    <div class="project-panel-inner">
      <div class="detail">
        <h4>Technical Breakdown</h4>
        ${toParagraphHtml(`${project.approach}\n\n${project.insight}`)}
      </div>
      <div class="detail">
        <h4>Design Decisions</h4>
        ${toParagraphHtml(project.decisions)}
      </div>
      <div class="detail">
        <h4>Limitations</h4>
        ${toParagraphHtml(project.limitations)}
      </div>
      <div class="detail">
        <h4>Future Work</h4>
        ${toParagraphHtml(project.future)}
      </div>
      <div class="detail">
        <a class="github-btn" href="${escapeHtml(project.repo)}" target="_blank" rel="noreferrer">GitHub</a>
      </div>
    </div>
  `;

  summaryBtn.addEventListener("click", () => {
    attachProjectToggleBehavior(panel, summaryBtn);
  });

  summaryBtn.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      attachProjectToggleBehavior(panel, summaryBtn);
    }
  });

  article.append(summaryBtn, panel);
  return article;
}

function renderProjects(data) {
  const projectsList = document.getElementById("projects-list");
  projectsList.innerHTML = "";

  const visibleProjects =
    activeProjectFilter === "All"
      ? data.projects
      : data.projects.filter((project) => project.category === activeProjectFilter);

  visibleProjects.forEach((project, index) => {
    projectsList.appendChild(createProjectCard(project, index));
  });
}

function bindProjectFilters(data) {
  const filterButtons = document.querySelectorAll(".filter-btn");
  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeProjectFilter = button.dataset.filter;
      filterButtons.forEach((btn) => btn.classList.remove("is-active"));
      button.classList.add("is-active");
      renderProjects(data);
    });
  });
}

function renderFeaturedInvestigation(data) {
  const featuredProject = data.projects.find(
    (project) => project.title === "Quantum Noise Diagnosis Tool"
  );
  if (!featuredProject) {
    return;
  }

  document.getElementById("featured-title").textContent = featuredProject.title;
  document.getElementById("featured-overview").innerHTML = toParagraphHtml(
    featuredProject.featuredNarrative || featuredProject.insight
  );

  const featuredContent = document.getElementById("featured-content");
  featuredContent.innerHTML = `
    <div class="featured-block">
      <h4>Problem</h4>
      ${toParagraphHtml(featuredProject.problem)}
    </div>
    <div class="featured-block">
      <h4>Reasoning Narrative</h4>
      ${toParagraphHtml(`${featuredProject.insight}\n\n${featuredProject.decisions}`)}
    </div>
    <div class="featured-block">
      <h4>Limitations</h4>
      ${toParagraphHtml(featuredProject.limitations)}
    </div>
    <div class="featured-block">
      <h4>Future Research Direction</h4>
      ${toParagraphHtml(featuredProject.future)}
    </div>
  `;

  const toggleButton = document.getElementById("featured-toggle");
  const panel = document.getElementById("featured-panel");
  toggleButton.addEventListener("click", () => {
    const isExpanded = toggleButton.getAttribute("aria-expanded") === "true";
    if (isExpanded) {
      panel.style.maxHeight = "0px";
      toggleButton.setAttribute("aria-expanded", "false");
      return;
    }

    panel.style.maxHeight = `${panel.scrollHeight}px`;
    toggleButton.setAttribute("aria-expanded", "true");
  });
}

function renderPortfolio(data) {
  document.getElementById("name").textContent = data.person.name;
  document.getElementById("role").textContent = data.person.role;
  document.getElementById("tagline").textContent = data.hero.tagline;
  document.getElementById("intro").textContent = data.hero.intro;

  const researchList = document.getElementById("research-list");
  researchList.innerHTML = "";
  data.researchInterests.forEach((interest) => {
    const li = document.createElement("li");
    li.textContent = interest;
    researchList.appendChild(li);
  });

  const trajectoryList = document.getElementById("trajectory-list");
  trajectoryList.innerHTML = "";
  data.learningTrajectory.forEach((step) => {
    const li = document.createElement("li");
    li.innerHTML = `<span class="timeline-step">${escapeHtml(step)}</span>`;
    trajectoryList.appendChild(li);
  });

  renderFeaturedInvestigation(data);
  renderProjects(data);
  bindProjectFilters(data);

  const educationCard = document.getElementById("education-card");
  educationCard.innerHTML = `
    <h3>${escapeHtml(data.education.institution)}</h3>
    <p>${escapeHtml(data.education.degree)}</p>
  `;

  const certificationsList = document.getElementById("certifications-list");
  certificationsList.innerHTML = "";
  data.certifications.forEach((certification) => {
    const li = document.createElement("li");
    li.textContent = certification;
    certificationsList.appendChild(li);
  });

  document.getElementById("philosophy-text").textContent = data.philosophy;

  const contactList = document.getElementById("contact-list");
  contactList.innerHTML = "";
  data.contact.forEach((item) => {
    const li = document.createElement("li");
    li.innerHTML = `<a href="${escapeHtml(item.url)}" target="_blank" rel="noreferrer">${escapeHtml(item.label)}</a>`;
    contactList.appendChild(li);
  });
}

async function loadPortfolio() {
  try {
    const data = await getPortfolioData();
    renderPortfolio(data);
  } catch (error) {
    const app = document.getElementById("app");
    app.innerHTML = `<section class="section"><h2>Data Load Error</h2><p>${error.message}</p></section>`;
  }
}

loadPortfolio();
