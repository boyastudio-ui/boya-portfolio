const allProjects = [
  { title: "Calendar", client: "HP Indigo", category: "Editorial Design", image: "assets/hp-calendar.jpg", description: "עיצוב לוח שנה עבור HP Indigo.", url: "hp-calendar.html", tags: ["מיתוג", "דפוס"] },
  { title: "Inspirational journey", client: "HP Indigo", category: "Creative", image: "assets/hp-nonstop.jpg", description: "סרטון השראה לשפה החזותית של HP Indigo.", url: "hp-nonstop.html", tags: ["מיתוג", "דיגיטל", "AI"] },
  { title: "HP Champions", client: "HP Indigo", category: "Event Branding", image: "assets/hp-champions.jpg", description: "מיתוג חוויית מנהיגות עבור HP Indigo.", url: "hp-champions.html", tags: ["מיתוג", "מיתוג אירוע", "דפוס"] },
  { title: "HP MG2", client: "HP Industrial Print", category: "Branding", image: "assets/hp-mg2.jpg", description: "שפה חזותית למנהיגות עבור HP Industrial Print.", url: "hp-mg2.html", tags: ["מיתוג", "מיתוג אירוע", "דיגיטל", "דפוס"] },
  { title: "Ceragon Solutions Brief", client: "Ceragon Networks", category: "Editorial Design", image: "assets/ceragon-solutions.jpg", description: "עיצוב סדרת מסמכי פתרונות לחברת סרגון.", url: "ceragon-solutions.html", tags: ["דיגיטל", "קמפיין"] },
  { title: "Cerapoly game", client: "Ceragon Networks", category: "Game Design", image: "assets/cerapoly.jpg", description: "משחק לכנס של חברת סרגון.", url: "cerapoly.html", tags: ["מיתוג אירוע", "דפוס"] },
  { title: "Redefine the desert", client: "Redefine Meat", category: "Event Branding", image: "assets/redefinemeat.jpg", description: "מיתוג נופש חברה במדבר עבור רידיפיין מיט.", url: "redefinemeat.html", tags: ["מיתוג", "מיתוג אירוע", "דפוס", "שירותי מיתוג לחברות הפקה"] },
  { title: "גיוס מתמחים", client: "Goldfarb Seligman", category: "Recruitment Campaign", image: "assets/goldfarb.jpg", description: "קמפיין גיוס מתמחים בסגנון פופ ארט לגולדפרב זליגמן.", url: "goldfarb.html", tags: ["קמפיין"] },
  { title: "Goldfarb Seligman", client: "Goldfarb Seligman", category: "Recruitment Campaign", image: "assets/goldfarb-seligman.jpg", description: "מיתוג קמפיין גיוס המתמחים של גולדפרב זליגמן.", url: "goldfarb-seligman.html", tags: ["מיתוג", "דפוס", "קמפיין"] },
  { title: "Celebrating peace of mind", client: "Essence", category: "Brand Identity", image: "assets/essence.jpg", description: "זהות מותגית של רוגע, איזון וצבעוניות רכה.", url: "essence.html", tags: ["מיתוג אירוע", "דיגיטל", "דפוס", "שירותי מיתוג לחברות הפקה"] },
  { title: "השקת מותג פרימיום", client: "אגד הסעים תיור ונופש", category: "Brand Campaign", image: "assets/eged.jpg", description: "קמפיין מותג וקו חזותי חדש לחברה התחבורתית.", url: "eged.html", tags: ["מיתוג", "קמפיין"] },
  { title: "Uvication", client: "UVeye", category: "Event Branding", image: "assets/uveye.jpg", description: "מיתוג חופשה בצפון עבור UVeye.", url: "uveye.html", tags: ["מיתוג", "מיתוג אירוע", "דיגיטל", "דפוס", "שירותי מיתוג לחברות הפקה"] },
  { title: "Blue Snap takes Athens", client: "Blue Snap", category: "Event Branding", image: "assets/athens.jpg", description: "מיתוג חופשה באתונה עבור בלו סנאפ.", url: "athens.html", tags: ["מיתוג", "מיתוג אירוע", "דיגיטל", "דפוס", "שירותי מיתוג לחברות הפקה"] },
  { title: "WOW Album template", client: "WOW", category: "Editorial Design", image: "assets/wow.jpg", description: "עיצוב תבנית אלבום בהתאמה אישית.", url: "wow.html", tags: ["מיתוג", "דיגיטל"] },
  { title: "WOW Calendar template", client: "WOW", category: "Editorial Design", image: "assets/wow-calendar.jpg", description: "עיצוב תבנית לוח שנה משפחתי.", url: "wow-calendar.html", tags: ["מיתוג", "דיגיטל"] },
  { title: "WOW Book template", client: "WOW", category: "Editorial Design", image: "assets/wow-book.jpg", description: "עיצוב תבניות למחברות בהתאמה אישית.", url: "wow-book.html", tags: ["מיתוג", "דיגיטל"] },
  { title: "כנס החינוך חולון", client: "עיריית חולון", category: "Event Branding", image: "assets/holon-education.jpg", description: "מיתוג כנס החינוך השנתי של עיריית חולון.", url: "holon-education.html", tags: ["מיתוג", "מיתוג אירוע", "דיגיטל", "דפוס", "שירותי מיתוג לחברות הפקה"] },
  { title: "Rayzone", client: "Rayzone Group", category: "Event Branding", image: "assets/rayzone.jpg", description: "מיתוג חופשה ברודוס לרייזון גרופ.", url: "rayzone.html", tags: ["מיתוג", "מיתוג אירוע", "דיגיטל", "דפוס"] },
  { title: "להב", client: "LAHAV C.R.O", category: "Brand Identity", image: "assets/lahav.jpg", description: "זהות מותגית ללהב שירותים פרה קליניים.", url: "lahav.html", tags: ["מיתוג", "דיגיטל", "AI", "דפוס"] },
  { title: "קמפיין מעצבים", client: "קמחי תאורה", category: "Sale Campaign", image: "assets/kimchi.jpg", description: "קמפיין מבצע המעצבים הגדול של קמחי תאורה.", url: "kimchi.html", tags: ["קמפיין"] },
  { title: "מיתוג ואתר", client: "עמנואל - פיננסים | פנסיה | ביטוח", category: "Brand Identity", image: "assets/emanuel.jpg", video: "01_emanuel/cover%20v_web.mp4", description: "זהות מותג וספר מותג לעמנואל, פיננסים, פנסיה וביטוח.", url: "emanuel.html", tags: ["מיתוג", "דיגיטל", "דפוס", "אתר"] },
  { title: "מיתוג", client: "מתוקתקים - קונדיטוריה מתוקה", category: "Brand Identity", image: "assets/metoktakim.jpg", description: "מיתוג קונדיטוריה בצבעי ורוד ושוקולד.", url: "metoktakim.html", tags: ["מיתוג", "דיגיטל", "דפוס"] },
  { title: "אפונים", client: "אפונים - סטודיו צילום", category: "Brand Identity", image: "assets/afunim.jpg", description: "מיתוג מותג מוצרי תינוקות, רגעים של אושר.", url: "afunim.html", tags: ["מיתוג", "דיגיטל", "דפוס"] },
  { title: "אופטיקה הלפרין כנס מותגים", client: "אופטיקה הלפרין", category: "Event Branding", image: "assets/optica-brands.jpg", description: "מיתוג כנס המותגים של אופטיקה הלפרין.", url: "optica-brands.html", tags: ["מיתוג", "מיתוג אירוע"] },
  { title: "אופטיקה הלפרין", client: "אופטיקה הלפרין", category: "Branding", image: "assets/optica.jpg", description: "שפה חזותית למותגי הבית של אופטיקה הלפרין.", url: "optica.html", tags: ["מיתוג", "דיגיטל", "דפוס", "קמפיין"] },
  { title: "אפליקציה", client: "הום סנטר", category: "Digital", image: "assets/homecenter-app.jpg", description: "שפה חזותית לקופונים באפליקציית הום סנטר.", url: "homecenter-app.html", tags: ["דיגיטל", "קמפיין"] },
  { title: "קמפיין אתר המתנות", client: "הום סנטר", category: "Digital", image: "assets/homecenter-gift.jpg", description: "עיצוב פלטפורמת מתנות לארגונים של הום סנטר.", url: "homecenter-gift.html", tags: ["דיגיטל", "קמפיין", "אתר"] },
  { title: "קמפיין תיירות", client: "הום סנטר", category: "Digital", image: "assets/homecenter-travel.jpg", description: "שפה חזותית למוצרי נסיעות של הום סנטר.", url: "homecenter-travel.html", tags: ["דיגיטל", "קמפיין"] },
  { title: "Discount", client: "בנק דיסקונט", category: "Event Branding", image: "assets/discount.jpg", description: "מיתוג אירוע לחטיבת הטכנולוגיות של דיסקונט.", url: "discount.html", hidden: true, tags: ["מיתוג", "מיתוג אירוע"] },
  { title: "Enlight", client: "Enlight", category: "Event Branding", image: "assets/enlight.jpg", description: "מיתוג טקס חנוכת חוות הרוח עמק הבכא.", url: "enlight.html", hidden: true, tags: ["מיתוג", "מיתוג אירוע"] },
  { title: "דיסקונט חדשות השנה", client: "בנק דיסקונט", category: "Event Branding", image: "assets/discount-news.jpg", description: "מיתוג כנס וירטואלי לחטיבה הבנקאית של דיסקונט.", url: "discount-news.html", hidden: true, tags: ["מיתוג", "מיתוג אירוע"] },
  { title: "דיסקונט מקשיבים לומדים משנים", client: "בנק דיסקונט", category: "Branding", image: "assets/discount-hr.jpg", description: "שפה חזותית למקשיבים, לומדים, משנים בדיסקונט.", url: "discount-hr.html", hidden: true, tags: ["מיתוג"] },
  { title: "דיסקונט היכל התהילה", client: "בנק דיסקונט", category: "Event Branding", image: "assets/discount-hall.jpg", description: "מיתוג אירוע מצטייני החטיבה הבנקאית של דיסקונט.", url: "discount-hall.html", hidden: true, tags: ["מיתוג", "מיתוג אירוע"] },
  { title: "Veridis", client: "Veridis Environment", category: "Event Branding", image: "assets/veridis.jpg", description: "מיתוג טקס חניכת מפעל המיון בעפולה.", url: "veridis.html", hidden: true, tags: ["מיתוג", "מיתוג אירוע"] }
];
const projects = allProjects.filter(project => !project.hidden);

