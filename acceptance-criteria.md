# CODECODE Acceptance Criteria

# Feature: Structured Learning & Interactive Practice
## US1 — Learn a language step by step
* AC1.1 - Given a student opens the learning paths section, When they select HTML, CSS, or JavaScript, Then the platform displays a sequential list of lessons arranged from beginner to advanced topics.
* AC1.2 - Given a student opens any lesson, When they read the module, Then it includes a plain-language explanation, a code example, and a small task to complete before marking the lesson done.

## US2 — Understand each example
* AC2.1 - Given a student views a lesson or playground sample, When the example loads, Then it displays formatted code alongside plain-language notes, a real-world analogy, and the expected output.
* AC2.2 - Given a student reads the expected output, When they compare it with the code snippet, Then every key tag, property, or statement in the snippet is explained in the accompanying notes.

## US3 — Practice in a guided playground
* AC3.1 - Given a student navigates to the playground page, When they select an HTML, CSS, or JavaScript starter example, Then the editor populates with editable code for that language.
* AC3.2 - Given a student modifies the code in the editor and clicks the run button, When the code executes, Then the live preview panel immediately renders the updated output without requiring external tools.

# Feature: Knowledge Checks & Progress Tracking
## US1 — Check my knowledge
* AC1.1 - Given a student opens the quizzes page, When they choose HTML, CSS, or JavaScript, Then a subject-specific multiple-choice quiz loads.
* AC1.2 - Given a student submits their quiz answers, **When** the results are graded, **Then** the platform displays their score along with feedback and explanations for both correct and incorrect answers.

## US2 — Keep quiz results current
* AC2.1 - Given a student has previously completed a quiz for a subject, When they retake that same quiz and submit a new attempt, Then the newly earned score overwrites the previous score for that subject.
* AC2.2 - Given a student retakes only one subject's quiz, When the score updates, Then saved quiz scores for the other subjects remain unchanged.

## US3 — Track my learning progress
* AC3.1 - Given a student visits their profile or dashboard, When the page loads, Then it displays a list of completed lessons, latest quiz scores per subject, an overall completion percentage bar, and unlocked achievement badges.
* AC3.2 - Given a student completes a new lesson or passes a quiz, When they return to the progress view, Then the progress indicator and achievement statuses reflect the update immediately.

# Feature: Learner Profile, Export & Responsive Access
## US1 — Personalize and keep a copy of progress
* AC1.1 - Given a student is on the profile page, When they enter and save a display name, Then that name appears on their learner profile and in exported reports.
* AC1.2 - Given a student clicks the download progress report button, When the export triggers, Then a downloadable file containing their display name, completed lessons, quiz scores, and achievements is saved to their device.

## US2 — Use the platform on different screens
* AC2.1 - Given a student accesses CODECODE on a mobile, tablet, or desktop viewport, When the screen size changes, Then navigation menus, lesson cards, and the code playground adapt without horizontal overflow or overlapping controls.
* AC2.2 - Given a student navigates using only a keyboard, When they press Tab, Enter, or arrow keys, Then all interactive buttons, inputs, tabs, and quiz options are reachable with visible focus indicators.

## US3 — Persist learner progress across sessions
* AC3.1 - Given a student updates their display name, completes lessons, or finishes a quiz, When they close or refresh the browser tab, Then all data is stored in browser storage (localStorage).
* AC3.2 - Given a returning student reopens CODECODE on the same browser, When the application initializes, Then their saved display name, lesson checkmarks, quiz results, and achievements load automatically.