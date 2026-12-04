const STORE = {
  users: "codecode_users",
  activeUser: "codecode_active_user",
  theme: "codecode_theme",
  legacyLessons: "codecode_completed_lessons",
  legacyScores: "codecode_quiz_scores",
  legacyName: "codecode_student_name",
  legacyAvatar: "codecode_avatar",
  legacyStreak: "codecode_streak",
};

const read = (key, fallback) => {
  try {
    const value = localStorage.getItem(key);
    return value ? JSON.parse(value) : fallback;
  } catch {
    return fallback;
  }
};

const write = (key, value) => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
};

function createUserRecord(id, name) {
  return {
    id,
    name: name || "CODECODE Learner",
    avatar: "🚀",
    lessons: [],
    scores: [],
    streak: { count: 0, lastDate: null },
    createdAt: new Date().toISOString(),
  };
}

function ensureUserStore() {
  let users = read(STORE.users, null);
  let activeId = read(STORE.activeUser, null);

  if (!users || typeof users !== "object" || Object.keys(users).length === 0) {
    const defaultId = "user_default";
    const migrated = createUserRecord(
      defaultId,
      read(STORE.legacyName, "CODECODE Learner"),
    );
    migrated.avatar = read(STORE.legacyAvatar, "🚀");
    migrated.lessons = read(STORE.legacyLessons, []);
    migrated.scores = read(STORE.legacyScores, []);
    migrated.streak = read(STORE.legacyStreak, { count: 0, lastDate: null });

    users = { [defaultId]: migrated };
    write(STORE.users, users);
    write(STORE.activeUser, defaultId);
    return { users, activeId: defaultId };
  }

  if (!activeId || !users[activeId]) {
    activeId = Object.keys(users)[0];
    write(STORE.activeUser, activeId);
  }

  return { users, activeId };
}

function getAllUsers() {
  return ensureUserStore().users;
}

function getActiveUser() {
  const { users, activeId } = ensureUserStore();
  return users[activeId];
}

function updateActiveUser(updater) {
  const { users, activeId } = ensureUserStore();
  const current = users[activeId];
  updater(current);
  users[activeId] = current;
  write(STORE.users, users);
  return current;
}

function switchToUser(userId) {
  const users = getAllUsers();
  if (!users[userId]) return;
  write(STORE.activeUser, userId);
  updateDailyStreak();
  refreshAllViews();
  showToast(`👋 Switched learner to ${users[userId].name}`);
}

function registerAndSwitchUser(rawName) {
  const cleanName = String(rawName || "").trim().slice(0, 32);
  if (!cleanName) return null;
  const users = getAllUsers();

  // Check if user with same name already exists (case-insensitive)
  const existing = Object.values(users).find(
    (u) => u.name.toLowerCase() === cleanName.toLowerCase(),
  );
  if (existing) {
    switchToUser(existing.id);
    return existing;
  }

  const newId = "user_" + Date.now();
  const newUser = createUserRecord(newId, cleanName);
  users[newId] = newUser;
  write(STORE.users, users);
  write(STORE.activeUser, newId);
  updateDailyStreak();
  refreshAllViews();
  showToast(`🎉 Welcome, ${cleanName}! New learner session started.`);
  return newUser;
}

const completedLessons = () => getActiveUser().lessons || [];
const quizScores = () => getActiveUser().scores || [];

const escapeHTML = (value) =>
  String(value).replace(/[&<>"']/g, (char) => {
    const map = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[char];
  });
function getPreferredTheme() {
  const saved = read(STORE.theme, null);
  if (saved === "light" || saved === "dark") return saved;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  write(STORE.theme, theme);

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute("content", theme === "dark" ? "#070b1a" : "#0B1026");
  }

  const toggleBtn = document.getElementById("theme-toggle-btn");
  if (toggleBtn) {
    const isDark = theme === "dark";
    toggleBtn.setAttribute("aria-pressed", String(isDark));
    toggleBtn.innerHTML = isDark
      ? "☀️ <span>Light</span>"
      : "🌙 <span>Dark</span>";
    toggleBtn.title = isDark ? "Switch to Light Mode" : "Switch to Dark Mode";
  }
}

function updateNavUserPill() {
  const userBtn = document.getElementById("nav-user-btn");
  if (!userBtn) return;
  const user = getActiveUser();
  userBtn.innerHTML = `${escapeHTML(user.avatar)} <span>${escapeHTML(user.name)}</span>`;
  userBtn.title = `Active learner: ${user.name} (Click to switch user)`;
}

function openUserSwitcherModal() {
  const existingModal = document.querySelector(".user-modal-backdrop");
  if (existingModal) existingModal.remove();

  const users = Object.values(getAllUsers());
  const active = getActiveUser();

  const backdrop = document.createElement("div");
  backdrop.className = "user-modal-backdrop";
  backdrop.setAttribute("role", "dialog");
  backdrop.setAttribute("aria-modal", "true");
  backdrop.setAttribute("aria-labelledby", "user-modal-title");

  const accountRowsHTML = users
    .map((u) => {
      const isCurrent = u.id === active.id;
      const doneCount = (u.lessons || []).length;
      const quizCount = (u.scores || []).length;
      return `
        <button type="button" class="user-account-row ${isCurrent ? "active" : ""}" data-user-id="${escapeHTML(u.id)}">
          <div class="user-account-info">
            <span class="user-account-avatar">${escapeHTML(u.avatar)}</span>
            <div class="user-account-meta">
              <strong>${escapeHTML(u.name)}</strong>
              <small>${doneCount} lessons · ${quizCount} quizzes</small>
            </div>
          </div>
          <span class="tag">${isCurrent ? "ACTIVE" : "SWITCH"}</span>
        </button>
      `;
    })
    .join("");

  backdrop.innerHTML = `
    <div class="user-modal">
      <div class="user-modal-header">
        <h2 id="user-modal-title">Switch or enter learner</h2>
        <button type="button" class="btn-ghost" id="close-user-modal" aria-label="Close modal">✕</button>
      </div>
      <p class="muted">Select an existing learner or enter a new name to start a fresh progress session.</p>
      <div class="user-modal-list">${accountRowsHTML}</div>
      <form id="new-user-form" class="user-new-form">
        <input type="text" id="new-user-input" placeholder="Enter new learner name..." maxlength="32" required>
        <button type="submit" class="btn-primary">Enter →</button>
      </form>
    </div>
  `;

  document.body.appendChild(backdrop);

  const closeModal = () => backdrop.remove();
  backdrop
    .querySelector("#close-user-modal")
    .addEventListener("click", closeModal);
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) closeModal();
  });

  backdrop.querySelectorAll(".user-account-row").forEach((row) => {
    row.addEventListener("click", () => {
      switchToUser(row.dataset.userId);
      closeModal();
    });
  });

  const input = backdrop.querySelector("#new-user-input");
  input.focus();

  backdrop.querySelector("#new-user-form").addEventListener("submit", (e) => {
    e.preventDefault();
    if (registerAndSwitchUser(input.value)) {
      closeModal();
    }
  });
}