const themeToggle = document.querySelector(".theme-toggle");
const savedTheme = localStorage.getItem("boya-theme");
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
const initialTheme = savedTheme || (prefersDark ? "dark" : "light");

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const isDark = theme === "dark";
  themeToggle.setAttribute("aria-pressed", String(isDark));
  themeToggle.setAttribute("aria-label", isDark ? "מעבר למצב בהיר" : "מעבר למצב כהה");
  localStorage.setItem("boya-theme", theme);
}

setTheme(initialTheme);
themeToggle.addEventListener("click", () => {
  setTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
});

const siteMenu = document.querySelector("#siteMenu");
const pageTransition = document.querySelector(".page-transition");
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const transitionColors = ["#f05171", "#ff9f14", "#f8015c", "#73c2d0"];

const caseCover = document.querySelector(".case-cover");
if (caseCover) {
  const egedProject = document.querySelector(".eged-project");
  const lahavProject = document.querySelector(".lahav-project");
  const galleryItems = [
    ...document.querySelectorAll(".case-gallery > :not(.case-story):not(.uveye-morning)"),
    ...document.querySelectorAll(".uveye-opening-row")
  ];
  let framePending = false;
  const updateCaseMotion = () => {
    const galleryScales = galleryItems.map(item => {
      const rect = item.getBoundingClientRect();
      const top = rect.top - (item.offsetHeight - rect.height) / 2;
      const lahavOpeningGroup = item.matches(".lahav-opening-row");
      const openingGroup = item.matches(".uveye-opening-row") || lahavOpeningGroup;
      const initialGroupScale = lahavProject ? (lahavOpeningGroup ? .9 : 1) : openingGroup ? .9 : egedProject ? .95 : .8;
      const revealDistance = window.innerHeight * (openingGroup ? .45 : egedProject ? .24 : .8);
      const reveal = Math.max(0, Math.min(1, (window.innerHeight - top) / revealDistance));
      return initialGroupScale + (1 - initialGroupScale) * reveal;
    });
    galleryItems.forEach((item, index) => {
      item.style.setProperty("--case-gallery-scale", galleryScales[index]);
    });
    framePending = false;
  };
  const requestCaseUpdate = () => {
    if (!framePending) {
      framePending = true;
      requestAnimationFrame(updateCaseMotion);
    }
  };
  document.body.classList.add("case-motion");
  updateCaseMotion();
  window.addEventListener("scroll", requestCaseUpdate, { passive: true });
  window.addEventListener("resize", requestCaseUpdate);
}

