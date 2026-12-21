# wednesday — Project 720 Implementation Tracker

A lightweight, mobile-first client-side web application designed for Project 720 school implementation teams. It simplifies school spreadsheets into an actionable, Monday.com-inspired dashboard with daily visit scheduling, quick communication actions, saved portal links, and checklists.

**Developer:** tgsofts (tziongvili@gmail.com | 0525914007)

## Architecture & Core Principles
- **100% Client-Side (Static):** Built with vanilla HTML, CSS, and JS—ready for GitHub Pages with zero backend dependencies.
- **Privacy & Local Persistence:** All imported school lists, custom phone numbers, status updates, work schedules, checklists, contacts, and saved links are stored locally in the browser (`localStorage`).
- **Backup & Restore:** Full JSON export/import covering `schools`, `userData`, `selectedImp`, `workplan`, `checklist`, `phones`, and `links`.
- **Modular Structure:** Split into small, focused JS files for easy maintenance and updates.
- **UI/UX:** Hebrew (RTL) interface featuring a Monday.com color palette and responsive card layouts optimized for field work on mobile devices.

## Project File Structure (`wednesday/`)
1. `index.html`
   - Main HTML skeleton, RTL setup, and SheetJS (`xlsx.full.min.js`) integration.
   - Top bar with JSON Export/Import backup controls and a "Share with a Friend" button.
   - Navigation tabs: My Schools, Work Schedule, Daily Checklist, Phones, and Links.
2. `style.css`
   - Centralized CSS variables (`:root`) for Monday.com status colors (green, yellow, red, primary blue).
   - Responsive grid/card layouts, sticky headers, and mobile-friendly touch targets.
3. `storage.js`
   - Wrapper around `localStorage` managing `schools`, `userData` (custom phone numbers and "done" status), `selectedImp`, `workplan`, `checklist`, `phones`, and `links`.
4. `excel.js`
   - Flexible Excel parser using SheetJS (`XLSX`):
     - Automatically scans all sheets and rows to locate the header row containing `סמל` or `semel`.
     - Extracts `semel_mosad`, school name, city/authority, address, implementer name, provider name (`שם הספק` / `ספק` / `provider` / `sapak`), and contact person (`movil`) fields (`movil_shem_prati`, `movil_shem_mishpacha`, `movil_phone_number` auto-formatted with leading `0` for 9-digit numbers, `movil_tafkid`, `movil_doar_elektrony`).
5. `schools.js` (along with `schools-helpers.js` & `schools-card.js`)
   - Renders and filters school cards from the single schools spreadsheet (by implementer, free-text search including provider name, and pending status toggle).
   - Action buttons: One-tap Waze navigation, direct Call (`tel:`), WhatsApp (`wa.me`) pre-filled with a personalized Hebrew greeting, **+ הוסף לסידור** (transfers school name and address straight into the Work Schedule tab), editable phone input, and a Mark as Done toggle.
6. `work.js` (along with `work-edit.js`)
   - Manages the daily/upcoming Work Schedule list (`school`, `location`, `date`, `hours`, `status`, and `notes`).
   - Uses native start/end time pickers (`<input type="time">`), school name autocomplete (`<datalist>`) with automatic location fill, chronological sorting by date and hours, a **היום בלבד** (Today Only) toggle based on local date, inline status selector (`מתוכנן`, `בדרך / בביצוע`, `בוצע`, `נדחה`), LTR display for hour ranges, and one-tap Waze navigation.
7. `checklist.js`
   - Manages daily tasks and Excel reports, supporting optional direct URLs (Open Excel button) and a "Reset for New Day" button that clears checkmarks while keeping the task list intact.
8. `links.js`
   - Manages saved work links and portals (`title`, `url`), supporting alphabetical sorting (א'-ב') alongside default recent order and one-click external opening.
9. `phones.js`
   - Manages the Phones tab with live search, sorting (by recent, school, or name), inline editing, and quick dial / WhatsApp actions.
10. `backup.js`
    - Handles full JSON backup export and import/restore across all application data.
11. `app.js`
    - Core UI controller handling tab switching, toast notifications, and native Web Share API / clipboard fallback.
