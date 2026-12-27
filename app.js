import { profile, archived } from "./profile.js";

const skillList = document.querySelector("#skills-list");
const featuredProjects = document.querySelector("#featured-projects");
const archiveList = document.querySelector("#archive-list");
let world;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function repositoryLink(project, cssClass, text) {
  const link = element("a", cssClass, text);
  link.href = `${profile.github}/${project.repository}`;
  link.target = "_blank";
  link.rel = "noopener";
  return link;
}

function marker(cssClass, text) {
  const span = element("span", cssClass, text);
  span.setAttribute("aria-hidden", "true");
  return span;
}

function updateSkillScene() {
  const index = [...skillList.children].findIndex(details => details.open);
  world?.selectSkill(index);
}

for (const skill of profile.skills) {
  const details = element("details", "skill");
  details.name = "technical-skills";
  const title = element("summary", "skill-title", skill.title);
  title.append(marker("skill-toggle"));
  details.append(title);
  if (skill.groups) {
    const groups = element("dl", "skill-body skill-groups");
    for (const group of skill.groups) {
      groups.append(element("dt", "", group.title), element("dd", "", group.items.join(" · ")));
    }
    details.append(groups);
  } else {
    details.append(element("p", "skill-body", skill.items.join(" · ")));
  }
  details.addEventListener("toggle", updateSkillScene);
  skillList.append(details);
}

const featured = profile.projects.filter(project => project.scene);

for (const project of featured) {
  const section = element("section", "chapter project-chapter");
  section.id = project.id;
  section.dataset.stage = project.scene;
  section.setAttribute("aria-labelledby", `title-${project.id}`);

  const shell = element("div", "shell");
  const content = element("div", "chapter-copy");
  const heading = element("h2");
  heading.id = `title-${project.id}`;
  const words = project.title.split(/(?=[A-Z])/);
  const last = words.pop();
  heading.append(words.join(""), element("em", "", last + "."));

  const points = element("ul", "project-points");
  points.append(...project.points.map(point => element("li", "", point)));
  const details = element("details", "implementation");
  const summary = element("summary", "skill-title", "How it works");
  summary.append(marker("skill-toggle"));
  details.append(summary, points);
  const actions = element("div", "actions");
  const source = repositoryLink(project, "text-action", "View on GitHub");
  source.setAttribute("aria-label", `View ${project.title} source on GitHub`);
  source.append(marker("", "↗"));
  actions.append(source);

  const projectNav = element("nav", "project-nav");
  projectNav.setAttribute("aria-label", "Featured projects");
  for (const related of featured) {
    const link = element("a", "", related.title);
    link.href = `#${related.id}`;
    if (related === project) link.setAttribute("aria-current", "location");
    projectNav.append(link);
  }

  content.append(element("p", "eyebrow", project.category), heading, element("p", "intro", project.summary),
    element("p", "technology", project.tags.join(" · ")), details, actions, projectNav);
  shell.append(content);
  section.append(shell);
  featuredProjects.append(section);
}

for (const [index, project] of archived.entries()) {
  const listItem = element("li");
  const link = repositoryLink(project);
  link.addEventListener("pointerenter", () => world?.selectProject(index));
  link.addEventListener("focus", () => world?.selectProject(index));
  link.addEventListener("blur", () => world?.selectProject(-1));
  link.append(element("span", "", project.title), element("span", "archive-language", project.language), marker("archive-arrow", "↗"));
  listItem.append(link);
  archiveList.append(listItem);
}
archiveList.addEventListener("pointerleave", () => world?.selectProject(-1));

const menu = document.querySelector("#navigation");
const narrowHeader = matchMedia("(max-width: 740px)");
function syncMenu() {
  if (narrowHeader.matches) menu.setAttribute("popover", "auto");
  else menu.removeAttribute("popover");
}
syncMenu();
narrowHeader.addEventListener("change", syncMenu);
menu.addEventListener("click", event => {
  if (event.target.closest("a") && menu.hasAttribute("popover")) menu.hidePopover();
});

const copyEmail = document.querySelector("#copy-email");
const email = document.querySelector(".email");
let copyReset;
copyEmail.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(email.href.slice("mailto:".length));
    copyEmail.textContent = "Copied!";
  } catch {
    window.getSelection().selectAllChildren(email.firstChild);
    copyEmail.textContent = "Email selected";
  }
  clearTimeout(copyReset);
  copyReset = setTimeout(() => { copyEmail.textContent = "Copy email"; }, 2300);
});

const navigation = [...menu.querySelectorAll("a")];
const sections = navigation.map(link => document.querySelector(link.hash));
let scheduled = false;

function updateNavigation() {
  scheduled = false;
  let selected = -1;
  for (const [index, section] of sections.entries()) {
    if (section.getBoundingClientRect().top <= Math.min(innerHeight * .26, 200)) selected = index;
  }
  for (const [index, link] of navigation.entries()) {
    if (index === selected) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
  const scrollable = document.documentElement.scrollHeight - innerHeight;
  document.documentElement.style.setProperty("--reading-progress", String(scrollable > 0 ? scrollY / scrollable : 0));
}

function scheduleNavigation() {
  if (scheduled) return;
  scheduled = true;
  requestAnimationFrame(updateNavigation);
}

window.addEventListener("scroll", scheduleNavigation, { passive: true });
window.addEventListener("resize", scheduleNavigation, { passive: true });
new ResizeObserver(scheduleNavigation).observe(document.querySelector("main"));
scheduleNavigation();

import("./scenes.js").then(({ mountWorld }) => {
  world = mountWorld(document.querySelector("#world"), document.querySelectorAll("[data-stage]"));
  updateSkillScene();
}).catch(error => {
  console.warn("3D backdrop unavailable", error);
});
