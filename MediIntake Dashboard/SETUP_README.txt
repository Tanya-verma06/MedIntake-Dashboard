MEDINTAKE DASHBOARD – LIVE GOOGLE SHEET SETUP

1. Open script.js.
2. Replace:
   PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE
   with your deployed Apps Script Web App URL ending in /exec.

3. Expected API response:
{
  "success": true,
  "patients": [
    {
      "Case ID": "MED-001",
      "Patient Name": "Demo Patient",
      "Age": "24",
      "Chief Complaint": "Fever",
      "Urgency": "Same-Day",
      "Likely Specialty": "General Medicine",
      "AI Confidence": "0.91",
      "Processing Status": "Completed",
      "Doctor Brief": "...",
      "Doctor Brief URL": "https://docs.google.com/..."
    }
  ]
}

4. Run the folder through a local/server host rather than opening index.html with file://.
   Example in VS Code: use Live Server.

5. The dashboard refreshes automatically every 30 seconds and also has a Refresh button.
