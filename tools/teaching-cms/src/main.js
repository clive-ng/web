import { open, save } from '@tauri-apps/plugin-dialog';
import { readTextFile, writeTextFile, readDir, copyFile } from '@tauri-apps/plugin-fs';
import { convertFileSrc } from '@tauri-apps/api/core';

const $ = (id) => document.getElementById(id);
const STORAGE_KEY = 'clive-ng-teaching-cms-v1';
const state = { siteDir: null, sourceHtml: '', css: '', script: '', slides: [], current: 0, assets: [], dirty: false };
let toastTimer;

function toast(message) {
  const el = $('toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}
function setStatus(connected) {
  $('project-status').classList.toggle('connected', connected);
  $('project-status').innerHTML = connected ? '<i></i> Website connected' : '<i></i> No website connected';
  $('project-path').textContent = connected ? state.siteDir : 'Connect your clive.ng website folder to begin editing. Your original files will not be changed until you export.';
}
function extractLabel(markup, index) {
  const doc = new DOMParser().parseFromString(markup, 'text/html');
  const candidate = doc.querySelector('.slide-content p, .slide-content h1, .slide-content h2, .bodytext-5, .bodytext-3');
  const value = candidate?.textContent?.replace(/\s+/g, ' ').trim();
  return value ? value.slice(0, 46) : 'Untitled slide ' + (index + 1);
}
function parseSlides(html) {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  return [...doc.querySelectorAll('#slider-track > .slide')].map((node, index) => ({
    id: crypto.randomUUID(),
    label: extractLabel(node.outerHTML, index),
    html: node.outerHTML
  }));
}
function markDirty() {
  state.dirty = true;
  $('draft-state').textContent = 'Unsaved changes';
  persist();
}
function persist() {
  const payload = { siteDir: state.siteDir, sourceHtml: state.sourceHtml, css: state.css, script: state.script, slides: state.slides, current: state.current };
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(payload)); } catch (error) { console.warn('Local draft could not be saved', error); }
}
function updateCounts() {
  $('slide-count').textContent = String(state.slides.length);
  $('character-count').textContent = (state.slides[state.current]?.html.length || 0).toLocaleString() + ' characters';
  $('asset-count').textContent = state.assets.length + ' images';
}
function renderSlides() {
  const list = $('slide-list');
  list.innerHTML = '';
  if (!state.slides.length) {
    list.innerHTML = '<div class="empty-small">No slides found. Import a Teaching page to begin.</div>';
    return;
  }
  state.slides.forEach((slide, index) => {
    const button = document.createElement('button');
    button.className = 'slide-item' + (index === state.current ? ' selected' : '');
    button.innerHTML = '<span class="slide-number">' + String(index + 1).padStart(2, '0') + '</span><span class="slide-name"></span>';
    button.querySelector('.slide-name').textContent = slide.label;
    button.addEventListener('click', () => selectSlide(index));
    list.appendChild(button);
  });
}
function selectSlide(index) {
  if (state.slides[state.current] && $('html-editor').value !== state.slides[state.current].html) {
    state.slides[state.current].html = $('html-editor').value;
    state.slides[state.current].label = extractLabel(state.slides[state.current].html, state.current);
  }
  state.current = index;
  renderEditor();
}
function renderEditor() {
  const slide = state.slides[state.current];
  const hasSlide = Boolean(slide);
  $('html-editor').disabled = !hasSlide;
  $('html-editor').value = slide?.html || '';
  $('current-slide-name').textContent = slide?.label || 'No slide selected';
  $('duplicate-slide').disabled = !hasSlide;
  $('move-up').disabled = !hasSlide || state.current === 0;
  $('move-down').disabled = !hasSlide || state.current === state.slides.length - 1;
  $('delete-slide').disabled = !hasSlide || state.slides.length < 2;
  $('save-btn').disabled = !state.siteDir;
  $('export-btn').disabled = !state.siteDir || !hasSlide;
  $('draft-state').textContent = state.dirty ? 'Unsaved changes' : (hasSlide ? 'Draft saved locally' : 'No draft loaded');
  updateCounts();
  renderSlides();
  renderPreview();
}
function syncCurrent() {
  const slide = state.slides[state.current];
  if (!slide) return;
  slide.html = $('html-editor').value;
  slide.label = extractLabel(slide.html, state.current);
  $('current-slide-name').textContent = slide.label;
  $('character-count').textContent = slide.html.length.toLocaleString() + ' characters';
  renderSlides();
  markDirty();
}
function insertMarkup(markup) {
  const slide = state.slides[state.current];
  if (!slide) return toast('Select a slide first.');
  const doc = new DOMParser().parseFromString(slide.html, 'text/html');
  const target = doc.querySelector('.slide-content') || doc.querySelector('.slide') || doc.body;
  target.insertAdjacentHTML('beforeend', markup);
  $('html-editor').value = doc.querySelector('.slide')?.outerHTML || doc.body.innerHTML;
  syncCurrent();
  toast('Content block added.');
}
async function connectFolder() {
  try {
    const folder = await open({ directory: true, multiple: false, title: 'Select your clive.ng website folder' });
    if (!folder) return;
    const root = String(folder).replace(/[\\/]+$/, '');
    const [html, css, script] = await Promise.all([
      readTextFile(root + '/teaching.html'),
      readTextFile(root + '/css/style.css'),
      readTextFile(root + '/js/script.js')
    ]);
    state.siteDir = root;
    state.sourceHtml = html;
    state.css = css;
    state.script = script;
    state.slides = parseSlides(html);
    state.current = 0;
    state.dirty = false;
    await refreshAssets();
    persist();
    setStatus(true);
    renderEditor();
    toast('Teaching page imported. Your original files are untouched.');
  } catch (error) {
    console.error(error);
    toast('Could not open this folder. Select the website root containing teaching.html, css and js.');
  }
}
async function refreshAssets() {
  if (!state.siteDir) return;
  try {
    const entries = await readDir(state.siteDir + '/images');
    state.assets = entries.filter(entry => entry.isFile && /\.(png|jpe?g|gif|webp|svg|avif)$/i.test(entry.name)).map(entry => entry.name).sort((a,b) => a.localeCompare(b));
    renderAssets();
    updateCounts();
  } catch (error) {
    state.assets = [];
    renderAssets();
  }
}
function renderAssets() {
  const container = $('asset-list');
  const query = $('asset-search').value.toLowerCase();
  const matches = state.assets.filter(name => name.toLowerCase().includes(query)).slice(0, 90);
  container.innerHTML = '';
  if (!matches.length) {
    const empty = document.createElement('span');
    empty.className = 'muted';
    empty.textContent = state.assets.length ? 'No matching images.' : 'No images found in /images.';
    container.appendChild(empty);
    return;
  }
  matches.forEach(name => {
    const button = document.createElement('button');
    button.className = 'asset-item';
    button.textContent = name;
    button.title = 'Insert ' + name;
    button.addEventListener('click', () => insertMarkup('<img src="images/' + escapeAttribute(name) + '" loading="lazy" alt="" class="bw-image">'));
    container.appendChild(button);
  });
}
function escapeAttribute(value) {
  return value.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
async function addImageFile() {
  if (!state.siteDir) return toast('Connect your website folder first.');
  try {
    const file = await open({ multiple: false, title: 'Choose an image to add to your website', filters: [{ name: 'Images', extensions: ['png','jpg','jpeg','gif','webp','svg','avif'] }] });
    if (!file) return;
    const name = String(file).split(/[\\/]/).pop();
    await copyFile(String(file), state.siteDir + '/images/' + name);
    await refreshAssets();
    insertMarkup('<img src="images/' + escapeAttribute(name) + '" loading="lazy" alt="" class="bw-image">');
    toast('Image copied into the website images folder.');
  } catch (error) {
    console.error(error);
    toast('Could not add this image. Check the selected website folder permissions.');
  }
}
function renderPreview() {
  const slide = state.slides[state.current];
  if (!slide || !$('preview-frame')) return;
  const doc = new DOMParser().parseFromString(slide.html, 'text/html');
  const slideNode = doc.querySelector('.slide') || doc.body;
  const previewCss = state.css + '\nhtml,body{height:auto!important;min-height:100%;overflow:auto!important;background:#fff!important}body{margin:0!important}.preview-wrap{padding:24px;max-width:1100px;margin:auto}.slide{min-width:0!important;width:100%!important;height:auto!important;min-height:0!important;overflow:visible!important;padding:0!important}.slide-content{margin:0 35px 35px!important;gap:30px!important}.slide-content,.slide-content *{margin-top:0!important}.slide-content p{white-space:normal}.video-container{max-width:100%}';
  $('preview-frame').srcdoc = '<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><base href="' + convertFileSrc(state.siteDir + '/teaching.html') + '"><style>' + previewCss.replace(/<\/style/gi, '<\\/style') + '</style></head><body><div class="preview-wrap">' + slideNode.outerHTML + '</div></body></html>';
}
function addSlide() {
  const markup = '<div class="slide custom-slide"><div class="slide-content"><p>New teaching section</p></div></div>';
  const slide = { id: crypto.randomUUID(), label: 'New teaching section', html: markup };
  state.slides.push(slide);
  state.current = state.slides.length - 1;
  markDirty();
  renderEditor();
}
function duplicateSlide() {
  const source = state.slides[state.current];
  if (!source) return;
  const copy = { id: crypto.randomUUID(), label: source.label + ' copy', html: source.html };
  state.slides.splice(state.current + 1, 0, copy);
  state.current += 1;
  markDirty();
  renderEditor();
}
function moveSlide(direction) {
  const target = state.current + direction;
  if (target < 0 || target >= state.slides.length) return;
  [state.slides[state.current], state.slides[target]] = [state.slides[target], state.slides[state.current]];
  state.current = target;
  markDirty();
  renderEditor();
}
function deleteSlide() {
  if (state.slides.length < 2) return;
  if (!confirm('Delete this slide from the local draft? The original website file will not be changed.')) return;
  state.slides.splice(state.current, 1);
  state.current = Math.max(0, state.current - 1);
  markDirty();
  renderEditor();
}
async function saveDraft() {
  if (!state.siteDir) return;
  syncCurrent();
  persist();
  state.dirty = false;
  $('draft-state').textContent = 'Draft saved locally';
  toast('Draft saved on this computer.');
}
async function exportHtml() {
  if (!state.siteDir) return;
  syncCurrent();
  try {
    const parsed = new DOMParser().parseFromString(state.sourceHtml, 'text/html');
    const track = parsed.querySelector('#slider-track');
    if (!track) throw new Error('The original Teaching page does not contain #slider-track.');
    const fragment = parsed.createDocumentFragment();
    state.slides.forEach(slide => {
      const template = parsed.createElement('template');
      template.innerHTML = slide.html.trim();
      if (template.content.firstElementChild) fragment.appendChild(template.content.firstElementChild);
    });
    track.replaceChildren(fragment);
    const output = '<!DOCTYPE html>\n' + parsed.documentElement.outerHTML;
    const target = await save({ title: 'Export Teaching page', defaultPath: state.siteDir + '/teaching.html', filters: [{ name: 'HTML page', extensions: ['html'] }] });
    if (!target) return;
    await writeTextFile(target, output);
    state.dirty = false;
    $('draft-state').textContent = 'Exported successfully';
    toast('Teaching HTML exported. Existing site assets and scripts are unchanged.');
  } catch (error) {
    console.error(error);
    toast('Export failed: ' + (error?.message || 'unknown error'));
  }
}
function switchTab(tab) {
  document.querySelectorAll('.tab').forEach(button => button.classList.toggle('active', button.dataset.tab === tab));
  $('content-view').classList.toggle('hidden', tab !== 'content');
  $('preview-view').classList.toggle('hidden', tab !== 'preview');
  if (tab === 'preview') renderPreview();
}
function addBlock(type) {
  if (!state.slides[state.current]) return toast('Select a slide first.');
  if (type === 'paragraph') return insertMarkup('<p>Write your paragraph here.</p>');
  if (type === 'image') {
    if (!state.assets.length) return addImageFile();
    const name = prompt('Enter an image filename from /images, or cancel to choose a new file:', state.assets[0]);
    if (name === null) return;
    if (!state.assets.includes(name)) return toast('That image is not in the website images folder.');
    return insertMarkup('<img src="images/' + escapeAttribute(name) + '" loading="lazy" alt="" class="bw-image">');
  }
  if (type === 'gallery') {
    const first = state.assets[0] || 'your-image.jpg';
    const second = state.assets[1] || 'your-image-2.jpg';
    const third = state.assets[2] || 'your-image-3.jpg';
    return insertMarkup('<div class="w-layout-grid grid pop-image-grid"><a class="linkblock w-inline-block"><img src="images/' + escapeAttribute(first) + '" alt="" class="blue-image"><div class="bodytext-5">Image caption</div></a><a class="linkblock w-inline-block"><img src="images/' + escapeAttribute(second) + '" alt="" class="blue-image"><div class="bodytext-5">Image caption</div></a><a class="linkblock w-inline-block"><img src="images/' + escapeAttribute(third) + '" alt="" class="blue-image"><div class="bodytext-5">Image caption</div></a></div>');
  }
  if (type === 'video') {
    const url = prompt('Paste a YouTube or Vimeo embed URL:');
    if (!url) return;
    return insertMarkup('<div class="video-container"><iframe src="' + escapeAttribute(url) + '" width="100%" height="100%" title="Embedded video" allowfullscreen></iframe></div>');
  }
  if (type === 'embed') {
    const url = prompt('Paste the URL of the interactive project or prototype:');
    if (!url) return;
    const height = prompt('Embed height in pixels:', '800') || '800';
    return insertMarkup('<div class="bw-image"><iframe src="' + escapeAttribute(url) + '" height="' + escapeAttribute(height.replace(/[^0-9]/g,'')) + 'px" style="border:none;width:100%"></iframe></div>');
  }
}
function restoreDraft() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (!saved?.siteDir || !saved?.slides?.length) return;
    Object.assign(state, saved);
    state.dirty = false;
    setStatus(true);
    renderEditor();
    refreshAssets();
  } catch (error) { console.warn('Could not restore local draft', error); }
}

$('connect-btn').addEventListener('click', connectFolder);
$('add-slide').addEventListener('click', addSlide);
$('duplicate-slide').addEventListener('click', duplicateSlide);
$('move-up').addEventListener('click', () => moveSlide(-1));
$('move-down').addEventListener('click', () => moveSlide(1));
$('delete-slide').addEventListener('click', deleteSlide);
$('save-btn').addEventListener('click', saveDraft);
$('export-btn').addEventListener('click', exportHtml);
$('html-editor').addEventListener('input', syncCurrent);
$('refresh-assets').addEventListener('click', refreshAssets);
$('asset-search').addEventListener('input', renderAssets);
$('add-image-file').addEventListener('click', addImageFile);
document.querySelectorAll('.insert-card').forEach(button => button.addEventListener('click', () => addBlock(button.dataset.insert)));
document.querySelectorAll('.tab').forEach(button => button.addEventListener('click', () => switchTab(button.dataset.tab)));
window.addEventListener('keydown', event => {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
    event.preventDefault();
    saveDraft();
  }
});
restoreDraft();