function shouldAnimateNavigation(event) {
  return event.button === 0 && !reduceMotion.matches &&
    !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

async function coverPage() {
  const previousColor = sessionStorage.getItem("boya-transition-color");
  const nextColor = transitionColors[(transitionColors.indexOf(previousColor) + 1) % transitionColors.length];
  sessionStorage.setItem("boya-transition-color", nextColor);
  pageTransition.style.backgroundColor = nextColor;
  pageTransition.hidden = false;
  const cover = pageTransition.animate(
    [{ transform: "translateY(100%)" }, { transform: "translateY(0)" }],
    { duration: 450, easing: "ease-in-out", fill: "forwards" }
  );
  await cover.finished;
  return cover;
}

async function revealPage(cover) {
  pageTransition.hidden = false;
  const reveal = pageTransition.animate(
    [{ transform: "translateY(0)" }, { transform: "translateY(-100%)" }],
    { duration: 450, easing: "ease-in-out", fill: "forwards" }
  );
  await reveal.finished;
  pageTransition.hidden = true;
  if (cover) cover.cancel();
  reveal.cancel();
}

async function navigateWithTransition(link, target) {
  const cover = await coverPage();

  if (!target) {
    sessionStorage.setItem("boya-transition-entry", "1");
    window.location.assign(link.href);
    return;
  }

  history.pushState(null, "", link.getAttribute("href"));
  target.focus({ preventScroll: true });
  window.scrollTo({
    top: window.scrollY + target.getBoundingClientRect().top - document.querySelector(".topbar").offsetHeight,
    behavior: "instant"
  });

  await revealPage(cover);
}

if (sessionStorage.getItem("boya-transition-entry") === "1") {
  sessionStorage.removeItem("boya-transition-entry");
  if (!reduceMotion.matches) {
    const transitionColor = sessionStorage.getItem("boya-transition-color");
    if (transitionColors.includes(transitionColor)) pageTransition.style.backgroundColor = transitionColor;
    revealPage();
  }
  document.documentElement.classList.remove("is-entering");
}

document.querySelector(".menu-open").addEventListener("click", () => siteMenu.showModal());
document.querySelector(".menu-close").addEventListener("click", () => siteMenu.close());
document.querySelector(".brand").addEventListener("click", event => {
  if (!shouldAnimateNavigation(event)) return;
  event.preventDefault();
  navigateWithTransition(event.currentTarget, document.querySelector(".hero"));
});
const normalizePath = path => path.replace(/\/index\.html$/, "/").replace(/\.html$/, "").replace(/(.)\/$/, "$1");
siteMenu.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", event => {
    const samePage = normalizePath(link.pathname) === normalizePath(window.location.pathname);
    const target = samePage ? document.getElementById(link.hash.slice(1)) : null;
    if ((target || !samePage) && shouldAnimateNavigation(event)) {
      event.preventDefault();
      siteMenu.close();
      navigateWithTransition(link, target);
      return;
    }
    siteMenu.close();
  });
});
siteMenu.addEventListener("click", event => {
  if (event.target === siteMenu) siteMenu.close();
});
siteMenu.addEventListener("keydown", event => {
  if (event.key === "Escape") {
    event.preventDefault();
    siteMenu.close();
  }
});