function mountNavbarControls() {
  const nav = document.querySelector("header nav");
  if (!nav || document.getElementById("theme-toggle-btn")) return;

  const controls = document.createElement("div");
  controls.className = "nav-controls";

  const userBtn = document.createElement("button");
  userBtn.type = "button";
  userBtn.id = "nav-user-btn";
  userBtn.className = "user-switch-btn";
  userBtn.addEventListener("click", openUserSwitcherModal);

  const themeBtn = document.createElement("button");
  themeBtn.type = "button";
  themeBtn.id = "theme-toggle-btn";
  themeBtn.className = "theme-toggle";
  themeBtn.addEventListener("click", () => {
    const next =
      document.documentElement.getAttribute("data-theme") === "dark"
        ? "light"
        : "dark";
    applyTheme(next);
  });

  controls.appendChild(userBtn);
  controls.appendChild(themeBtn);
  nav.appendChild(controls);
  updateNavUserPill();
  applyTheme(getPreferredTheme());
}

function updateDailyStreak() {
  const today = new Date().toISOString().slice(0, 10);
  const user = getActiveUser();
  const data = user.streak || { count: 0, lastDate: null };
  if (data.lastDate === today) return data.count;

  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  const nextCount = data.lastDate === yesterday ? data.count + 1 : 1;
  updateActiveUser((u) => {
    u.streak = { count: nextCount, lastDate: today };
  });
  return nextCount;
}

function calculateXP() {
  const lessonXP = completedLessons().length * 50;
  const quizXP = quizScores().reduce(
    (sum, q) => sum + Math.round(q.percent),
    0,
  );
  return lessonXP + quizXP;
}

function showToast(text) {
  const existing = document.querySelector(".toast-banner");
  if (existing) existing.remove();
  const toast = document.createElement("div");
  toast.className = "toast-banner";
  toast.setAttribute("role", "status");
  toast.textContent = text;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3200);
}

mountNavbarControls();

