# Teaching CMS for clive.ng

An offline desktop editor for the existing `teaching.html` page. It is deliberately separate from the public website and keeps the current static HTML, CSS, JavaScript and image architecture.

## What it does

- Opens the root folder of the clive.ng website.
- Imports the current `teaching.html`, `css/style.css` and `js/script.js`.
- Lists the existing Teaching slides and lets you edit their HTML without replacing the page's design system.
- Adds, duplicates and removes slides.
- Inserts text, full-width images, image galleries, video embeds and interactive iframes.
- Browses the existing `images/` folder and copies new images into it.
- Previews the selected slide using the website's existing stylesheet.
- Saves a local draft in this desktop app's local storage.
- Exports a new `teaching.html` file. It does not change the original file unless you explicitly choose that destination in the export dialog.

## Requirements

- Node.js 20 or later
- Rust stable toolchain
- Tauri 2 prerequisites for your operating system

## Run locally

From this folder:

```bash
npm install
npm run dev
```

## Build a desktop installer

```bash
npm run build
```

Tauri writes the platform-specific installer or application bundle under `src-tauri/target/release/bundle/`.

## Safe workflow

1. Open the CMS.
2. Choose the root of your local clive.ng website checkout. It must contain `teaching.html`, `css/style.css`, `js/script.js` and `images/`.
3. Edit slides and save the local draft.
4. Preview the selected slide.
5. Export to a separate file first, for example `teaching-preview.html`.
6. Test that file in a browser before replacing the website's `teaching.html` or committing it to GitHub.

The app intentionally does not push to GitHub or publish the website. Publishing remains a deliberate separate step.
