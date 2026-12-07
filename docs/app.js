(() => {
    'use strict';

    const REMOTE_API = 'https://lastfm-github-profile.vercel.app/api/';
    const LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
    const API_BASE = LOCAL ? `${location.origin}/api` : REMOTE_API;
    const REPO_URL = 'https://github.com/VLADos-IT/scrobcrd';

    const SOURCES = {
        lastfm: { name: 'Last.fm', accent: '#d1170e', profile: (u) => `https://www.last.fm/user/${encodeURIComponent(u)}` },
        listenbrainz: { name: 'ListenBrainz', accent: '#eb743b', profile: (u) => `https://listenbrainz.org/user/${encodeURIComponent(u)}/` }
    };

    const THEMES = [
        ['default', 'Default', 'Dark card with a live wave'],
        ['violet', 'Violet', 'Window bar, like xorg.su'],
        ['compact', 'Compact', 'Slim gradient pill'],
        ['terminal', 'Terminal', 'Shell prompt and cursor'],
        ['retro', 'Retro', 'Classic desktop window'],
        ['gruvbox', 'Gruvbox', 'Warm retro-groove palette']
    ];

    const $ = (id) => document.getElementById(id);
    const form = $('controls');
    let source = 'lastfm';

    document.querySelectorAll('[data-repo-link]').forEach((el) => { el.href = REPO_URL; });

    const root = document.documentElement;
    const remember = (value) => { try { localStorage.setItem('scrobcrd-theme', value); } catch {} };
    $('modeToggle').onclick = () => {
        const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
        root.dataset.theme = next;
        remember(next);
    };

    const sections = [...document.querySelectorAll('main section[id]')];
    const links = [...document.querySelectorAll('.header nav a[href^="#"]')];
    const spy = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (entry.isIntersecting) links.forEach((a) => a.classList.toggle('is-current', a.hash === `#${entry.target.id}`));
        }
    }, { rootMargin: '-35% 0px -55% 0px' });
    sections.forEach((section) => spy.observe(section));

    document.querySelectorAll('.seg-btn').forEach((btn) => {
        btn.onclick = () => {
            document.querySelectorAll('.seg-btn').forEach((b) => {
                const active = b === btn;
                b.classList.toggle('is-active', active);
                b.setAttribute('aria-pressed', String(active));
            });
            source = btn.dataset.value;
            if (!$('accentEnabled').checked) $('accentPicker').value = SOURCES[source].accent;
            update();
        };
    });

    function bindColor(pickerId, textId) {
        $(pickerId).oninput = (e) => {
            $(textId).value = e.target.value.replace('#', '');
            update();
        };
        $(textId).oninput = (e) => {
            const value = e.target.value.replace('#', '');
            if (/^[0-9a-f]{6}$/i.test(value)) $(pickerId).value = `#${value}`;
            update();
        };
    }
    bindColor('bgPicker', 'bg');
    bindColor('accentPicker', 'accent');

    $('bgTransparent').onchange = (e) => {
        $('bg').disabled = $('bgPicker').disabled = e.target.checked;
        update();
    };
    $('accentEnabled').onchange = (e) => {
        $('accent').disabled = $('accentPicker').disabled = !e.target.checked;
        update();
    };
    $('radiusEnabled').onchange = (e) => {
        $('radius').disabled = !e.target.checked;
        $('radiusOut').textContent = e.target.checked ? $('radius').value : 'auto';
        update();
    };

    form.addEventListener('input', (e) => {
        if (e.target.id === 'limit') $('limitOut').textContent = e.target.value;
        if (e.target.id === 'width') $('widthOut').textContent = e.target.value;
        if (e.target.id === 'radius') $('radiusOut').textContent = e.target.value;
        if (!['bg', 'bgPicker', 'accent', 'accentPicker'].includes(e.target.id)) update();
    });
    form.addEventListener('change', update);

    let timer;
    let retried = false;

    function showPreview(url) {
        const img = $('previewImg');
        clearTimeout(timer);
        retried = false;
        img.hidden = false;
        $('previewFrame').classList.add('is-loading');
        timer = setTimeout(() => { img.src = url; }, 350);

        img.onload = () => $('previewFrame').classList.remove('is-loading');
        img.onerror = () => {
            if (!retried) {
                retried = true;
                setTimeout(() => { img.src = `${url}&retry=1`; }, 1200);
                return;
            }
            $('previewFrame').classList.remove('is-loading');
            img.hidden = true;
            $('previewEmpty').textContent = 'Could not load the badge. Check the username and try again.';
            $('previewEmpty').hidden = false;
        };
    }

    function buildQuery() {
        const user = $('user').value.trim();
        const mode = $('mode').value;
        const p = new URLSearchParams({ user });
        if (source !== 'lastfm') p.set('source', source);
        if (mode !== 'smart') p.set('mode', mode);
        if (['top', 'list'].includes(mode) && $('range').value !== 'all') p.set('range', $('range').value);
        if (['list', 'history'].includes(mode) && $('limit').value !== '5') p.set('limit', $('limit').value);
        if ($('theme').value !== 'default') p.set('theme', $('theme').value);
        if ($('width').value !== '400') p.set('width', $('width').value);
        if ($('radiusEnabled').checked) p.set('radius', $('radius').value);
        if ($('bgTransparent').checked) p.set('bg', 'none');
        else if ($('bg').value !== '181818') p.set('bg', $('bg').value);
        if ($('accentEnabled').checked && $('accent').value) p.set('accent', $('accent').value);
        if (!$('cover').checked) p.set('cover', '0');
        if ($('swap').checked) p.set('swap', '1');
        if (!$('anim').checked) p.set('anim', '0');
        return p;
    }

    function update() {
        const user = $('user').value.trim();
        const mode = $('mode').value;

        document.querySelectorAll('[data-visible-for]').forEach((el) => {
            el.style.display = el.dataset.visibleFor.split(',').includes(mode) ? '' : 'none';
        });
        document.querySelectorAll('.tile').forEach((tile) => tile.classList.toggle('is-active', tile.dataset.theme === $('theme').value));

        if (!user) {
            $('previewImg').hidden = $('previewOpen').hidden = $('snippets').hidden = true;
            $('previewEmpty').textContent = 'Enter a username to see your badge';
            $('previewEmpty').hidden = false;
            return;
        }

        const apiUrl = `${API_BASE.replace(/\/$/, '')}/?${buildQuery()}`;
        const profileUrl = SOURCES[source].profile(user);
        const name = SOURCES[source].name;

        showPreview(apiUrl);
        $('previewEmpty').hidden = true;
        $('previewOpen').href = apiUrl;
        $('previewOpen').hidden = $('snippets').hidden = false;

        $('snippetUrl').textContent = apiUrl;
        $('snippetMd').textContent = `[![${name}](${apiUrl})](${profileUrl})`;
        $('snippetHtml').textContent = `<a href="${profileUrl}"><img src="${apiUrl}" alt="${name} activity" /></a>`;
    }

    const gallery = $('gallery');
    for (const [id, title, note] of THEMES) {
        const tile = document.createElement('button');
        tile.type = 'button';
        tile.className = 'tile';
        tile.dataset.theme = id;
        tile.innerHTML = `<img src="themes/${id}.svg" alt="${title} theme preview" loading="lazy" /><strong>${title}</strong><span>${note}</span>`;
        tile.onclick = () => {
            $('theme').value = id;
            update();
            $('build').scrollIntoView({ behavior: 'smooth' });
        };
        gallery.append(tile);
    }

    let toastTimer;
    document.addEventListener('click', async (e) => {
        const btn = e.target.closest('.copy-btn');
        if (!btn) return;
        try {
            await navigator.clipboard.writeText($(btn.dataset.copyTarget)?.textContent || '');
            $('toast').textContent = 'Copied to clipboard';
        } catch {
            $('toast').textContent = 'Copy failed';
        }
        $('toast').classList.add('is-visible');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => $('toast').classList.remove('is-visible'), 1800);
    });

    update();
})();
