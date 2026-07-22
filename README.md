# MedIntake – AI-Powered Patient Pre-Visit Triage System

MedIntake is an AI-powered healthcare automation system designed to simplify patient intake before a medical consultation.

The platform collects patient information through Google Forms, processes the submitted data using n8n and Gemini AI, detects urgency and missing information, generates a structured doctor brief, and displays processed patient records on a live healthcare dashboard.

---

## Project Overview

Healthcare staff often spend significant time reviewing patient forms, identifying important symptoms, checking incomplete information, and preparing consultation notes.

MedIntake automates this process by converting raw patient responses into a structured and actionable medical summary.

The system helps clinics:

- Collect patient information digitally
- Analyze symptoms using AI
- Identify urgency level
- Suggest the likely medical specialty
- Detect contradictions and missing information
- Generate a structured doctor brief
- Notify clinic staff about urgent cases
- Display processed records on a live dashboard

> **Important:** MedIntake is a hackathon and educational project. It does not provide medical diagnosis and should not replace professional medical judgment.

---

## Key Features

- Digital patient intake through Google Forms
- Automatic Case ID generation
- Patient acknowledgement email
- AI-based symptom analysis
- Chief complaint extraction
- Symptom duration extraction
- Severity standardization
- Medication and allergy extraction
- Urgency classification
- Likely specialty recommendation
- Missing-information detection
- Contradiction detection
- Nurse-review routing
- Automatic doctor brief generation
- Google Docs brief creation
- Real-time dashboard updates
- Urgent-case email notifications
- Error logging and workflow monitoring
- Search, filter, refresh, and CSV export options

---

## System Architecture

```text
Patient
   ↓
Google Form
   ↓
Google Sheets
   ↓
Google Apps Script
   ↓
n8n Workflow
   ↓
Gemini AI
   ↓
Structured JSON Output
   ↓
Google Sheets Update
   ↓
Google Docs Doctor Brief
   ↓
Healthcare Dashboard
   ↓
Email Notifications
