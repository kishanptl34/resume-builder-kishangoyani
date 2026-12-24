const STORAGE_KEY = "northstar-resume-draft-v2";

const templates = [
  { id: "classic", name: "Classic", description: "Timeless and balanced" },
  { id: "modern", name: "Modern", description: "Confident with a dark header" },
  { id: "executive", name: "Executive", description: "Refined, traditional style" },
  { id: "minimal", name: "Minimal", description: "Simple, clean, and focused" },
  { id: "creative", name: "Creative", description: "A fresh pop of colour" },
  { id: "compact", name: "Compact", description: "More room for your experience" },
  { id: "bold", name: "Bold", description: "Strong accents and structure" },
  { id: "elegant", name: "Elegant", description: "Polished with classic details" },
  { id: "technical", name: "Technical", description: "Crisp, modern blue accents" },
  { id: "column", name: "Column", description: "A distinctive editorial layout" }
];

const defaultDraft = () => ({
  template: "classic",
  name: "KISHANKUMAR GOYANI",
  headline: "",
  email: "",
  phone: "",
  city: "",
  province: "",
  website: "",
  locationNote: "",
  summary: "",
  skills: "",
  projects: "",
  certifications: "",
  languages: "",
  experience: [],
  education: []
});

const blankDraft = () => ({
  template: "classic",
  name: "",
  headline: "",
  email: "",
  phone: "",
  city: "",
  province: "",
  website: "",
  locationNote: "",
  summary: "",
  skills: "",
  projects: "",
  certifications: "",
  languages: "",
  experience: [],
  education: []
});

const experienceFields = [
  { key: "role", label: "Job title", placeholder: "e.g. Marketing Specialist" },
  { key: "company", label: "Company", placeholder: "e.g. Acme Inc." },
  { key: "location", label: "Location", placeholder: "e.g. Ottawa, ON" },
  { key: "dates", label: "Dates", placeholder: "e.g. Jan 2022 – Present" },
  { key: "achievements", label: "Key accomplishments", placeholder: "One accomplishment per line. Start with an action verb and include results where possible.", wide: true, multiline: true }
];

const educationFields = [
  { key: "program", label: "Degree or program", placeholder: "e.g. Bachelor of Commerce" },
  { key: "school", label: "School", placeholder: "e.g. University of Ottawa" },
  { key: "location", label: "Location", placeholder: "e.g. Ottawa, ON" },
  { key: "dates", label: "Dates", placeholder: "e.g. 2018 – 2022" },
  { key: "details", label: "Relevant details", placeholder: "e.g. Honours, relevant coursework", wide: true }
];

const form = document.querySelector("#resume-form");
const preview = document.querySelector("#resume-preview");
const saveStatus = document.querySelector("#save-status");
const completionCount = document.querySelector("#completion-count");
const templatePicker = document.querySelector("#template-picker");
const templateGrid = document.querySelector("#template-grid");
const resumeWorkspace = document.querySelector("#resume-workspace");
const useTemplateButton = document.querySelector("#use-template");
const templateSelection = document.querySelector("#template-selection");
let draft = loadDraft();
let saveTimer;
let hasStarted = false;
const selectedFields = new WeakSet();

function loadDraft() {
  const fresh = defaultDraft();
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return fresh;
    saveStatus.textContent = "Draft loaded from this browser";
    const parsed = JSON.parse(saved);
    for (const key of Object.keys(fresh)) {
      if (key === "experience" || key === "education") {
        const fields = key === "experience" ? experienceFields : educationFields;
        fresh[key] = Array.isArray(parsed[key])
          ? parsed[key].filter((entry) => entry && typeof entry === "object").map((entry) =>
            Object.fromEntries(fields.map(({ key: field }) => [field, typeof entry[field] === "string" ? entry[field] : ""])))
          : [];
      } else if (typeof parsed[key] === "string") {
        fresh[key] = parsed[key];
      }
    }
    if (!templates.some(({ id }) => id === fresh.template)) fresh.template = "classic";
  } catch (error) {
    console.error("Unable to read the saved resume draft.", error);
    saveStatus.textContent = "Could not read saved draft";
    return fresh;
  }
  return fresh;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"
  })[character]);
}

