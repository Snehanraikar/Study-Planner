# Planner: Placement Mastery + AI track

A study planner modelled on the Planly "Placement Mastery" plan: 18 sprints, 119 days and 1010 topics (~352h). It adds an AI/ML track of 118 topics (~79h) that goes from basics to advanced.

## Run
Open `index.html` in Chrome. Nothing needs installing.

## Topic links
Clicking a topic name (↗) opens that lesson or problem on takeUforward in a new tab and starts the study timer. Planly works the same way. The links use Planly's own URL format, including your plan's task IDs. All 1010 were checked against the live plan data. Which pages you can open depends on your takeUforward login and plan, just as on the website. Click ⓘ to see a topic's details, notes and resources.

## Features
- **Dashboard:** overall progress ring, sprint day tracker, today's tasks, today's progress, estimated completion date and a "Continue where you left off" button.
- **My Plan:** Current, Upcoming, Completed, All Sprints and Backlog tabs, with subject filters and search. Each sprint has a review.
- **Per-topic timer and notes:** the drawer also has resource links.
- **Missed days:** backlog view plus "Shift plan to today". "Take a break" pushes the plan forward.
- **Revision list:** topics you starred.
- **Insights:** progress by subject, a 14-day study chart and your streak.
- **Plan Setup:** the intake questions, subject selection and daily hours. The AI track can be off, placed after the core plan, or run in parallel every day.
- **Backups:** export and import as JSON. Progress is saved in localStorage.

## Files
- `js/data-core.js`: the Placement Mastery plan with its original day and sprint layout.
- `js/data-ai.js`: the AI modules (Foundations, Math, Python, Classical ML, Deep Learning, Transformers & LLMs, Building with LLMs, Advanced AI Engineering, AI System Design & Interview Prep).
- `js/app.js`: the app logic.
- `css/styles.css`: styles, with dark and light themes.