const grid = document.querySelector("#projectGrid");
const dialog = document.querySelector("#projectDialog");
const nextGrid = document.querySelector(".case-next-grid");

if (nextGrid) {
  const currentIndex = allProjects.findIndex(project =>
    project.url && normalizePath(new URL(project.url, window.location.href).pathname) === normalizePath(window.location.pathname)
  );
  if (currentIndex === -1) {
    console.error("Current project is missing from the project list.");
  } else {
    const nextProjects = [];
    for (let offset = 1; offset < allProjects.length && nextProjects.length < 2; offset++) {
      const project = allProjects[(currentIndex + offset) % allProjects.length];
      if (!project.hidden) nextProjects.push(project);
    }
    nextProjects.forEach(project => {
      const link = document.createElement("a");
      link.className = "case-next-card";
      link.href = project.url || `index.html?project=${encodeURIComponent(project.title)}#work`;
      const image = document.createElement("img");
      image.src = project.image;
      image.alt = "";
      image.loading = "lazy";
      const title = document.createElement("span");
      title.textContent = project.title;
      title.dir = "auto";
      link.append(image, title);
      nextGrid.appendChild(link);
    });
  }
}

const tagIcons = {
  "מיתוג": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 4a1 1 0 0 1 1-1h8.2a2 2 0 0 1 1.4.6l7.2 7.2a2 2 0 0 1 0 2.8l-6.2 6.2a2 2 0 0 1-2.8 0L3.6 12.6A2 2 0 0 1 3 11.2Z\"/><circle class=\"c\" cx=\"7.5\" cy=\"7.5\" r=\"1.5\"/></svg>",
  "מיתוג אירוע": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M3 5h18a1 1 0 0 1 1 1v3.2a2.8 2.8 0 0 0 0 5.6V18a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-3.2a2.8 2.8 0 0 0 0-5.6V6a1 1 0 0 1 1-1Z\"/><rect class=\"c\" x=\"15\" y=\"6.5\" width=\"1.5\" height=\"2.5\" rx=\"0\"/><rect class=\"c\" x=\"15\" y=\"10.75\" width=\"1.5\" height=\"2.5\" rx=\"0\"/><rect class=\"c\" x=\"15\" y=\"15\" width=\"1.5\" height=\"2.5\" rx=\"0\"/></svg>",
  "דיגיטל": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M5 3l15 7.2-6.2 2.3L11 19Z\"/></svg>",
  "AI": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M10 3l2.2 6.3 6.3 2.2-6.3 2.2L10 20l-2.2-6.3-6.3-2.2 6.3-2.2Z\"/><path d=\"M19 2l1 2.8L22.8 6 20 7l-1 2.8L18 7l-2.8-1L18 4.8Z\"/><path d=\"M19 14l.8 2.2L22 17l-2.2.8L19 20l-.8-2.2L16 17l2.2-.8Z\"/></svg>",
  "דפוס": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"M2 7 8 4.5v14L2 21Z\"/><path d=\"M9.3 4.5l5.4 2.2v14l-5.4-2.2Z\"/><path d=\"M16 6.7 22 4v14l-6 2.7Z\"/></svg>",
  "קמפיין": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"4.6\" y=\"2\" width=\"1.8\" height=\"20\" rx=\"0.9\"/><path d=\"M8 3h12l-3 4.5L20 12H8Z\"/></svg>",
  "אפליקציה": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"6\" y=\"2\" width=\"12\" height=\"20\" rx=\"3\"/><rect class=\"c\" x=\"8.2\" y=\"5\" width=\"7.6\" height=\"11.4\" rx=\"1.2\"/><rect class=\"c\" x=\"10\" y=\"18.3\" width=\"4\" height=\"1.4\" rx=\"0.7\"/></svg>",
  "אתר": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"2\" y=\"3\" width=\"20\" height=\"14\" rx=\"2.2\"/><rect class=\"c\" x=\"4.2\" y=\"5.2\" width=\"15.6\" height=\"9.6\" rx=\"1\"/><path d=\"M8.5 18.2h7l.8 2.8H7.7Z\"/></svg>",
  "שירותי מיתוג לחברות הפקה": "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\"><circle cx=\"12\" cy=\"5\" r=\"2.8\"/><circle cx=\"5\" cy=\"18\" r=\"2.8\"/><circle cx=\"19\" cy=\"18\" r=\"2.8\"/><path d=\"M12 5 5 18h14Z\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"1.8\"/></svg>"
};