function renderInputs(section, entries, fields) {
  const container = document.querySelector(`#${section}-list`);
  container.innerHTML = entries.map((entry, index) => `
    <div class="entry-card">
      <div class="entry-card-head">
        <span>${section === "experience" ? `Position ${index + 1}` : `Education ${index + 1}`}</span>
        <button type="button" data-remove="${section}" data-index="${index}" aria-label="Remove ${section === "experience" ? "position" : "education"} ${index + 1}">Remove</button>
      </div>
      <div class="form-grid">
        ${fields.map((field) => `
          <label class="field${field.wide ? " field-wide" : ""}">${field.label}
            ${field.multiline
              ? `<textarea rows="3" data-section="${section}" data-index="${index}" data-entry-field="${field.key}" placeholder="${field.placeholder}">${escapeHtml(entry[field.key])}</textarea>`
              : `<input data-section="${section}" data-index="${index}" data-entry-field="${field.key}" value="${escapeHtml(entry[field.key])}" placeholder="${field.placeholder}">`}
          </label>`).join("")}
      </div>
    </div>`).join("");
}

function renderForm() {
  for (const [key, value] of Object.entries(draft)) {
    if (typeof value !== "string") continue;
    const field = form.elements.namedItem(key);
    if (field) field.value = value;
  }
  renderInputs("experience", draft.experience, experienceFields);
  renderInputs("education", draft.education, educationFields);
  updateCompletion();
}

function renderTemplateOptions() {
  templateGrid.innerHTML = templates.map(({ id, name, description }) => `
    <button class="template-card" type="button" data-template-choice="${id}" aria-pressed="${draft.template === id}">
      <span class="template-thumb" data-template="${id}" aria-hidden="true">
        <span class="thumb-header"><i></i><b></b><span></span></span>
        <span class="thumb-content">
          <i></i><i></i><i></i>
          <b></b><i></i><i></i>
          <b></b><i></i><i></i>
        </span>
      </span>
      <span class="template-card-copy">
        <strong>${name}</strong>
        <span>${description}</span>
      </span>
      <span class="template-check" aria-hidden="true">✓</span>
    </button>`).join("");
  const selected = templates.find(({ id }) => id === draft.template) || templates[0];
  templateSelection.textContent = `Selected: ${selected.name}`;
}

function selectTemplate(templateId) {
  if (!templates.some(({ id }) => id === templateId)) return;
  draft.template = templateId;
  renderTemplateOptions();
  renderPreview();
  saveStatus.textContent = "Saving draft…";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveDraft, 250);
}

function toggleTemplatePicker(show) {
  templatePicker.hidden = !show;
  if (hasStarted) {
    templatePicker.querySelector(".eyebrow").textContent = "CHOOSE A NEW LOOK";
    templatePicker.querySelector("h2").textContent = "Change your resume design";
    templatePicker.querySelector(".template-intro").textContent = "Choose another style. Your resume content will stay just as it is.";
    useTemplateButton.innerHTML = "Apply this design <span aria-hidden=\"true\">→</span>";
  }
}

function text(value) {
  return escapeHtml(value.trim());
}

function contactLink(value, kind) {
  const safeText = text(value);
  if (!safeText) return "";
  const href = kind === "email" ? `mailto:${safeText}`
    : kind === "phone" ? `tel:${safeText.replace(/[^\d+]/g, "")}`
      : /^https?:\/\//i.test(value.trim()) ? value.trim() : `https://${value.trim()}`;
  return `<a href="${escapeHtml(href)}">${safeText}</a>`;
}

function renderExperience(entry) {
  const lines = entry.achievements.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const subtitle = [entry.company, entry.location].map(text).filter(Boolean).join(" · ");
  return `<div class="resume-entry">
    <div class="resume-entry-top"><span class="resume-entry-title">${text(entry.role) || "Job title"}</span><span class="resume-entry-dates">${text(entry.dates)}</span></div>
    ${subtitle ? `<p class="resume-entry-subtitle">${subtitle}</p>` : ""}
    ${lines.length ? `<ul>${lines.map((line) => `<li>${text(line)}</li>`).join("")}</ul>` : ""}
  </div>`;
}

