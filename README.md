wednesday — Project 720 Implementation Tracker

A lightweight, mobile-first client-side web application designed for Project 720 school implementation teams. It simplifies heavy Excel spreadsheets into an actionable, Monday.com-inspired dashboard with automatic cross-referencing, quick communication actions, and daily checklists.
Developer: tgsofts (tziongvili@gmail.com | 0525914007)

Architecture & Core Principles

• 100% Client-Side (Static): Built with vanilla HTML, CSS, and JS—ready for GitHub Pages with zero backend dependencies.
• Privacy & Local Persistence: All imported spreadsheets, custom phone numbers, status updates, checklists, and links are stored locally in the user's browser (localStorage).
• Backup & Restore: Full JSON export/import functionality to prevent data loss on cache clear or when transferring data between desktop and mobile.
• Modular Structure: Split into small, focused JS files for easy maintenance and updates.
• UI/UX: Hebrew (RTL) interface featuring a Monday.com color palette and responsive card layouts optimized for field work on mobile devices.

Project File Structure (wednesday/)

1. index.html
	• Main HTML skeleton, RTL setup, and SheetJS (xlsx.full.min.js v0.20.3) integration.
	• Top bar with JSON Export/Import backup controls and a "Share with a Friend" button.
	• Navigation tabs: My Schools, Daily Checklist, Phones, and Zooms.
2. style.css
	• Centralized CSS variables (:root) for Monday.com status colors (green, yellow, red, primary blue).
	• Responsive grid/card layouts, sticky headers, and mobile-friendly touch targets.
3. storage.js
	• Wrapper around localStorage managing schools data, parsed trainings, user school metadata (custom phone numbers, "done" status), selected implementer filter, daily checklist, contacts, and Zoom rooms.
4. excel.js
	• Flexible Excel parser using SheetJS (XLSX):
		• Automatically scans all sheets and rows to locate the header row containing סמל or semel.
		• Schools File Parser: Extracts Semel_mosad, school name, city/authority, address, implementer name, and contact person (movil) fields (movil_shem_prati, movil_shem_mishpacha, movil_phone_number auto-formatted with leading 0 for 9-digit numbers, movil_tafkid, movil_doar_elektrony).
		• Trainings File Parser: Cross-references by סמל מוסד, aggregates multiple teachers per school with individual status tags (עבר/ה השתלמות, נרשם/ה להדרכה) and training dates/times/providers, converts Excel serial dates to DD.MM.YYYY, and marks a school as Trained / Ready for Outreach only if the training date is today or in the past.
5. schools.js
	• Renders and filters school cards (defaults to All Implementers + Trained Only).
	• Supports free-text search across school name, ID (סמל מוסד), city, address, teacher name, and implementer.
	• Action buttons: One-tap Waze navigation, direct Call (tel:), WhatsApp (wa.me) pre-filled with a personalized Hebrew greeting (teacher's first name, implementer's name, school name, and school ID), editable phone input, and a Mark as Done toggle.
6. checklist.js
	• Manages daily tasks and Excel reports, supporting optional direct URLs (Open Excel button) and a "Reset for New Day" button that clears checkmarks while keeping the task list intact.
7. extra.js
	• Manages the Phones tab (quick dial & WhatsApp), Zooms tab (direct join & one-click link copy), and full JSON backup export/import logic.
8. app.js
	• Core UI controller handling tab switching, toast notifications, and native Web Share API / clipboard fallback.
