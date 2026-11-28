# Clive.Ng whole-site CMS architecture

## Hosting and publishing

The public website remains a static GitHub Pages site served from the `clive-ng/web` repository. The CMS is served from `/admin/` on the same domain. The existing five page files remain the published website until each page has been safely migrated to editable content blocks.

The CMS writes to a dedicated development branch during implementation. It must be changed to `main` only after the editor has been tested and the deployment route has been confirmed.

## Existing site structure

- `index.html`: Webflow-exported Home page.
- `research.html`: Webflow-exported Research page.
- `design.html`: Webflow-exported Design page.
- `teaching.html`: custom HTML page using `css/style.css` and `js/script.js`.
- `playground.html`: custom HTML page with interactive examples and embedded content.
- `images/`: existing site media.
- `css/` and `js/`: shared styling and interaction code for the custom pages.

The Webflow pages depend on external Webflow CSS and JavaScript assets. The custom pages depend on local CSS and JavaScript. These dependencies must be preserved during migration.

## CMS capabilities

The intended editor has the following areas:

1. **Pages**: Home, Research, Design, Teaching and Playground, with page creation, duplication, deletion, URL and navigation controls.
2. **Content**: direct text editing and structured content blocks.
3. **Media**: upload, replace, reorder and alt-text management for images; galleries, video embeds and external embeds.
4. **Design controls**: typography, colours, spacing, image treatments and page-level presentation settings.
5. **Preview**: preview a draft page before publishing.
6. **Publishing**: commit approved changes to GitHub and allow the site deployment to update the public website.

## Authentication

GitHub Pages is static hosting and cannot safely store a GitHub App private key or OAuth client secret. The CMS must not contain a personal access token or private key in its JavaScript or configuration.

The initial development configuration uses Sveltia CMS's GitHub token sign-in. For a smoother sign-in experience, the production setup should use the Sveltia CMS Authenticator on Cloudflare Workers with a GitHub App installed only on this repository. The GitHub App credentials must be stored as Worker secrets, never in this repository.

## Safe migration sequence

1. Keep the current public pages unchanged.
2. Build and test the CMS on a development branch.
3. Map each existing page into editable content blocks while retaining its HTML structure, CSS classes, embeds and JavaScript behaviour.
4. Add a page preview that uses the existing site styles and scripts.
5. Add media handling and page management.
6. Configure secure production authentication.
7. Test the complete publishing process on a staging branch.
8. Merge the completed CMS into `main` and verify the live domain.

## Current implementation status

- CMS route and Sveltia CMS entry point: scaffolded.
- GitHub repository connection: configured for the development branch.
- Existing page files: exposed as source editors for controlled development only.
- Visual block editing, live preview, page management and production authentication: not yet implemented.
- No changes have been made to the live `main` branch.