const lessonData = {
  html: [
    [
      "html-01",
      "Meet HTML",
      "Understand what HTML does and create your first page.",
      "HTML is the structure of a webpage. It tells the browser what each piece of content means.",
      "A webpage is like a house: HTML is the frame and rooms. CSS decorates it; JavaScript adds actions.",
      "<!DOCTYPE html>\n<html>\n<head>\n  <title>My First Page</title>\n</head>\n<body>\n  <h1>Hello, world!</h1>\n  <p>I am learning HTML.</p>\n</body>\n</html>",
      "The doctype tells the browser to use modern HTML. The head contains page information. The body contains what visitors see.",
      "Change the heading to your name. What happens when you change the text inside <h1>?",
      "A heading appears on the page.",
    ],
    [
      "html-02",
      "Headings and paragraphs",
      "Organize page text using headings and paragraphs.",
      "Use <h1> for the main page heading, then <h2> and <h3> for sections. Use <p> for normal paragraphs.",
      "Think of headings like chapter titles. They make information easier to scan.",
      "<h1>My Student Portfolio</h1>\n<h2>About Me</h2>\n<p>I am a beginner web developer.</p>\n<h2>My Goals</h2>\n<p>I want to build useful websites.</p>",
      "Heading tags have levels from h1 to h6. Do not choose a heading just because it looks bigger; choose it based on the content structure.",
      "Add another <h2> heading called My Hobbies and a paragraph below it.",
      "A new section heading and paragraph appear.",
    ],
    [
      "html-03",
      "Links and navigation",
      "Connect your page to other pages and websites.",
      "The <a> element creates a link. Its href attribute tells the browser where the link should go.",
      "The anchor tag is like a doorway. The href is the destination written on the doorway.",
      '<a href="https://example.com">Visit Example</a>\n\n<nav>\n  <a href="index.html">Home</a>\n  <a href="about.html">About</a>\n</nav>',
      'Use descriptive link text so visitors know where a link leads. For links that open a new tab, consider rel="noopener" with target="_blank".',
      "Change the link text to say Open my favorite website.",
      "The clickable text changes, and clicking it follows the href destination.",
    ],
    [
      "html-04",
      "Images and alternative text",
      "Add images and make them understandable to more people.",
      "Use <img> with a src for the image location and alt text that describes its purpose. Images are void elements, so they do not need a closing tag.",
      "Alt text is a short spoken description for someone who cannot see the image.",
      '<img src="photo.jpg" alt="Students working together on a laptop">',
      'Use meaningful alt text for informative images. Use alt="" for decorative images that do not add information.',
      "Replace photo.jpg with an image filename you have and write useful alt text.",
      "The browser displays the image if the file path is correct; the alt text is available when the image cannot be seen.",
    ],
    [
      "html-05",
      "Lists",
      "Present related items as ordered or unordered lists.",
      "Use <ul> for bullet lists and <ol> for numbered steps. Each item belongs inside an <li> element.",
      "Use a numbered list for instructions that have an order, and bullets for a collection without a required order.",
      "<h2>My study tools</h2>\n<ul>\n  <li>Notebook</li>\n  <li>Laptop</li>\n  <li>Text editor</li>\n</ul>",
      "The list item <li> must be inside a list container such as <ul> or <ol>.",
      "Change the example into a numbered list of three study steps.",
      "The list appears with numbers instead of bullets.",
    ],
    [
      "html-06",
      "Forms and inputs",
      "Collect simple information with a form.",
      "Forms group controls used to collect information. A label explains what an input is for.",
      "A form is like a paper form, but the fields are on a webpage.",
      '<form>\n  <label for="student">Student name</label>\n  <input id="student" type="text" placeholder="Enter your name">\n  <button type="button">Submit</button>\n</form>',
      "The label for value must match the input id. This helps people using keyboards and assistive technology. A real form needs a submission handler or action to send data.",
      'Add a second input for email using type="email" and a matching label.',
      "A second field appears and the browser can check that the email has a valid format.",
    ],
    [
      "html-07",
      "Semantic page structure",
      "Use meaningful elements to organize a complete webpage.",
      "Semantic elements describe the role of content. Common examples are <header>, <nav>, <main>, <section>, <article>, and <footer>.",
      "Semantic HTML is like labeling rooms in a building. People and tools can understand what each area is for.",
      '<header><h1>Campus News</h1></header>\n<nav><a href="#news">News</a></nav>\n<main>\n  <section id="news"><h2>Latest news</h2><article><h3>Club fair</h3><p>Join a campus club.</p></article></section>\n</main>\n<footer>© 2026 Campus News</footer>',
      "Use one main landmark for the primary content. Choose elements by meaning, not only by their default appearance.",
      "Wrap your page title in a header and your main content in main.",
      "Your page now has clearly named structural areas.",
    ],
    [
      "html-08",
      "Tables and page review",
      "Display data in rows and columns using an accessible table.",
      "Use <table>, <tr>, <th>, and <td> for tabular data. Tables are for data, not for page layout.",
      "A table is like a spreadsheet: rows are records and columns are categories.",
      "<table>\n  <tr><th>Subject</th><th>Day</th></tr>\n  <tr><td>Web Design</td><td>Monday</td></tr>\n</table>",
      'Use <caption> to name a table and scope="col" or scope="row" to clarify header relationships in larger tables.',
      "Add one more row with a subject and day.",
      "A new row is added beneath the existing data.",
    ],
  ],
  css: [
    [
      "css-01",
      "Meet CSS",
      "Learn how CSS changes the look of HTML.",
      "CSS means Cascading Style Sheets. It controls colors, spacing, fonts, borders, and layout.",
      "HTML is the content; CSS is the design or clothing of the page.",
      "h1 {\n  color: #1F4BFF;\n  font-size: 36px;\n}\n\np {\n  color: #333333;\n}",
      "A CSS rule has a selector and a declaration block. Each declaration is a property followed by a value.",
      "Change the h1 color to #00E5FF.",
      "The heading changes to cyan.",
    ],
    [
      "css-02",
      "Selectors",
      "Target elements using element, class, and ID selectors.",
      "An element selector targets every element of that type. A class starts with a dot. An ID starts with #.",
      "A selector is like an address that tells CSS which element should receive the style.",
      "p { color: #333; }\n.card { padding: 16px; }\n#main-title { color: #1F4BFF; }",
      "Classes can be reused on many elements. An ID should identify one unique element on the page.",
      "Create a .highlight rule with a yellow background.",
      'Any element with class="highlight" gets the background.',
    ],
    [
      "css-03",
      "Colors and typography",
      "Make text readable with color, size, and font choices.",
      "Use color for text, background-color for an element background, and font-family to choose typefaces.",
      "Good design makes the words easy to read before it tries to look fancy.",
      "body {\n  font-family: Arial, sans-serif;\n  color: #0B1026;\n  background-color: #F5F6FA;\n}\nh1 { font-size: 2rem; }",
      "Check contrast between text and its background. Avoid using color alone to communicate important information.",
      "Set the body background to #F5F6FA and the heading color to #1F4BFF.",
      "The page gets a light background and blue heading.",
    ],
    [
      "css-04",
      "Spacing and the box model",
      "Control the space inside and outside elements.",
      "Every element is a box. Content sits inside padding, then border, then margin outside the border.",
      "Padding is the space inside a gift box; margin is the space between gift boxes.",
      ".card {\n  padding: 20px;\n  border: 2px solid #1F4BFF;\n  margin: 16px;\n}\n* { box-sizing: border-box; }",
      "Using box-sizing: border-box makes declared width include padding and border, which is often easier to reason about.",
      "Increase the card padding to 32px and observe the extra inner space.",
      "The content has more space between it and the border.",
    ],
    [
      "css-05",
      "Borders, shadows, and buttons",
      "Create clear visual components.",
      "Borders define edges. Border-radius rounds corners. Box-shadow adds depth. Use hover and focus styles to show interaction.",
      "A button should look clickable and show when it is selected or focused.",
      "button {\n  background: #1F4BFF;\n  color: white;\n  border: 0;\n  border-radius: 10px;\n  padding: 12px 18px;\n}\nbutton:hover { background: #0B1026; }",
      "Keep text contrast high and provide a visible keyboard focus style such as :focus-visible.",
      "Add border-radius: 20px to make the button more rounded.",
      "The button corners become more rounded.",
    ],
    [
      "css-06",
      "Flexbox layout",
      "Arrange items in a row or column with flexible spacing.",
      "Flexbox is useful for arranging items along one main axis. Start with display: flex, then use gap, justify-content, and align-items.",
      "Imagine arranging books on a shelf. Flexbox helps line them up and space them out.",
      ".menu {\n  display: flex;\n  gap: 12px;\n  justify-content: space-between;\n  align-items: center;\n}",
      "Use flex-wrap: wrap when items should move to another line on smaller screens.",
      "Add flex-wrap: wrap to a navigation row.",
      "Items can move onto another line when there is not enough width.",
    ],
    [
      "css-07",
      "Grid and responsive design",
      "Build layouts that adapt to different screen sizes.",
      "CSS Grid arranges content in rows and columns. Media queries let styles change at different viewport widths.",
      "Grid is like arranging desks in a classroom. Media queries rearrange the desks when the room gets smaller.",
      ".cards {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n}\n@media (max-width: 700px) {\n  .cards { grid-template-columns: 1fr; }\n}",
      "Avoid fixed widths for every component. Test your page on narrow screens and make sure text remains readable.",
      "Change the media query breakpoint to 600px and resize the preview.",
      "The one-column layout starts when the screen is 600px wide or less.",
    ],
    [
      "css-08",
      "Transitions and polish",
      "Add subtle motion and review your design.",
      "The transition property makes a change happen smoothly. Use it for small visual feedback, not to hide important information.",
      "A transition is like a gentle fade instead of a sudden jump.",
      ".card {\n  transform: translateY(0);\n  transition: transform 180ms ease, box-shadow 180ms ease;\n}\n.card:hover { transform: translateY(-4px); }",
      "Respect users who prefer reduced motion by using the prefers-reduced-motion media query.",
      "Change 180ms to 400ms and compare the hover effect.",
      "The hover movement takes longer to finish.",
    ],
  ],
  javascript: [
    [
      "js-01",
      "Meet JavaScript",
      "Understand how JavaScript makes webpages interactive.",
      "JavaScript is a programming language that can respond to events, update page content, and work with data.",
      "HTML builds the page, CSS styles it, and JavaScript makes it respond.",
      'const message = "Hello, learner!";\nconsole.log(message);',
      "The const keyword creates a variable binding that should not be reassigned. console.log displays a value in the browser developer console.",
      "Change the message text and run the example in Hands-on.",
      "The console displays your updated message.",
    ],
    [
      "js-02",
      "Variables and data types",
      "Store information in variables.",
      "Use const for values you will not reassign and let for values that may change. Common types include strings, numbers, and booleans.",
      "A variable is a labeled container where a program keeps information.",
      'const student = "Alex";\nlet points = 10;\nconst isLearning = true;\npoints = points + 5;\nconsole.log(student, points, isLearning);',
      "Variable names should describe the information they store. JavaScript is case-sensitive.",
      "Change points from 10 to 20. What number is logged after adding 5?",
      "The result is 25.",
    ],
    [
      "js-03",
      "Operators and conditions",
      "Make decisions with comparisons and if/else.",
      "Operators calculate values or compare them. An if statement runs code when a condition is true.",
      "A condition is like asking a yes-or-no question before choosing what to do.",
      'const score = 82;\nif (score >= 75) {\n  console.log("Passed");\n} else {\n  console.log("Try again");\n}',
      "Use === for strict equality checks. A single = assigns a value; it does not compare two values.",
      "Change score to 60 and run the example.",
      "The console displays Try again.",
    ],
    [
      "js-04",
      "Functions",
      "Group reusable instructions into a function.",
      "A function is a named block of code. You can pass information through parameters and return a result.",
      "A function is like a recipe: give it ingredients, follow the steps, and get a result.",
      'function greet(name) {\n  return "Hello, " + name + "!";\n}\n\nconst message = greet("Sam");\nconsole.log(message);',
      "The function runs when it is called. The return keyword sends a result back to the caller.",
      'Call greet("Taylor") and store the result in a new variable.',
      "The function returns Hello, Taylor!",
    ],
    [
      "js-05",
      "Arrays and loops",
      "Work with a list of values and repeat an action.",
      "An array stores an ordered list. A for loop repeats code. Array positions start at index 0.",
      "An array is like a numbered list of items. A loop visits each item in turn.",
      'const subjects = ["HTML", "CSS", "JavaScript"];\nfor (let i = 0; i < subjects.length; i++) {\n  console.log(subjects[i]);\n}',
      "The length property tells you how many items are in the array. The last valid index is length - 1.",
      'Add "Accessibility" to the array.',
      "The loop also prints Accessibility.",
    ],
    [
      "js-06",
      "DOM and events",
      "Select an HTML element and respond to a click.",
      "The Document Object Model (DOM) represents the page as objects. JavaScript can select an element and update it.",
      "The DOM is a map of the page that JavaScript can use to find and change elements.",
      '<button id="helloBtn">Click me</button>\n<p id="message">Waiting...</p>\n<script>\n  document.querySelector("#helloBtn").addEventListener("click", () => {\n    document.querySelector("#message").textContent = "You clicked the button!";\n  });\n<\/script>',
      "addEventListener waits for an event such as click. textContent changes the text without treating it as HTML.",
      "Change the message to say Great work!",
      "Clicking the button updates the paragraph.",
    ],
    [
      "js-07",
      "Objects",
      "Group related information in one object.",
      "An object stores information as key-value pairs. Access a property with dot notation or bracket notation.",
      "An object is like a student record: one place for name, year level, and course.",
      'const student = {\n  name: "Jordan",\n  year: 1,\n  course: "BSIT"\n};\nconsole.log(student.name);',
      "Use descriptive property names. Objects can also contain methods, which are functions stored as properties.",
      'Add a property called section with a value such as "A".',
      "You can read it using student.section.",
    ],
    [
      "js-08",
      "Debugging and safe coding",
      "Find common mistakes and improve your code.",
      "Read error messages carefully. Check spelling, brackets, quotation marks, and the line mentioned by the console.",
      "Debugging is detective work: look for clues, test one change, and check again.",
      'const total = 4 + 6;\nconsole.log("Total:", total);\n// Try changing 4 + 6 to 4 + "6" and compare the result.',
      "Use console.log to inspect values. Do not paste code from unknown sources into a browser console.",
      "Change the calculation and predict the result before running it.",
      "The console shows the value produced by your expression.",
    ],
  ],
};