function renderEducation(entry) {
  const subtitle = [entry.school, entry.location].map(text).filter(Boolean).join(" · ");
  return `<div class="resume-entry">
    <div class="resume-entry-top"><span class="resume-entry-title">${text(entry.program) || "Degree or program"}</span><span class="resume-entry-dates">${text(entry.dates)}</span></div>
    ${subtitle ? `<p class="resume-entry-subtitle">${subtitle}</p>` : ""}
    ${text(entry.details) ? `<p>${text(entry.details)}</p>` : ""}
  </div>`;
}

function splitSkills(value) {
  const skills = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < value.length; index += 1) {
    if (value[index] === "(") depth += 1;
    else if (value[index] === ")") depth = Math.max(0, depth - 1);
    else if (value[index] === "," && depth === 0) {
      skills.push(value.slice(start, index).trim());
      start = index + 1;
    }
  }
  skills.push(value.slice(start).trim());
  return skills.filter(Boolean);
}

function renderPreview() {
  preview.dataset.template = draft.template;
  const fullName = text(draft.name) || "Your Name";
  const provinceCodes = {
    Alberta: "AB", "British Columbia": "BC", Manitoba: "MB", "New Brunswick": "NB",
    "Newfoundland and Labrador": "NL", "Northwest Territories": "NT", "Nova Scotia": "NS",
    Nunavut: "NU", Ontario: "ON", "Prince Edward Island": "PE", Quebec: "QC",
    Saskatchewan: "SK", Yukon: "YT"
  };
  const location = [text(draft.city), provinceCodes[draft.province] || text(draft.province)].filter(Boolean).join(", ");
  const contact = [
    [location, text(draft.locationNote)].filter(Boolean).join(" · "),
    contactLink(draft.email, "email"),
    contactLink(draft.phone, "phone"),
    contactLink(draft.website, "website")
  ].filter(Boolean);
  const skills = splitSkills(draft.skills);
  const projects = draft.projects.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  const extraSections = [
    ["Certifications", draft.certifications],
    ["Languages", draft.languages]
  ].filter(([, value]) => value.trim());

  preview.innerHTML = `
    <header class="resume-header">
      <h2 class="resume-name">${fullName}</h2>
      ${text(draft.headline) ? `<p class="resume-headline">${text(draft.headline)}</p>` : ""}
      ${contact.length ? `<div class="resume-contact">${contact.map((item) => `<span>${item}</span>`).join("")}</div>` : ""}
    </header>
    ${draft.summary.trim() ? `<section class="resume-section" data-resume-section="summary"><h3>Professional Summary</h3><p>${text(draft.summary)}</p></section>` : ""}
    ${skills.length ? `<section class="resume-section" data-resume-section="skills"><h3>Skills</h3><div class="skills-list">${skills.map((skill) => `<span class="skill-chip">${text(skill)}</span>`).join("")}</div></section>` : ""}
    ${draft.experience.length ? `<section class="resume-section" data-resume-section="experience"><h3>Work Experience</h3>${draft.experience.map(renderExperience).join("")}</section>` : ""}
    ${projects.length ? `<section class="resume-section" data-resume-section="projects"><h3>Selected Projects</h3>${projects.map(renderProject).join("")}</section>` : ""}
    ${draft.education.length ? `<section class="resume-section" data-resume-section="education"><h3>Education</h3>${draft.education.map(renderEducation).join("")}</section>` : ""}
    ${extraSections.map(([heading, value]) => `<section class="resume-section" data-resume-section="extra"><h3>${heading}</h3><p>${text(value)}</p></section>`).join("")}
  `;
}

function renderProject(project) {
  const separator = project.indexOf(":");
  const title = separator === -1 ? project : project.slice(0, separator).trim();
  const details = separator === -1 ? "" : project.slice(separator + 1).trim();
  return `<div class="resume-entry"><span class="resume-entry-title">${text(title)}</span>${details ? `<p>${text(details)}</p>` : ""}</div>`;
}

function updateCompletion() {
  const sections = [
    draft.name.trim() && draft.email.trim(),
    draft.summary.trim(),
    draft.experience.some((entry) => entry.role.trim() || entry.company.trim()),
    draft.education.some((entry) => entry.program.trim() || entry.school.trim())
  ];
  const completed = sections.filter(Boolean).length;
  completionCount.textContent = `${completed} of 4 sections`;
}

function saveDraft() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    saveStatus.textContent = "Draft saved on this device";
  } catch (error) {
    console.error("Unable to save the resume draft.", error);
    saveStatus.textContent = "Could not save draft";
  }
}

