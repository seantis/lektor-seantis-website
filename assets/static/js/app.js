$(document).foundation();

const search = document.querySelector('.site-search');
const searchToggle = search.querySelector('.search-toggle');
searchToggle.addEventListener('click', () => {
    const opening = searchToggle.getAttribute('aria-expanded') === 'false';
    searchToggle.setAttribute('aria-expanded', opening);
    if (opening) search.querySelector('input').focus();
});

function closeOutsideSearch(event) {
    if (!search.contains(event.target)) searchToggle.setAttribute('aria-expanded', 'false');
}
document.addEventListener('click', closeOutsideSearch);
document.addEventListener('focusin', closeOutsideSearch);
search.addEventListener('keydown', event => {
    if (event.key === 'Escape' && searchToggle.getAttribute('aria-expanded') === 'true') {
        searchToggle.setAttribute('aria-expanded', 'false');
        searchToggle.focus();
    }
});

const controls = document.querySelector('.feature-controls');
if (controls) {
    const features = document.querySelectorAll('.feature-slides .feature');
    let current = 0;

    function showFeature(index) {
        current = (index + features.length) % features.length;
        features.forEach((feature, i) => feature.setAttribute('aria-hidden', i !== current));
        controls.querySelector('.feature-index').textContent = String(current + 1).padStart(2, '0');
        controls.style.setProperty('--progress', (current + 1) / features.length);
    }

    controls.querySelectorAll('button').forEach(button => {
        button.addEventListener('click', () => showFeature(current + Number(button.dataset.step)));
    });
    controls.querySelector('.feature-count').textContent = String(features.length).padStart(2, '0');
    showFeature(0);
    controls.hidden = false;
}
