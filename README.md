# 💰 Student Expense Tracker

Track your hostel, academic, outing and clothes expenses **date-wise**, see where your money goes, and **export everything to Excel**. Built with plain **HTML, CSS and JavaScript**, so it runs on GitHub Pages with no backend.

**Live demo:** https://deeptibaghel-hub.github.io/expense-tracker/

## Features

* Add expenses with **date, category, amount and note**
* Categories: Hostel, Academics, Outing, Clothes, Food, Travel, Other
* Transactions grouped **day by day** with a daily total
* Browse by **month** (or all time) and filter by category
* **Monthly budget** with a progress bar
* Category **donut chart** and breakdown, average spend per day, biggest category
* **Search** by note, category, amount or date
* **Save report as PDF** (uses the print dialog; prints the month and filters you are viewing)
* Edit and delete entries
* **Export to Excel** (.xlsx) with 3 sheets: Expenses, By Category, By Month
* Import an Excel/JSON file back, plus JSON backup
* Data saved in the browser (Local Storage); old entries from the previous version are migrated automatically
* Works on phone and desktop, supports dark mode

## Deploy on GitHub Pages

1. Replace the files in your `expense-tracker` repo with these (`index.html`, `style.css`, `script.js`, `README.md`), then commit and push.
2. On GitHub open **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**, branch `main`, folder `/ (root)`, then **Save**.
4. After about a minute the site is live at `https://<your-username>.github.io/expense-tracker/`.

## Good to know

* Data lives in your browser only. Use **Export to Excel** or **Backup (JSON)** regularly, and **Import** to restore on another device.
* The Excel export uses the [SheetJS](https://sheetjs.com/) library loaded from a CDN, so you need internet for that button.
* To change categories, edit the `CATEGORIES` list at the top of `script.js`.

## Technologies

HTML5, CSS3, JavaScript (ES6), SheetJS