const languageNames = { html: "HTML", css: "CSS", javascript: "JavaScript" };

function renderHomeStats() {
  const xpPill = document.getElementById("nav-xp-pill");
  const streak = updateDailyStreak();
  if (xpPill) {
    xpPill.textContent = `⚡ ${calculateXP()} XP · ${streak}d streak`;
  }
  const homeStats = document.getElementById("home-quick-stats");
  if (!homeStats) return;
  const done = completedLessons().length;
  const total = Object.values(lessonData).reduce((n, a) => n + a.length, 0);
  homeStats.innerHTML = `
    <div class="mini-stat"><strong>${done}/${total}</strong><span>Lessons completed</span></div>
    <div class="mini-stat"><strong>${calculateXP()}</strong><span>Experience points (XP)</span></div>
    <div class="mini-stat"><strong>${streak} day${streak === 1 ? "" : "s"}</strong><span>Active study streak</span></div>
  `;
}

function renderLearningOverview() {
  const el = document.getElementById("learning-overview");
  if (!el) return;
  const done = completedLessons().length;
  const total = Object.values(lessonData).reduce((n, a) => n + a.length, 0);
  el.innerHTML = `
    <div class="mini-stat"><strong>${done}</strong><span>Lessons completed</span></div>
    <div class="mini-stat"><strong>${quizScores().length}/3</strong><span>Quiz subjects attempted</span></div>
    <div class="mini-stat"><strong>${Math.round((done / total) * 100)}%</strong><span>Lesson progress</span></div>
  `;
}

let selectedLanguage = "html";
let selectedLessonId = null;

function showModules(language, lessonId) {
  selectedLanguage = language;
  document
    .querySelectorAll(".module-btn")
    .forEach((b) => b.classList.toggle("active", b.dataset.lang === language));
  const pathTitle = document.getElementById("path-title");
  const pathProgressPill = document.getElementById("path-progress-pill");
  const list = document.getElementById("lesson-list");
  const detail = document.getElementById("lesson-detail");
  if (!list || !detail) return;

  pathTitle.textContent = `${languageNames[language]} learning path`;
  const lessons = lessonData[language];
  const done = completedLessons();
  const pathCompletedCount = lessons.filter((l) => done.includes(l[0])).length;
  if (pathProgressPill)
    pathProgressPill.textContent = `${pathCompletedCount}/${lessons.length}`;

  const activeId = lessonId || lessons[0][0];
  selectedLessonId = activeId;

  list.innerHTML = "";
  lessons.forEach((lesson, index) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className =
      "lesson-nav-item" + (lesson[0] === activeId ? " active" : "");
    b.innerHTML = `<span class="lesson-number">${String(index + 1).padStart(2, "0")}</span><span>${escapeHTML(lesson[1])}</span><span class="lesson-check">${done.includes(lesson[0]) ? "✓" : "○"}</span>`;
    b.addEventListener("click", () => showModules(language, lesson[0]));
    list.appendChild(b);
  });

  const lesson = lessons.find((x) => x[0] === activeId) || lessons[0];
  const isDone = done.includes(lesson[0]);

  detail.innerHTML = `
    <div class="lesson-topline">
      <span class="tag">${languageNames[language]} · LESSON ${lessons.indexOf(lesson) + 1} OF ${lessons.length}</span>
      <span class="completion-state">${isDone ? "✓ Completed (+50 XP)" : "In progress"}</span>
    </div>
    <h2>${escapeHTML(lesson[1])}</h2>
    <p class="lesson-lead">${escapeHTML(lesson[2])}</p>
    <div class="lesson-section">
      <h3>1. Understand the idea</h3>
      <p>${escapeHTML(lesson[3])}</p>
      <div class="analogy-box">
        <strong>💡 Easy way to remember</strong>
        <p>${escapeHTML(lesson[4])}</p>
      </div>
    </div>
    <div class="lesson-section">
      <h3>2. Study the example</h3>
      <p>Read the code slowly or load it straight into Hands-on to experiment.</p>
      <div class="code-wrapper">
        <button type="button" class="copy-code-btn" id="copy-lesson-code">📋 Copy code</button>
        <pre class="code-sample"><code>${escapeHTML(lesson[5])}</code></pre>
      </div>
      <p class="explanation-note">${escapeHTML(lesson[6])}</p>
      <a class="btn-secondary" href="playground.html?lesson=${encodeURIComponent(lesson[0])}">⚡ Launch in Hands-on →</a>
    </div>
    <div class="lesson-section practice-box">
      <h3>3. Your turn</h3>
      <p>${escapeHTML(lesson[7])}</p>
      <p class="muted">Expected result: ${escapeHTML(lesson[8])}</p>
      <button type="button" class="btn-primary" id="complete-lesson-btn" ${isDone ? "disabled" : ""}>
        ${isDone ? "✓ Lesson completed" : "Mark lesson as completed (+50 XP)"}
      </button>
      <button type="button" class="btn-secondary" id="next-lesson-btn">
        ${lessons.indexOf(lesson) === lessons.length - 1 ? "Back to first lesson" : "Next lesson →"}
      </button>
    </div>
  `;

  document.getElementById("copy-lesson-code").addEventListener("click", (e) => {
    navigator.clipboard?.writeText(lesson[5]);
    e.target.textContent = "✓ Copied!";
    setTimeout(() => {
      e.target.textContent = "📋 Copy code";
    }, 1800);
  });

  document
    .getElementById("complete-lesson-btn")
    .addEventListener("click", () => {
      updateActiveUser((u) => {
        if (!u.lessons.includes(lesson[0])) {
          u.lessons.push(lesson[0]);
        }
      });
      updateDailyStreak();
      showToast(`🎉 Lesson completed! +50 XP earned.`);
      showModules(language, lesson[0]);
      renderLearningOverview();
    });

  document.getElementById("next-lesson-btn").addEventListener("click", () => {
    const i = lessons.indexOf(lesson);
    showModules(language, lessons[(i + 1) % lessons.length][0]);
  });
}

