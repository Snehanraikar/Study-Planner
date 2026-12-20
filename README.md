# Planner: Placement Mastery + AI track

A study planner modelled on the Planly "Placement Mastery" plan: 18 sprints, 119 days and 1010 topics (~352h). It adds an AI/ML track of 118 topics (~79h) that goes from basics to advanced.

## Run
Open `index.html` in Chrome. Nothing needs installing.

## Topic pages and lessons
Clicking a topic opens its page inside the planner (`#/topic/<id>`) and starts the study timer. Like a Planly lesson, the page shows the full lesson for that topic:

- **Theory topics:** the concept explained step by step, worked examples, diagrams and comparison tables, code where relevant, key takeaways and interview questions.
- **DSA problems:** the problem statement with examples and constraints, then brute-force → better → optimal approaches, each with intuition, algorithm steps, code in **C++ / Java / Python** (tabs; your choice is remembered), complexity, a dry run and edge cases.
- **SQL problems:** the tables, the expected output, the query and how it works.

Beside the lesson: an "On this page" outline, the timer, the rest of that day's topics, and resource links. Under it: your notes (saved automatically), Previous/Next and Mark complete.

Lessons are original Markdown files in `content/lessons/<id>.md` (format in [`content/LESSON_FORMAT.md`](content/LESSON_FORMAT.md)). After adding or editing one, rebuild the bundles:

```
node tools/build-lessons.js          # writes js/lessons/*.js and js/lessons-index.js
node tools/build-lessons.js --check  # lists missing lessons and formatting problems
```

The app loads each lesson bundle (50 topics) only when you open one of its topics, so it still opens straight from `index.html` without a server.

## Cloud sync (optional)
Progress can sync across devices through a private GitHub Gist on your own account.
1. Create a [classic token](https://github.com/settings/tokens/new?scopes=gist&description=Study%20Planner%20sync) with only the **gist** permission.
2. In the app, open **Plan Setup → Cloud sync**, paste the token and click **Connect**. The app finds or creates a private Gist named `study-planner-progress.json`.
3. Repeat step 2 on each device with the same token.

The app syncs when it opens, when you return to the tab, every 5 minutes and a few seconds after each change. Changes from different devices are merged topic by topic, with the newer change winning. The token stays in each browser and is sent only to `api.github.com`.

For a fixed address on every device, host the app with GitHub Pages: in the repo, go to Settings → Pages and deploy from the `main` branch, root folder.

## Features
- **Dashboard:** overall progress ring, sprint day tracker, today's tasks, today's progress, estimated completion date and a "Continue where you left off" button.
- **My Plan:** Current, Upcoming, Completed, All Sprints and Backlog tabs, with subject filters and search. Each sprint has a review.
- **Lessons:** every topic has a full lesson on its topic page.
- **Per-topic timer and notes:** the drawer also has resource links.
- **Missed days:** backlog view plus "Shift plan to today". "Take a break" pushes the plan forward.
- **Revision list:** topics you starred.
- **Insights:** progress by subject, a 14-day study chart and your streak.
- **Plan Setup:** the intake questions, subject selection and daily hours. The AI track can be off, placed after the core plan, or run in parallel every day.
- **Backups:** export and import as JSON. Progress is saved in localStorage.

## Files
- `content/lessons/*.md`: one lesson per topic (`c0`… core plan in order, `a0`… AI track).
- `tools/build-lessons.js`: bundles the lessons into `js/lessons/`.
- `js/lesson.js`: loads lesson bundles and renders their Markdown (code tabs, tables, callouts).
- `js/data-core.js`: the Placement Mastery plan with its original day and sprint layout.
- `js/data-ai.js`: the AI modules (Foundations, Math, Python, Classical ML, Deep Learning, Transformers & LLMs, Building with LLMs, Advanced AI Engineering, AI System Design & Interview Prep).
- `js/app.js`: the app logic.
- `css/styles.css`: styles, with dark and light themes.

When you change a CSS or JS file, raise the `?v=` number on its tag in `index.html` so browsers load the new version instead of a cached copy.
