# Visual editor development notes

The visual editor is an in-context editor for the existing five HTML pages. It loads the published page in a same-origin iframe so the current CSS, fonts, layout and page interactions are represented by the actual website rather than a simplified approximation.

## Current editing workflow

1. Choose Home, Research, Design, Teaching or Playground.
2. Select a text element or image in the page preview.
3. Edit the selected text or image address in the left panel.
4. Apply simple inline appearance adjustments.
5. Preview the result.
6. Connect to GitHub with a repository-scoped personal access token.
7. Save the complete page HTML to the development branch.

The GitHub token is held in browser session storage for the current tab session and is not written into the repository. For production, replace this development token flow with a GitHub App and server-side authentication.

## Known limitations in this development build

- It edits text, image source addresses and a limited set of inline appearance properties. It is not yet a full drag-and-drop page builder.
- Page structure, navigation, galleries, video embeds and interactive modules need dedicated controls.
- Saving a page requires the CMS to run on the same origin as the site because the preview iframe reads the rendered page DOM.
- New image uploads and asset management are not yet included.
- The preview is loaded from the live site, while saves go to the development branch. This allows safe testing without changing the live website.
- The current page's script-driven changes may be present in the DOM snapshot when saving. Review the diff before merging any page changes.
