# NetWise – Your Cybersecurity Toolkit

NetWise is a web-based cybersecurity toolkit designed for **home users and small businesses**.  
It provides simple, guided tools that help non-technical people understand and improve their digital security.

The project is built as part of a university group assignment and focuses on:

- Clear, friendly explanations instead of jargon
- Strong privacy (no data stored on the server)
- Hands‑on, interactive learning

---

Hi jordan im just testing this out

## Contents

- [Overview](#overview)
- [Features & Tools](#features--tools)
- [Privacy & GDPR](#privacy--gdpr)
- [Project Structure](#project-structure)
- [Tech Stack](#tech-stack)

---

## Overview

NetWise is a collection of **five tools** presented through a single, easy-to-use website:

1. **Zeba – Network Security Scanner**  
   Finds devices on your home network and highlights potential risks.

2. **Telma – Device Hardening**  
   Helps you review and improve device and Wi‑Fi security settings.

3. **Sawsan – Password & Breach Checker**  
   Explains what makes a strong password and lets you (eventually) check for known breaches.

4. **Priscila – Vulnerability Assessment**  
   Provides a quick, high-level assessment of your device security posture.

5. **Phishing Awareness Quiz**  
   Tests your ability to spot phishing and scam messages.

All tools are linked from a single home/landing page (`index.html`) and share a **consistent design, navigation, and pop‑up behaviour**.

---

## Features & Tools

### 1. Zeba – Home Network Security Scanner

- Scans your local network for devices on your Wi‑Fi.
- Checks a **limited list of common ports** (e.g., 22, 80, 443, 3389).
- Classifies each device with a **risk level** (Low / Medium / High).
- Generates:
  - A summary (number of devices, unknown devices, overall risk)
  - A list of devices with IP, hostname, MAC address, and ports
  - Recommendations (e.g., “Change Wi‑Fi password”, “Review router devices list”)
- Results appear in a styled popup with:
  - “Close” button
  - “Email Results” flow using the user’s own mail client

### 2. Telma – Device Hardening Guides

- Informational **guide hub** (not an automated scan like Zeba/Priscila).
- Seven topic cards link to **Word documents** in `project_files/` (account protection, browser/app security, device security, firewall, OS security, virus and threat protection, Wi‑Fi security).
- Users open the guides on their own device; no server-side hardening checks.

### 3. Sawsan – Password & Breach Checker

- Two main parts:
  1. **Password Strength Checker**  
     - Explains what makes a good password.
     - Lets users try a password locally in the browser (never sent to the server).
  2. **Data Breach Checker (planned)**  
     - Intended to use a privacy-preserving method to check if an email appears in known breaches.
- Users see a best‑practices popup before using the tool.
- A short running overlay appears when moving from the start button to the main tool area.

### 4. Priscila – Vulnerability Assessment

- Aims to give a **simple overview** of device security risks such as:
  - Outdated operating system
  - Missing updates
  - Lack of security software
- Uses the same confirmation popup pattern as Zeba.
- Currently prepared for backend integration with a short “running checks” overlay.

### 5. Phishing Awareness Quiz

- Presents scenarios (emails, messages) and asks:  
  **“Is this legitimate or phishing?”**
- Users answer with **Phishing** or **Legitimate**, get feedback, and move to the next question.
- Final screen shows a score and allows restarting the quiz.
- Intended to use a report card component to summarise performance.

---

## Privacy & GDPR

NetWise is intentionally designed with **minimal data handling**:

- The **GDPR / Terms & Conditions popup** explains:
  - No personal data is stored.
  - Most processing happens locally in the browser.
  - Any external checks (e.g., future breach checks) will use privacy-preserving methods.
- The acceptance is tracked in **`sessionStorage` only**:
  - Key: `gdpr-accepted`
  - Lifetime: until the browser tab/window is closed.
- No databases or long-term logs are used in this project.

---

## Project Structure

```text
Net-Wise-Project/
├── index.html                  # Home / landing page
├── zeba.html                   # Network Security Scanner
├── telma.html                  # Device hardening guides (links to Word docs)
├── sawsan.html                 # Password & Breach Checker
├── priscila.html               # Vulnerability Assessment
├── phishing.html               # Phishing Awareness Quiz
│
├── components/
│   ├── gdpr-popup.html         # Cookie / privacy consent popup
│   └── report-card.html        # Shared report card overlay
│
├── css/
│   ├── global.css              # Shared design system (colours, buttons, popups, layout)
│   ├── zeba.css                # Zeba-specific layout & styles
│   ├── telma.css               # Telma-specific styles
│   ├── priscila.css            # Priscila-specific styles
│   └── phishing.css            # (placeholder)
│
├── project_files/              # Telma guide documents (.docx)
│
├── js/
│   ├── global.js               # GDPR popup loader and session handling
│   ├── zeba.js                 # Zeba frontend logic (scan flow, results popup, email)
│   ├── priscila.js             # Priscila popup + running overlay
│   ├── sawsan.js               # Sawsan popup + running overlay + tool area switch
│   └── phishing.js             # (placeholder for quiz logic)
│
└── server/
    ├── app.py                  # Flask app (serves site + API endpoints)
    ├── requirements.txt        # Python dependencies (Flask, flask-cors, etc.)
    └── tools/
        ├── __init__.py         # Tools package description
        └── network_scan.py     # Zeba network scan backend logic

---

## Tech Stack

- **Frontend**
  - HTML5
  - CSS3 (with a custom design system in `global.css`)
  - Vanilla JavaScript (no frameworks)

- **Backend**
  - Python 3
  - Flask
  - flask-cors

- **Tooling**
  - Git + GitHub
  - Virtual environment (`venv`) for Python dependencies

