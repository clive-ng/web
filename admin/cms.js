/*
 * Clive.Ng whole-site CMS
 *
 * This first online editor keeps the existing HTML documents intact and
 * exposes them as source-editable page files. A visual block editor and
 * in-context preview will be added in the next integration stage, after
 * each legacy page has been mapped without losing its existing interactions.
 */

CMS.registerCustomFormat('raw-html', 'html', {
  fromFile: (content) => ({ source: content }),
  toFile: (data) => String(data.source || ''),
});

CMS.init({
  config: {
    backend: {
      name: 'github',
      repo: 'clive-ng/web',
      branch: 'feature/full-site-online-cms',
      auth_methods: ['token'],
    },
    media_folder: 'images',
    public_folder: 'images',
    publish_mode: 'simple',
    site_url: 'https://clive.ng',
    display_url: 'https://clive.ng',
    logo_url: 'https://clive.ng/images/favicon.png',
    collections: [
      {
        name: 'website',
        label: 'Website',
        files: [
          {
            name: 'home',
            label: 'Home page',
            file: 'index.html',
            format: 'raw-html',
            fields: [
              { name: 'source', label: 'Page HTML', widget: 'code', default_language: 'html', output_code_only: true, allow_language_selection: false },
            ],
          },
          {
            name: 'research',
            label: 'Research page',
            file: 'research.html',
            format: 'raw-html',
            fields: [
              { name: 'source', label: 'Page HTML', widget: 'code', default_language: 'html', output_code_only: true, allow_language_selection: false },
            ],
          },
          {
            name: 'design',
            label: 'Design page',
            file: 'design.html',
            format: 'raw-html',
            fields: [
              { name: 'source', label: 'Page HTML', widget: 'code', default_language: 'html', output_code_only: true, allow_language_selection: false },
            ],
          },
          {
            name: 'teaching',
            label: 'Teaching page',
            file: 'teaching.html',
            format: 'raw-html',
            fields: [
              { name: 'source', label: 'Page HTML', widget: 'code', default_language: 'html', output_code_only: true, allow_language_selection: false },
            ],
          },
          {
            name: 'playground',
            label: 'Playground page',
            file: 'playground.html',
            format: 'raw-html',
            fields: [
              { name: 'source', label: 'Page HTML', widget: 'code', default_language: 'html', output_code_only: true, allow_language_selection: false },
            ],
          },
        ],
      },
    ],
  },
});
