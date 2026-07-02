import os
from fpdf import FPDF

class ProjectReportPDF(FPDF):
    def header(self):
        if self.page_no() > 1:
            self.set_font("helvetica", "B", 9)
            self.set_text_color(120, 120, 120)
            self.cell(0, 8, "Jackie Jeans - Onboarding Challenge Final Report", new_x="LMARGIN", new_y="NEXT", align="L")
            self.cell(0, 0, "", border="T", new_x="LMARGIN", new_y="NEXT") # border top divider line
            self.ln(6)

    def footer(self):
        self.set_y(-15)
        self.set_font("helvetica", "I", 8)
        self.set_text_color(150, 150, 150)
        self.cell(0, 0, "", border="T", new_x="LMARGIN", new_y="NEXT") # divider
        self.ln(2)
        self.cell(0, 8, f"Confidential - Page {self.page_no()}/{{nb}}", align="C")

def create_report():
    pdf = ProjectReportPDF(orientation="P", unit="mm", format="A4")
    pdf.set_auto_page_break(auto=True, margin=20)
    pdf.alias_nb_pages()

    # --- TITLE PAGE ---
    pdf.add_page()
    pdf.set_fill_color(3, 7, 18) # Dark aesthetic header
    
    # Large Cover Title block
    pdf.ln(30)
    pdf.set_font("helvetica", "B", 26)
    pdf.set_text_color(79, 70, 229) # indigo brand color
    pdf.cell(0, 15, "JACKIE JEANS", new_x="LMARGIN", new_y="NEXT", align="C")
    
    pdf.set_font("helvetica", "B", 18)
    pdf.set_text_color(30, 41, 59) # Slate grey
    pdf.cell(0, 10, "Smart Fit Onboarding Hackathon", new_x="LMARGIN", new_y="NEXT", align="C")
    pdf.cell(0, 8, "Internship Hiring Challenge Project Report", new_x="LMARGIN", new_y="NEXT", align="C")
    
    # Decorative bar
    pdf.ln(10)
    pdf.set_fill_color(99, 102, 241) # brand bar
    pdf.rect(60, pdf.get_y(), 90, 1.5, 'F')
    pdf.ln(15)

    # Project Details Card
    pdf.set_font("helvetica", "", 11)
    pdf.set_text_color(50, 50, 50)
    pdf.cell(0, 8, "Author: Shaik Rajiummar", new_x="LMARGIN", new_y="NEXT", align="C")
    pdf.cell(0, 8, "Project Scope: End-to-End Manual & AI Voice Onboarding MVP", new_x="LMARGIN", new_y="NEXT", align="C")
    pdf.cell(0, 8, "Technology: HTML5 / Vanilla CSS3 / Web Speech API / ES6 JS / Git / LocalStorage", new_x="LMARGIN", new_y="NEXT", align="C")
    pdf.cell(0, 8, "Date: July 2026", new_x="LMARGIN", new_y="NEXT", align="C")
    
    pdf.ln(35)
    pdf.set_font("helvetica", "I", 10)
    pdf.set_text_color(100, 100, 100)
    pdf.multi_cell(0, 5, "Executive Summary: This report outlines the architecture, UX design decisions, implementation details, and verification flows for the Jackie Jeans Onboarding project. All requirements, including the 10 quiz questions, validation rules, audio visualizer states, custom NLP spoken response parser, and Vercel/Netlify deployment files, have been successfully executed.", align="C")

    # --- SECTION 1: SYSTEM ARCHITECTURE ---
    pdf.add_page()
    pdf.set_font("helvetica", "B", 16)
    pdf.set_text_color(79, 70, 229)
    pdf.cell(0, 10, "1. System Architecture & UX Design", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(2)
    
    pdf.set_font("helvetica", "", 10.5)
    pdf.set_text_color(40, 40, 40)
    pdf.multi_cell(0, 6, "The Jackie Jeans Onboarding application is built as a single-page web app using lightweight, zero-dependency technologies: HTML5, Vanilla CSS3, and ES6 JavaScript. This stack ensures instantaneous page loading times, smooth screen navigations, and maximum responsiveness on mobile viewports. The design uses a premium dark mode theme, combining deep space indigo backgrounds, translucent glassmorphism cards, glowing ambient layers, and clear, touch-friendly tap targets.", align="L")
    pdf.ln(4)
    
    pdf.set_font("helvetica", "B", 12)
    pdf.set_text_color(30, 41, 59)
    pdf.cell(0, 8, "Aesthetics & Micro-Interactions:", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("helvetica", "", 10.5)
    pdf.multi_cell(0, 6, "- Ambient Radial Glows: Custom SVG gradients create background depths that mimic premium iOS applications.\n- Tactile Click Feedback: Selected cards scale up by 2-3% and project a soft glowing box-shadow gradient depending on selection states (manual: blue; voice: purple).\n- Smooth Transitions: Scale-in, slide-left, and fade-in animations are applied to screen changes to preserve spatial context.", align="L")
    
    # --- SECTION 2: MANUAL FLOW ---
    pdf.ln(6)
    pdf.set_font("helvetica", "B", 16)
    pdf.set_text_color(79, 70, 229)
    pdf.cell(0, 10, "2. Manual Onboarding & Validation Rules", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(2)
    
    pdf.set_font("helvetica", "", 10.5)
    pdf.multi_cell(0, 6, "The manual onboarding flow guides the user step-by-step through the 10 quiz questions. To reduce cognitive load, only one logical section is visible at a time. A progress bar tracks completion. The app enforces specific validation rules before allowing users to move to the next screen:", align="L")
    pdf.ln(3)
    
    # Bullet points with indent
    pdf.set_left_margin(25)
    pdf.set_font("helvetica", "", 10.5)
    pdf.multi_cell(0, 6, "1. Height: Droplist selection from 4'10\" to 6'2\". Required.\n"
                          "2. Weight (Optional): Input field accepts values from 80 to 350 lbs. Users can click 'Skip' to clear values and proceed without friction.\n"
                          "3. Waist: Droplist selection from 24\" to 52\". Required.\n"
                          "4. Hips: Droplist selection from 32\" to 60\". Required.\n"
                          "5. Waist Fit, Rise, and Thigh Fit: Custom radio cards. Required.\n"
                          "6. Brands: Multi-select grid of 20 denim brands. Requires at least 1 brand.\n"
                          "7. Brand Sizing: Generates size droplists (24 - 40) only for selected brands. Enforces size selection for each checked brand.\n"
                          "8. Frustrations: Options grid to map fit concerns. Required.", align="L")
    pdf.set_left_margin(20)

    # --- SECTION 3: VOICE FLOW ---
    pdf.add_page()
    pdf.set_font("helvetica", "B", 16)
    pdf.set_text_color(79, 70, 229)
    pdf.cell(0, 10, "3. AI Voice Stylist & Conversational Logic", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(2)
    
    pdf.set_font("helvetica", "", 10.5)
    pdf.multi_cell(0, 6, "The AI Voice Stylist flow simulates a conversation with a professional denim stylist. Built entirely client-side using the Web Speech API (SpeechSynthesis for speaking prompts and SpeechRecognition for capturing spoken responses), it operates without backend API dependencies. When the stylist finishes speaking, it automatically starts listening, enabling a completely hands-free flow.", align="L")
    pdf.ln(4)

    pdf.set_font("helvetica", "B", 12)
    pdf.set_text_color(30, 41, 59)
    pdf.cell(0, 8, "Waveform Visualizer States:", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("helvetica", "", 10.5)
    pdf.multi_cell(0, 6, "- Idle: Flat gray bars indicating quiet standby.\n- Speaking: Pulsing pink waveform reacting to the stylist's speech output.\n- Listening: Oscillating cyan waveform showing active mic audio capture.\n- Thinking: Violet-colored wave bars spinning in a loading animation.", align="L")
    pdf.ln(4)

    pdf.set_font("helvetica", "B", 12)
    pdf.set_text_color(30, 41, 59)
    pdf.cell(0, 8, "Heuristic Spoken NLP Engine:", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("helvetica", "", 10.5)
    pdf.multi_cell(0, 6, "The voice flow incorporates robust client-side parsing regexes and text-to-number mapping tables that translate colloquial answers into exact form keys:\n"
                          "- Height mapping: 'five foot seven' or '5 7' -> 5'7\".\n- Optional weight: 'skip', 'don't want', or 'one hundred fifty' -> skip or 150 lbs.\n- Brand extraction: Scans the user's transcript for any of the 20 registered brands (e.g. 'Levi's and Madewell').\n- Brand size cycling: Iterates through each recognized brand and prompts for their sizes individually.", align="L")
    pdf.ln(4)
    
    pdf.set_font("helvetica", "B", 12)
    pdf.set_text_color(30, 41, 59)
    pdf.cell(0, 8, "Error Correction & Typing Fallbacks:", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("helvetica", "", 10.5)
    pdf.multi_cell(0, 6, "If the speech engine mishears, users can tap a pencil edit button on their text bubble to type corrections. If speech recognition is unsupported in their browser, the interface displays an elegant typing modal with options-badges to ensure seamless progress.", align="L")

    # --- SECTION 4: RECOMMENDATIONS, CACHING, DEPLOYMENT ---
    pdf.add_page()
    pdf.set_font("helvetica", "B", 16)
    pdf.set_text_color(79, 70, 229)
    pdf.cell(0, 10, "4. Recommendation Engine, Caching & Handoff", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(2)

    pdf.set_font("helvetica", "B", 12)
    pdf.set_text_color(30, 41, 59)
    pdf.cell(0, 8, "The Sizing Calculator:", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("helvetica", "", 10.5)
    pdf.multi_cell(0, 6, "At the end of either quiz, the app runs local calculations to display a personalized recommendation summary:\n"
                          "- Inseam Length: Derived from height (under 5'1\" = 26\", 5'1\" to 5'3\" = 28\", 5'4\" to 5'7\" = 30\", 5'8\" to 5'11\" = 32\", 6'0\"+ = 34\").\n"
                          "- Waist Tuning: Anchors recommendations on waist sizing, adjusted up by +1 size if 'Relaxed' waist fit is selected.\n"
                          "- Cut & Style Warnings: Identifies common complaints (e.g. recommending a Contour line for waist gaps, or Curvy cut with +2\" extra hip room for hip tightness).", align="L")
    pdf.ln(4)

    pdf.set_font("helvetica", "B", 12)
    pdf.set_text_color(30, 41, 59)
    pdf.cell(0, 8, "State Saving & Handoff Redirect:", new_x="LMARGIN", new_y="NEXT")
    pdf.set_font("helvetica", "", 10.5)
    pdf.multi_cell(0, 6, "Once completed, a summary payload is saved to localStorage. This enables a 'Load Saved Profile' feature on returning visits. The app displays a 5-second animated countdown progress bar, and then redirects the user to the storefront (https://jackie-jeans.vercel.app/) with URL parameters carrying the full collected data and final recommendations.", align="L")
    pdf.ln(6)

    pdf.set_font("helvetica", "B", 16)
    pdf.set_text_color(79, 70, 229)
    pdf.cell(0, 10, "5. Deployment & Execution Guide", new_x="LMARGIN", new_y="NEXT")
    pdf.ln(2)

    pdf.set_font("helvetica", "", 10.5)
    pdf.multi_cell(0, 6, "The project directory is structured with git, preconfigured with zero-config hosting metadata, and pushed to the remote repository. Files included:\n"
                          "- index.html, style.css, app.js (core static assets)\n"
                          "- vercel.json (clean URLs rules for Vercel imports)\n"
                          "- netlify.toml (build rules for Netlify imports)\n"
                          "- generate_report.py (PDF compiler script)\n"
                          "To deploy: Connect the GitHub repository directly to Vercel/Netlify, or execute 'npx vercel' or 'npx netlify deploy --prod' locally in the workspace folder.", align="L")

    # Output to file
    target_path = "C:\\Users\\shiak\\\.gemini\\antigravity\\scratch\\jackie-jeans-onboarding\\jackie_jeans_onboarding_report.pdf"
    
    # Ensure correct target directory exists
    os.makedirs(os.path.dirname(target_path), exist_ok=True)
    pdf.output(target_path)
    print(f"PDF Successfully written to: {target_path}")

if __name__ == "__main__":
    create_report()