document
  .querySelectorAll(".module-btn")
  .forEach((b) =>
    b.addEventListener("click", () => showModules(b.dataset.lang)),
  );

const playgroundExamples = {
  html: [
    {
      name: "Starter page",
      help: "HTML creates the content and structure. Change the heading text and observe the preview.",
      code: "<!DOCTYPE html>\n<html>\n<body>\n  <h1>Hello, learner!</h1>\n  <p>This is my first webpage.</p>\n  <button>My first button</button>\n</body>\n</html>",
    },
    {
      name: "Student profile card",
      help: "This example uses headings, paragraphs, and a list. Change the name and hobbies.",
      code: "<article>\n  <h1>Meet Alex</h1>\n  <p>First-year BSIT student</p>\n  <h2>My hobbies</h2>\n  <ul><li>Drawing</li><li>Gaming</li><li>Coding</li></ul>\n</article>",
    },
    {
      name: "Simple contact form",
      help: "Labels explain each input. Try changing the placeholder text.",
      code: '<form>\n  <label for="name">Your name</label>\n  <input id="name" placeholder="Type your name">\n  <label for="email">Email</label>\n  <input id="email" type="email" placeholder="name@example.com">\n  <button type="button">Send</button>\n</form>',
    },
  ],
  css: [
    {
      name: "Starter colors",
      help: "CSS changes how HTML looks. Change the color value to experiment.",
      code: "body { font-family: Arial; background: #F5F6FA; }\nh1 { color: #1F4BFF; }\np { color: #0B1026; }",
    },
    {
      name: "A colorful card",
      help: "Try changing padding, border-radius, or the background color.",
      code: ".card {\n  background: #0B1026; color: white;\n  padding: 24px; border-radius: 16px;\n  max-width: 320px;\n}\n.card h2 { color: #00E5FF; }",
    },
    {
      name: "Flexbox navigation",
      help: "display:flex places the links in a row. Change justify-content to center or space-between.",
      code: "nav { display:flex; gap:12px; justify-content:space-around; background:#0B1026; padding:16px; }\na { color:white; text-decoration:none; }",
    },
  ],
  javascript: [
    {
      name: "Starter message & console",
      help: "JavaScript reacts to clicks and logs messages to the console below.",
      code: '<h2 id="message">Ready to learn?</h2>\n<button id="changeBtn">Click me</button>\n<script>\n  console.log("Hands-on script initialized!");\n  document.querySelector("#changeBtn").addEventListener("click", () => {\n    document.querySelector("#message").textContent = "Great work! You ran JavaScript.";\n    console.log("Button was clicked!");\n  });\n<\/script>',
    },
    {
      name: "Simple counter",
      help: "The count variable stores a number. Each click adds one and logs it.",
      code: '<h2>Counter: <span id="count">0</span></h2>\n<button id="add">Add one</button>\n<script>\n  let count = 0;\n  document.querySelector("#add").addEventListener("click", () => {\n    count++;\n    document.querySelector("#count").textContent = count;\n    console.log("Count is now:", count);\n  });\n<\/script>',
    },
    {
      name: "Greeting form",
      help: "This example reads the text input and displays a greeting.",
      code: '<label for="studentName">Your name</label>\n<input id="studentName" placeholder="Enter your name">\n<button id="greet">Greet me</button>\n<p id="result">Your greeting will appear here.</p>\n<script>\n  document.querySelector("#greet").addEventListener("click", () => {\n    const name = document.querySelector("#studentName").value;\n    document.querySelector("#result").textContent = name ? `Hello, ${name}!` : "Please enter your name.";\n  });\n<\/script>',
    },
  ],
};

let currentMode = "html";
let currentExample = 0;
let consoleLogs = [];
const editor = document.getElementById("code-editor");
const output = document.getElementById("code-output");
const runBtn = document.getElementById("run-code-btn");
const message = document.getElementById("playground-message");

function renderConsole() {
  const body = document.getElementById("console-output");
  const count = document.getElementById("console-count");
  if (!body || !count) return;
  count.textContent = `(${consoleLogs.length})`;
  if (!consoleLogs.length) {
    body.innerHTML =
      '<p class="console-empty">Console logs and runtime errors appear here.</p>';
    return;
  }
  body.innerHTML = consoleLogs
    .map(
      (item) =>
        `<div class="console-line log-${escapeHTML(item.type)}">> ${escapeHTML(item.text)}</div>`,
    )
    .join("");
  body.scrollTop = body.scrollHeight;
}

window.addEventListener("message", (event) => {
  if (event.data && event.data.source === "codecode-playground") {
    consoleLogs.push({
      type: event.data.level || "log",
      text: event.data.text,
    });
    renderConsole();
  }
});

function buildConsoleBridgeScript() {
  return `<script>
    (function() {
      const send = (level, args) => {
        const text = args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' ');
        parent.postMessage({ source: 'codecode-playground', level, text }, '*');
      };
      ['log', 'warn', 'error'].forEach(fn => {
        const orig = console[fn];
        console[fn] = function(...args) { send(fn, args); orig.apply(console, args); };
      });
      window.onerror = function(msg, url, line) {
        send('error', [msg + (line ? ' (line ' + line + ')' : '')]);
      };
    })();
  <\/script>`;
}

function executePlaygroundCode() {
  if (!editor || !output) return;
  const code = editor.value.trim();
  consoleLogs = [];
  renderConsole();

  if (!code) {
    message.textContent =
      "The editor is empty. Load an example or type some code first.";
    message.className = "status-message msg-error";
    output.srcdoc = "";
    return;
  }

  const bridge = buildConsoleBridgeScript();
  let srcdoc;
  if (currentMode === "html") {
    srcdoc = bridge + code;
  } else if (currentMode === "css") {
    srcdoc = `<!doctype html><html><head>${bridge}<style>body{font-family:Arial;padding:24px;background:#F5F6FA;color:#0B1026} ${code}</style></head><body><h1>CSS preview</h1><p>This paragraph helps you see text and layout styles.</p><nav><a href="#demo">Nav link 1</a><a href="#demo">Nav link 2</a></nav><div class="card"><h2>Example card</h2><p>Change the CSS to style this content.</p></div><button>Sample button</button></body></html>`;
  } else {
    const wrapped = code.includes("<script")
      ? code
      : `<script>${code}<\/script>`;
    srcdoc = `<!doctype html><html><head>${bridge}<style>body{font-family:Arial;padding:24px;background:#F5F6FA;color:#0B1026}button{padding:10px 16px;margin:6px 0}</style></head><body>${wrapped}</body></html>`;
  }

  output.srcdoc = srcdoc;
  message.textContent =
    "Preview updated. Try another small change to see what happens.";
  message.className = "status-message msg-success";
}

function loadExample() {
  if (!editor) return;
  const ex = playgroundExamples[currentMode][currentExample];
  editor.value = ex.code;
  document.getElementById("editor-help").textContent = ex.help;
  document.getElementById("example-select").value = String(currentExample);
  executePlaygroundCode();
}

function updateExamples() {
  const select = document.getElementById("example-select");
  if (!select) return;
  select.innerHTML = "";
  playgroundExamples[currentMode].forEach((ex, i) => {
    const opt = document.createElement("option");
    opt.value = i;
    opt.textContent = ex.name;
    select.appendChild(opt);
  });
  currentExample = 0;
  loadExample();
}

