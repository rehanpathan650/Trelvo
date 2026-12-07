# Trelvo demo: voiceover script

About 4 minutes 15 seconds at a relaxed pace (around 600 words).

## How to record the audio

- Record **one file per scene** and name them `01.m4a`, `02.m4a` … `12.m4a`. Any format works (mp3, m4a, wav).
  - Separate files let me fit the video to each clip exactly.
  - If you fumble a line, you only redo that scene.
- Use a quiet room and keep the phone or mic about a hand's width from your mouth.
- Leave about half a second of silence at the start and end of each clip.
- Don't worry about speed. The video will be stretched to match whatever length each clip is.

Each scene shows what will be on screen, then the words to read.

---

### Scene 01: Intro
*Screen: the live landing page, slowly scrolling.*

> Hi, I'm Rehan Pathan. This is Trelvo, a service provider onboarding portal, similar to how Urban Company or ExtraHand bring new professionals onto their platform. Providers sign up, build a profile, upload their documents and submit for verification. An admin reviews each application and approves or rejects it. It's built with the MERN stack: MongoDB, Express, React and Node.

### Scene 02: Project structure
*Screen: VS Code, the folder tree with `client` and `server` expanded.*

> The repository has two apps. The server is an Express REST API, split into routes, controllers, models, middleware, validators and services. The client is a React app built with Vite and Tailwind, organised into pages, reusable components, hooks and context.

### Scene 03: Registration
*Screen: the live site, filling in the register form; the password strength meter reacts.*

> Let's start as a service provider. Registration is validated on both sides: Zod schemas in the browser and again on the server. The password meter gives instant feedback, and once the account is created a verification email is sent through Gmail.

### Scene 04: Onboarding wizard
*Screen: the five-step profile wizard: about you, services and skills, service area, documents, review.*

> Onboarding is a five-step wizard. The provider adds their details, picks service categories, adds skills and years of experience, sets their service location and radius, and uploads a profile photo plus their ID and address proof. Every step saves on its own, so nothing is lost if they leave halfway.

### Scene 05: Upload security
*Screen: VS Code: `server/src/middleware/upload.js` and `lib/fileSignature.js`.*

> Uploads are handled carefully. The server ignores the file name and the declared type and checks the file's actual bytes instead. Only JPG, PNG, WEBP and PDF are allowed. Files are never public. They can only be opened through an authenticated route that checks who is asking.

### Scene 06: Submit and status
*Screen: review step, submit, then the status page with the four-step tracker.*

> After a final review the provider submits. Their dashboard now shows the application is in review, a completion checklist and a timeline of every status change. They can still edit their profile while they wait, right up until it's approved.

### Scene 07: Admin dashboard
*Screen: sign in as admin; the dashboard with stats, the submissions chart and the review queue.*

> Now the admin side. Role-based access means providers can never reach these pages. The protection is on the API as well as the routes. The dashboard shows totals, a fourteen-day submissions chart, the approval rate, the average decision time and the oldest applications waiting.

### Scene 08: Search, filter, paginate
*Screen: the providers list; typing a search, changing the status, category and city filters, moving to page 2.*

> The providers list supports search by name, email, phone, skill or city, filters for status, category and city, sorting, and server-side pagination, so it stays fast as the list grows.

### Scene 09: Review and decide
*Screen: a provider detail page; open a document in the viewer; reject with a remark; then approve another provider.*

> Opening a provider shows their full profile and their documents, which open right here in a viewer. If something's wrong, the admin rejects with a remark, and the provider gets an email explaining exactly what to fix. Approving works the same way, and every decision is written to the activity log.

### Scene 10: Backend and security
*Screen: VS Code: `routes/index.js`, then `middleware/auth.js`, then the Swagger docs page.*

> On the backend, authentication uses short-lived JWT access tokens with rotating refresh tokens, stored in HTTP-only cookies. There's rate limiting, account lockout after repeated failed logins, CSRF protection and optional two-step verification. All errors go through one handler that returns consistent JSON. The whole API is documented with Swagger, and there's a Postman collection in the repo.

### Scene 11: Extras
*Screen: toggle dark mode; resize to mobile width; the terminal running the tests.*

> A few extras: dark mode, a fully responsive layout, and real email notifications. The server has thirty-three API tests and the client has component tests plus an end-to-end test of the whole journey. There's also a Docker setup that can run several API instances behind a load balancer.

### Scene 12: Close
*Screen: the live site's landing page, then the GitHub repository.*

> The app is deployed on Vercel with MongoDB Atlas, and the links, setup steps and screenshots are all in the README. Thanks for watching.
