# CODECODE Acceptance Criteria

# Acceptance criteria

### Feature: Homepage and Navigation

US1: View Homepage

- AC1.1: The homepage must display the CODECODE name and tagline.
- AC1.2: The homepage must provide an introduction explaining the purpose of the platform.

US2: View Learning Statistics

- AC2.1: The homepage must display the student's completed lessons, XP, and daily streak.
- AC2.2: The displayed statistics must update when the student completes learning activities.

US3: Navigate Website Pages

- AC3.1: The navigation menu must provide links to Home, Lessons, Playground, Quizzes, and Profile.
- AC3.2: Selecting a navigation link must open the corresponding page.

### Feature: Structured Learning Modules

US1: Select Learning Subjects

- AC1.1: The lessons page must provide HTML, CSS, and JavaScript subject selections.
- AC1.2: Selecting a subject must display its corresponding lessons.

US2: Access Organized Lessons

- AC2.1: Each subject must contain eight lessons arranged in a structured sequence.
- AC2.2: Students must be able to navigate between available lessons.

US3: Understand Lesson Content

- AC3.1: Each lesson must provide a plain-language explanation and code example.
- AC3.2: Each lesson must include an analogy, code notes, and a small practice task.

### Feature: Hands-on Coding Playground

US1: Select Starter Examples

- AC1.1: The playground must provide HTML, CSS, and JavaScript starter examples.
- AC1.2: Selecting a starter example must automatically load its code into the editor.

US2: Edit and Run Code

- AC2.1: The playground must allow students to modify the code in the editor.
- AC2.2: Clicking Run must update the live preview with the modified code.

US3: Use Playground Tools

- AC3.1: The playground must provide Reset, Desktop/Mobile viewport controls, and a Console panel.
- AC3.2: The Console panel must display JavaScript output and runtime errors.

### Feature: Lesson-to-Playground Integration

US1: Open Lesson Examples

- AC1.1: Lessons with code examples must provide an option to open the example in the playground.
- AC1.2: Selecting the option must redirect the student to the playground.

US2: Load Selected Lesson Code

- AC2.1: The playground must receive the selected lesson information through a URL parameter.
- AC2.2: The corresponding lesson code must automatically appear in the editor.

US3: Modify Lesson Examples

- AC3.1: The student must be able to edit the loaded lesson code.
- AC3.2: Clicking Run must display the modified code's output in the live preview.

### Feature: Quizzes and Coding Challenges

US1: Answer Subject Quizzes

- AC1.1: The quiz page must provide separate HTML, CSS, and JavaScript quizzes.
- AC1.2: Each subject quiz must contain ten multiple-choice questions.

US2: Receive Quiz Results

- AC2.1: The system must calculate and display the student's quiz score after submission.
- AC2.2: The system must provide explanations for correct and incorrect answers.

US3: Complete Coding Challenges

- AC3.1: The quiz section must provide coding challenges related to frontend development.
- AC3.2: Each challenge must display instructions and feedback about the student's result.

### Feature: Quiz Score Management

US1: Save Latest Quiz Scores

- AC1.1: The system must save the latest quiz score for each subject.
- AC1.2: The profile page must display the latest HTML, CSS, and JavaScript scores.

US2: Replace Previous Scores

- AC2.1: Retaking a subject quiz must replace the previously saved score for that subject.
- AC2.2: The profile must display the newly recorded score.

US3: Preserve Other Subject Scores

- AC3.1: Retaking the HTML quiz must not change the saved CSS and JavaScript scores.
- AC3.2: Retaking the CSS or JavaScript quiz must not change the scores of the other subjects.

### Feature: Student Profile and Progress Tracking

US1: View Completed Lessons

- AC1.1: The profile page must display the number of completed lessons.
- AC1.2: The system must update the completed lesson count when a lesson is marked complete.

US2: View Learning Records

- AC2.1: The profile must display the student's XP, daily streak, and latest quiz scores.
- AC2.2: The profile must display earned achievements and badges.

US3: View Suggested Activities

- AC3.1: The profile must provide a suggested next learning activity.
- AC3.2: Selecting the suggested activity must direct the student to the corresponding section.

### Feature: Learner Profile Customization

US1: Edit Display Name

- AC1.1: The profile page must allow students to enter and edit their display name.
- AC1.2: The system must save and display the updated name.

US2: Select Avatar

- AC2.1: The profile page must provide available avatar options.
- AC2.2: Selecting an avatar must update the profile picture and save the selection.

US3: Switch Learner Profiles

- AC3.1: The system must provide an option to switch between saved learner profiles.
- AC3.2: Selecting another learner must display that learner's saved information and progress.

### Feature: Progress Saving and Export

US1: Save Learning Progress

- AC1.1: The system must save completed lessons and quiz results in browser localStorage.
- AC1.2: The system must save profile information and learning progress.

US2: Restore Saved Progress

- AC2.1: The system must retrieve saved learner information when CODECODE is reopened in the same browser.
- AC2.2: Previously saved lessons, scores, and profile settings must be restored.

US3: Export Progress Report

- AC3.1: The profile page must provide an option to export a progress report.
- AC3.2: The exported JSON file must include the display name, completed lessons, quiz scores, and achievements.

### Feature: Display Mode and Accessibility

US1: Switch Display Mode

- AC1.1: The website must provide Light Mode and Dark Mode options.
- AC1.2: Selecting a mode must update the website's colors and appearance.

US2: Save Display Preference

- AC2.1: The system must save the selected display mode in browser storage.
- AC2.2: The selected theme must remain active when navigating between pages or refreshing the browser.

US3: Support Different Devices and Keyboard Navigation

- AC3.1: The website must adjust its layout for desktop, tablet, and mobile screens without unwanted overlapping.
- AC3.2: Buttons, links, inputs, tabs, and quiz options must support keyboard navigation with visible focus indicators.