if (editor) {
  document.querySelectorAll(".language-tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      currentMode = tab.dataset.mode;
      document
        .querySelectorAll(".language-tab")
        .forEach((t) => t.classList.toggle("active", t === tab));
      updateExamples();
    });
  });

  document.getElementById("example-select").addEventListener("change", (e) => {
    currentExample = Number(e.target.value);
    loadExample();
  });

  runBtn.addEventListener("click", executePlaygroundCode);

  document
    .getElementById("reset-code-btn")
    .addEventListener("click", loadExample);

  document.getElementById("clear-code-btn").addEventListener("click", () => {
    editor.value = "";
    output.srcdoc = "";
    consoleLogs = [];
    renderConsole();
    message.textContent =
      "Editor cleared. Start typing whenever you are ready.";
    message.className = "status-message";
  });

  document
    .getElementById("clear-console-btn")
    ?.addEventListener("click", () => {
      consoleLogs = [];
      renderConsole();
    });

  document.getElementById("copy-editor-btn")?.addEventListener("click", (e) => {
    navigator.clipboard?.writeText(editor.value);
    e.target.textContent = "✓ Copied";
    setTimeout(() => {
      e.target.textContent = "📋 Copy";
    }, 1600);
  });

  document.querySelectorAll(".viewport-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document
        .querySelectorAll(".viewport-btn")
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      output.style.width = btn.dataset.width;
    });
  });

  let debounceTimer;
  editor.addEventListener("input", () => {
    if (document.getElementById("auto-run-toggle")?.checked) {
      clearTimeout(debounceTimer);
      debounceTimer = setTimeout(executePlaygroundCode, 450);
    }
  });

  editor.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      executePlaygroundCode();
    } else if (e.key === "Tab") {
      e.preventDefault();
      const start = editor.selectionStart;
      const end = editor.selectionEnd;
      editor.value =
        editor.value.substring(0, start) + "  " + editor.value.substring(end);
      editor.selectionStart = editor.selectionEnd = start + 2;
    }
  });

  const params = new URLSearchParams(window.location.search);
  const requestedLessonId = params.get("lesson");
  if (requestedLessonId) {
    const langPrefix = requestedLessonId.split("-")[0];
    const modeMap = { html: "html", css: "css", js: "javascript" };
    const matchedMode = modeMap[langPrefix];
    const matchedLesson =
      matchedMode &&
      lessonData[matchedMode]?.find((l) => l[0] === requestedLessonId);

    if (matchedLesson) {
      currentMode = matchedMode;
      document
        .querySelectorAll(".language-tab")
        .forEach((t) =>
          t.classList.toggle("active", t.dataset.mode === currentMode),
        );
      const select = document.getElementById("example-select");
      select.innerHTML = "";
      playgroundExamples[currentMode].forEach((ex, i) => {
        const opt = document.createElement("option");
        opt.value = i;
        opt.textContent = ex.name;
        select.appendChild(opt);
      });
      const lessonOpt = document.createElement("option");
      lessonOpt.value = "lesson";
      lessonOpt.textContent = `Lesson: ${matchedLesson[1]}`;
      lessonOpt.selected = true;
      select.prepend(lessonOpt);

      editor.value = matchedLesson[5];
      document.getElementById("editor-help").textContent =
        `Practice task (${matchedLesson[1]}): ${matchedLesson[7]}`;
      executePlaygroundCode();
    } else {
      updateExamples();
    }
  } else {
    updateExamples();
  }
}

const quizBank = {
  html: {
    title: "HTML Knowledge Check",
    questions: [
      ['What is the purpose of HTML?', ['To structure webpage content', 'To store passwords', 'To edit photos', 'To connect to Wi-Fi'], 0, 'HTML describes the structure and meaning of webpage content.'],
      ['Which tag is the main page heading?', ['<head>', '<h1>', '<p>', '<title>'], 1, 'The h1 element is the top-level heading for the page.'],
      ['Which attribute gives an image its source file?', ['href', 'alt', 'src', 'class'], 2, 'The src attribute points to the image file.'],
      ['Which element creates a hyperlink?', ['<a>', '<link>', '<button>', '<nav>'], 0, 'The a element creates a hyperlink using href.'],
      ['Where does visible page content usually go?', ['<head>', '<meta>', '<body>', '<title>'], 2, 'The body contains the content displayed in the browser.'],
      ['Which element creates a bullet list?', ['<ol>', '<ul>', '<li>', '<list>'], 1, 'ul creates an unordered, bulleted list.'],
      ['Which attribute provides descriptive text when an image cannot be viewed?', ['title', 'alt', 'name', 'caption'], 1, 'The alt attribute describes an image for screen readers and when images fail to load.'],
      ['Which semantic tag wraps the primary navigation links of a site?', ['<nav>', '<aside>', '<footer>', '<section>'], 0, 'The <nav> element defines a block of major navigation links.'],
      ['Which input type automatically checks for an email format?', ['type="text"', 'type="mail"', 'type="email"', 'type="address"'], 2, 'Using type="email" enables built-in browser email validation.'],
      ['Which element defines a single row inside an HTML table?', ['<td>', '<th>', '<tr>', '<row>'], 2, '<tr> stands for table row and holds header (<th>) or data (<td>) cells.']
    ]
  },
  css: {
    title: "CSS Knowledge Check",
    questions: [
      ['What does CSS control?', ['Page structure', 'Page presentation and layout', 'Database records', 'Internet speed'], 1, 'CSS controls visual presentation such as color, spacing, and layout.'],
      ['Which selector targets a class named card?', ['#card', '.card', 'card()', '@card'], 1, 'A class selector begins with a dot.'],
      ['Which property changes text color?', ['background', 'font-style', 'color', 'text-size'], 2, 'The color property sets the foreground text color.'],
      ['What does padding control?', ['Space inside an element border', 'Space outside an element', 'Text spelling', 'Page title'], 0, 'Padding is the space between content and border.'],
      ['Which layout system is useful for rows and columns?', ['Alert', 'CSS Grid', 'Prompt', 'Console'], 1, 'CSS Grid is designed for two-dimensional row and column layouts.'],
      ['Which rule applies styles at a screen-width condition?', ['@media', '@screen', '@width', '@responsive'], 0, 'A media query applies styles based on device or viewport conditions.'],
      ['Which selector targets an element with id="header"?', ['.header', '#header', '*header', 'header:id'], 1, 'An ID selector starts with a hash (#) symbol.'],
      ['Which property rounds the corners of a box or button?', ['corner-style', 'border-curve', 'border-radius', 'box-round'], 2, 'border-radius curves the corners of an element’s outer border edge.'],
      ['What does box-sizing: border-box do?', ['Removes all borders', 'Includes padding and border inside the declared width', 'Centers the box automatically', 'Hides overflow text'], 1, 'border-box makes width and height calculations include padding and borders.'],
      ['Which property adds space between items in a Flex or Grid container?', ['spacing', 'gap', 'indent', 'gutter-width'], 1, 'The gap property sets the spacing between rows and columns in Flex and Grid layouts.']
    ]
  },
  javascript: {
    title: 'JavaScript Knowledge Check',
    questions: [
      ['What is JavaScript commonly used for on webpages?', ['Adding interactivity', 'Writing image files', 'Replacing HTML entirely', 'Changing monitor brightness'], 0, 'JavaScript can respond to events and update page content.'],
      ['Which keyword declares a variable that should not be reassigned?', ['let', 'var', 'const', 'static'], 2, 'const creates a binding that cannot be reassigned.'],
      ['Which operator checks strict equality?', ['=', '==', '===', '=>'], 2, '=== compares values without type coercion.'],
      ['What does a function help you do?', ['Repeat or reuse a block of instructions', 'Style a heading', 'Create an image file', 'Open a browser tab automatically'], 0, 'Functions group reusable instructions.'],
      ['Which method listens for a click event?', ['querySelector', 'addEventListener', 'textContent', 'getItem'], 1, 'addEventListener attaches a handler for an event.'],
      ['Which array index is the first item?', ['1', '-1', '0', '2'], 2, 'JavaScript arrays use zero-based indexing.'],
      ['Which method prints messages to the browser developer console?', ['print()', 'console.log()', 'document.write()', 'alert.log()'], 1, 'console.log() outputs debugging messages and values to the console.'],
      ['Which property updates plain text inside a selected HTML element safely?', ['innerHTML', 'textContent', 'style.text', 'valueHTML'], 1, 'textContent updates text safely without parsing input as HTML markup.'],
      ['Which property returns the number of items in an array?', ['array.count', 'array.size', 'array.length', 'array.total'], 2, 'The length property returns the total number of elements in an array.'],
      ['How do you access the name property of a student object?', ['student->name', 'student.name', 'student(name)', 'student::name'], 1, 'Dot notation (object.property) accesses a property value on an object.']
    ]
  }
};