const tagOrder = ["דיגיטל", "AI", "דפוס", "אתר", "אפליקציה", "קמפיין", "מיתוג אירוע", "שירותי מיתוג לחברות הפקה", "מיתוג"];

if (grid) {
  const countEl = document.querySelector("#projectCount");
  const filterBar = document.querySelector("#workFilters");
  const selectedTags = new Set();

  const renderProjects = list => {
    countEl.textContent = list.length;
    grid.replaceChildren();
    list.forEach((project, index) => {
      const article = document.createElement(project.url ? "a" : "article");
      article.className = "project";
      if (project.url) {
        article.href = project.url;
      } else {
        article.tabIndex = 0;
        article.addEventListener("click", () => openProject(project));
        article.addEventListener("keydown", event => {
          if (event.key === "Enter" || event.key === " ") openProject(project);
        });
      }
      const media = project.video
        ? `<video src="${project.video}" poster="${project.image}" aria-label="${project.title}" autoplay muted loop playsinline preload="metadata"></video>`
        : `<img src="${project.image}" alt="${project.title}" loading="${index < 4 ? "eager" : "lazy"}">`;
      const projectTags = [...(project.tags || [])]
        .filter(tag => tagIcons[tag])
        .sort((a, b) => tagOrder.indexOf(a) - tagOrder.indexOf(b))
        .map(tag => `<span title="${tag}">${tagIcons[tag]}</span>`)
        .join("");
      article.innerHTML = `
        <div class="project-media">
          ${media}
        </div>
        <div class="project-info">
          <h3>${project.title}</h3>
          <p dir="auto">${project.client || project.category}</p>
          ${projectTags ? `<div class="project-tags">${projectTags}</div>` : ""}
        </div>
      `;
      grid.appendChild(article);
    });
  };

  const applyFilter = () => {
    const list = selectedTags.size
      ? projects.filter(project => (project.tags || []).some(tag => selectedTags.has(tag)))
      : projects;
    renderProjects(list);
    filterBar.querySelectorAll(".work-filter").forEach(button => {
      const tag = button.dataset.tag;
      button.setAttribute("aria-pressed", String(tag ? selectedTags.has(tag) : selectedTags.size === 0));
    });
  };

  if (filterBar) {
    const counts = new Map();
    projects.forEach(project => (project.tags || []).forEach(tag => counts.set(tag, (counts.get(tag) || 0) + 1)));
    const makeButton = (label, tag, count) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "work-filter";
      if (tag) {
        button.dataset.tag = tag;
        button.setAttribute("aria-label", `${label}, ${count} פרויקטים`);
        button.insertAdjacentHTML("afterbegin", tagIcons[tag] || "");
        if (!tagIcons[tag]) button.append(label);
        const tip = document.createElement("span");
        tip.className = "tip";
        tip.setAttribute("aria-hidden", "true");
        tip.append(label);
        const badge = document.createElement("b");
        badge.textContent = count;
        tip.append(badge);
        button.append(tip);
      } else {
        button.classList.add("work-filter--all");
        button.textContent = label;
      }
      button.addEventListener("click", () => {
        if (!tag) selectedTags.clear();
        else if (selectedTags.has(tag)) selectedTags.delete(tag);
        else selectedTags.add(tag);
        applyFilter();
      });
      return button;
    };
    filterBar.append(makeButton("הכל", "", projects.length));
    Object.keys(tagIcons).forEach(tag => { if (!counts.has(tag)) counts.set(tag, 0); });
    const rank = tag => (tagOrder.includes(tag) ? tagOrder.indexOf(tag) : tagOrder.length);
    [...counts].sort((a, b) => rank(a[0]) - rank(b[0])).forEach(([tag, count]) => filterBar.append(makeButton(tag, tag, count)));
  }

  applyFilter();
}

