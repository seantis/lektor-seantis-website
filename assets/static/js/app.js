$(document).foundation();

// Remember only explicit choices, so changes to browser settings still take effect.
document.querySelector('.language-switch a')?.addEventListener('click', event => {
    const link = event.currentTarget;
    try {
        localStorage.setItem('seantis-language', link.hreflang);
    } catch {
        // Carry a manual switch back to German even if the referrer is hidden.
        if (link.pathname === '/') link.search = '?lang=de';
    }
});

const search = document.querySelector('.site-search');
const searchToggle = search.querySelector('.search-toggle');
const compactNav = matchMedia('screen and (max-width: 63.9375em)');

// Move the same form so a pending query survives a change of layout.
function positionSearch() {
    searchToggle.setAttribute('aria-expanded', 'false');
    if (compactNav.matches) {
        document.querySelector('.theme-toggle').after(search);
    } else {
        document.querySelector('.brand-logo').after(search);
    }
}
compactNav.addEventListener('change', positionSearch);
if (compactNav.matches) positionSearch();

searchToggle.addEventListener('click', () => {
    const opening = searchToggle.getAttribute('aria-expanded') === 'false';
    searchToggle.setAttribute('aria-expanded', opening);
    if (opening) search.querySelector('input').focus({ preventScroll: true });
});

function dismissDisclosure(container, toggle) {
    function closeOutside(event) {
        if (toggle.getAttribute('aria-expanded') === 'true' && !container.contains(event.target)) {
            toggle.setAttribute('aria-expanded', 'false');
        }
    }
    document.addEventListener('click', closeOutside);
    document.addEventListener('focusin', closeOutside);
    container.addEventListener('keydown', event => {
        if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
            toggle.setAttribute('aria-expanded', 'false');
            toggle.focus();
        }
    });
}
dismissDisclosure(search, searchToggle);

const shareActions = document.querySelector('.share-actions');
if (shareActions) {
    const copyLink = shareActions.querySelector('[data-url]');
    const url = new URL(copyLink.dataset.url);

    // Share the search term or the missing path without unrelated URL parameters.
    if (document.body.classList.contains('model-search')) {
        const query = new URLSearchParams(location.search).get('q')?.trim();
        if (query) url.searchParams.set('q', query);
    } else if (url.pathname === '/404.html' || url.pathname === '/en/404.html') {
        url.pathname = location.pathname;
    }

    if (url.href !== copyLink.dataset.url) {
        for (const link of shareActions.querySelectorAll('a')) {
            const target = new URL(link.href);
            target.searchParams.set(target.protocol === 'mailto:' ? 'body' : 'url', url.href);
            link.href = target.href.replaceAll('+', '%20');
        }
    }

    const toggle = shareActions.querySelector('.share-toggle');
    if (!navigator.share) toggle.setAttribute('aria-expanded', 'false');
    toggle.addEventListener('click', async () => {
        if (!toggle.hasAttribute('aria-expanded')) {
            try {
                const title = document.querySelector('.page-intro h1').textContent.trim();
                await navigator.share({ title, url: url.href });
                return;
            } catch (error) {
                if (error.name === 'AbortError') return;
            }
        }
        toggle.setAttribute('aria-expanded', toggle.getAttribute('aria-expanded') !== 'true');
    });
    dismissDisclosure(shareActions, toggle);
    toggle.hidden = false;

    const label = copyLink.querySelector('span');
    const original = label.textContent;
    let reset;
    copyLink.addEventListener('click', async () => {
        try {
            await navigator.clipboard.writeText(url.href);
        } catch {
            window.prompt(copyLink.dataset.prompt, url.href);
            return;
        }
        label.textContent = copyLink.dataset.copied;
        clearTimeout(reset);
        reset = setTimeout(() => { label.textContent = original; }, 2000);
    });
    copyLink.hidden = false;
}

const controls = document.querySelector('.feature-controls');
if (controls) {
    const carousel = controls.closest('.features');
    const slides = carousel.querySelector('.feature-slides');
    const features = slides.querySelectorAll('.feature');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let current = 0;
    let inView = false;
    let hovering = false;
    let timer;

    function scheduleFeature() {
        clearTimeout(timer);
        timer = null;
        const paused = features.length < 2 || reducedMotion.matches || !inView || document.hidden ||
            hovering || slides.contains(document.activeElement) || carousel.querySelector(':focus-visible');
        slides.setAttribute('aria-live', paused ? 'polite' : 'off');
        if (paused) return;

        // Load the next photo while the current story is still on screen.
        const next = (current + 1) % features.length;
        const photo = features[next].querySelector('img');
        photo.loading = 'eager';
        timer = setTimeout(async () => {
            const pending = timer;
            try {
                await photo.decode();
            } catch {
                // A failed photo should not block the story text or the rest of the carousel.
            }
            if (timer === pending) showFeature(next);
        }, 7000);
    }

    function showFeature(index) {
        current = (index + features.length) % features.length;
        features.forEach((feature, i) => feature.setAttribute('aria-hidden', i !== current));
        controls.querySelector('.feature-index').textContent = String(current + 1).padStart(2, '0');
        controls.style.setProperty('--progress', (current + 1) / features.length);
        scheduleFeature();
    }

    reducedMotion.addEventListener('change', scheduleFeature);
    document.addEventListener('visibilitychange', scheduleFeature);
    carousel.addEventListener('focusin', scheduleFeature);
    carousel.addEventListener('focusout', scheduleFeature);
    carousel.querySelectorAll('.feature-caption, .feature-controls').forEach(panel => {
        panel.addEventListener('pointerenter', event => {
            if (event.pointerType !== 'mouse') return;
            hovering = true;
            scheduleFeature();
        });
        panel.addEventListener('pointerleave', () => {
            hovering = false;
            scheduleFeature();
        });
    });
    const observer = new IntersectionObserver(([entry]) => {
        inView = entry.intersectionRatio >= 0.5;
        scheduleFeature();
    }, { threshold: 0.5 });
    observer.observe(carousel);

    controls.querySelectorAll('button').forEach(button => {
        button.addEventListener('click', () => showFeature(current + Number(button.dataset.step)));
    });
    controls.querySelector('.feature-count').textContent = String(features.length).padStart(2, '0');
    showFeature(0);
    controls.hidden = false;
}