const activityList = document.getElementById("activity-list");
const activityView = document.getElementById("activity-view");
let activeQuizKey = null;

function renderQuizCards() {
  if (!activityList) return;
  activityList.innerHTML = "";
  Object.entries(quizBank).forEach(([key, quiz]) => {
    const latest = quizScores().find((s) => s.id === key);
    const card = document.createElement("article");
    card.className = "quiz-choice-card";
    card.innerHTML = `
      <span class="tag">${languageNames[key]}</span>
      <h2>${quiz.title}</h2>
      <p>${quiz.questions.length} questions · Multiple choice · Instant feedback</p>
      <p class="quiz-latest">${latest ? `Latest result: <strong>${latest.score}/${latest.total} (${latest.percent}%)</strong>` : "Not attempted yet"}</p>
      <button type="button" class="btn-primary">${latest ? "Retake quiz" : "Start quiz"} →</button>
    `;
    card.querySelector("button").addEventListener("click", () => openQuiz(key));
    activityList.appendChild(card);
  });
}

function openQuiz(key) {
  if (!activityView) return;
  activeQuizKey = key;
  const quiz = quizBank[key];
  let answers = {};
  let submitted = false;

  activityView.innerHTML = `
    <div class="quiz-heading">
      <div>
        <span class="tag">${languageNames[key]} QUIZ</span>
        <h2>${quiz.title}</h2>
        <p>Choose one answer for each question. You can change your choices before submitting.</p>
      </div>
      <span class="quiz-count">${quiz.questions.length} questions</span>
    </div>
    <div class="quiz-progress-track"><div id="quiz-progress-fill" class="progress-fill"></div></div>
    <p id="answered-count" class="muted">0 of ${quiz.questions.length} answered</p>
    <div id="quiz-questions"></div>
    <div class="quiz-submit-row">
      <button type="button" class="btn-primary" id="submit-quiz-btn">Submit answers</button>
      <span id="quiz-feedback" role="status"></span>
    </div>
  `;

  const holder = document.getElementById("quiz-questions");
  quiz.questions.forEach((q, i) => {
    const block = document.createElement("fieldset");
    block.className = "question-block";
    const legend = document.createElement("legend");
    legend.textContent = `${i + 1}. ${q[0]}`;
    block.appendChild(legend);

    q[1].forEach((opt, j) => {
      const label = document.createElement("label");
      label.className = "quiz-option";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = "q" + i;
      radio.value = j;
      radio.addEventListener("change", () => {
        answers[i] = j;
        document.getElementById("answered-count").textContent =
          `${Object.keys(answers).length} of ${quiz.questions.length} answered`;
        document.getElementById("quiz-progress-fill").style.width =
          (Object.keys(answers).length / quiz.questions.length) * 100 + "%";
      });
      label.append(radio, document.createTextNode(" " + opt));
      block.appendChild(label);
    });

    const explain = document.createElement("p");
    explain.className = "answer-explanation";
    explain.id = "explain-" + i;
    block.appendChild(explain);
    holder.appendChild(block);
  });

  document.getElementById("submit-quiz-btn").addEventListener("click", () => {
    if (submitted) return;
    const unanswered = quiz.questions.length - Object.keys(answers).length;
    if (unanswered) {
      document.getElementById("quiz-feedback").textContent =
        `Please answer all ${unanswered} remaining question(s) before submitting.`;
      return;
    }

    let score = 0;
    quiz.questions.forEach((q, i) => {
      const correct = answers[i] === q[2];
      if (correct) score++;
      const block = holder.children[i];
      block.classList.add(correct ? "answer-correct" : "answer-incorrect");
      block.querySelectorAll("input").forEach((input) => {
        input.disabled = true;
        if (Number(input.value) === q[2])
          input.parentElement.classList.add("correct-option");
        else if (input.checked)
          input.parentElement.classList.add("wrong-option");
      });
      document.getElementById("explain-" + i).textContent =
        (correct ? "Correct. " : "Review: ") + q[3];
    });

    const total = quiz.questions.length;
    const percent = Math.round((score / total) * 100);
    const entry = {
      id: key,
      title: quiz.title,
      language: key,
      score,
      total,
      percent,
      completedAt: new Date().toISOString(),
    };

    updateActiveUser((u) => {
      const existing = u.scores.findIndex((s) => s.id === key);
      if (existing >= 0) u.scores[existing] = entry;
      else u.scores.push(entry);
    });

    updateDailyStreak();
    submitted = true;
    document.getElementById("submit-quiz-btn").disabled = true;
    document.getElementById("quiz-feedback").innerHTML =
      `<strong>Result: ${score}/${total} (${percent}%).</strong> Your latest result has been saved to your profile.`;
    showToast(`🧠 Quiz scored ${percent}%! Profile updated.`);

    const again = document.createElement("button");
    again.type = "button";
    again.className = "btn-secondary";
    again.textContent = "Retake this quiz";
    again.addEventListener("click", () => openQuiz(key));
    document.querySelector(".quiz-submit-row").appendChild(again);
    renderQuizCards();
  });
}

const AVATARS = ["🚀", "💻", "⚡", "🦊", "🦉", "👾", "🌟", "🧠"];

function getLearnerRank(xp) {
  if (xp >= 1200) return "FRONTEND ARCHITECT";
  if (xp >= 700) return "UI BUILDER";
  if (xp >= 300) return "CODE EXPLORER";
  return "NOVICE CODER";
}

