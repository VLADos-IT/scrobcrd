(() => {
    'use strict';

    const API_BASE = 'https://lastfm-github-profile.vercel.app/api/';
    const REPO_URL = 'https://github.com/VLADos-IT/scrobcrd';
    const PROFILES = {
        lastfm: u => `https://www.last.fm/user/${encodeURIComponent(u)}`,
        listenbrainz: u => `https://listenbrainz.org/user/${encodeURIComponent(u)}/`
    };

    const $ = id => document.getElementById(id);
    const form = $('controls');
    let source = 'lastfm';

    document.querySelectorAll('[data-repo-link]').forEach(el => el.href = REPO_URL);

    $('modeToggle').onclick = () => {
        const root = document.documentElement;
        const next = root.dataset.theme === 'light' ? 'dark' : 'light';
        root.dataset.theme = next;
        try { localStorage.setItem('scrobcrd-theme', next); } catch {}
    };

    document.querySelectorAll('.seg-btn').forEach(btn => {
        btn.onclick = () => {
            document.querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('is-active', b === btn));
            source = btn.dataset.value;
            if (!$('accentEnabled').checked) {
                $('accentPicker').value = source === 'lastfm' ? '#d1170e' : '#eb743b';
            }
            update();
        };
    });

    const bindColor = (pickerId, textId) => {
        $(pickerId).oninput = e => { $(textId).value = e.target.value.replace('#', ''); update(); };
        $(textId).oninput = e => {
            const val = e.target.value.replace('#', '');
            if (/^[0-9a-fA-F]{6}$/.test(val)) $(pickerId).value = `#${val}`;
            update();
        };
    };
    bindColor('bgPicker', 'bg');
    bindColor('accentPicker', 'accent');

    $('bgTransparent').onchange = e => {
        $('bg').disabled = $('bgPicker').disabled = e.target.checked;
        update();
    };
    $('accentEnabled').onchange = e => {
        $('accent').disabled = $('accentPicker').disabled = !e.target.checked;
        update();
    };

    $('radiusEnabled').onchange = e => {
        $('radius').disabled = !e.target.checked;
        $('radiusOut').textContent = e.target.checked ? $('radius').value : 'auto';
        update();
    };

    form.oninput = e => {
        if (e.target.id === 'limit') $('limitOut').textContent = e.target.value;
        if (e.target.id === 'width') $('widthOut').textContent = e.target.value;
        if (e.target.id === 'radius') $('radiusOut').textContent = e.target.value;
        if (!['bg', 'bgPicker', 'accent', 'accentPicker'].includes(e.target.id)) update();
    };
    form.onchange = update;

    // Debounced so typing a name or dragging a slider doesn't fire a request per
    // keystroke, and no cache-buster so repeat previews come from the CDN cache.
    // The image stays hidden until the first successful load, so the browser's
    // broken-image placeholder is never shown.
    let previewTimer;
    let retried = false;
    let shown = false;

    function loadPreview(apiUrl) {
        const img = $('previewImg');
        clearTimeout(previewTimer);
        retried = false;
        $('previewFrame').classList.add('is-loading');
        if (!shown) {
            $('previewEmpty').textContent = 'Loading preview…';
            $('previewEmpty').hidden = false;
        }
        previewTimer = setTimeout(() => { img.src = apiUrl; }, 450);

        img.onload = () => {
            shown = true;
            img.hidden = false;
            $('previewEmpty').hidden = true;
            $('previewFrame').classList.remove('is-loading');
        };
        img.onerror = () => {
            if (!retried) {
                retried = true;
                setTimeout(() => { img.src = `${apiUrl}&retry=1`; }, 1200);
                return;
            }
            shown = false;
            $('previewFrame').classList.remove('is-loading');
            img.hidden = true;
            $('previewEmpty').textContent = 'Could not load the badge. Check the username and try again.';
            $('previewEmpty').hidden = false;
        };
    }

    function update() {
        const user = $('user').value.trim();
        const mode = $('mode').value;

        document.querySelectorAll('[data-visible-for]').forEach(el => {
            el.style.display = el.dataset.visibleFor.split(',').includes(mode) ? '' : 'none';
        });

        if (!user) {
            shown = false;
            clearTimeout(previewTimer);
            $('previewFrame').classList.remove('is-loading');
            $('previewImg').hidden = $('previewOpen').hidden = $('snippets').hidden = true;
            $('previewEmpty').textContent = 'Enter a username to see your badge';
            $('previewEmpty').hidden = false;
            return;
        }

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

        const apiUrl = `${API_BASE}?${p}`;
        const profileUrl = PROFILES[source](user);
        const sourceName = source === 'lastfm' ? 'Last.fm' : 'ListenBrainz';

        loadPreview(apiUrl);
        $('previewOpen').href = apiUrl;
        $('previewOpen').hidden = $('snippets').hidden = false;

        $('snippetUrl').textContent = apiUrl;
        $('snippetMd').textContent = `[![${sourceName}](${apiUrl})](${profileUrl})`;
        $('snippetHtml').textContent = `<a href="${profileUrl}"><img src="${apiUrl}" alt="${sourceName} activity" /></a>`;
    }

    let toastTimer;
    document.onclick = async e => {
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
    };

    update();
})();