function openProject(project) {
  document.querySelector("#dialogImage").src = project.image;
  document.querySelector("#dialogImage").alt = project.title;
  document.querySelector("#dialogCategory").textContent = project.category;
  document.querySelector("#dialogTitle").textContent = project.title;
  document.querySelector("#dialogDescription").textContent = project.description;
  dialog.showModal();
}

if (dialog) {
  document.querySelector(".dialog-close").addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", event => {
    if (event.target === dialog) dialog.close();
  });
  const requestedProject = new URLSearchParams(window.location.search).get("project");
  if (requestedProject) {
    const project = projects.find(item => item.title === requestedProject);
    if (project) openProject(project);
  }
}

const logoTrack = document.querySelector(".logo-track");
if (logoTrack) {
  [...logoTrack.children].forEach(item => {
    const clone = item.cloneNode(true);
    clone.setAttribute("aria-hidden", "true");
    clone.querySelector("img").alt = "";
    clone.querySelector("img").loading = "eager";
    logoTrack.append(clone);
  });
}

const thanksDialog = document.querySelector("#thanksDialog");
if (thanksDialog) {
  thanksDialog.querySelector(".thanks-close").addEventListener("click", () => thanksDialog.close());
  thanksDialog.addEventListener("click", event => { if (event.target === thanksDialog) thanksDialog.close(); });
}