function refreshProfile() {
  const user = getActiveUser();
  const completed = completedLessons();
  const scores = quizScores();
  const totalLessons = Object.values(lessonData).reduce(
    (n, a) => n + a.length,
    0,
  );
  const totalDone = completed.length;
  const totalQuizzes = Object.keys(quizBank).length;
  const attempted = scores.length;
  const xp = calculateXP();

  const nameEl = document.getElementById("profile-name-display");
  if (!nameEl) return;

  nameEl.textContent = user.name;
  const avatarBtn = document.getElementById("avatar-picker-btn");
  if (avatarBtn) avatarBtn.textContent = user.avatar;

  const rankBadge = document.getElementById("learner-rank-badge");
  if (rankBadge) rankBadge.textContent = `${getLearnerRank(xp)} · ${xp} XP`;

  document.getElementById("profile-stats").innerHTML = `
    <div class="profile-stat"><strong>${totalDone}/${totalLessons}</strong><span>Lessons completed</span></div>
    <div class="profile-stat"><strong>${attempted}/${totalQuizzes}</strong><span>Quizzes attempted</span></div>
    <div class="profile-stat"><strong>${scores.length ? Math.round(scores.reduce((n, s) => n + s.percent, 0) / scores.length) : 0}%</strong><span>Average latest quiz score</span></div>
  `;

  const percent = Math.round(
    ((totalDone + attempted) / (totalLessons + totalQuizzes)) * 100,
  );
  document.getElementById("progress-label").textContent = percent + "%";
  document.getElementById("progress-fill").style.width = percent + "%";
  document.getElementById("progress-caption").textContent =
    `${user.name} has completed ${totalDone} of ${totalLessons} lessons and attempted ${attempted} of ${totalQuizzes} quizzes.`;

  const lessonList = document.getElementById("completed-lessons-list");
  if (completed.length) {
    lessonList.innerHTML =
      '<ul class="simple-list">' +
      completed
        .map((id) => {
          const l = Object.values(lessonData)
            .flat()
            .find((x) => x[0] === id);
          return l
            ? `<li>✓ ${escapeHTML(l[1])} <span>${escapeHTML(languageNames[id.split("-")[0]] || "")}</span></li>`
            : "";
        })
        .join("") +
      "</ul>";
  } else {
    lessonList.innerHTML =
      '<p class="empty-state">No completed lessons yet. Start with the HTML learning path.</p>';
  }

  const scoreList = document.getElementById("quiz-scores-list");
  if (scores.length) {
    scoreList.innerHTML =
      '<ul class="simple-list">' +
      scores
        .map(
          (s) =>
            `<li><strong>${escapeHTML(s.title)}</strong><span>${s.score}/${s.total} · ${s.percent}%</span><small>Last attempted: ${new Date(s.completedAt).toLocaleString()}</small></li>`,
        )
        .join("") +
      "</ul>";
  } else {
    scoreList.innerHTML =
      '<p class="empty-state">Your quiz results will appear here after your first submission.</p>';
  }

  const badges = [];
  if (totalDone >= 1)
    badges.push(["🌱", "First steps", "Completed your first lesson."]);
  if (totalDone >= 5)
    badges.push(["📘", "Curious learner", "Completed five lessons."]);
  if (totalDone >= 15)
    badges.push(["🔥", "Learning streak", "Completed fifteen lessons."]);
  if (totalDone === totalLessons)
    badges.push(["🎓", "Curriculum finisher", "Completed all 24 lessons!"]);
  if (scores.length >= 1)
    badges.push(["🎯", "Quiz explorer", "Submitted your first quiz."]);
  if (scores.length === 3)
    badges.push([
      "🧠",
      "Triple challenge",
      "Attempted all three 10-question quizzes.",
    ]);
  if (scores.some((s) => s.percent >= 80))
    badges.push(["🏆", "Strong result", "Scored at least 80% on a quiz."]);

  document.getElementById("badges-list").innerHTML = badges.length
    ? '<div class="badge-grid">' +
      badges
        .map(
          (b) =>
            `<div class="achievement"><span>${b[0]}</span><strong>${b[1]}</strong><small>${b[2]}</small></div>`,
        )
        .join("") +
      "</div>"
    : '<p class="empty-state">Achievements unlock as you learn and complete quizzes.</p>';

  const next = document.getElementById("next-step");
  const nextLang = ["html", "css", "javascript"].find(
    (k) => !scores.some((s) => s.id === k),
  );
  if (totalDone < totalLessons) {
    const nextLesson = Object.values(lessonData)
      .flat()
      .find((l) => !completed.includes(l[0]));
    next.innerHTML = `<p>Continue with <strong>${escapeHTML(nextLesson[1])}</strong> in ${languageNames[nextLesson[0].split("-")[0]]}.</p><a class="btn-primary inline-button" href="app.html">Continue learning →</a>`;
  } else if (nextLang) {
    next.innerHTML = `<p>All lessons are complete. Try the ${languageNames[nextLang]} knowledge check next.</p><a class="btn-primary inline-button" href="quizzes.html">Go to quizzes →</a>`;
  } else {
    next.innerHTML =
      '<p>Fantastic progress! You have completed all lessons and attempted all three quizzes. Keep practicing in Hands-on.</p><a class="btn-primary inline-button" href="playground.html">Open Hands-on →</a>';
  }
}

document.getElementById("avatar-picker-btn")?.addEventListener("click", () => {
  const user = getActiveUser();
  const next = AVATARS[(AVATARS.indexOf(user.avatar) + 1) % AVATARS.length];
  updateActiveUser((u) => {
    u.avatar = next;
  });
  refreshAllViews();
});

const editName = document.getElementById("edit-name-btn");
if (editName) {
  editName.addEventListener("click", () => {
    const user = getActiveUser();
    const name = prompt(
      "What name should appear on your learner card?",
      user.name,
    );
    if (name !== null && name.trim()) {
      updateActiveUser((u) => {
        u.name = name.trim().slice(0, 32);
      });
      refreshAllViews();
      showToast("Display name updated!");
    }
  });
}

document
  .getElementById("switch-user-btn")
  ?.addEventListener("click", openUserSwitcherModal);

const exportBtn = document.getElementById("export-progress-btn");
if (exportBtn) {
  exportBtn.addEventListener("click", () => {
    const user = getActiveUser();
    const data = {
      studentName: user.name,
      xp: calculateXP(),
      exportedAt: new Date().toISOString(),
      completedLessons: completedLessons(),
      latestQuizResults: quizScores(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `codecode-${user.name.toLowerCase().replace(/\s+/g, "-")}-progress.json`;
    a.click();
    URL.revokeObjectURL(url);
    document.getElementById("profile-message").textContent =
      "Your progress file has been downloaded.";
  });
}

const resetBtn = document.getElementById("reset-progress-btn");
if (resetBtn) {
  resetBtn.addEventListener("click", () => {
    const user = getActiveUser();
    if (
      confirm(
        `Reset completed lessons and quiz results for ${user.name}? This cannot be undone.`,
      )
    ) {
      updateActiveUser((u) => {
        u.lessons = [];
        u.scores = [];
      });
      refreshAllViews();
      document.getElementById("profile-message").textContent =
        "Your learning progress has been reset.";
    }
  });
}

function refreshAllViews() {
  updateNavUserPill();
  renderHomeStats();

  if (document.getElementById("lesson-list")) {
    showModules(selectedLanguage, selectedLessonId);
    renderLearningOverview();
  }

  if (activityList) {
    renderQuizCards();
    if (activeQuizKey) {
      openQuiz(activeQuizKey);
    } else {
      activityView.innerHTML =
        '<div class="empty-state"><h2>Choose a quiz to begin</h2><p>Complete the 10-question HTML, CSS, and JavaScript knowledge checks. Your profile always shows the latest score for each subject.</p></div>';
    }
  }

  if (document.getElementById("profile-name-display")) {
    refreshProfile();
  }
}

// Automatically update everything if another tab/window switches users or updates progress
window.addEventListener("storage", (event) => {
  if (event.key === STORE.users || event.key === STORE.activeUser) {
    refreshAllViews();
  } else if (event.key === STORE.theme) {
    applyTheme(getPreferredTheme());
  }
});

// Initialize all active page views on load
refreshAllViews();