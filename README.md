# MakeYaBill — Simple Bill/Invoice Generator

This is a small web app that helps you create a professional bill/invoice with GST calculations and export it as a PDF.

Features
- Responsive, professional-looking UI (Bootstrap)
- Dynamic line items (add/remove)
- Per-line GST rate and automatic GST breakdown
- Download generated bill as PDF (html2canvas + jsPDF)

Quick start (Windows PowerShell)

1. Install dependencies

```powershell
npm install
```

2. Start the server

```powershell
npm start
```

3. Open http://localhost:3000 in your browser.

Notes
- This is a minimal, client-driven app. No database or authentication is included.
- You can extend the layout, printer styles, and PDF margins as needed.
