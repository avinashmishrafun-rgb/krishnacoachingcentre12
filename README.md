# Krishna Coaching Center — Website & Smart Learning Management System

Official website, Student Learning Portal, Admin Dashboard, Online Examination System, and bilingual (English / Hindi) AI Teacher tools for **Krishna Coaching Center, Kadipur, Sultanpur, Uttar Pradesh**.

## Features Included
- **Public Institute Website** — Hero, **Aditya Bhushan Pandey** (96.83%, Sultanpur District Topper, UP State Rank 6, 2025–26) showcase, Director **Sangeeta Mishra (M.A., B.Ed.)**, Classes & Courses, Faculty, Announcements, Study Materials, Testimonials, FAQ, Google Maps embed, Contact Inquiry Form, and Online Admission Form generating unique Application Numbers (`ADM-2026-XXXX`).
- **Role-Based Auth & Portals** — Protected **Admin Dashboard** and **Student Portal** powered by Firebase Authentication and Cloud Firestore.
- **Admin Dashboard** — Student CRUD + UID linking + Excel/PDF export, Online Admission Review (1-click Approve & Enroll), Teachers, Classes & Fee structure, Daily Attendance marking, Fee Ledger + Printable/PDF Receipts + Reminder copy, Study Materials, Online Exam builder, Results, Announcements, Achievements, and Inquiries.
- **Online Examination Module** — Timed MCQ tests with question palette navigation, mark for review, negative marking, auto-submission, instant score breakdown, and Firestore persistence.
- **7 Gemini AI Tools (Server-Side)** — AI Teacher, AI Notes Generator, Question Paper Generator, MCQ Generator (with Admin 1-click Save as Online Exam), Homework Assistant, Doubt Solver (text + photo upload), and Interactive Quiz Generator in English, Hindi, and Bilingual modes.

## Firebase Configuration & Setup
1. Cloud Firestore and Google Sign-In are pre-configured in `firebase-applet-config.json` and secured by `firestore.rules`.
2. **Optional Email/Password Login**: To allow students to register/sign in with Email & Password in addition to Google Sign-In, open the **Firebase Console → Authentication → Sign-in method** and enable **Email/Password**.
3. **Sample Data**: Sign in as the administrator (`avinashmishra.fun@gmail.com`) and click **Load Sample Data** inside the Admin Dashboard header to populate Firestore once with clearly labeled sample records plus Aditya Bhushan Pandey's featured achievement.

## Environment Variables
See `.env.example`:
- `GEMINI_API_KEY` — Configured server-side in **Settings > Secrets** (never exposed to browser code).
- `APP_URL` — Public service URL used for `sitemap.xml` and `robots.txt`.

## Local Commands & Deployment
- Development server: `npm run dev` (Express + Vite middleware on port 3000)
- Production build: `npm run build`
- Type check: `npm run lint`
- Deploy static frontend + Firestore rules with Firebase CLI:
  ```bash
  npm run build
  firebase deploy --only hosting,firestore:rules
  ```
*(Note: The `/api/ai/generate` endpoint requires the Node/Express server or a Cloud Function when hosting outside AI Studio.)*
