# Jackie Jeans — Smart Fit Onboarding Experience
### Internship Hiring Challenge Project
**Developed by:** Shaik Rajiummar

An end-to-end, high-fidelity, mobile-first onboarding experience for **Jackie Jeans**. The project aims to eliminate the classic sizing guesswork of online denim shopping. It implements two fully functional onboarding flows: a step-by-step **Interactive Fit Quiz** (Manual) and a conversational **AI Voice Stylist** (Voice-to-Voice).

---

## 🌟 Key Features

### 1. Interactive Fit Quiz (Manual Flow)
- **Guided Form Wizard**: Leads the user through 10 vital fit questions using slide-in card transitions.
- **Form Validation**: Checks inputs (e.g. waist, height, hip sizes) dynamically before advancing.
- **Dynamic Sizing Steps**: Step 9 (brand sizing) automatically generates droplists *only* for the brands selected in Step 8 (multi-select).
- **Responsive Layout**: Designed mobile-first, matching modern iOS/Android web standards.

### 2. AI Voice Stylist (Voice Flow)
- **Hands-Free Styling**: Integrates with the browser's native Web Speech API (`SpeechSynthesis` and `SpeechRecognition`). The microphone opens automatically as soon as the stylist finishes speaking.
- **Real-Time Waveform Visualizer**: Concentric rings animate dynamically to indicate stylist states: `Speaking` (pink), `Listening` (cyan), `Thinking` (purple), and `Idle` (static).
- **Fuzzy NLP Spoken Parser**: Successfully maps spoken words (e.g. *"five foot eight"*, *"skip it"*, *"thirty-two"*) into exact form inputs.
- **Correction Fallbacks**: Provides a "Tap to Edit" pencil icon on user speech transcript bubbles, alongside a manual keyboard overlay typing fallback.

### 3. Recommendation & Handoff Engine
- **Size Calibration**: Computes ideal waist and inseam values based on measurements and height proportions. Adjusts sizing up/down based on fit preferences.
- **Personalized Notes**: Evaluates fit frustrations (e.g. recommending a Contour line for waist gaps, or Curvy cut with extra hip room for hip tightness).
- **Profile Resume Caching**: Caches your completed fit profile to `localStorage` for returning visits.
- **Storefront Redirect**: Automatically counts down and redirects the user to the storefront (`https://jackie-jeans.vercel.app/`), passing all dimension details as search query parameters.

---

## 📂 File Structure

- `index.html` — Layout structures, dialog modals, SVG overlays, and SEO tags.
- `style.css` — Custom indigo-violet dark mode theme, glassmorphism card properties, and visualizer animations.
- `app.js` — Client-side state machine, Web Speech API controllers, NLP parser, and redirect logic.
- `vercel.json` — Deployment configurations for Vercel.
- `netlify.toml` — Deployment configurations for Netlify.
- `jackie_jeans_onboarding_report.pdf` — Compiled final project report.

---

## 🚀 Getting Started

### Local Setup
1. Clone this repository:
   ```bash
   git clone https://github.com/shaikrajiummar/Jackie-Jeans-Onboarding-Experience.git
   cd Jackie-Jeans-Onboarding-Experience
   ```
2. Run a local web server (e.g. Python):
   ```bash
   python -m http.server 3000
   ```
3. Open `http://localhost:3000` in Chrome or Safari.

### One-Click Deployment
- **Vercel**: Import this GitHub repository into Vercel. It will read `vercel.json` and deploy it instantly.
- **Netlify**: Import this GitHub repository into Netlify. It will read `netlify.toml` and deploy it instantly.
