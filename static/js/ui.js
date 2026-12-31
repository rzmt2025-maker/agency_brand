/* TAARAA OS Shared UI Components: Topbar, AllScreensMenu, GlobalSearch, Modals, Badges, Brand Contact, Proof Drawer */
(function (global) {
  const S = () => global.TaaraaStore;
  const esc = (v) => S().escapeHtml(v);

  // =========================================================
  // AllScreensMenu
  // =========================================================
  function mountAllScreensMenu(container) {
    if (!container) return;
    let role = 'agency';
    try {
      const raw = localStorage.getItem('taaraa_auth_session');
      const ses = raw ? JSON.parse(raw) : null;
      if (ses && ses.role) role = String(ses.role).toLowerCase();
    } catch {}
    const isBrand = role === 'brand' || window.location.pathname === '/brand' || window.location.pathname.startsWith('/brand/');
    const html = `
      <div class="screens-control" data-screens-control>
        <button type="button" class="btn-ghost screens-trigger" aria-label="All Screens" title="All Screens" aria-expanded="false" data-screens-trigger>
          ${global.icon('layout-grid', 19)}
        </button>
        <div class="screens-menu hidden" data-screens-menu>
          ${
            isBrand
              ? `
                <a href="/brand" data-nav-brand><span class="screens-link-left">${global.sectionIcon('award', 'indigo', 14)}<span>Brand Home</span></span></a>
                <a href="/brand?section=campaigns"><span class="screens-link-left">${global.sectionIcon('megaphone', 'blue', 13, 'sm')}<span>Campaigns</span></span></a>
                <a href="/brand/add-campaign"><span class="screens-link-left">${global.sectionIcon('file-plus', 'emerald', 13, 'sm')}<span>AD Campaign</span></span></a>
                <a href="/brand?section=creative-suite"><span class="screens-link-left">${global.sectionIcon('sparkles', 'purple', 13, 'sm')}<span>Creative Suite</span></span></a>
              `
              : `
                <a href="/home">
                  <span class="screens-link-left">${global.sectionIcon('building-2', 'blue', 14)}<span>Agency Home</span></span>
                </a>
                <button type="button" class="screens-section" aria-expanded="false" data-sec-toggle="modules">
                  <span class="screens-link-left">${global.sectionIcon('layers', 'blue', 14)}<span>All Modules</span></span>
                  ${global.icon('chevron-down', 14)}
                </button>
                <div class="screens-submenu hidden" data-sec-body="modules">
                  <a href="/ooh-ad-exchange"><span class="screens-link-left">${global.sectionIcon('megaphone', 'blue', 13, 'sm')}<span>OOH Ad Exchange</span></span></a>
                  <a href="/ooh-media-bazaar"><span class="screens-link-left">${global.sectionIcon('shopping-bag', 'emerald', 13, 'sm')}<span>OOH Media Bazaar</span></span></a>
                  <a href="/ooh-partners"><span class="screens-link-left">${global.sectionIcon('handshake', 'purple', 13, 'sm')}<span>OOH Yard</span></span></a>
                  <a href="/ooh-bazaar"><span class="screens-link-left">${global.sectionIcon('map-pinned', 'amber', 13, 'sm')}<span>Reboard</span></span></a>
                  <a href="/eye-store"><span class="screens-link-left">${global.sectionIcon('eye', 'rose', 13, 'sm')}<span>Eye Store</span></span></a>
                </div>
              `
          }
        </div>
      </div>
    `;
    container.innerHTML = html;
    global.refreshIcons(container);

    const wrap = container.querySelector('[data-screens-control]');
    const trigger = container.querySelector('[data-screens-trigger]');
    const menu = container.querySelector('[data-screens-menu]');

    const closeMenu = () => {
      menu.classList.add('hidden');
      trigger.setAttribute('aria-expanded', 'false');
    };

    trigger.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = menu.classList.contains('hidden');
      menu.classList.toggle('hidden', !willOpen);
      trigger.setAttribute('aria-expanded', willOpen ? 'true' : 'false');
    });

    container.querySelectorAll('[data-sec-toggle]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const key = btn.getAttribute('data-sec-toggle');
        const body = container.querySelector('[data-sec-body="' + key + '"]');
        const isHidden = body.classList.contains('hidden');
        container.querySelectorAll('[data-sec-body]').forEach((b) => b.classList.add('hidden'));
        container.querySelectorAll('[data-sec-toggle]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
        if (isHidden) {
          body.classList.remove('hidden');
          btn.setAttribute('aria-expanded', 'true');
        }
      });
    });

    const brandLink = container.querySelector('[data-nav-brand]');
    brandLink?.addEventListener('click', (e) => {
      try { sessionStorage.removeItem('taaraa_brand_selected_cid'); } catch {}
      if (window.location.pathname === '/brand') {
        e.preventDefault();
        try {
          if (window.location.search) window.history.pushState({ cid: '' }, '', '/brand');
        } catch {}
        closeMenu();
        window.dispatchEvent(new CustomEvent('taaraa_brand_reset_list'));
      }
    });

    document.addEventListener('click', (e) => {
      if (!wrap.contains(e.target)) closeMenu();
    });
  }

  // =========================================================
  // GlobalSearch
  // =========================================================
  const SEARCH_PAGES = [
    { title: 'OOH Ad Exchange', sub: 'Brands, campaigns, approvals, live monitoring', to: '/ooh-ad-exchange', k: 'campaign brand create ad exchange approval live' },
    { title: 'Taara Franchise', sub: 'Franchise territories, partner tiers and applications', to: '/ooh-ad-exchange?tab=Taara+Franchise', k: 'taara franchise territory partner city apply exchange' },
    { title: 'Brand Acceptance', sub: 'Review and approve brand registrations', to: '/ooh-ad-exchange?tab=Brand+Acceptance', k: 'brand acceptance accept brand approve registration' },
    { title: 'OOH Media Bazaar', sub: 'Partner and OOH asset market', to: '/ooh-media-bazaar', k: 'market bazaar media' },
    { title: 'OOH Yard', sub: 'Fabricators, printers, logistics, installers', to: '/ooh-partners', k: 'ooh yard partner fabricator printer logistics installer vendor' },
    { title: 'Reboard', sub: 'Buy and sell physical billboard assets', to: '/ooh-bazaar', k: 'reboard asset billboard unipole buy sell hoarding store' },
    { title: 'List New Asset', sub: 'Publish an asset for sale', to: '/ooh-bazaar/list', k: 'list sell publish asset' },
    { title: 'Eye Store', sub: 'iBox, iTag, iSticker products', to: '/eye-store', k: 'eye store product cart ibox itag isticker' },
    { title: 'Bazaar Mall', sub: 'Curated OOH media packages and regional bundles', to: '/ooh-media-bazaar', k: 'bazaar mall media mall marketplace packages bundles' },
    { title: 'Brand Hub', sub: 'Campaigns, Creative Suite, Office Daily, TicketBack, GramBox', to: '/brand', k: 'brand hub portal dashboard home' },
    { title: 'Brand Campaigns', sub: 'Review campaigns, creatives and live pipelines', to: '/brand?section=campaigns', k: 'brand campaigns pipeline live approve delete' },
    { title: 'AD Campaign', sub: 'Create a new AD campaign directly inside Brand portal', to: '/brand/add-campaign', k: 'brand ad add create campaign new launch' },
    { title: 'Creative Suite', sub: 'InkVox, Graphina and Reelo AI studios', to: '/brand?section=creative-suite', k: 'creative suite studio ai design' },
    { title: 'InkVox', sub: 'AI copywriting, OOH headlines and voice scripts', to: '/brand?section=creative-suite&studio=inkvox', k: 'inkvox copy headline script ai' },
    { title: 'Graphina', sub: 'Billboard poster and hoarding visual design studio', to: '/brand?section=creative-suite&studio=graphina', k: 'graphina poster design graphics visual' },
    { title: 'Reelo AI', sub: 'Motion DOOH loops and campaign reels', to: '/brand?section=creative-suite&studio=reelo-ai', k: 'reelo ai video motion reel dooh' },
    { title: 'Office Daily', sub: 'Daily brand operations and checklists', to: '/brand?section=office-daily', k: 'office daily checklist ops' },
    { title: 'TicketBack', sub: 'Brand support tickets and artwork revisions', to: '/brand?section=ticket-box', k: 'ticketback ticket box support issue revision' },
    { title: 'GramBox', sub: 'Shareable social creative kits and proof reels', to: '/brand?section=gram-box', k: 'grambox gram box social kit share media' },
    { title: 'Agency Profile', sub: 'Your agency details and code', to: '/agency/profile', k: 'agency profile account code gst' },
  ];
  const SEARCH_PRODUCTS = ['iBox™', 'iTag™', 'iSticker™'];

  function scoreSearch(q, text, title) {
    const t = text.toLowerCase();
    const ti = title.toLowerCase();
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return 0;
    let s = 0;
    for (const w of words) {
      if (ti.startsWith(w)) s += 10;
      else if (ti.includes(w)) s += 6;
      else if (t.includes(w)) s += 3;
      else return 0;
    }
    return s;
  }

  function runSearchQuery(q) {
    if (!q.trim()) return [];
    const data = S().getDemo();
    const hits = [];
    const push = (h, text) => {
      const s = scoreSearch(q, text, h.title);
      if (s) hits.push({ ...h, score: s });
    };
    const isBrandCtx = window.location.pathname === '/brand' || window.location.pathname.startsWith('/brand/');
    SEARCH_PAGES.filter((p) => {
      const dest = String(p.to || '');
      const isBrandDest = dest === '/brand' || dest.startsWith('/brand/') || dest.startsWith('/brand?');
      return isBrandCtx ? isBrandDest : !isBrandDest;
    }).forEach((p) => push({ title: p.title, sub: p.sub, kind: 'Page', to: p.to }, `${p.title} ${p.sub} ${p.k}`));
    (data.campaigns || []).forEach((c) => {
      const dest = ['Live', 'Completed'].includes(c.status) ? `/campaigns/${c.id}/monitor` : `/campaigns/${c.id}/review`;
      push(
        { title: c.name, sub: `Job Code: ${S().campaignJobCode(c)} · ${c.brand} · ${c.location} · ${c.status}`, kind: 'Campaign', to: dest },
        `${c.name} ${S().campaignJobCode(c)} ${c.brand} ${c.location} ${c.channel} ${c.status} ${c.id}`
      );
    });
    if (!isBrandCtx) {
      (data.brands || []).forEach((b) => push({ title: b.name, sub: `Brand · ${b.contact || ''} · ${b.email || ''}`, kind: 'Brand', to: '/ooh-ad-exchange' }, Object.values(b).join(' ')));
      (data.partners || []).forEach((p) => push({ title: p.name, sub: `${p.category || ''} · ${p.location || ''} · ${p.rate || ''}`, kind: 'Partner', to: '/ooh-partners' }, Object.values(p).join(' ')));
      (data.assets || []).forEach((a) => push({ title: `${a.name} (${a.id})`, sub: `${a.type || ''} · ${a.location || ''} · ${a.rate || ''}`, kind: 'Asset', to: '/ooh-bazaar' }, Object.values(a).join(' ')));
      (data.orders || []).forEach((o) => push({ title: `Order ${o.id}`, sub: `${o.name} · ${o.amount || ''} · ${o.status || ''}`, kind: 'Order', to: '/home' }, Object.values(o).join(' ')));
      SEARCH_PRODUCTS.forEach((p) => push({ title: p, sub: 'Eye Store product', kind: 'Product', to: '/eye-store' }, `${p} eye store product`));
    }
    return hits.sort((a, b) => b.score - a.score).slice(0, 12);
  }

  function loadQuickJumpBookmarks(scope) {
    try {
      const raw = localStorage.getItem(`taaraa_qj_bookmarks_${scope || 'default'}`);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveQuickJumpBookmarks(scope, list) {
    try {
      localStorage.setItem(`taaraa_qj_bookmarks_${scope || 'default'}`, JSON.stringify(list || []));
    } catch {}
  }

  function mountGlobalSearch(container, opts) {
    if (!container) return;
    const o = opts || {};
    const isGoogle = o.variant === 'google';
    const baseChips = Array.isArray(o.chips) ? o.chips : [];
    const bookmarkScope = o.bookmarkScope || (window.location.pathname.startsWith('/brand') ? 'brand' : 'home');
    const enableBookmarks = isGoogle && o.enableBookmarks !== false;
    const collapsibleChips = isGoogle && o.collapsibleChips !== false && (baseChips.length > 0 || enableBookmarks);
    const placeholder = o.placeholder || 'Search campaigns, assets, partners or products';

    if (isGoogle) {
      container.innerHTML = `
        <div class="gsearch gsearch-google">
          <div class="gsearch-google-bar">
            <span class="gsearch-google-lead" aria-hidden="true">${global.icon('search', 18)}</span>
            <input aria-label="Search TAARAA OS" placeholder="${esc(placeholder)}" ${o.autoFocus ? 'autofocus' : ''} data-gsearch-input />
            <button type="button" class="icon-button hidden" aria-label="Clear search" data-gsearch-clear>${global.icon('x', 15)}</button>
            <div class="gsearch-qj-group">
              <button type="button" class="gsearch-ai-pill" aria-expanded="false" data-gsearch-go>${global.icon('sparkles', 14)} <span>Quick Jump</span>${collapsibleChips ? global.icon('chevron-down', 13) : ''}</button>
              ${enableBookmarks ? `<button type="button" class="gsearch-add-bm-btn" aria-label="Add Bookmark" title="Add Bookmark" data-gsearch-add-bm>${global.icon('plus', 15)}</button>` : ''}
            </div>
          </div>
          <div class="gsearch-results hidden" role="listbox" data-gsearch-results></div>
          ${baseChips.length || enableBookmarks ? `<div class="gsearch-chips${collapsibleChips ? ' is-collapsed' : ''}" data-gsearch-chips></div>` : ''}
        </div>
      `;
    } else {
      container.innerHTML = `
        <div class="gsearch">
          <div class="search-field">
            ${global.icon('search', 16)}
            <input aria-label="Search TAARAA OS" placeholder="${esc(placeholder)}" ${o.autoFocus ? 'autofocus' : ''} data-gsearch-input />
            <button type="button" class="icon-button hidden" aria-label="Clear search" data-gsearch-clear>${global.icon('x', 14)}</button>
          </div>
          <div class="gsearch-results hidden" role="listbox" data-gsearch-results></div>
        </div>
      `;
    }
    global.refreshIcons(container);

    const wrap = container.querySelector('.gsearch');
    const input = container.querySelector('[data-gsearch-input]');
    const clearBtn = container.querySelector('[data-gsearch-clear]');
    const goBtn = container.querySelector('[data-gsearch-go]');
    const addBmBtn = container.querySelector('[data-gsearch-add-bm]');
    const chipsEl = container.querySelector('[data-gsearch-chips]');
    const resultsEl = container.querySelector('[data-gsearch-results]');
    let hits = [];
    let activeIdx = 0;
    let chipsOpen = !collapsibleChips;

    const setChipsOpen = (nextOpen) => {
      if (!chipsEl || !collapsibleChips) return;
      chipsOpen = Boolean(nextOpen);
      chipsEl.classList.toggle('is-collapsed', !chipsOpen);
      chipsEl.classList.toggle('is-open', chipsOpen);
      goBtn?.classList.toggle('is-active', chipsOpen);
      goBtn?.setAttribute('aria-expanded', chipsOpen ? 'true' : 'false');
    };

    const openAddBookmarkModal = () => {
      const isBrandCtx = bookmarkScope === 'brand' || window.location.pathname.startsWith('/brand');
      const presetPages = Array.isArray(o.bookmarkPresets) && o.bookmarkPresets.length
        ? o.bookmarkPresets
        : isBrandCtx
          ? [
              { label: 'Brand Home', url: '/brand', icon: 'home' },
              { label: 'Campaigns', url: '/brand?section=campaigns', icon: 'megaphone' },
              { label: 'Add Campaign', url: '/brand/add-campaign', icon: 'file-plus' },
              { label: 'Creative Suite', url: '/brand?section=creative-suite', icon: 'sparkles' },
              { label: 'InkVox Studio', url: '/brand?section=creative-suite&studio=inkvox', icon: 'pen-tool' },
              { label: 'Graphina Studio', url: '/brand?section=creative-suite&studio=graphina', icon: 'palette' },
              { label: 'Reelo AI Studio', url: '/brand?section=creative-suite&studio=reelo-ai', icon: 'film' },
              { label: 'Office Daily', url: '/brand?section=office-daily', icon: 'briefcase' },
              { label: 'TicketBack', url: '/brand?section=ticket-box', icon: 'ticket' },
              { label: 'GramBox', url: '/brand?section=gram-box', icon: 'package' },
            ]
          : [
              { label: 'OOH Ad Exchange', url: '/ooh-ad-exchange', icon: 'megaphone' },
              { label: 'Create Campaign', url: '/ooh-ad-exchange?tab=Create+Campaign', icon: 'file-plus' },
              { label: 'OOH Media Bazaar', url: '/ooh-media-bazaar', icon: 'shopping-bag' },
              { label: 'OOH Yard', url: '/ooh-partners', icon: 'handshake' },
              { label: 'Reboard', url: '/ooh-bazaar', icon: 'map-pinned' },
              { label: 'Eye Store', url: '/eye-store', icon: 'eye' },
            ];
      const iconChoices = [
        { id: 'bookmark', label: 'Bookmark' },
        { id: 'star', label: 'Star' },
        { id: 'megaphone', label: 'Campaign' },
        { id: 'sparkles', label: 'Studio' },
        { id: 'globe', label: 'Link' },
        { id: 'briefcase', label: 'Work' },
      ];
      let pickedIcon = 'bookmark';
      showModal({
        title: 'Add Quick Jump Bookmark',
        bodyHtml: `
          <form data-bm-form style="display:flex;flex-direction:column;gap:14px">
            <div>
              <span style="display:block;font-size:11px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#64748b;margin-bottom:8px">Quick Suggestions</span>
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                ${presetPages
                  .map(
                    (p, i) =>
                      `<button type="button" class="bm-preset-chip" data-bm-preset="${i}">${global.icon(p.icon || 'bookmark', 12)} <span>${esc(p.label)}</span></button>`
                  )
                  .join('')}
              </div>
            </div>
            <div class="form-grid">
              <label class="field">
                <span>Bookmark Name<b> *</b></span>
                <input name="label" required placeholder="e.g. Festive Campaign" data-bm-label />
              </label>
              <label class="field">
                <span>Destination URL or Page Path<b> *</b></span>
                <input name="url" required placeholder="e.g. /brand/add-campaign or https://..." data-bm-url />
              </label>
            </div>
            <div>
              <span style="display:block;font-size:12px;font-weight:700;color:#334155;margin-bottom:6px">Icon</span>
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                ${iconChoices
                  .map(
                    (ic) =>
                      `<button type="button" class="bm-icon-choice${ic.id === pickedIcon ? ' active' : ''}" data-bm-icon="${esc(ic.id)}">${global.icon(ic.id, 13)} <span>${esc(ic.label)}</span></button>`
                  )
                  .join('')}
              </div>
            </div>
            <div class="actions end" style="margin-top:4px">
              <button type="button" class="btn-outline" data-bm-cancel>Cancel</button>
              <button type="submit" class="btn-primary">${global.icon('plus', 15)} Add Bookmark</button>
            </div>
          </form>
        `,
        onMount: (body, doClose) => {
          const labelInp = body.querySelector('[data-bm-label]');
          const urlInp = body.querySelector('[data-bm-url]');
          body.querySelectorAll('[data-bm-preset]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const p = presetPages[Number(btn.getAttribute('data-bm-preset'))];
              if (!p) return;
              if (labelInp) labelInp.value = p.label;
              if (urlInp) urlInp.value = p.url;
              pickedIcon = p.icon || 'bookmark';
              body.querySelectorAll('[data-bm-icon]').forEach((icBtn) => {
                icBtn.classList.toggle('active', icBtn.getAttribute('data-bm-icon') === pickedIcon);
              });
            });
          });
          body.querySelectorAll('[data-bm-icon]').forEach((icBtn) => {
            icBtn.addEventListener('click', () => {
              pickedIcon = icBtn.getAttribute('data-bm-icon') || 'bookmark';
              body.querySelectorAll('[data-bm-icon]').forEach((el) => {
                el.classList.toggle('active', el.getAttribute('data-bm-icon') === pickedIcon);
              });
            });
          });
          body.querySelector('[data-bm-cancel]')?.addEventListener('click', doClose);
          body.querySelector('[data-bm-form]')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const label = String(labelInp?.value || '').trim();
            let url = String(urlInp?.value || '').trim();
            if (!label || !url) return;
            if (!url.startsWith('/') && !/^https?:\/\//i.test(url)) {
              url = 'https://' + url;
            }
            const existing = loadQuickJumpBookmarks(bookmarkScope);
            const next = [
              ...existing,
              {
                id: 'bm-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
                label,
                to: url,
                icon: pickedIcon || 'bookmark',
              },
            ];
            saveQuickJumpBookmarks(bookmarkScope, next);
            doClose();
            renderChips();
            setChipsOpen(true);
          });
        },
      });
    };

    function renderChips() {
      if (!chipsEl) return;
      const customBookmarks = enableBookmarks ? loadQuickJumpBookmarks(bookmarkScope) : [];
      const defaultHtml = baseChips
        .map((chip, idx) =>
          chip.to
            ? `<a href="${esc(chip.to)}" class="gsearch-chip" style="--chip-idx:${idx}">${global.icon(chip.icon || 'compass', 13)}<span>${esc(chip.label)}</span></a>`
            : `<button type="button" class="gsearch-chip" style="--chip-idx:${idx}" data-gsearch-chip-idx="${idx}">${global.icon(chip.icon || 'compass', 13)}<span>${esc(chip.label)}</span></button>`
        )
        .join('');
      const customHtml = customBookmarks
        .map((bm, i) => {
          const isExternal = /^https?:\/\//i.test(bm.to || '');
          const idx = baseChips.length + i;
          return `<span class="gsearch-chip gsearch-chip-custom" style="--chip-idx:${idx}">
            <a href="${esc(bm.to)}" ${isExternal ? 'target="_blank" rel="noopener noreferrer"' : ''} class="gsearch-chip-link">${global.icon(bm.icon || 'bookmark', 13)}<span>${esc(bm.label)}</span></a>
            <button type="button" class="gsearch-chip-rm" aria-label="Remove bookmark ${esc(bm.label)}" title="Remove bookmark" data-rm-bm="${esc(bm.id)}">${global.icon('x', 11)}</button>
          </span>`;
        })
        .join('');
      const addChipHtml = enableBookmarks
        ? `<button type="button" class="gsearch-chip gsearch-chip-add" style="--chip-idx:${baseChips.length + customBookmarks.length}" data-gsearch-chip-add-bm>${global.icon('plus', 13)}<span>Add Bookmark</span></button>`
        : '';

      chipsEl.innerHTML = defaultHtml + customHtml + addChipHtml;
      global.refreshIcons(chipsEl);

      if (typeof o.onChipClick === 'function') {
        chipsEl.querySelectorAll('[data-gsearch-chip-idx]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const idx = Number(btn.getAttribute('data-gsearch-chip-idx'));
            const chip = baseChips[idx];
            if (chip) o.onChipClick(chip);
          });
        });
      }
      chipsEl.querySelector('[data-gsearch-chip-add-bm]')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openAddBookmarkModal();
      });
      chipsEl.querySelectorAll('[data-rm-bm]').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.preventDefault();
          e.stopPropagation();
          const rmId = btn.getAttribute('data-rm-bm');
          const cur = loadQuickJumpBookmarks(bookmarkScope);
          saveQuickJumpBookmarks(bookmarkScope, cur.filter((x) => x.id !== rmId));
          renderChips();
        });
      });
    }

    if (isGoogle) renderChips();

    function renderHits() {
      const q = input.value;
      clearBtn.classList.toggle('hidden', !q);
      if (!q.trim()) {
        resultsEl.classList.add('hidden');
        resultsEl.innerHTML = '';
        return;
      }
      hits = runSearchQuery(q);
      resultsEl.classList.remove('hidden');
      let inner = `<div class="gsearch-meta">About ${hits.length} result${hits.length === 1 ? '' : 's'} for “${esc(q)}”</div>`;
      const kindIcons = {
        Page: 'compass',
        Campaign: 'megaphone',
        Brand: 'award',
        Partner: 'handshake',
        Asset: 'map-pinned',
        Order: 'package-check',
        Product: 'eye',
      };
      if (hits.length) {
        inner += hits
          .map(
            (h, i) => `
          <button type="button" class="${i === activeIdx ? 'gsearch-hit active' : 'gsearch-hit'}" data-hit-idx="${i}">
            <span class="gsearch-kind">${global.icon(kindIcons[h.kind] || 'compass', 12)} <span>${esc(h.kind)}</span></span>
            <span class="gsearch-text"><strong>${esc(h.title)}</strong><small>${esc(h.sub)}</small></span>
            ${global.icon('arrow-right', 14)}
          </button>`
          )
          .join('');
      } else {
        inner += '<p class="gsearch-empty">No results. Try a brand, city, asset code or product name.</p>';
      }
      resultsEl.innerHTML = inner;
      global.refreshIcons(resultsEl);

      resultsEl.querySelectorAll('[data-hit-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-hit-idx'));
          const hit = hits[idx];
          if (hit) {
            if (o.onPick) o.onPick();
            window.location.href = hit.to;
          }
        });
      });
    }

    input.addEventListener('input', () => {
      activeIdx = 0;
      renderHits();
    });
    input.addEventListener('focus', renderHits);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        activeIdx = Math.min(activeIdx + 1, Math.max(0, hits.length - 1));
        renderHits();
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        activeIdx = Math.max(activeIdx - 1, 0);
        renderHits();
      } else if (e.key === 'Enter' && hits[activeIdx]) {
        e.preventDefault();
        if (o.onPick) o.onPick();
        window.location.href = hits[activeIdx].to;
      } else if (e.key === 'Escape') {
        resultsEl.classList.add('hidden');
      }
    });
    clearBtn.addEventListener('click', () => {
      input.value = '';
      renderHits();
      input.focus();
    });
    goBtn?.addEventListener('click', () => {
      if (input.value.trim() && hits[activeIdx]) {
        if (o.onPick) o.onPick();
        window.location.href = hits[activeIdx].to;
        return;
      }
      if (chipsEl && collapsibleChips) {
        goBtn.classList.remove('is-squish');
        void goBtn.offsetWidth;
        goBtn.classList.add('is-squish');
        setChipsOpen(!chipsOpen);
        return;
      }
      input.focus();
      renderHits();
    });
    addBmBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      openAddBookmarkModal();
    });
    const brandLink = container.querySelector('[data-nav-brand]');
    brandLink?.addEventListener('click', (e) => {
      try { sessionStorage.removeItem('taaraa_brand_selected_cid'); } catch {}
      if (window.location.pathname === '/brand') {
        e.preventDefault();
        try {
          if (window.location.search) window.history.pushState({ cid: '' }, '', '/brand');
        } catch {}
        window.dispatchEvent(new CustomEvent('taaraa_brand_reset_list'));
      }
    });

    document.addEventListener('click', (e) => {
      if (!wrap.contains(e.target)) resultsEl.classList.add('hidden');
    });
    if (o.autoFocus) setTimeout(() => input.focus(), 20);
  }

  // =========================================================
  // Topbar Hydration
  // =========================================================
  function mountTopbar() {
    const header = document.getElementById('taaraa-topbar');
    if (!header) return;

    const pitchWrap = document.querySelector('[data-pitch-switcher]');
    const pitchBtn = pitchWrap?.querySelector('[data-pitch-trigger]');
    const pitchMenu = pitchWrap?.querySelector('[data-pitch-menu]');
    const pitchLabel = pitchWrap?.querySelector('[data-pitch-label]');
    const pitchAgencyName = pitchWrap?.querySelector('[data-pitch-agency-name]');

    const profileBtn = header.querySelector('[data-topbar-profile]');
    const walletBtn = header.querySelector('[data-topbar-wallet]');
    const notifBtn = header.querySelector('[data-topbar-notif]');
    const badgeEl = header.querySelector('[data-topbar-unread]');
    const panelContainer = header.querySelector('[data-topbar-panel]');
    const menuEl = header.querySelector('[data-topbar-menu]');
    const signoutBtn = header.querySelector('[data-topbar-signout]');

    const signoutAndGo = async (destUrl) => {
      try { await fetch('/api/auth/signout', { method: 'POST', credentials: 'same-origin' }); } catch {}
      try { localStorage.removeItem('taaraa_auth_session'); } catch {}
      S().updateDemo({ signedIn: false });
      window.location.href = destUrl || '/signin';
    };

    const readCachedSession = () => {
      try {
        const raw = localStorage.getItem('taaraa_auth_session');
        const parsed = raw ? JSON.parse(raw) : null;
        if (parsed && parsed.signedIn) return parsed;
      } catch {}
      return null;
    };

    const cachedSes = readCachedSession();
    const isBrandPortal =
      window.location.pathname === '/brand' ||
      window.location.pathname.startsWith('/brand/') ||
      (cachedSes && String(cachedSes.role || '').toLowerCase() === 'brand');
    const homeLink = header.querySelector('[data-topbar-home]') || header.querySelector('.topbar-brand-link');
    if (isBrandPortal && homeLink) {
      homeLink.setAttribute('href', '/brand');
      homeLink.setAttribute('aria-label', 'Brand Home');
      homeLink.addEventListener('click', (e) => {
        try { sessionStorage.removeItem('taaraa_brand_selected_cid'); } catch {}
        if (window.location.pathname === '/brand') {
          e.preventDefault();
          try {
            if (window.location.search) window.history.pushState({ section: 'hub', cid: '' }, '', '/brand');
          } catch {}
          closeAllPopovers();
          window.dispatchEvent(new CustomEvent('taaraa_brand_reset_list'));
        }
      });
    }

    const renderProfileMenu = (ses) => {
      if (!menuEl) return;
      const role = String(ses?.role || (isBrandPortal ? 'brand' : 'agency')).toLowerCase();
      const emailText = ses?.email || '';
      const isBr = role === 'brand';
      menuEl.innerHTML = `
        <div class="profile-menu-head">
          <span class="role-pill-badge ${isBr ? 'is-brand' : 'is-agency'}">${isBr ? 'Brand Account' : 'Agency Account'}</span>
          ${emailText ? `<small>${esc(emailText)}</small>` : ''}
        </div>
        ${isBr ? `<a href="/brand"><i data-lucide="home" style="width:15px;height:15px"></i> Brand Home</a>` : `<a href="/agency/profile"><i data-lucide="user-round" style="width:15px;height:15px"></i> Agency profile</a>`}
        <button type="button" data-topbar-signout><i data-lucide="log-out" style="width:15px;height:15px"></i> Sign out</button>
      `;
      menuEl.querySelector('[data-topbar-signout]')?.addEventListener('click', () => signoutAndGo('/signin'));
      global.refreshIcons(menuEl);
    };
    renderProfileMenu(cachedSes);
    fetch('/api/auth/session', { credentials: 'same-origin' })
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => {
        if (s && s.authenticated) {
          try {
            localStorage.setItem('taaraa_auth_session', JSON.stringify({ signedIn: true, ...s }));
          } catch {}
          renderProfileMenu(s);
          updateHeaderMeta();
        }
      })
      .catch(() => {});

    const pitchAgencyNameNow = pitchWrap?.querySelector('[data-pitch-agency-name]');

    function updateHeaderMeta() {
      const data = S().getDemo();
      let sessionLabel = '';
      try {
        const raw = localStorage.getItem('taaraa_auth_session');
        const ses = raw ? JSON.parse(raw) : null;
        if (ses && ses.signedIn && ses.role && ses.role !== 'agency' && ses.label) {
          sessionLabel = ses.label;
        }
      } catch {}
      const displayName = isBrandPortal ? 'Brand Portal' : (sessionLabel || data.agency.name || 'Agency');
      if (pitchLabel) pitchLabel.textContent = displayName;
      if (pitchAgencyNameNow) pitchAgencyNameNow.textContent = displayName;
      else if (pitchAgencyName) pitchAgencyName.textContent = displayName;
      const read = S().getReadNotifications();
      const ids = [
        ...(data.campaigns || []).map((c) => 'c' + c.id + c.status),
        ...(data.orders || []).map((o) => 'o' + o.id),
      ];
      const unread = ids.filter((id) => !read.includes(id)).length;
      if (badgeEl) {
        badgeEl.textContent = String(unread);
        badgeEl.classList.toggle('hidden', unread === 0);
      }
      global.refreshIcons(header);
      if (pitchWrap) global.refreshIcons(pitchWrap);
    }

    let activePanel = '';

    function closeAllPopovers() {
      activePanel = '';
      if (panelContainer) {
        panelContainer.innerHTML = '';
        panelContainer.classList.add('hidden');
      }
      if (menuEl) menuEl.classList.add('hidden');
      if (pitchMenu) pitchMenu.classList.add('hidden');
      if (pitchBtn) {
        pitchBtn.setAttribute('aria-expanded', 'false');
        pitchBtn.classList.remove('is-open');
      }
    }

    function renderPanel(kind) {
      if (!panelContainer) return;
      if (activePanel === kind) {
        closeAllPopovers();
        return;
      }
      if (menuEl) menuEl.classList.add('hidden');
      activePanel = kind;
      panelContainer.classList.remove('hidden');

      if (kind === 'search') {
        panelContainer.innerHTML = '<div class="nav-panel nav-search" data-nav-search-box></div>';
        mountGlobalSearch(panelContainer.querySelector('[data-nav-search-box]'), {
          autoFocus: true,
          onPick: closeAllPopovers,
          placeholder: 'Search anything in TAARAA OS',
        });
      } else if (kind === 'notif') {
        let notifFilter = 'all';
        const drawNotif = () => {
          const data = S().getDemo();
          const read = S().getReadNotifications();
          const items = [
            ...(data.campaigns || []).map((c) => {
              const st = String(c.status || 'Pending');
              const isLive = st === 'Live';
              const isDone = st === 'Completed';
              return {
                id: 'c' + c.id + c.status,
                kind: 'campaign',
                title: c.name || 'Campaign Update',
                code: S().campaignJobCode(c),
                brand: c.brand || '',
                status: st,
                tone: isLive ? 'emerald' : isDone ? 'blue' : 'amber',
                iconName: isLive ? 'radio' : isDone ? 'check-circle-2' : 'clock',
                to: isLive || isDone ? `/campaigns/${c.id}/monitor` : `/campaigns/${c.id}/review`,
                unread: !read.includes('c' + c.id + c.status),
              };
            }),
            ...(data.orders || []).map((o) => ({
              id: 'o' + o.id,
              kind: 'order',
              title: `Order ${o.id} confirmed`,
              code: o.amount || '',
              brand: o.name || '',
              status: o.status || 'Confirmed',
              tone: 'purple',
              iconName: 'shopping-bag',
              to: '/home',
              unread: !read.includes('o' + o.id),
            })),
          ];
          const unreadCount = items.filter((i) => i.unread).length;
          const visible = notifFilter === 'unread' ? items.filter((i) => i.unread) : items;

          panelContainer.innerHTML = `
            <div class="nav-panel notif-panel">
              <div class="notif-head">
                <div class="notif-head-left">
                  <span class="notif-head-icon">${global.icon('bell', 15)}</span>
                  <strong class="notif-head-title">Notifications</strong>
                  ${unreadCount ? `<span class="notif-count-pill">${unreadCount} new</span>` : ''}
                </div>
                ${unreadCount ? `<button type="button" class="notif-mark-btn" data-mark-all-read>Mark all read</button>` : ''}
              </div>
              <div class="notif-tabs" role="tablist">
                <button type="button" class="notif-tab${notifFilter === 'all' ? ' active' : ''}" data-notif-filter="all">All <span>${items.length}</span></button>
                <button type="button" class="notif-tab${notifFilter === 'unread' ? ' active' : ''}" data-notif-filter="unread">Unread <span>${unreadCount}</span></button>
              </div>
              <div class="notif-list">
                ${
                  visible.length
                    ? visible
                        .map(
                          (i) => `
                      <a href="${esc(i.to)}" class="notif-card${i.unread ? ' is-unread' : ''}" data-notif-id="${esc(i.id)}">
                        <span class="notif-avatar theme-${esc(i.tone)}">${global.icon(i.iconName, 16)}</span>
                        <span class="notif-item-body">
                          <strong class="notif-item-title">${esc(i.title)}</strong>
                          <span class="notif-item-meta">
                            ${i.code ? `<span class="notif-code">${esc(i.code)}</span>` : ''}
                            <span class="notif-status-pill theme-${esc(i.tone)}">${esc(i.status)}</span>
                          </span>
                        </span>
                        <span class="notif-item-right">
                          ${i.unread ? '<span class="notif-unread-dot" aria-label="Unread"></span>' : ''}
                          ${global.icon('chevron-right', 14)}
                        </span>
                      </a>`
                        )
                        .join('')
                    : `<div class="notif-empty">
                        <span class="notif-empty-icon">${global.icon('check-circle-2', 24)}</span>
                        <strong>${notifFilter === 'unread' ? 'All caught up!' : 'No notifications yet'}</strong>
                        <small>${notifFilter === 'unread' ? 'You have read all updates.' : 'Campaign and order alerts will show here.'}</small>
                      </div>`
                }
              </div>
            </div>
          `;
          global.refreshIcons(panelContainer);

          panelContainer.querySelectorAll('[data-notif-filter]').forEach((btn) => {
            btn.addEventListener('click', (e) => {
              e.stopPropagation();
              notifFilter = btn.getAttribute('data-notif-filter') || 'all';
              drawNotif();
            });
          });
          panelContainer.querySelector('[data-mark-all-read]')?.addEventListener('click', (e) => {
            e.stopPropagation();
            S().setReadNotifications(items.map((i) => i.id));
            updateHeaderMeta();
            drawNotif();
          });
          panelContainer.querySelectorAll('[data-notif-id]').forEach((el) => {
            el.addEventListener('click', () => {
              const id = el.getAttribute('data-notif-id');
              const cur = S().getReadNotifications();
              if (!cur.includes(id)) S().setReadNotifications([...cur, id]);
            });
          });
        };
        drawNotif();
      } else if (kind === 'wallet') {
        const data = S().getDemo();
        const spent = (data.orders || []).reduce(
          (s, o) => s + Number(String(o.amount || 0).replace(/[^0-9.]/g, '') || 0),
          0
        );
        const balance = Math.max(0, (data.wallet ?? 0) - spent);
        panelContainer.innerHTML = `
          <div class="nav-panel">
            <div class="nav-panel-head"><strong>CBDC Wallet</strong><small>Active</small></div>
            <div class="wallet-balance"><span>Available Balance</span><strong>${S().money(balance)}</strong></div>
            <div class="nav-panel-sub">Recent transactions</div>
            ${
              (data.orders || []).length
                ? data.orders
                    .slice(0, 5)
                    .map((o) => `<div class="notif"><strong>−${esc(o.amount)}</strong><small>${esc(o.name)} · ${esc(o.date || '')}</small></div>`)
                    .join('')
                : '<p class="gsearch-empty">No transactions yet.</p>'
            }
          </div>
        `;
        global.refreshIcons(panelContainer);
      }
    }

    pitchBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      const willOpen = pitchMenu?.classList.contains('hidden');
      closeAllPopovers();
      if (willOpen && pitchMenu) {
        pitchMenu.classList.remove('hidden');
        pitchBtn.setAttribute('aria-expanded', 'true');
        pitchBtn.classList.add('is-open');
        global.refreshIcons(pitchMenu);
      }
    });
    profileBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (panelContainer) {
        panelContainer.innerHTML = '';
        panelContainer.classList.add('hidden');
      }
      if (pitchMenu) pitchMenu.classList.add('hidden');
      if (pitchBtn) {
        pitchBtn.setAttribute('aria-expanded', 'false');
        pitchBtn.classList.remove('is-open');
      }
      activePanel = '';
      menuEl?.classList.toggle('hidden');
    });
    walletBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (pitchMenu) pitchMenu.classList.add('hidden');
      pitchBtn?.classList.remove('is-open');
      pitchBtn?.setAttribute('aria-expanded', 'false');
      renderPanel('wallet');
    });
    notifBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      if (pitchMenu) pitchMenu.classList.add('hidden');
      pitchBtn?.classList.remove('is-open');
      pitchBtn?.setAttribute('aria-expanded', 'false');
      renderPanel('notif');
    });
    signoutBtn?.addEventListener('click', () => signoutAndGo('/signin'));

    document.querySelectorAll('[data-nav-brand]').forEach((brandLink) => {
      brandLink.addEventListener('click', (e) => {
        try { sessionStorage.removeItem('taaraa_brand_selected_cid'); } catch {}
        if (window.location.pathname === '/brand') {
          e.preventDefault();
          try {
            if (window.location.search) window.history.pushState({ cid: '' }, '', '/brand');
          } catch {}
          closeAllPopovers();
          window.dispatchEvent(new CustomEvent('taaraa_brand_reset_list'));
        }
      });
    });

    document.addEventListener('click', (e) => {
      const inHeader = header.contains(e.target);
      const inPitch = pitchWrap ? pitchWrap.contains(e.target) : false;
      if (!inHeader && !inPitch) closeAllPopovers();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeAllPopovers();
    });

    window.addEventListener('taaraa_demo_update', updateHeaderMeta);
    updateHeaderMeta();
  }

  // =========================================================
  // Modals, Lightbox & Payment Choices
  // =========================================================
  function getModalRoot() {
    let root = document.getElementById('taaraa-modal-root');
    if (!root) {
      root = document.createElement('div');
      root.id = 'taaraa-modal-root';
      document.body.appendChild(root);
    }
    return root;
  }

  function closeModal() {
    const root = document.getElementById('taaraa-modal-root');
    if (root) root.innerHTML = '';
  }

  function showModal(opts) {
    const root = getModalRoot();
    root.innerHTML = `
      <div class="modal-backdrop" data-modal-backdrop>
        <div class="modal ${opts.wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(opts.title)}">
          <div class="modal-top">
            <h2>${esc(opts.title)}</h2>
            <button type="button" class="btn-ghost icon-button" aria-label="Close" data-modal-close>${global.icon('x', 18)}</button>
          </div>
          <div data-modal-body>${opts.bodyHtml || ''}</div>
        </div>
      </div>
    `;
    global.refreshIcons(root);
    const backdrop = root.querySelector('[data-modal-backdrop]');
    const doClose = () => {
      closeModal();
      if (opts.onClose) opts.onClose();
    };
    backdrop.addEventListener('mousedown', (e) => {
      if (e.target === backdrop) doClose();
    });
    root.querySelector('[data-modal-close]').addEventListener('click', doClose);
    if (opts.onMount) opts.onMount(root.querySelector('[data-modal-body]'), doClose);
    return doClose;
  }

  function showSuccessModal(opts) {
    const buttons =
      opts.buttonsHtml ||
      '<button type="button" class="btn-primary" data-success-done>Done</button>';
    const bodyHtml = `
      <div class="success-body">
        <div class="success-mark">${global.icon('check', 27)}</div>
        <h3>${esc(opts.title)}</h3>
        <p>${esc(opts.description)}</p>
        <div class="actions center">${buttons}</div>
      </div>
    `;
    showModal({
      title: opts.title,
      bodyHtml,
      onClose: opts.onClose,
      onMount: (body, doClose) => {
        body.querySelectorAll('[data-success-done]').forEach((b) =>
          b.addEventListener('click', () => {
            closeModal();
            if (opts.onClose) opts.onClose();
          })
        );
        if (opts.onMount) opts.onMount(body, doClose);
      },
    });
  }

  function showLightbox(url, title, subtitle, note) {
    const root = getModalRoot();
    const isRemoteUrl = url && (url.startsWith('https://') || url.startsWith('http://') || url.startsWith('/media/'));
    root.innerHTML = `
      <div class="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center p-4" style="position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,0.75);display:flex;align-items:center;justify-content:center;padding:16px" data-lightbox-bg>
        <div class="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden shadow-2xl border border-slate-200 flex flex-col" style="background:#fff;border-radius:16px;max-width:52rem;width:100%;max-height:90vh;overflow:hidden" data-lightbox-box>
          <div style="padding:14px 16px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;gap:12px">
            <div>
              <strong style="font-size:14px;color:#0f172a;display:block">${esc(title || 'Verified Proof Preview')}</strong>
              ${subtitle ? `<span style="font-size:12px;color:#64748b">${esc(subtitle)}</span>` : ''}
            </div>
            <div style="display:flex;align-items:center;gap:8px">
              ${
                isRemoteUrl
                  ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;font-size:12px;font-weight:700;background:#f0f9ff;color:#0369a1;border:1px solid #bae6fd;border-radius:8px;text-decoration:none"><span>Open Full Image</span> ${global.icon('external-link', 11)}</a>`
                  : ''
              }
              <button type="button" style="padding:6px;border-radius:8px;border:0;background:#f1f5f9;color:#475569;cursor:pointer" data-lightbox-close>${global.icon('x', 18)}</button>
            </div>
          </div>
          <div style="background:#f1f5f9;display:flex;align-items:center;justify-content:center;max-height:65vh;overflow:auto;padding:12px">
            <img src="${esc(url)}" alt="${esc(title || 'Preview')}" style="max-width:100%;max-height:60vh;object-fit:contain;border-radius:8px" />
          </div>
          ${note ? `<div style="padding:12px 16px;background:#f8fafc;border-top:1px solid #e2e8f0;font-size:12px;color:#475569"><strong>Audit Details:</strong> ${esc(note)}</div>` : ''}
        </div>
      </div>
    `;
    global.refreshIcons(root);
    root.querySelector('[data-lightbox-bg]').addEventListener('click', (e) => {
      if (e.target === e.currentTarget) root.innerHTML = '';
    });
    root.querySelector('[data-lightbox-close]').addEventListener('click', () => {
      root.innerHTML = '';
    });
  }

  function renderPaymentChoicesHtml(selectedMethod) {
    const methods = ['UPI', 'Google Pay', 'PhonePe', 'Bank Transfer'];
    return `
      <div class="payment-choices" data-payment-choices>
        ${methods
          .map((p) => {
            const sym = p === 'Google Pay' ? 'G' : p === 'PhonePe' ? 'P' : p === 'Bank Transfer' ? '▤' : '↗';
            return `<label class="${selectedMethod === p ? 'payment-option selected' : 'payment-option'}" data-pay-opt="${esc(p)}">
              <input type="radio" name="payment" ${selectedMethod === p ? 'checked' : ''} value="${esc(p)}" />
              <span class="payment-icon">${sym}</span>${esc(p)}
            </label>`;
          })
          .join('')}
        <label class="field upi-box" style="grid-column:1/-1">
          <span>UPI ID</span>
          <input value="kraftmedia@okicici" placeholder="yourname@upi" pattern="[\\w.\\-]+@[\\w]+" required />
          <small class="hint">Pay to taaraaos@upi</small>
        </label>
      </div>
    `;
  }

  function bindPaymentChoices(container, initialMethod, onChange) {
    let cur = initialMethod || 'UPI';
    container.querySelectorAll('[data-pay-opt]').forEach((lbl) => {
      const radio = lbl.querySelector('input[type="radio"]');
      radio.addEventListener('change', () => {
        cur = lbl.getAttribute('data-pay-opt');
        container.querySelectorAll('[data-pay-opt]').forEach((o) => {
          o.classList.toggle('selected', o.getAttribute('data-pay-opt') === cur);
        });
        if (onChange) onChange(cur);
      });
    });
  }

  // =========================================================
  // =========================================================
  // Database Badge & Settings Modal
  // =========================================================
  function openDbSettingsModal() {
    let curStatus = S().getLastDbStatus();
    const renderBody = (status, syncMsg, testing, syncing) => `
      <div style="display:flex;flex-direction:column;gap:14px;font-size:12px;color:#475569">
        <div style="padding:14px;border-radius:12px;border:1px solid ${status.connected ? '#a7f3d0' : '#fde68a'};background:${status.connected ? '#ecfdf5' : '#fffbeb'};color:${status.connected ? '#064e3b' : '#78350f'};display:flex;align-items:center;justify-content:space-between">
          <div style="display:flex;align-items:center;gap:10px">
            <div style="width:32px;height:32px;border-radius:8px;background:${status.connected ? '#059669' : '#f59e0b'};color:#fff;display:flex;align-items:center;justify-content:center">
              ${global.icon(status.connected ? 'check' : 'activity', 18)}
            </div>
            <div>
              <strong style="display:block;font-size:12.5px">${status.connected ? 'Workspace Connected' : 'Connecting to Workspace...'}</strong>
              <span style="font-size:11px;opacity:0.85">${status.connected ? `Ping: ${status.latencyMs}ms` : esc(status.error || 'Establishing secure connection...')}</span>
            </div>
          </div>
          <button type="button" class="btn-outline" style="padding:6px 10px" data-db-test ${testing ? 'disabled' : ''}>
            ${global.icon('refresh-cw', 13, testing ? 'animate-spin' : '')}
          </button>
        </div>
        ${syncMsg ? `<div style="padding:10px;border-radius:8px;font-weight:600;background:${syncMsg.startsWith('✓') ? '#d1fae5' : '#ffe4e6'};color:${syncMsg.startsWith('✓') ? '#064e3b' : '#881337'}">${esc(syncMsg)}</div>` : ''}
        <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:8px;font-size:11.5px">
          <div style="display:flex;justify-content:space-between"><span>${global.icon('layers', 12)} Workspace Storage:</span><strong style="font-family:monospace;color:#047857">TAARAA Live Storage</strong></div>
          <div style="display:flex;justify-content:space-between"><span>${global.icon('layers', 12)} Modules:</span><span>${(status.tables && status.tables.length ? status.tables : ['pipelines', 'stakeholder_proofs']).map((c) => `<code style="background:#fff;padding:2px 6px;border:1px solid #e2e8f0;border-radius:4px;margin-left:4px">${esc(c)}</code>`).join('')}</span></div>
          <div style="display:flex;justify-content:space-between"><span>${global.icon('shield-check', 12)} Workflow State:</span><strong style="color:#047857">Live Updates Enabled</strong></div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;padding-top:8px;border-top:1px solid #e2e8f0">
          <button type="button" class="btn-primary" style="background:#059669" data-db-sync ${syncing ? 'disabled' : ''}>
            ${global.icon('refresh-cw', 13, syncing ? 'animate-spin' : '')} <span>${syncing ? 'Refreshing...' : 'Refresh Workspace Now'}</span>
          </button>
          <button type="button" class="btn-outline" data-db-close>Close</button>
        </div>
      </div>
    `;

    showModal({
      title: 'System Status',
      bodyHtml: renderBody(curStatus, '', false, false),
      onMount: (body, doClose) => {
        const wire = () => {
          global.refreshIcons(body);
          body.querySelector('[data-db-close]')?.addEventListener('click', doClose);
          body.querySelector('[data-db-test]')?.addEventListener('click', async () => {
            body.innerHTML = renderBody(curStatus, '', true, false);
            wire();
            curStatus = await S().checkDbHealth();
            const msg = curStatus.connected
              ? `✓ Workspace connected (${curStatus.latencyMs}ms).`
              : `✗ Could not connect: ${curStatus.error || 'Server error'}`;
            body.innerHTML = renderBody(curStatus, msg, false, false);
            wire();
          });
          body.querySelector('[data-db-sync]')?.addEventListener('click', async () => {
            body.innerHTML = renderBody(curStatus, '', false, true);
            wire();
            try {
              const res = S().syncAllToSupabase ? await S().syncAllToSupabase() : { success: false };
              if (S().syncFromDbNow) await S().syncFromDbNow({ force: true });
              curStatus = await S().checkDbHealth();
              const msg = res && res.success
                ? `✓ All workspace and campaign (${res.campaignsCount || 0}) records updated!`
                : '✗ Failed to refresh workspace state.';
              body.innerHTML = renderBody(curStatus, msg, false, false);
            } catch (e) {
              body.innerHTML = renderBody(curStatus, 'Error: ' + e.message, false, false);
            }
            wire();
          });
        };
        wire();
        S().checkDbHealth().then((s) => {
          curStatus = s;
          if (document.body.contains(body)) {
            body.innerHTML = renderBody(curStatus, '', false, false);
            wire();
          }
        });
      },
    });
  }

  function mountDbStatusBadge(container) {
    if (!container) return;
    container.innerHTML = '';
  }

  // =========================================================
  // LiveBrandContactWidget
  // =========================================================
  function renderLiveBrandContact(container, opts) {
    if (!container) return;
    const o = opts || {};
    const pipeline = S().getPipelineState();
    const contact = {
      ...pipeline.brandContact,
      brandName: o.brandName || pipeline.brandContact.brandName,
    };

    const openCall = () => {
      showModal({
        title: 'Direct Brand Client Call',
        bodyHtml: `
          <div style="text-align:center;padding:8px 0">
            <span style="font-size:11px;font-weight:800;color:#64748b;letter-spacing:.05em;display:block;margin-bottom:4px">BRAND MEDIA DESK NUMBER</span>
            <a href="tel:${esc(contact.mobile)}" style="font-size:22px;font-weight:900;color:#059669;text-decoration:none;display:block;margin-bottom:8px">${esc(contact.mobile)}</a>
            <p style="font-size:12px;color:#475569;margin-bottom:12px">Speaking with: <strong>${esc(contact.officerName)}</strong> (${esc(contact.designation)} • ${esc(contact.brandName)})</p>
            <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:12px;font-size:11.5px;color:#475569;text-align:left;margin-bottom:16px">
              <div>• Campaign: <strong>${esc(contact.campaignTitle)}</strong></div>
              <div>• Job Code: <strong style="font-family:monospace;color:#047857">${esc(contact.jobCode)}</strong></div>
              <div>• Agency Desk: <strong>${esc(contact.agencyCoordinator.name)}</strong> (${esc(contact.agencyCoordinator.mobile)})</div>
            </div>
            <div class="actions center">
              <a href="tel:${esc(contact.mobile)}" class="btn-primary" style="background:#059669;text-decoration:none">${global.icon('phone', 14)} Dial Now</a>
              <button type="button" class="btn-outline" data-copy-num>Copy Number</button>
            </div>
          </div>
        `,
        onMount: (body) => {
          body.querySelector('[data-copy-num]')?.addEventListener('click', () => {
            navigator.clipboard?.writeText(contact.mobile);
            alert('Copied ' + contact.mobile + ' to clipboard!');
          });
        },
      });
    };

    const openChat = () => {
      const presets = [
        'Flex print run completed on schedule',
        'Framework welded & ready for on-site pickup',
        'Consignment loaded and dispatched in transit',
        'Hoarding rigged & spotlights illuminated',
        'Daylight photo proof uploaded for your review',
      ];
      showModal({
        title: `Direct WhatsApp / Client Desk (${contact.brandName})`,
        bodyHtml: `
          <form data-brand-chat-form style="display:flex;flex-direction:column;gap:12px">
            <div style="background:#ecfdf5;border:1px solid #a7f3d0;border-radius:8px;padding:10px;font-size:12px;color:#065f46">
              Direct thread to <strong>${esc(contact.officerName)}</strong> for Campaign <strong>${esc(contact.jobCode)}</strong>.
            </div>
            <div>
              <strong style="font-size:12px;display:block;margin-bottom:6px">Quick Status Presets:</strong>
              <div style="display:flex;flex-wrap:wrap;gap:6px">
                ${presets
                  .map(
                    (p) =>
                      `<button type="button" style="font-size:11px;font-weight:600;background:#f1f5f9;border:1px solid #e2e8f0;padding:4px 8px;border-radius:6px;cursor:pointer" data-preset="${esc(p)}">+ ${esc(p)}</button>`
                  )
                  .join('')}
              </div>
            </div>
            <label class="field">
              <span>Your Message to Brand Lead</span>
              <textarea rows="3" required placeholder="Type an update or request to the brand team..." data-chat-text></textarea>
            </label>
            <div style="display:flex;justify-content:space-between;align-items:center">
              <a href="https://wa.me/${esc(contact.whatsapp.replace(/[^0-9]/g, ''))}" target="_blank" rel="noopener noreferrer" style="font-size:12px;color:#047857;font-weight:700;text-decoration:none">${global.icon('external-link', 12)} Open in WhatsApp Web</a>
              <div class="actions">
                <button type="button" class="btn-outline" data-chat-cancel>Cancel</button>
                <button type="submit" class="btn-primary" style="background:#059669">${global.icon('send', 13)} Send to Brand Desk</button>
              </div>
            </div>
          </form>
        `,
        onMount: (body, doClose) => {
          const ta = body.querySelector('[data-chat-text]');
          body.querySelectorAll('[data-preset]').forEach((b) =>
            b.addEventListener('click', () => {
              ta.value = b.getAttribute('data-preset');
            })
          );
          body.querySelector('[data-chat-cancel]')?.addEventListener('click', doClose);
          body.querySelector('[data-brand-chat-form]')?.addEventListener('submit', (e) => {
            e.preventDefault();
            if (!ta.value.trim()) return;
            doClose();
            const toast = container.querySelector('[data-ping-toast]');
            if (toast) {
              toast.textContent = `✓ Message dispatched to ${contact.officerName} via Brand Desk hotline!`;
              toast.classList.remove('hidden');
              setTimeout(() => toast.classList.add('hidden'), 4000);
            }
          });
        },
      });
    };

    if (o.variant === 'bar') {
      container.innerHTML = `
        <div class="live-brand-contact-bar ${o.className || ''}">
          <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap">
            <div class="live-brand-online-dot-wrap">
              <span class="live-brand-online-dot"></span>
            </div>
            <div>
              <span style="font-size:10px;font-weight:800;text-transform:uppercase;color:#065f46;background:#d1fae5;padding:2px 8px;border-radius:4px;border:1px solid #6ee7b7">LIVE BRAND CONTACT</span>
              <strong style="font-size:12px;color:#1e293b;margin-left:6px">${esc(contact.brandName)}</strong>
              <span style="font-size:12px;color:#64748b"> • ${esc(contact.officerName)} (${esc(contact.designation)})</span>
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
            <button type="button" class="btn-brand-contact-quick btn-call-brand" data-call-brand>${global.icon('phone', 12)} <span>Call Brand (${esc(contact.mobile)})</span></button>
            <button type="button" class="btn-brand-contact-quick btn-chat-brand" data-chat-brand>${global.icon('message-square', 12)} <span>WhatsApp / Chat</span></button>
          </div>
        </div>
      `;
    } else {
      const initials = contact.officerName.split(' ').map((n) => n[0]).join('');
      container.innerHTML = `
        <div class="live-brand-contact-card ${o.className || ''}">
          <div class="brand-card-header-row">
            <div style="display:flex;align-items:center;gap:10px">
              <div class="brand-logo-badge">${global.icon('building-2', 18)}</div>
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                  <span class="brand-official-tag">OFFICIAL BRAND CLIENT</span>
                  <span class="brand-online-badge">ONLINE ON DESK</span>
                </div>
                <h4 class="brand-card-title">${esc(contact.brandName)}</h4>
                <span class="brand-campaign-sub">${esc(contact.campaignTitle)} • ${esc(contact.jobCode)}</span>
              </div>
            </div>
            <div class="brand-response-pill">${global.icon('clock', 11)} <span>Avg Response: &lt; 5 mins</span></div>
          </div>
          <div class="brand-rep-profile-box">
            <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:12px">
                <div class="brand-avatar-circle"><span>${esc(initials)}</span></div>
                <div>
                  <strong class="brand-rep-name">${esc(contact.officerName)}</strong>
                  <span class="brand-rep-title">${esc(contact.designation)}</span>
                  <div class="brand-rep-meta-row"><span>${global.icon('map-pin', 11)} ${esc(contact.hqAddress)}</span></div>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                <button type="button" class="btn-connect-action btn-connect-call" data-call-brand>${global.icon('phone', 13)} <span>Call Brand Desk</span></button>
                <button type="button" class="btn-connect-action btn-connect-whatsapp" data-chat-brand>${global.icon('message-square', 13)} <span>WhatsApp Client</span></button>
                <a href="mailto:${esc(contact.email)}?subject=TAARAA%20OS%20Update" class="btn-connect-action btn-connect-email">${global.icon('mail', 13)} <span>Email</span></a>
              </div>
            </div>
          </div>
          <div class="brand-card-footer-strip">
            <div style="display:flex;align-items:center;gap:8px;font-size:12px;color:#475569">
              ${global.icon('shield-check', 14)}
              <span>Agency Lead: <strong>${esc(contact.agencyCoordinator.name)}</strong> (${esc(contact.agencyCoordinator.agency)}) • Hotwire: ${esc(contact.agencyCoordinator.mobile)}</span>
            </div>
            <button type="button" class="btn-instant-ping-brand" data-ping-brand>${global.icon('radio', 12)} <span>Send Live Status Ping to Brand</span></button>
          </div>
          <div class="brand-ping-success-toast hidden" data-ping-toast></div>
        </div>
      `;
    }

    global.refreshIcons(container);
    container.querySelector('[data-call-brand]')?.addEventListener('click', openCall);
    container.querySelector('[data-chat-brand]')?.addEventListener('click', openChat);
    container.querySelector('[data-ping-brand]')?.addEventListener('click', () => {
      const toast = container.querySelector('[data-ping-toast]');
      if (toast) {
        toast.textContent = `✓ Live status ping dispatched to ${contact.officerName} (${contact.brandName})!`;
        toast.classList.remove('hidden');
        setTimeout(() => toast.classList.add('hidden'), 4000);
      }
    });
  }

  // =========================================================
  // BrandDailyProofDrawer (Minimal Centered 4-Angle Pop-Up)
  // =========================================================
  let _cachedIotBoxData = null;
  let _iotBoxFetchPromise = null;

  async function fetchIotBoxStorageData(force = false) {
    if (!force && _cachedIotBoxData) return _cachedIotBoxData;
    if (!force && _iotBoxFetchPromise) return _iotBoxFetchPromise;
    _iotBoxFetchPromise = fetch('/api/supabase/iot-box-images?deviceId=RZMT001' + (force ? '&refresh=1' : ''), { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && d.success) _cachedIotBoxData = d;
        return _cachedIotBoxData;
      })
      .catch(() => _cachedIotBoxData)
      .finally(() => {
        _iotBoxFetchPromise = null;
      });
    return _iotBoxFetchPromise;
  }

  function resolveIotSlotUrls(iotData) {
    const d = iotData || _cachedIotBoxData || null;
    if (!d) return { s1: '', s2: '', s3: '', s4: '' };
    const qrList = Array.isArray(d.qrActivation) ? d.qrActivation : [];
    const mList = Array.isArray(d.morning) ? d.morning : [];
    const eList = Array.isArray(d.evening) ? d.evening : [];
    return {
      s1: mList[0]?.url || qrList[0]?.url || '',
      s2: eList[0]?.url || qrList[1]?.url || qrList[0]?.url || '',
      s3: qrList[0]?.url || mList[0]?.url || '',
      s4: qrList[1]?.url || qrList[0]?.url || eList[0]?.url || '',
    };
  }

  function openBrandDailyProofDrawer(opts) {
    let day = opts.day || 1;
    let iotBoxState = _cachedIotBoxData;
    const totalDays = opts.totalDays || 45;
    const campaignId = opts.campaignId || '';
    const campaignName = opts.campaignName || 'RAMRAJ Festive Dhoti & Kurta Campaign';
    const brandName = opts.brandName || S().getPipelineState().brand || 'RAMRAJ COTTON';
    const jobCode = opts.jobCode || S().getPipelineState().jobCode || 'JOB-CMP-004';
    const assetCode = opts.assetCode || 'CH17-02-001';
    const locationName = opts.location || '';
    const requestingParts = new Set();
    let requestingPart = null;
    let batchRequesting = false;
    let waitingIncoming = false;
    let refreshingImages = false;
    let uploadingPoster = false;
    let showSenderPanel = false;
    let savingSenderUrl = false;
    let senderConfig = { senderUrl: '', apiKey: '', receiveUrl: '', pendingUrl: '' };
    let pollTimer = null;
    let currentRefOverride = opts.customReferenceImage || '';
    let batchProgressText = '';
    let statusMessage = '';
    let errorMessage = '';
    let isClosed = false;

    const hoverEl = document.getElementById('taaraa-day-hover-popup');
    if (hoverEl) hoverEl.style.display = 'none';

    let backdrop = document.getElementById('taaraa-daily-drawer');
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.id = 'taaraa-daily-drawer';
      document.body.appendChild(backdrop);
    }

    const stopPolling = () => {
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
      waitingIncoming = false;
    };

    const closeDrawer = () => {
      isClosed = true;
      stopPolling();
      backdrop.innerHTML = '';
      if (opts.onClose) opts.onClose();
    };

    const startPolling = (targetDay, watchedSlots) => {
      stopPolling();
      waitingIncoming = true;
      let attempts = 0;
      pollTimer = setInterval(async () => {
        if (isClosed) {
          stopPolling();
          return;
        }
        attempts += 1;
        if (attempts > 40) {
          stopPolling();
          if (!isClosed) draw();
          return;
        }
        const pollRes = await S().pollDailyImages(campaignId, targetDay);
        if (isClosed) return;
        const dayDoc = ((pollRes?.ibox || {}).days || {})[String(targetDay)] || {};
        const slotKeysMap = { 1: 'iboxMorning', 2: 'iboxEvening', 3: 'proofRunnerMorning', 4: 'proofRunnerEvening' };
        const filledWanted = (watchedSlots || [1, 2, 3, 4]).filter((sn) => {
          const val = dayDoc[slotKeysMap[sn]];
          return val && !String(val).startsWith('data:image/svg+xml');
        });
        if (filledWanted.length >= (watchedSlots || [1, 2, 3, 4]).length) {
          stopPolling();
          statusMessage = `✓ Day ${String(targetDay).padStart(2, '0')} ${filledWanted.length}/${(watchedSlots || [1, 2, 3, 4]).length} image(s) received & stored in boxes!`;
        }
        draw();
      }, 3000);
    };

    if (S().getImageSenderConfig) {
      S().getImageSenderConfig().then((cfg) => {
        if (!isClosed && cfg && cfg.success) {
          senderConfig = {
            senderUrl: cfg.senderUrl || '',
            apiKey: cfg.apiKey || '',
            receiveUrl: cfg.receiveUrl || '',
            pendingUrl: cfg.pendingUrl || '',
          };
          draw();
        }
      });
    }
    if (S().pollDailyImages) {
      S().pollDailyImages(campaignId, day).then((pRes) => {
        if (!isClosed && pRes && pRes.updatedCount > 0) draw();
      });
    }
    fetchIotBoxStorageData(false).then((iotRes) => {
      if (!isClosed && iotRes) {
        iotBoxState = iotRes;
        draw();
      }
    });

    const draw = () => {
      if (isClosed) return;
      const proof = S().generateDailyProof(day, campaignId);
      const padDay = String(day).padStart(2, '0');
      const iotUrls = resolveIotSlotUrls(iotBoxState);
      const img1 = proof.morningBoard.isGenerated ? proof.morningBoard.image : (iotUrls.s1 || proof.morningBoard.image);
      const img2 = proof.eveningBoard.isGenerated ? proof.eveningBoard.image : (iotUrls.s2 || proof.eveningBoard.image);
      const img3 = proof.proofRunnerDay.isGenerated ? proof.proofRunnerDay.image : (iotUrls.s3 || proof.proofRunnerDay.image);
      const img4 = proof.proofRunnerEvening.isGenerated ? proof.proofRunnerEvening.image : (iotUrls.s4 || proof.proofRunnerEvening.image);
      const gen1 = Boolean(proof.morningBoard.isGenerated || iotUrls.s1);
      const gen2 = Boolean(proof.eveningBoard.isGenerated || iotUrls.s2);
      const gen3 = Boolean(proof.proofRunnerDay.isGenerated || iotUrls.s3);
      const gen4 = Boolean(proof.proofRunnerEvening.isGenerated || iotUrls.s4);
      const parts = [
        { num: 1, slotKey: 'iboxMorning', shortName: 'iBox Morning', tag: 'iBOX CAMERA • MORNING', title: 'Morning Daylight View', time: proof.morningBoard.time, img: img1, isGenerated: gen1, label: proof.morningBoard.label, desc: proof.morningBoard.details, foot: 'iBox™ Smart Camera • Morning', icon: 'sun', color: '#b45309', bg: '#fef3c7' },
        { num: 2, slotKey: 'iboxEvening', shortName: 'iBox Evening', tag: 'iBOX CAMERA • EVENING', title: 'Evening Spotlight View', time: proof.eveningBoard.time, img: img2, isGenerated: gen2, label: proof.eveningBoard.label, desc: proof.eveningBoard.details, foot: 'iBox™ Smart Camera • Evening', icon: 'moon', color: '#4338ca', bg: '#e0e7ff' },
        { num: 3, slotKey: 'proofRunnerMorning', shortName: 'ProofRunner Morning', tag: 'PROOFRUNNER • MORNING', title: 'Morning Field View', time: proof.proofRunnerDay.time, img: img3, isGenerated: gen3, label: proof.proofRunnerDay.label, desc: proof.proofRunnerDay.details, foot: 'ProofRunner • Morning Field', icon: 'camera', color: '#047857', bg: '#d1fae5' },
        { num: 4, slotKey: 'proofRunnerEvening', shortName: 'ProofRunner Evening', tag: 'PROOFRUNNER • EVENING', title: 'Evening Field View', time: proof.proofRunnerEvening.time, img: img4, isGenerated: gen4, label: proof.proofRunnerEvening.label, desc: proof.proofRunnerEvening.details, foot: 'ProofRunner • Evening Field', icon: 'moon', color: '#0f766e', bg: '#ccfbf1' },
      ];
      const isBusy = uploadingPoster || batchRequesting || requestingPart !== null || requestingParts.size > 0;
      const anyGenerated = parts.some((p) => p.isGenerated);
      const activeRef = S().getBrandCreativeForCampaign ? S().getBrandCreativeForCampaign({ campaignId, brandName, campaignName }) : null;
      const refPosterUrl = (currentRefOverride && !String(currentRefOverride).includes('data:image/svg+xml') ? currentRefOverride : '') || activeRef?.imageUrl || '';
      const refPosterName = activeRef?.fileName || (refPosterUrl ? 'Uploaded Brand Creative' : 'No Creative Uploaded');

      backdrop.innerHTML = `
        <div data-drawer-bg style="position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.45);backdrop-filter:blur(2px);display:flex;align-items:center;justify-content:center;padding:16px">
          <div role="dialog" aria-modal="true" aria-label="Day ${day} Billboard Audit" data-drawer-panel style="background:#fff;border:1px solid #e2e8f0;border-radius:16px;width:100%;max-width:660px;max-height:88vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 24px 48px rgba(15,23,42,.24);color:#0f172a">
            <div style="padding:12px 16px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;gap:10px;background:#fff">
              <div style="min-width:0">
                <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:2px">
                  <span class="drawer-day-pill">DAY ${padDay} OF ${totalDays}</span>
                  <span class="drawer-verified-badge">${global.icon('check-circle-2', 11)} Verified</span>
                  <span style="font-size:11px;color:#64748b">• ${esc(proof.date)}</span>
                </div>
                <strong style="font-size:14px;font-weight:800;color:#0f172a;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(campaignName)} <span style="font-weight:600;color:#64748b;font-size:12px">(${esc(assetCode)})</span></strong>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-shrink:0">
                <button type="button" class="btn-switch-day" data-prev-day ${day <= 1 || isBusy ? 'disabled' : ''} style="padding:4px 8px;font-size:11px">${global.icon('chevron-left', 13)}</button>
                <span style="font-size:11px;font-weight:700;color:#334155">Day ${padDay}</span>
                <button type="button" class="btn-switch-day" data-next-day ${day >= totalDays || isBusy ? 'disabled' : ''} style="padding:4px 8px;font-size:11px">${global.icon('chevron-right', 13)}</button>
                <button type="button" class="drawer-close-btn" data-drawer-close aria-label="Close Pop-up" style="width:28px;height:28px">${global.icon('x', 15)}</button>
              </div>
            </div>
            <div style="padding:12px 16px;overflow-y:auto;background:#f8fafc;flex:1">
              ${
                statusMessage
                  ? `<div style="margin-bottom:10px;padding:7px 10px;border-radius:8px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;font-size:11.5px;font-weight:600;display:flex;align-items:center;gap:6px">${global.icon('check-circle-2', 13)} <span>${esc(statusMessage)}</span></div>`
                  : ''
              }
              ${
                errorMessage
                  ? `<div style="margin-bottom:10px;padding:7px 10px;border-radius:8px;background:#fff1f2;border:1px solid #fecdd3;color:#9f1239;font-size:11.5px;font-weight:600">${esc(errorMessage)}</div>`
                  : ''
              }
              <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px">
                ${parts
                  .map((p) => {
                    const isPartReq = requestingPart === p.num || requestingParts.has(p.num);
                    const isRem = p.isGenerated && p.img && (p.img.startsWith('https://') || p.img.startsWith('http://') || p.img.startsWith('/media/'));
                    return `
                  <div style="background:#fff;border:1px solid #e2e8f0;border-radius:10px;overflow:hidden;display:flex;flex-direction:column">
                    <div style="padding:6px 10px;background:${p.bg}45;border-bottom:1px solid #f1f5f9;display:flex;align-items:center;justify-content:space-between;gap:6px">
                      <div style="min-width:0">
                        <span style="font-size:9px;font-weight:800;color:${p.color};display:block;letter-spacing:.3px">${p.tag}</span>
                        <strong style="font-size:11px;color:#0f172a;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${p.title}</strong>
                      </div>
                      <div style="display:flex;align-items:center;gap:4px;flex-shrink:0">
                        ${isRem ? `<a href="${esc(p.img)}" target="_blank" rel="noopener noreferrer" style="font-size:9.5px;font-weight:700;padding:2px 6px;border-radius:4px;background:#e0f2fe;color:#075985;border:1px solid #7dd3fc;text-decoration:none">Open</a>` : ''}
                        <button type="button" data-request-part="${p.num}" ${isBusy ? 'disabled' : ''} style="display:inline-flex;align-items:center;gap:3px;padding:2px 6px;border-radius:5px;background:${p.bg};color:${p.color};border:1px solid ${p.color}33;font-size:9.5px;font-weight:700;cursor:${isBusy ? 'not-allowed' : 'pointer'};opacity:${isBusy && !isPartReq ? '.6' : '1'}">
                          ${global.icon('send', 10, isPartReq ? 'animate-spin' : '')}
                          <span>${isPartReq ? '...' : (p.isGenerated ? 'Re-Request' : 'Request Image')}</span>
                        </button>
                        <span style="font-size:9.5px;font-weight:600;color:#475569">${esc(p.time)}</span>
                      </div>
                    </div>
                    <div style="position:relative;height:132px;background:#0f172a;overflow:hidden">
                      <img src="${esc(p.img)}" alt="${esc(p.label)}" style="width:100%;height:100%;object-fit:cover;cursor:pointer" data-zoom-part="${p.num}" />
                      ${
                        isPartReq
                          ? `<div style="position:absolute;inset:0;background:rgba(15,23,42,.6);color:#fff;display:flex;align-items:center;justify-content:center;gap:5px;font-size:11px;font-weight:700">${global.icon('send', 13, 'animate-spin')} <span>Requesting...</span></div>`
                          : p.isGenerated
                            ? `<span style="position:absolute;bottom:6px;left:6px;background:rgba(5,150,105,.92);color:#fff;font-size:9.5px;font-weight:700;padding:2px 7px;border-radius:999px">✓ Received</span>`
                            : ''
                      }
                      <button type="button" class="part-zoom-btn" data-zoom-part="${p.num}" title="View Full Resolution">${global.icon('maximize-2', 12)}</button>
                    </div>
                  </div>`;
                  })
                  .join('')}
              </div>
              <div style="margin-top:10px;padding:8px 12px;background:#fff;border:1px solid #e2e8f0;border-radius:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
                <span style="font-size:11px;color:#475569;font-weight:600">Day ${padDay} • ${anyGenerated ? 'Incoming images received &amp; stored' : 'Click Request Image above to receive all 4 views'}</span>
                <button type="button" data-export-day style="padding:5px 10px;background:#059669;color:#fff;font-weight:700;font-size:11px;border:0;border-radius:7px;cursor:pointer;display:inline-flex;align-items:center;gap:5px">${global.icon('download', 12)} Export Day ${day} PDF</button>
              </div>
            </div>
          </div>
        </div>
      `;
      global.refreshIcons(backdrop);

      backdrop.querySelector('[data-drawer-bg]').addEventListener('click', (e) => {
        if (e.target === e.currentTarget) closeDrawer();
      });
      backdrop.querySelector('[data-drawer-close]').addEventListener('click', closeDrawer);
      backdrop.querySelector('[data-prev-day]')?.addEventListener('click', () => {
        if (day > 1 && !isBusy) {
          day -= 1;
          statusMessage = '';
          errorMessage = '';
          stopPolling();
          if (opts.onSelectDay) opts.onSelectDay(day);
          if (S().pollDailyImages) {
            S().pollDailyImages(campaignId, day).then((pRes) => {
              if (!isClosed && pRes && pRes.updatedCount > 0) draw();
            });
          }
          draw();
        }
      });
      backdrop.querySelector('[data-next-day]')?.addEventListener('click', () => {
        if (day < totalDays && !isBusy) {
          day += 1;
          statusMessage = '';
          errorMessage = '';
          stopPolling();
          if (opts.onSelectDay) opts.onSelectDay(day);
          if (S().pollDailyImages) {
            S().pollDailyImages(campaignId, day).then((pRes) => {
              if (!isClosed && pRes && pRes.updatedCount > 0) draw();
            });
          }
          draw();
        }
      });
      backdrop.querySelector('[data-goto-day1]')?.addEventListener('click', () => {
        if (!isBusy) {
          day = 1;
          statusMessage = '';
          errorMessage = '';
          stopPolling();
          if (opts.onSelectDay) opts.onSelectDay(1);
          draw();
        }
      });
      backdrop.querySelector('[data-export-day]')?.addEventListener('click', () => {
        alert(`✓ Day ${day} Audit Summary exported successfully!`);
      });
      backdrop.querySelector('[data-drawer-ref-zoom]')?.addEventListener('click', () => {
        if (refPosterUrl) showLightbox(refPosterUrl, `${brandName} • Reference Poster`, campaignName, refPosterName);
      });
      backdrop.querySelector('[data-toggle-sender-cfg]')?.addEventListener('click', () => {
        showSenderPanel = !showSenderPanel;
        draw();
      });
      backdrop.querySelector('[data-save-sender-cfg]')?.addEventListener('click', async () => {
        const inp = backdrop.querySelector('[data-sender-url-input]');
        const val = (inp ? inp.value : '').trim();
        savingSenderUrl = true;
        errorMessage = '';
        statusMessage = '';
        draw();
        try {
          const res = await S().saveImageSenderConfig(val);
          if (res && res.success) {
            senderConfig.senderUrl = res.senderUrl || '';
            statusMessage = res.senderUrl ? `✓ Sender HTTP URL saved (${res.senderUrl}).` : '✓ Sender URL cleared (Queue / Poll mode active).';
          } else {
            errorMessage = res?.error || 'Could not save Sender URL.';
          }
        } catch (err) {
          errorMessage = err?.message || 'Could not save Sender URL.';
        } finally {
          savingSenderUrl = false;
          if (!isClosed) draw();
        }
      });
      backdrop.querySelector('[data-refresh-daily]')?.addEventListener('click', async () => {
        if (refreshingImages) return;
        refreshingImages = true;
        draw();
        try {
          const [res, iotRes] = await Promise.all([
            S().pollDailyImages ? S().pollDailyImages(campaignId, day) : Promise.resolve(null),
            fetchIotBoxStorageData(true),
          ]);
          if (iotRes) iotBoxState = iotRes;
          if (!isClosed) {
            const qrCount = iotRes?.counts?.total || 0;
            if (res && res.updatedCount > 0) {
              statusMessage = `✓ Synced ${res.updatedCount} incoming box image(s) for Day ${padDay}.`;
            } else if (qrCount > 0) {
              statusMessage = `✓ Synced ${qrCount} live IoT Box & QR capture(s) from RZMT001 Storage.`;
            } else {
              statusMessage = `No new incoming images yet for Day ${padDay}.`;
            }
          }
        } finally {
          refreshingImages = false;
          if (!isClosed) draw();
        }
      });
      backdrop.querySelector('[data-drawer-creative-upload]')?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file || isBusy) return;
        uploadingPoster = true;
        statusMessage = '';
        errorMessage = '';
        draw();
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const sizeStr = file.size ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : '';
            const res = await S().uploadCampaignCreativeToSupabase({
              campaignId,
              jobCode,
              brandName,
              campaignName,
              fileName: file.name,
              fileDataOrUrl: reader.result,
              fileSize: sizeStr,
            });
            if (res && res.success) {
              if (res.url) currentRefOverride = res.url;
              statusMessage = `✓ Poster "${file.name}" saved & linked for image request.`;
            } else {
              errorMessage = 'Creative upload failed: ' + (res?.error || 'Unknown error');
            }
          } catch (err) {
            errorMessage = 'Creative upload failed: ' + (err?.message || err);
          } finally {
            uploadingPoster = false;
            if (!isClosed) draw();
          }
        };
        reader.readAsDataURL(file);
      });
      backdrop.querySelectorAll('[data-zoom-part]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const p = parts.find((x) => x.num === Number(btn.getAttribute('data-zoom-part')));
          if (p) showLightbox(p.img, `${p.title} — Day ${padDay}`, p.time, p.desc);
        });
      });
      backdrop.querySelector('[data-request-all-daily]')?.addEventListener('click', async () => {
        if (!S().requestDailyImages || isBusy) return;
        const targetDay = day;
        const targetPad = String(targetDay).padStart(2, '0');
        batchRequesting = true;
        requestingParts.clear();
        parts.forEach((p) => requestingParts.add(p.num));
        batchProgressText = `Requesting Day ${targetPad}...`;
        statusMessage = '';
        errorMessage = '';
        draw();
        try {
          const res = await S().requestDailyImages({
            campaignId,
            day: targetDay,
            slot: 'all',
            slotKey: 'all',
            jobCode,
            brandName,
            campaignName,
            assetCode,
            location: locationName,
            referencePosterUrl: refPosterUrl,
          });
          if (!res || !res.success) {
            errorMessage = 'Could not send image request: ' + (res?.error || 'Unknown error');
          } else if (Array.isArray(res.stored) && res.stored.length > 0) {
            stopPolling();
            statusMessage = `✓ Received ${res.stored.length}/4 image(s) into Day ${targetPad} boxes!`;
          } else {
            const reqId = res.request?.requestId || '';
            const sd = res.senderDelivery || {};
            if (sd.configured && sd.error) {
              statusMessage = `Request ${reqId} queued for sender (${sd.error}). Listening for incoming images...`;
            } else if (sd.configured && sd.sent) {
              statusMessage = `✓ HTTP request ${reqId} sent to sender module. Waiting for incoming images...`;
            } else {
              statusMessage = `✓ HTTP request ${reqId} queued. Waiting for sender module to push 4 images...`;
            }
            startPolling(targetDay, [1, 2, 3, 4]);
          }
        } catch (err) {
          errorMessage = 'Could not send image request: ' + (err?.message || err);
        } finally {
          batchRequesting = false;
          requestingParts.clear();
          batchProgressText = '';
          if (!isClosed) draw();
        }
      });
      backdrop.querySelectorAll('[data-request-part]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          if (!S().requestDailyImages || isBusy) return;
          const targetDay = day;
          const targetPad = String(targetDay).padStart(2, '0');
          const partNum = Number(btn.getAttribute('data-request-part'));
          const part = parts.find((x) => x.num === partNum);
          if (!part) return;
          requestingPart = partNum;
          statusMessage = '';
          errorMessage = '';
          draw();
          try {
            const res = await S().requestDailyImages({
              campaignId,
              day: targetDay,
              slot: part.num,
              slotKey: part.slotKey,
              jobCode,
              brandName,
              campaignName,
              assetCode,
              location: locationName,
              referencePosterUrl: refPosterUrl,
            });
            if (!res || !res.success) {
              errorMessage = 'Could not send image request: ' + (res?.error || 'Unknown error');
            } else if (Array.isArray(res.stored) && res.stored.length > 0) {
              statusMessage = `✓ Day ${targetPad} (${part.shortName}) image received & stored!`;
            } else {
              const reqId = res.request?.requestId || '';
              statusMessage = `✓ HTTP request ${reqId} sent for ${part.shortName}. Listening for incoming image...`;
              startPolling(targetDay, [part.num]);
            }
          } catch (err) {
            errorMessage = 'Could not send image request: ' + (err?.message || err);
          } finally {
            requestingPart = null;
            if (!isClosed) draw();
          }
        });
      });
    };

    draw();
  }

  let hoverHideTimer = null;
  function bindDailyHoverPopup(container, getContext) {
    if (!container) return;
    let popup = document.getElementById('taaraa-day-hover-popup');
    if (!popup) {
      popup = document.createElement('div');
      popup.id = 'taaraa-day-hover-popup';
      popup.style.cssText = 'position:fixed;z-index:9990;width:340px;background:#fff;border:1px solid #cbd5e1;border-radius:14px;box-shadow:0 16px 36px rgba(15,23,42,.18);padding:10px;display:none;color:#0f172a';
      document.body.appendChild(popup);
      popup.addEventListener('mouseenter', () => {
        if (hoverHideTimer) {
          clearTimeout(hoverHideTimer);
          hoverHideTimer = null;
        }
      });
      popup.addEventListener('mouseleave', () => {
        hoverHideTimer = setTimeout(() => { popup.style.display = 'none'; }, 140);
      });
      window.addEventListener('scroll', () => { popup.style.display = 'none'; }, true);
    }

    const scheduleHide = () => {
      if (hoverHideTimer) clearTimeout(hoverHideTimer);
      hoverHideTimer = setTimeout(() => { popup.style.display = 'none'; }, 140);
    };

    fetchIotBoxStorageData(false);
    container.querySelectorAll('.calendar-demo [data-open-day]').forEach((btn) => {
      btn.addEventListener('mouseenter', () => {
        if (hoverHideTimer) {
          clearTimeout(hoverHideTimer);
          hoverHideTimer = null;
        }
        const dayNum = Number(btn.getAttribute('data-open-day')) || 1;
        const ctx = typeof getContext === 'function' ? (getContext() || {}) : (getContext || {});
        const totalDays = ctx.totalDays || 45;
        const proof = S().generateDailyProof(dayNum, ctx.campaignId || '');
        const padDay = String(dayNum).padStart(2, '0');
        const iotUrls = resolveIotSlotUrls(_cachedIotBoxData);
        const h1 = proof.morningBoard.isGenerated ? proof.morningBoard.image : (iotUrls.s1 || proof.morningBoard.image);
        const h2 = proof.eveningBoard.isGenerated ? proof.eveningBoard.image : (iotUrls.s2 || proof.eveningBoard.image);
        const h3 = proof.proofRunnerDay.isGenerated ? proof.proofRunnerDay.image : (iotUrls.s3 || proof.proofRunnerDay.image);
        const h4 = proof.proofRunnerEvening.isGenerated ? proof.proofRunnerEvening.image : (iotUrls.s4 || proof.proofRunnerEvening.image);
        const anyGen = proof.morningBoard.isGenerated || proof.eveningBoard.isGenerated || proof.proofRunnerDay.isGenerated || proof.proofRunnerEvening.isGenerated || Boolean(iotUrls.s1 || iotUrls.s2 || iotUrls.s3 || iotUrls.s4);
        const thumbs = [
          { title: 'iBox Morning', time: '08:30 AM', img: h1 },
          { title: 'iBox Evening', time: '07:45 PM', img: h2 },
          { title: 'ProofRunner Morning', time: '10:30 AM', img: h3 },
          { title: 'ProofRunner Evening', time: '08:15 PM', img: h4 },
        ];
        popup.innerHTML = `
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
            <div style="display:flex;align-items:center;gap:6px">
              <span style="background:#003ba8;color:#fff;font-size:10px;font-weight:800;padding:2px 7px;border-radius:4px">DAY ${padDay} OF ${totalDays}</span>
              <span style="font-size:10.5px;font-weight:600;color:#475569">${esc(proof.date)}</span>
            </div>
            <span style="font-size:9.5px;font-weight:700;padding:2px 7px;border-radius:999px;background:${anyGen ? '#ecfdf5' : '#fef3c7'};color:${anyGen ? '#047857' : '#92400e'}">${anyGen ? '✓ Verified' : 'Day 01 Pending'}</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px">
            ${thumbs
              .map(
                (t) => `
              <div style="border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;background:#f8fafc">
                <img src="${esc(t.img)}" alt="${esc(t.title)}" style="width:100%;height:68px;object-fit:cover;display:block" />
                <div style="padding:3px 6px;display:flex;justify-content:space-between;align-items:center;font-size:9.5px">
                  <strong style="color:#1e293b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(t.title)}</strong>
                  <span style="color:#64748b;flex-shrink:0">${esc(t.time)}</span>
                </div>
              </div>`
              )
              .join('')}
          </div>
          <div style="margin-top:6px;font-size:10px;color:#64748b;text-align:center">
            ${anyGen ? 'Click day to open pop-up &amp; zoom' : 'Click Day 01 to generate all 4 views'}
          </div>
        `;
        popup.style.display = 'block';
        const rect = btn.getBoundingClientRect();
        const pw = popup.offsetWidth || 340;
        const ph = popup.offsetHeight || 245;
        let left = rect.left + rect.width / 2 - pw / 2;
        left = Math.max(12, Math.min(left, window.innerWidth - pw - 12));
        let top = rect.top - ph - 8;
        if (top < 12) top = rect.bottom + 8;
        top = Math.max(12, Math.min(top, window.innerHeight - ph - 12));
        popup.style.left = `${Math.round(left)}px`;
        popup.style.top = `${Math.round(top)}px`;
      });
      btn.addEventListener('mouseleave', scheduleHide);
      btn.addEventListener('click', () => {
        if (hoverHideTimer) clearTimeout(hoverHideTimer);
        popup.style.display = 'none';
      });
    });
  }

  global.TaaraaUI = {
    mountAllScreensMenu,
    mountGlobalSearch,
    mountTopbar,
    showModal,
    closeModal,
    showSuccessModal,
    showLightbox,
    renderPaymentChoicesHtml,
    bindPaymentChoices,
    mountDbStatusBadge,
    openDbSettingsModal,
    renderLiveBrandContact,
    openBrandDailyProofDrawer,
    bindDailyHoverPopup,
  };

  document.addEventListener('DOMContentLoaded', () => {
    mountTopbar();
    global.refreshIcons(document.body);
  });
})(window);