function updateDraftFromInput(target) {
  if (target.dataset.field) {
    draft[target.dataset.field] = target.value;
  } else if (target.dataset.section) {
    const entries = draft[target.dataset.section];
    const entry = entries[Number(target.dataset.index)];
    if (entry) entry[target.dataset.entryField] = target.value;
  }
  renderPreview();
  updateCompletion();
  saveStatus.textContent = "Saving draft…";
  clearTimeout(saveTimer);
  saveTimer = setTimeout(saveDraft, 250);
}

window.addEventListener("pagehide", () => {
  if (!saveTimer) return;
  clearTimeout(saveTimer);
  saveTimer = undefined;
  saveDraft();
});

form.addEventListener("focusin", (event) => {
  const field = event.target;
  if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement)
    || !field.value || selectedFields.has(field)) return;
  field.select();
  selectedFields.add(field);
});

form.addEventListener("input", (event) => updateDraftFromInput(event.target));
form.addEventListener("change", (event) => updateDraftFromInput(event.target));

document.querySelector("#experience-list").addEventListener("click", handleRemove);
document.querySelector("#education-list").addEventListener("click", handleRemove);

function handleRemove(event) {
  const button = event.target.closest("[data-remove]");
  if (!button) return;
  draft[button.dataset.remove].splice(Number(button.dataset.index), 1);
  renderForm();
  renderPreview();
  saveDraft();
}

document.querySelector("#add-experience").addEventListener("click", () => {
  draft.experience.push({ role: "", company: "", location: "", dates: "", achievements: "" });
  renderInputs("experience", draft.experience, experienceFields);
  renderPreview();
  saveDraft();
  document.querySelector("#experience-list input")?.focus();
});

document.querySelector("#add-education").addEventListener("click", () => {
  draft.education.push({ program: "", school: "", location: "", dates: "", details: "" });
  renderInputs("education", draft.education, educationFields);
  renderPreview();
  saveDraft();
  document.querySelector("#education-list input")?.focus();
});

function generateResume() {
  renderPreview();
  const printWindow = window.open("", "_blank");
  if (!printWindow) {
    saveStatus.textContent = "Allow pop-ups to generate your resume PDF";
    return;
  }

  const styles = Array.from(document.styleSheets)
    .map((sheet) => Array.from(sheet.cssRules).map((rule) => rule.cssText).join("\n"))
    .join("\n");
  const printDocument = `<!doctype html>
    <html lang="en-CA">
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Resume</title>
        <style>${styles}</style>
      </head>
      <body>
        <main>
          <div class="workspace">
            <aside class="preview-panel">
              <div class="paper-wrap">${preview.outerHTML}</div>
            </aside>
          </div>
        </main>
      </body>
    </html>`;

  printWindow.addEventListener("afterprint", () => printWindow.close(), { once: true });
  printWindow.document.open();
  printWindow.document.write(printDocument);
  printWindow.document.close();
  printWindow.focus();
  printWindow.print();
}

document.querySelector("#print-resume").addEventListener("click", generateResume);
document.querySelector("#generate-resume").addEventListener("click", generateResume);

templateGrid.addEventListener("click", (event) => {
  const card = event.target.closest("[data-template-choice]");
  if (card) selectTemplate(card.dataset.templateChoice);
});

useTemplateButton.addEventListener("click", () => {
  hasStarted = true;
  toggleTemplatePicker(false);
  resumeWorkspace.hidden = false;
  resumeWorkspace.scrollIntoView({ behavior: "smooth", block: "start" });
});

document.querySelector("#change-template").addEventListener("click", () => {
  toggleTemplatePicker(true);
  templatePicker.scrollIntoView({ behavior: "smooth", block: "start" });
});

document.querySelector("#clear-draft").addEventListener("click", () => {
  if (!window.confirm("Clear this resume and remove its saved draft from this browser?")) return;
  clearTimeout(saveTimer);
  draft = blankDraft();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(draft));
    saveStatus.textContent = "Draft cleared";
  } catch (error) {
    console.error("Unable to clear the saved resume draft.", error);
    saveStatus.textContent = "Could not clear saved draft";
  }
  renderTemplateOptions();
  renderForm();
  renderPreview();
});

renderTemplateOptions();
renderForm();
renderPreview();