const contactForm = document.querySelector("#contactForm");
if (contactForm) {
  const note = document.querySelector("#contactNote");
  contactForm.addEventListener("submit", event => {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(contactForm));
    const missing = [...contactForm.querySelectorAll("[required]")].filter(input => {
      const invalid = !input.value.trim() || (input.type === "email" && !input.checkValidity());
      input.classList.toggle("is-invalid", invalid);
      return invalid;
    });
    if (missing.length) {
      note.textContent = "נא למלא את שדות החובה המסומנים בכוכבית.";
      missing[0].focus();
      return;
    }
    const button = contactForm.querySelector("button[type=submit]");
    if (button) button.disabled = true;
    note.textContent = "שולחת…";
    fetch("https://formspree.io/f/mwlbbadv", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        name: fields.name,
        email: fields.email,
        _replyto: fields.email,
        _subject: `פנייה חדשה מהאתר: ${fields.name}`,
        business: fields.business || "-",
        description: fields.description || "-"
      })
    }).then(res => {
      if (!res.ok) throw new Error(res.status);
      contactForm.reset();
      note.textContent = "";
      const thanks = document.querySelector("#thanksDialog");
      if (thanks) thanks.showModal();
      else note.textContent = "תודה שפניתם אליי! אחזור אליכם בהקדם.";
    }).catch(() => {
      note.textContent = "השליחה נכשלה. אפשר לכתוב לי ישירות ל־boyastudio@gmail.com.";
    }).finally(() => {
      if (button) button.disabled = false;
    });
  });
}
