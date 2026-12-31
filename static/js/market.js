/* TAARAA OS Home, OOH Partners, Reboard, List Asset & Eye Store */
(function (global) {
  const S = () => global.TaaraaStore;
  const UI = () => global.TaaraaUI;
  const esc = (v) => S().escapeHtml(v);

  const REBOARD_BILLBOARD_IMG = '/static/images/reboard-billboard.jpg?v=20261209d';
  const BILLBOARD_SVG = REBOARD_BILLBOARD_IMG;
  const resolveAssetImg = (img) => (img && !String(img).includes('data:image/svg+xml') ? img : REBOARD_BILLBOARD_IMG);

  const PRODUCTS_SVG =
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><rect width="800" height="450" fill="%23f8fafc"/><rect x="25" y="25" width="750" height="400" rx="12" fill="%23f0fdf4" stroke="%2316a34a" stroke-width="2"/><text x="400" y="210" font-family="system-ui,-apple-system,sans-serif" font-size="20" font-weight="bold" fill="%2315803d" text-anchor="middle">RZMT Eye Store Hardware</text><text x="400" y="245" font-family="system-ui,-apple-system,sans-serif" font-size="14" fill="%2316a34a" text-anchor="middle">iBox™ • iTag™ • iSticker™</text></svg>';

  const BAZAAR_FEATURES = {
    'media-mall': {
      name: 'Bazaar Mall',
      tag: 'MARKETPLACE',
      icon: 'store',
      theme: 'emerald',
      status: 'Coming Soon',
      desc: 'Browse curated OOH media packages, regional bundles, and direct ad inventory slots inside one marketplace.',
      highlights: ['Bundled Citywide Billboard Packs', 'Instant Slot Availability & Pricing', 'Verified Media Owner Inventory'],
    },
    'gram-box': {
      name: 'Gram Box',
      tag: 'SOCIAL & CAMPAIGN BOX',
      icon: 'package',
      theme: 'teal',
      status: 'Coming Soon',
      desc: 'Manage social-ready creative boxes, shareable proof reels, and localized campaign media drops across channels.',
      highlights: ['Ready-to-Share Social Asset Kits', 'Cross-Channel Proof Packaging', 'Instant Brand Distribution Links'],
    },
    inkvox: {
      name: 'InkVox',
      tag: 'COPY & VOICE AI',
      icon: 'pen-tool',
      theme: 'sky',
      studioId: 'inkvox',
      desc: 'Generate high-impact OOH headlines, campaign taglines, brand scripts, and voiceover copy in seconds.',
      highlights: ['OOH Headline & Hook Generator', 'Multilingual Regional Ad Copy', 'Brand Tone & Script Studio'],
    },
    graphina: {
      name: 'Graphina',
      tag: 'VISUAL DESIGN STUDIO',
      icon: 'palette',
      theme: 'indigo',
      studioId: 'graphina',
      desc: 'Create print-ready billboard posters, hoarding layouts, and brand visual systems tailored to every format.',
      highlights: ['40×20 ft & Unipole Poster Layouts', 'Brand Color & Typography Lock', 'Print-Ready High-Resolution Exports'],
    },
    reelo: {
      name: 'Reelo',
      tag: 'MOTION & REELS AI',
      icon: 'film',
      theme: 'orange',
      studioId: 'reelo-ai',
      desc: 'Transform static brand creatives into dynamic DOOH motion loops, social reels, and animated ad spots.',
      highlights: ['DOOH Motion Billboard Loops', 'Short-Form Campaign Reels', 'Auto Aspect-Ratio Adaptation'],
    },
  };

  function bindBazaarFeatureTriggers(root, onBeforeOpen) {
    if (!root) return;
    root.querySelectorAll('[data-bazaar-feature]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const key = btn.getAttribute('data-bazaar-feature');
        const feat = BAZAAR_FEATURES[key];
        if (!feat) return;
        if (typeof onBeforeOpen === 'function') onBeforeOpen();
        const suiteHref = feat.studioId
          ? `/brand?section=creative-suite&studio=${encodeURIComponent(feat.studioId)}`
          : '';
        UI().showModal({
          title: feat.name,
          bodyHtml: `
            <div style="display:flex;align-items:center;gap:14px;margin-bottom:14px">
              <span class="icon-tile-glyph theme-${esc(feat.theme)}" style="width:58px;height:58px;border-radius:18px;flex-shrink:0">${global.icon(feat.icon, 26)}</span>
              <div>
                <span class="brand-hub-pill theme-${esc(feat.theme)}">${esc(feat.status || feat.tag)}</span>
                <h3 style="margin:6px 0 0;font-size:19px;color:#0f172a">${esc(feat.name)}</h3>
              </div>
            </div>
            <p style="font-size:13px;color:#475569;line-height:1.6;margin:0 0 14px">${esc(feat.desc)}</p>
            <ul class="brand-suite-features" style="margin-bottom:18px">
              ${feat.highlights.map((h) => `<li>${global.icon('check', 13)} <span>${esc(h)}</span></li>`).join('')}
            </ul>
            <div class="actions end">
              <button type="button" class="btn-outline" data-bz-close>Close</button>
              ${suiteHref ? `<a href="${suiteHref}" class="btn-primary" style="text-decoration:none">Open in Creative Suite ${global.icon('arrow-right', 14)}</a>` : ''}
            </div>
          `,
          onMount: (body, doClose) => {
            body.querySelector('[data-bz-close]')?.addEventListener('click', doClose);
          },
        });
      });
    });
  }

  function initHome() {
    const searchEl = document.getElementById('home-global-search');
    if (searchEl) {
      UI().mountGlobalSearch(searchEl, {
        variant: 'google',
        collapsibleChips: true,
        placeholder: 'Search campaigns, brands, franchise, assets or studios',
        chips: [
          { label: 'Create Campaign', icon: 'plus-circle', to: '/ooh-ad-exchange?tab=Create+Campaign' },
          { label: 'Taara Franchise', icon: 'store', to: '/ooh-ad-exchange?tab=Taara+Franchise' },
        ],
      });
    }

    const trigger = document.querySelector('[data-bazaar-launcher-trigger]');
    const launcher = document.getElementById('home-bazaar-launcher');
    const closeBtn = document.querySelector('[data-bazaar-launcher-close]');
    const appSearch = launcher?.querySelector('[data-bazaar-app-search]');
    const appEmpty = launcher?.querySelector('[data-bazaar-app-empty]');
    const appGrid = launcher?.querySelector('[data-bazaar-app-grid]');
    const prevBtn = launcher?.querySelector('[data-bazaar-scroll-prev]');
    const nextBtn = launcher?.querySelector('[data-bazaar-scroll-next]');
    const appItems = Array.from(launcher?.querySelectorAll('.google-app-item') || []);
    if (!launcher) return;

    const updateScrollBtns = () => {
      if (!appGrid) return;
      const maxScroll = Math.max(0, appGrid.scrollWidth - appGrid.clientWidth);
      if (prevBtn) prevBtn.disabled = appGrid.scrollLeft <= 2;
      if (nextBtn) nextBtn.disabled = appGrid.scrollLeft >= maxScroll - 2;
    };

    const filterApps = (query) => {
      const q = String(query || '').trim().toLowerCase();
      let shown = 0;
      appItems.forEach((item) => {
        const hay = `${item.getAttribute('data-app-name') || ''} ${item.textContent || ''}`.toLowerCase();
        const match = !q || hay.includes(q);
        item.classList.toggle('hidden', !match);
        if (match) shown += 1;
      });
      appEmpty?.classList.toggle('hidden', shown > 0);
      if (appGrid) appGrid.scrollLeft = 0;
      requestAnimationFrame(updateScrollBtns);
    };

    const closeLauncher = () => {
      launcher.classList.add('hidden');
      trigger?.setAttribute('aria-expanded', 'false');
    };
    const openLauncher = () => {
      launcher.classList.remove('hidden');
      trigger?.setAttribute('aria-expanded', 'true');
      if (appSearch) appSearch.value = '';
      filterApps('');
      global.refreshIcons?.(launcher);
      requestAnimationFrame(() => {
        updateScrollBtns();
        launcher.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      });
    };
    const toggleLauncher = () => {
      if (launcher.classList.contains('hidden')) openLauncher();
      else closeLauncher();
    };

    trigger?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleLauncher();
    });
    prevBtn?.addEventListener('click', () => {
      if (appGrid) appGrid.scrollBy({ left: -appGrid.clientWidth, behavior: 'smooth' });
    });
    nextBtn?.addEventListener('click', () => {
      if (appGrid) appGrid.scrollBy({ left: appGrid.clientWidth, behavior: 'smooth' });
    });
    appGrid?.addEventListener('scroll', updateScrollBtns, { passive: true });
    appGrid?.addEventListener(
      'wheel',
      (e) => {
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
          e.preventDefault();
          appGrid.scrollLeft += e.deltaY;
        }
      },
      { passive: false }
    );
    window.addEventListener('resize', updateScrollBtns);
    appSearch?.addEventListener('input', (e) => filterApps(e.target.value));
    closeBtn?.addEventListener('click', closeLauncher);
    document.addEventListener('click', (e) => {
      if (launcher.classList.contains('hidden')) return;
      if (!launcher.contains(e.target) && !(trigger && trigger.contains(e.target))) {
        closeLauncher();
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && !launcher.classList.contains('hidden')) closeLauncher();
    });
    bindBazaarFeatureTriggers(launcher, closeLauncher);
  }

  // =========================================================
  // OOH Partners (/ooh-partners) — Simplified Unit-Rate Onboarding + OOH Asset Measurements + Proof Runner Workflow
  // =========================================================
  function initPartners() {
    const mount = document.getElementById('partners-mount');
    if (!mount) return;
    const categories = ['Fabricators', 'Printers', 'Logistics', 'Installers', 'Proof Runners', 'Asset'];
    const partnerTabIcons = { Fabricators: 'factory', Printers: 'printer', Logistics: 'truck', Installers: 'hard-hat', 'Proof Runners': 'scan-line', Asset: 'map-pinned' };
    const UNIT_LABELS = { per_sq_ft: '₹ / Sq. Ft.', per_sq_m: '₹ / Sq. Meter', per_km: '₹ / KM' };
    const SQ_M_TO_SQ_FT = 10.7639104167;

    const getAllowedUnits = (category) => {
      if (category === 'Logistics' || category === 'Proof Runners') return ['per_km'];
      return ['per_sq_ft', 'per_sq_m'];
    };

    const getStakeholderTypeKey = (category) => ({
      Fabricators: 'fabricator',
      Printers: 'printer',
      Logistics: 'logistics',
      Installers: 'installer',
      'Proof Runners': 'proof_runner',
      Asset: 'asset_owner',
    })[category] || 'printer';

    const formatRateChip = (item, category) => {
      const unit = item?.pricingUnit || getAllowedUnits(category)[0];
      const rateNum = item?.pricingRate !== undefined && item?.pricingRate !== '' ? Number(item.pricingRate) : null;
      if (rateNum !== null && Number.isFinite(rateNum)) {
        const numStr = Number.isInteger(rateNum) ? String(rateNum) : rateNum.toFixed(2);
        return `₹${numStr} / ${(UNIT_LABELS[unit] || '₹ / Sq. Ft.').replace('₹ / ', '')}`;
      }
      return item?.rate || '—';
    };

    let cat = 'Fabricators';
    let search = '';

    const openEditModal = (item) => {
      const curData = S().getDemo();
      const isAsset = cat === 'Asset';
      const isProofRunner = cat === 'Proof Runners';
      const isLogistics = cat === 'Logistics';
      const allowedUnits = getAllowedUnits(cat);
      let assetImage = (item && item.image) || '';
      const initial = item ? { ...item } : isAsset ? { id: S().uid('OOH'), measurementUnit: 'ft', pricingUnit: 'per_sq_ft' } : { pricingUnit: allowedUnits[0], ...(isProofRunner ? { pricingRate: 50 } : {}) };
      const initUnit = allowedUnits.includes(initial.pricingUnit) ? initial.pricingUnit : allowedUnits[0];
      const initRateVal = initial.pricingRate !== undefined && initial.pricingRate !== '' ? initial.pricingRate : (isProofRunner ? 50 : '');
      const initPrAssets = Array.isArray(initial.assignedAssetIds) ? [...initial.assignedAssetIds] : [];
      const initStkEnabled = Boolean(
        initial.stakeholderIdEnabled !== undefined
          ? initial.stakeholderIdEnabled
          : (initial.stakeholderId && String(initial.stakeholderId).trim())
      );
      const initStkId = String(initial.stakeholderId || '').trim().toUpperCase();

      let bodyHtml = '';
      if (isAsset) {
        const wVal = initial.width ?? '';
        const hVal = initial.height ?? '';
        const mUnit = initial.measurementUnit === 'm' ? 'm' : 'ft';
        bodyHtml = `
          <form data-partner-form>
            <div class="form-grid">
              <label class="field"><span>Asset ID<b> *</b></span><input name="id" value="${esc(initial.id || '')}" required /></label>
              <label class="field"><span>Asset Name<b> *</b></span><input name="name" value="${esc(initial.name || '')}" placeholder="e.g. Mount Road Prime Billboard" required /></label>
              <label class="field"><span>Asset Owner / Brand<b> *</b></span><input name="brand" value="${esc(initial.brand || '')}" placeholder="e.g. Metro Media Outdoors" required /></label>
              <label class="field"><span>Asset Type<b> *</b></span>
                <select name="type" required>
                  ${['Billboard', 'Static Billboard', 'Unipole', 'Digital OOH', 'Transit', 'Gantry', 'Bus Shelter', 'Mall LED']
                    .map((t) => `<option value="${esc(t)}" ${(initial.type || 'Billboard') === t ? 'selected' : ''}>${esc(t)}</option>`)
                    .join('')}
                </select>
              </label>
              <label class="field" style="grid-column:1/-1"><span>Asset Location / Address<b> *</b></span><input name="location" value="${esc(initial.location || '')}" placeholder="e.g. Anna Salai, Mount Road, Chennai" required /></label>
              <label class="field"><span>Pincode<b> *</b></span><input name="pincode" value="${esc(initial.pincode || '')}" placeholder="600002" required /></label>
              <label class="field"><span>Google Maps Link (optional)</span><input name="link" value="${esc(initial.link || '')}" placeholder="https://maps.google.com/?q=13.0604,80.2496" /></label>
              <label class="field"><span>Latitude (for route distance)</span><input name="latitude" type="number" step="any" value="${esc(initial.latitude ?? '')}" placeholder="e.g. 13.0604" /></label>
              <label class="field"><span>Longitude (for route distance)</span><input name="longitude" type="number" step="any" value="${esc(initial.longitude ?? '')}" placeholder="e.g. 80.2496" /></label>
              <label class="field"><span>Banner Width<b> *</b></span><input name="width" type="number" min="0.1" step="0.01" value="${esc(wVal)}" placeholder="e.g. 40" required data-area-w /></label>
              <label class="field"><span>Banner Height<b> *</b></span><input name="height" type="number" min="0.1" step="0.01" value="${esc(hVal)}" placeholder="e.g. 20" required data-area-h /></label>
              <label class="field"><span>Measurement Unit<b> *</b></span>
                <select name="measurementUnit" required data-area-unit>
                  <option value="ft" ${mUnit === 'ft' ? 'selected' : ''}>Feet (ft)</option>
                  <option value="m" ${mUnit === 'm' ? 'selected' : ''}>Meters (m)</option>
                </select>
              </label>
              <div class="field">
                <span>Total Banner Area (Auto-calculated)</span>
                <div class="auto-calc-pill" data-area-preview>Enter width &amp; height</div>
              </div>
              <label class="field">
                <span>Rate per Unit (₹)<b> *</b></span>
                <input name="pricingRate" type="number" min="0" step="0.01" value="${esc(initRateVal)}" placeholder="e.g. 5" required />
              </label>
              <label class="field">
                <span>Pricing Unit<b> *</b></span>
                <select name="pricingUnit" required>
                  <option value="per_sq_ft" ${initUnit === 'per_sq_ft' ? 'selected' : ''}>₹ / Sq. Ft.</option>
                  <option value="per_sq_m" ${initUnit === 'per_sq_m' ? 'selected' : ''}>₹ / Sq. Meter</option>
                </select>
              </label>
            </div>
            <label class="field upload-small" style="margin-top:10px"><span>Asset Image (optional)</span><input type="file" accept="image/*" data-asset-img-input /><div data-asset-img-prev>${assetImage ? `<img class="upload-preview" src="${esc(assetImage)}" alt="Asset preview" />` : ''}</div></label>
            <div class="form-error hidden" data-partner-form-err></div>
            <div class="actions end">
              <button type="button" class="btn-outline" data-cancel-partner>Cancel</button>
              <button type="submit" class="btn-primary">${item ? 'Save Asset' : 'Add OOH Asset'}</button>
            </div>
          </form>
        `;
      } else if (isProofRunner) {
        const allAssets = curData.assets || [];
        bodyHtml = `
          <form data-partner-form>
            <div class="form-grid">
              <label class="field"><span>Proof Runner Name<b> *</b></span><input name="name" value="${esc(initial.name || '')}" placeholder="e.g. Ravi Kumar Field Audits" required /></label>
              <label class="field"><span>Contact Person<b> *</b></span><input name="contact" value="${esc(initial.contact || '')}" required /></label>
              <div class="stk-toggle-card ${initStkEnabled ? 'is-on' : 'is-off'}" style="grid-column:1/-1" data-pr-stk-card>
                <div class="stk-toggle-header">
                  <div class="stk-toggle-title">
                    <span class="stk-toggle-icon">${global.icon('id-card', 17)}</span>
                    <div>
                      <div class="stk-toggle-heading-row">
                        <strong>Stakeholder ID</strong>
                        <span class="stk-status-pill ${initStkEnabled ? 'is-on' : 'is-off'}" data-pr-stk-pill>${initStkEnabled ? 'ON · Enabled' : 'OFF · Disabled'}</span>
                      </div>
                      <small>Turn ON to enter the Stakeholder ID assigned by the Proof Runner Handler.</small>
                    </div>
                  </div>
                  <label class="stk-switch" title="Toggle Stakeholder ID ON or OFF">
                    <input type="checkbox" name="stakeholderIdEnabled" value="1" ${initStkEnabled ? 'checked' : ''} data-pr-stk-toggle role="switch" aria-checked="${initStkEnabled ? 'true' : 'false'}" aria-label="Toggle Stakeholder ID" />
                    <span class="stk-switch-track">
                      <span class="stk-switch-label stk-switch-label-on">ON</span>
                      <span class="stk-switch-label stk-switch-label-off">OFF</span>
                      <span class="stk-switch-thumb"></span>
                    </span>
                  </label>
                </div>
                <div class="stk-input-panel ${initStkEnabled ? '' : 'is-collapsed'}" data-pr-stk-panel>
                  <label class="field" style="margin:0">
                    <span>Proof Runner Handler Stakeholder ID<b> *</b></span>
                    <div class="stk-id-input-wrap">
                      <span class="stk-id-input-prefix">${global.icon('shield-check', 15)}</span>
                      <input
                        name="stakeholderId"
                        type="text"
                        value="${esc(initStkId)}"
                        placeholder="e.g. STK-PRF-48210"
                        autocomplete="off"
                        data-pr-stk-input
                        ${initStkEnabled ? 'required' : 'disabled'}
                      />
                    </div>
                    <small class="hint">Enter the exact Stakeholder ID provided by your Proof Runner Handler.</small>
                  </label>
                </div>
              </div>
              <label class="field"><span>Mobile Number<b> *</b></span><input name="mobile" type="tel" value="${esc(initial.mobile || '')}" required /></label>
              <label class="field"><span>Email<b> *</b></span><input name="email" type="email" value="${esc(initial.email || '')}" required /></label>
              <label class="field" style="grid-column:1/-1"><span>Starting Location / Base Address<b> *</b></span><input name="location" value="${esc(initial.location || '')}" placeholder="e.g. T. Nagar, Chennai" required data-pr-loc /></label>
              <label class="field"><span>Pincode<b> *</b></span><input name="pincode" value="${esc(initial.pincode || '')}" placeholder="600017" required data-pr-pin /></label>
              <label class="field"><span>GST Number (optional)</span><input name="gst" value="${esc(initial.gst || '')}" /></label>
              <label class="field"><span>Starting Latitude</span><input name="latitude" type="number" step="any" value="${esc(initial.latitude ?? '')}" placeholder="e.g. 13.0418" data-pr-lat /></label>
              <label class="field"><span>Starting Longitude</span><input name="longitude" type="number" step="any" value="${esc(initial.longitude ?? '')}" placeholder="e.g. 80.2341" data-pr-lng /></label>
              <label class="field">
                <span>Rate per KM (₹ / KM)<b> *</b></span>
                <input name="pricingRate" type="number" min="0" step="0.01" value="${esc(initRateVal)}" placeholder="50" required data-pr-rate />
                <div class="rate-preset-chips">
                  <button type="button" class="rate-preset-chip" data-pr-preset="47">Min ₹47</button>
                  <button type="button" class="rate-preset-chip" data-pr-preset="50">Default ₹50</button>
                  <button type="button" class="rate-preset-chip" data-pr-preset="57">Max ₹57</button>
                </div>
              </label>
              <input type="hidden" name="pricingUnit" value="per_km" />
              <div class="field">
                <span>Route Distance &amp; Total Charges</span>
                <div class="pr-calc-summary-box" data-pr-calc-box>
                  <div><span>Total Distance</span><strong data-pr-dist>Select asset(s) below</strong></div>
                  <div><span>Calculated Total Charges</span><strong data-pr-total>₹0</strong></div>
                </div>
              </div>
            </div>
            <div class="pr-asset-assign-box">
              <div class="pr-asset-assign-head">
                <strong>Assigned OOH Asset(s) for Route Preview (optional)</strong>
                <button type="button" class="btn-outline btn-sm" data-pr-recalc>${global.icon('refresh-cw', 12)} Recalculate Route</button>
              </div>
              <div class="pr-asset-check-grid">
                ${allAssets.map((a) => `
                  <label class="pr-asset-check-item">
                    <input type="checkbox" value="${esc(a.id)}" ${initPrAssets.includes(a.id) ? 'checked' : ''} data-pr-asset-chk />
                    <span><strong>${esc(a.name)}</strong><small>${esc(a.location)}</small></span>
                  </label>
                `).join('') || '<small class="muted">No OOH assets onboarded yet.</small>'}
              </div>
              <div class="pr-route-legs-list" data-pr-legs></div>
            </div>
            <div class="form-error hidden" data-partner-form-err></div>
            <div class="actions end">
              <button type="button" class="btn-outline" data-cancel-partner>Cancel</button>
              <button type="submit" class="btn-primary">${item ? 'Save Proof Runner' : 'Add Proof Runner Asset'}</button>
            </div>
          </form>
        `;
      } else {
        const nameLabel = ({ Fabricators: 'Fabricator Name', Printers: 'Printer Name', Logistics: 'Logistics Provider Name', Installers: 'Installer Name' })[cat] || 'Partner Name';
        const serviceLabel = isLogistics ? 'Transport Coverage' : `${cat.slice(0, -1)} Service`;
        bodyHtml = `
          <form data-partner-form>
            <div class="form-grid">
              <label class="field"><span>${esc(nameLabel)}<b> *</b></span><input name="name" value="${esc(initial.name || '')}" required /></label>
              <label class="field"><span>Contact Person<b> *</b></span><input name="contact" value="${esc(initial.contact || '')}" required /></label>
              <label class="field"><span>Mobile Number<b> *</b></span><input name="mobile" type="tel" value="${esc(initial.mobile || '')}" required /></label>
              <label class="field"><span>Email<b> *</b></span><input name="email" type="email" value="${esc(initial.email || '')}" required /></label>
              <label class="field"><span>${isLogistics ? 'Starting Hub / Base Location' : 'Location'}<b> *</b></span><input name="location" value="${esc(initial.location || '')}" required /></label>
              <label class="field"><span>Pincode<b> *</b></span><input name="pincode" value="${esc(initial.pincode || '')}" required /></label>
              <label class="field"><span>GST Number<b> *</b></span><input name="gst" value="${esc(initial.gst || '')}" required /></label>
              <label class="field"><span>${esc(serviceLabel)}<b> *</b></span><input name="service" value="${esc(initial.service || '')}" required /></label>
              ${isLogistics ? `
                <label class="field"><span>Starting Latitude (for route distance)</span><input name="latitude" type="number" step="any" value="${esc(initial.latitude ?? '')}" placeholder="e.g. 13.0067" /></label>
                <label class="field"><span>Starting Longitude (for route distance)</span><input name="longitude" type="number" step="any" value="${esc(initial.longitude ?? '')}" placeholder="e.g. 80.2206" /></label>
              ` : ''}
              <label class="field">
                <span>Rate per Unit (₹)<b> *</b></span>
                <input name="pricingRate" type="number" min="0" step="0.01" value="${esc(initRateVal)}" placeholder="${isLogistics ? 'e.g. 15' : 'e.g. 2'}" required />
              </label>
              <label class="field">
                <span>Pricing Unit<b> *</b></span>
                <select name="pricingUnit" required>
                  ${allowedUnits.map((u) => `<option value="${u}" ${initUnit === u ? 'selected' : ''}>${esc(UNIT_LABELS[u])}</option>`).join('')}
                </select>
              </label>
              <label class="field" style="grid-column:1/-1"><span>Location Link (optional)</span><input name="link" value="${esc(initial.link || '')}" placeholder="https://maps.google.com/?q=..." /></label>
            </div>
            <div class="form-error hidden" data-partner-form-err></div>
            <div class="actions end">
              <button type="button" class="btn-outline" data-cancel-partner>Cancel</button>
              <button type="submit" class="btn-primary">${item ? 'Save Changes' : `Add ${cat.slice(0, -1)}`}</button>
            </div>
          </form>
        `;
      }

      UI().showModal({
        title: `${item ? 'Edit' : 'Add'} ${isAsset ? 'OOH Asset' : isProofRunner ? 'Proof Runner Asset' : cat.slice(0, -1)}`,
        wide: true,
        bodyHtml,
        onMount: (body, doClose) => {
          body.querySelector('[data-cancel-partner]')?.addEventListener('click', doClose);
          const errEl = body.querySelector('[data-partner-form-err]');
          const showErr = (msg) => {
            if (!errEl) return;
            errEl.textContent = msg || '';
            errEl.classList.toggle('hidden', !msg);
          };

          // OOH Asset live backend area preview
          if (isAsset) {
            const wInp = body.querySelector('[data-area-w]');
            const hInp = body.querySelector('[data-area-h]');
            const uSel = body.querySelector('[data-area-unit]');
            const prev = body.querySelector('[data-area-preview]');
            let areaTimer = null;
            const refreshArea = async () => {
              const w = Number(wInp?.value || 0);
              const h = Number(hInp?.value || 0);
              const u = uSel?.value || 'ft';
              if (!(w > 0 && h > 0)) {
                if (prev) prev.textContent = 'Enter positive width & height';
                return;
              }
              const res = await S().calculateAssetAreaBackend(w, h, u);
              if (res && res.success && prev) {
                prev.innerHTML = `<strong>${Number(res.totalAreaSqFt).toFixed(2)} Sq. Ft.</strong> · ${Number(res.totalAreaSqM).toFixed(2)} Sq. M.`;
              } else if (prev) {
                const sqFt = u === 'm' ? w * h * SQ_M_TO_SQ_FT : w * h;
                const sqM = sqFt / SQ_M_TO_SQ_FT;
                prev.innerHTML = `<strong>${sqFt.toFixed(2)} Sq. Ft.</strong> · ${sqM.toFixed(2)} Sq. M.`;
              }
            };
            const scheduleArea = () => {
              clearTimeout(areaTimer);
              areaTimer = setTimeout(refreshArea, 180);
            };
            wInp?.addEventListener('input', scheduleArea);
            hInp?.addEventListener('input', scheduleArea);
            uSel?.addEventListener('change', refreshArea);
            refreshArea();
          }

          // Proof Runner Stakeholder ID ON/OFF toggle + live backend route distance & total charges preview
          let lastPrQuote = null;
          if (isProofRunner) {
            const stkToggle = body.querySelector('[data-pr-stk-toggle]');
            const stkCard = body.querySelector('[data-pr-stk-card]');
            const stkPill = body.querySelector('[data-pr-stk-pill]');
            const stkPanel = body.querySelector('[data-pr-stk-panel]');
            const stkInput = body.querySelector('[data-pr-stk-input]');

            const syncStkToggleUI = (focusWhenOn = false) => {
              const isOn = Boolean(stkToggle?.checked);
              stkToggle?.setAttribute('aria-checked', isOn ? 'true' : 'false');
              stkCard?.classList.toggle('is-on', isOn);
              stkCard?.classList.toggle('is-off', !isOn);
              if (stkPill) {
                stkPill.textContent = isOn ? 'ON · Enabled' : 'OFF · Disabled';
                stkPill.classList.toggle('is-on', isOn);
                stkPill.classList.toggle('is-off', !isOn);
              }
              stkPanel?.classList.toggle('is-collapsed', !isOn);
              if (stkInput) {
                stkInput.disabled = !isOn;
                stkInput.required = isOn;
                if (isOn && focusWhenOn) {
                  setTimeout(() => stkInput.focus(), 40);
                }
              }
            };

            stkToggle?.addEventListener('change', () => {
              showErr('');
              syncStkToggleUI(true);
            });
            stkInput?.addEventListener('input', () => {
              showErr('');
              const pos = stkInput.selectionStart;
              const upper = stkInput.value.toUpperCase();
              if (stkInput.value !== upper) {
                stkInput.value = upper;
                if (pos !== null) stkInput.setSelectionRange(pos, pos);
              }
            });
            syncStkToggleUI(false);

            const rateInp = body.querySelector('[data-pr-rate]');
            const distEl = body.querySelector('[data-pr-dist]');
            const totalEl = body.querySelector('[data-pr-total]');
            const legsEl = body.querySelector('[data-pr-legs]');
            const getCheckedAssetIds = () =>
              Array.from(body.querySelectorAll('[data-pr-asset-chk]:checked')).map((el) => el.value);

            const recalcPr = async () => {
              showErr('');
              const checkedIds = getCheckedAssetIds();
              if (!checkedIds.length) {
                lastPrQuote = null;
                if (distEl) distEl.textContent = 'Select asset(s) below';
                if (totalEl) totalEl.textContent = '₹0';
                if (legsEl) legsEl.innerHTML = '';
                return;
              }
              if (distEl) distEl.textContent = 'Calculating route...';
              const formEl = body.querySelector('[data-partner-form]');
              const fd = Object.fromEntries(new FormData(formEl).entries());
              const quote = await S().calculateProofRunnerBackend({
                name: fd.name || 'Proof Runner',
                location: fd.location || '',
                pincode: fd.pincode || '',
                latitude: fd.latitude !== '' ? Number(fd.latitude) : null,
                longitude: fd.longitude !== '' ? Number(fd.longitude) : null,
                ratePerKm: fd.pricingRate !== '' ? Number(fd.pricingRate) : 50,
                assetIds: checkedIds,
              });
              lastPrQuote = quote;
              if (quote && quote.success) {
                if (distEl) distEl.textContent = `${quote.totalDistanceKm} KM`;
                if (totalEl) totalEl.textContent = S().money(quote.calculatedTotalCharges);
                if (legsEl) {
                  legsEl.innerHTML = (quote.legs || [])
                    .map((l, idx) => `<div class="pr-leg-row"><span>Leg ${idx + 1}: ${esc(l.from)} → ${esc(l.to)}</span><strong>${l.distanceKm} KM</strong></div>`)
                    .join('') + (quote.warnings?.length ? `<div class="pr-warn-note">${esc(quote.warnings.join(' '))}</div>` : '');
                }
              } else {
                if (distEl) distEl.textContent = 'Location required';
                if (totalEl) totalEl.textContent = '—';
                if (legsEl) legsEl.innerHTML = '';
                showErr((quote?.errors || ['Could not calculate route distance.']).join(' '));
              }
            };

            body.querySelectorAll('[data-pr-preset]').forEach((btn) =>
              btn.addEventListener('click', () => {
                if (rateInp) rateInp.value = btn.getAttribute('data-pr-preset');
                recalcPr();
              })
            );
            body.querySelectorAll('[data-pr-asset-chk]').forEach((chk) => chk.addEventListener('change', recalcPr));
            body.querySelector('[data-pr-recalc]')?.addEventListener('click', recalcPr);
            rateInp?.addEventListener('change', recalcPr);
            body.querySelector('[data-pr-loc]')?.addEventListener('change', recalcPr);
            body.querySelector('[data-pr-lat]')?.addEventListener('change', recalcPr);
            body.querySelector('[data-pr-lng]')?.addEventListener('change', recalcPr);
            if (initPrAssets.length) recalcPr();
          }

          body.querySelector('[data-asset-img-input]')?.addEventListener('change', (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            const prevEl = body.querySelector('[data-asset-img-prev]');
            if (prevEl) {
              prevEl.innerHTML = `<span style="font-size:12px;color:#0369a1;font-weight:600">Uploading asset image...</span>`;
            }
            const r = new FileReader();
            r.onload = async () => {
              let nextUrl = r.result;
              let isSb = false;
              try {
                const sbRes = await S().uploadToSupabase(nextUrl, { folder: 'taaraa_os/assets', fileName: file.name });
                if (sbRes && sbRes.success && sbRes.url) {
                  nextUrl = sbRes.url;
                  isSb = Boolean(sbRes.isSupabase);
                }
              } catch {}
              assetImage = nextUrl;
              if (prevEl) {
                prevEl.innerHTML = `<img class="upload-preview" src="${esc(assetImage)}" alt="Asset preview" />${isSb ? '<small style="display:block;color:#059669;font-size:11px;margin-top:4px">✓ Image Saved</small>' : ''}`;
              }
            };
            r.readAsDataURL(file);
          });

          body.querySelector('[data-partner-form]')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            showErr('');
            const v = Object.fromEntries(new FormData(e.target).entries());
            const rateNum = Number(v.pricingRate);
            if (!Number.isFinite(rateNum) || rateNum < 0) {
              showErr('Pricing rate must be a valid non-negative number.');
              return;
            }
            const pUnit = allowedUnits.includes(v.pricingUnit) ? v.pricingUnit : allowedUnits[0];
            const latVal = v.latitude !== '' && v.latitude !== undefined ? Number(v.latitude) : undefined;
            const lngVal = v.longitude !== '' && v.longitude !== undefined ? Number(v.longitude) : undefined;

            let areaExtra = {};
            if (isAsset) {
              const w = Number(v.width);
              const h = Number(v.height);
              if (!(w > 0 && h > 0)) {
                showErr('Banner width and height must be positive numbers.');
                return;
              }
              const areaRes = await S().calculateAssetAreaBackend(w, h, v.measurementUnit || 'ft');
              if (!areaRes || !areaRes.success) {
                showErr(areaRes?.error || 'Could not compute banner area.');
                return;
              }
              areaExtra = {
                width: areaRes.width,
                height: areaRes.height,
                measurementUnit: areaRes.measurementUnit,
                totalAreaSqFt: areaRes.totalAreaSqFt,
                totalAreaSqM: areaRes.totalAreaSqM,
                area: areaRes.areaDisplay,
              };
            }

            let prExtra = {};
            if (isProofRunner) {
              const stkToggleEl = body.querySelector('[data-pr-stk-toggle]');
              const stkInputEl = body.querySelector('[data-pr-stk-input]');
              const stkOn = Boolean(stkToggleEl?.checked);
              const cleanStkId = stkOn ? String(stkInputEl?.value || '').trim().replace(/\s+/g, '').toUpperCase() : '';
              if (stkOn && !cleanStkId) {
                showErr('Please enter the Stakeholder ID provided by the Proof Runner Handler, or switch the Stakeholder ID toggle OFF.');
                stkInputEl?.focus();
                return;
              }
              const assignedIds = Array.from(body.querySelectorAll('[data-pr-asset-chk]:checked')).map((el) => el.value);
              prExtra = {
                stakeholderIdEnabled: stkOn,
                stakeholderId: cleanStkId,
                assignedAssetIds: assignedIds,
                ...(lastPrQuote && lastPrQuote.success
                  ? {
                      totalDistanceKm: lastPrQuote.totalDistanceKm,
                      calculatedTotalCharges: lastPrQuote.calculatedTotalCharges,
                    }
                  : {}),
              };
            }

            const numStr = Number.isInteger(rateNum) ? String(rateNum) : rateNum.toFixed(2);
            const rateDisplay = `₹${numStr} / ${UNIT_LABELS[pUnit].replace('₹ / ', '')}`;
            const nextItem = {
              ...v,
              id: v.id || S().uid(cat.slice(0, 3).toUpperCase()),
              name: v.name || v.brand || v.id || 'Unnamed',
              category: cat,
              stakeholderType: getStakeholderTypeKey(cat),
              pricingRate: Math.round(rateNum * 100) / 100,
              pricingUnit: pUnit,
              pricingUnitLabel: UNIT_LABELS[pUnit],
              rate: rateDisplay,
              ...(Number.isFinite(latVal) ? { latitude: latVal } : {}),
              ...(Number.isFinite(lngVal) ? { longitude: lngVal } : {}),
              ...areaExtra,
              ...prExtra,
              ...(isAsset ? { image: assetImage || item?.image || '' } : {}),
            };
            delete nextItem.amount;
            delete nextItem.days;

            const cur = S().getDemo();
            if (item) {
              if (isAsset) S().updateDemo({ assets: cur.assets.map((a) => (a.id === item.id ? { ...a, ...nextItem } : a)) });
              else S().updateDemo({ partners: cur.partners.map((p) => (p.id === item.id ? { ...p, ...nextItem } : p)) });
            } else {
              S().addDemoItem(isAsset ? 'assets' : 'partners', nextItem);
            }
            doClose();
            UI().showSuccessModal({
              title: 'Saved successfully',
              description: `${isAsset ? 'OOH Asset' : isProofRunner ? 'Proof Runner Asset' : cat.slice(0, -1)} ${item ? 'updated' : 'added'} with ${rateDisplay}.`,
            });
            draw();
          });
        },
      });
    };

    const draw = () => {
      const data = S().getDemo();
      const rawList = cat === 'Asset' ? data.assets : data.partners.filter((p) => p.category === cat);
      const filtered = rawList.filter((p) => Object.values(p).join(' ').toLowerCase().includes(search.toLowerCase()));

      mount.innerHTML = `
        <div class="tabs" role="tablist">
          ${categories.map((t) => `<button type="button" role="tab" class="${t === cat ? 'tab active' : 'tab'}" data-p-cat="${esc(t)}">${global.icon(partnerTabIcons[t] || 'users', 15)} <span>${esc(t)}</span></button>`).join('')}
        </div>
        <section class="workspace">
          <div class="toolbar">
            <div class="search-field">${global.icon('search', 16)}<input aria-label="Search" value="${esc(search)}" placeholder="Search partner by name, category or location" data-p-search /></div>
            <div class="actions">
              <button type="button" class="btn-primary" data-add-partner>${global.icon('plus', 16)} Add ${cat === 'Asset' ? 'OOH Asset' : cat === 'Proof Runners' ? 'Proof Runner Asset' : esc(cat.slice(0, -1))}</button>
            </div>
          </div>
          <div class="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>${cat === 'Asset' ? 'Asset' : 'Stakeholder'}</th>
                  <th>Location</th>
                  <th>${cat === 'Asset' ? 'Dimensions & Area' : 'Service / Coverage'}</th>
                  <th>Rate per Unit</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${filtered
                  .map(
                    (p) => `<tr>
                    <td>
                      <span class="avatar">${cat === 'Asset' ? global.icon('map-pinned', 15) : esc((p.name || 'P')[0])}</span>
                      <div>
                        <strong>${esc(p.name || p.id)}</strong><br>
                        <small style="color:#64748b">${esc(p.id)}${cat === 'Asset' && p.brand ? ` · ${esc(p.brand)}` : ''}</small>
                        ${cat === 'Proof Runners' && p.stakeholderIdEnabled && p.stakeholderId ? `<span class="stk-id-table-badge">${global.icon('id-card', 11)} ${esc(p.stakeholderId)}</span>` : ''}
                      </div>
                    </td>
                    <td>
                      ${esc(p.location)}
                      ${p.latitude != null && p.longitude != null ? `<br><small style="color:#059669;font-size:11px">GPS: ${Number(p.latitude).toFixed(4)}, ${Number(p.longitude).toFixed(4)}</small>` : `<br><small style="color:#b45309;font-size:11px">Pincode: ${esc(p.pincode || '—')}</small>`}
                    </td>
                    <td>
                      ${
                        cat === 'Asset'
                          ? `<strong>${esc(p.area || '—')}</strong>${p.totalAreaSqFt ? `<br><small style="color:#64748b">${Number(p.totalAreaSqFt).toFixed(1)} Sq. Ft. (${Number(p.totalAreaSqM || (p.totalAreaSqFt / SQ_M_TO_SQ_FT)).toFixed(2)} Sq. M.)</small>` : ''}`
                          : esc(p.service || (cat === 'Proof Runners' ? 'Field QR & Site Audit' : '—'))
                      }
                    </td>
                    <td><span class="rate-unit-badge">${esc(formatRateChip(p, cat))}</span></td>
                    <td>
                      <button type="button" class="btn-outline btn-sm" data-edit-id="${esc(p.id)}">${global.icon('pencil', 13)} Edit</button>
                      <button type="button" class="btn-outline btn-sm danger-btn" data-del-id="${esc(p.id)}">${global.icon('trash-2', 13)} Delete</button>
                    </td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
          ${!filtered.length ? '<p class="empty">No records found. Add the first one.</p>' : ''}
        </section>
      `;
      global.refreshIcons(mount);
      mount.querySelectorAll('[data-p-cat]').forEach((b) =>
        b.addEventListener('click', () => {
          cat = b.getAttribute('data-p-cat');
          search = '';
          draw();
        })
      );
      const inp = mount.querySelector('[data-p-search]');
      inp.addEventListener('input', () => {
        search = inp.value;
        draw();
        const nextInp = mount.querySelector('[data-p-search]');
        nextInp?.focus();
        nextInp?.setSelectionRange(search.length, search.length);
      });
      mount.querySelector('[data-add-partner]').addEventListener('click', () => openEditModal(null));
      mount.querySelectorAll('[data-edit-id]').forEach((b) =>
        b.addEventListener('click', () => {
          const item = rawList.find((x) => x.id === b.getAttribute('data-edit-id'));
          if (item) openEditModal(item);
        })
      );
      mount.querySelectorAll('[data-del-id]').forEach((b) =>
        b.addEventListener('click', () => {
          const item = rawList.find((x) => x.id === b.getAttribute('data-del-id'));
          if (item && confirm(`Delete ${item.name || item.id}?`)) {
            const cur = S().getDemo();
            if (cat === 'Asset') S().updateDemo({ assets: cur.assets.filter((x) => x.id !== item.id) });
            else S().updateDemo({ partners: cur.partners.filter((x) => x.id !== item.id) });
            draw();
            UI().showSuccessModal({ title: 'Saved successfully', description: 'Record deleted.' });
          }
        })
      );
    };
    window.addEventListener('taaraa_db_hydrated', draw);
    window.addEventListener('taaraa_demo_update', draw);
    draw();
  }

  // =========================================================
  // Reboard (/ooh-bazaar)
  // =========================================================
  function showOrderSuccess(order) {
    const rows = [
      ['Order ID', order.id],
      ['Product / Asset', order.name],
      ['Code', order.code],
      ['Payment status', order.status],
      ['Amount paid', order.amount],
      ['Order date', order.date],
      ...(order.previousOwner ? [['Previous owner', order.previousOwner]] : []),
    ];
    UI().showModal({
      title: 'Order placed successfully',
      bodyHtml: `
        <div class="success-body">
          <div class="success-mark">${global.icon('check', 27)}</div>
          <h3>Order placed successfully</h3>
          <p>Demo payment only. No real payment was made.</p>
          <div class="review-list compact">
            ${rows.map(([a, b]) => `<div><span>${esc(a)}</span><strong>${esc(b)}</strong></div>`).join('')}
          </div>
          <p class="inline-notice hidden" data-order-notice>Your demo order is saved in this browser.</p>
          <div class="actions center">
            <button type="button" class="btn-outline" data-view-order>View Order</button>
            <button type="button" class="btn-primary" data-order-done>Done</button>
          </div>
        </div>
      `,
      onMount: (body, doClose) => {
        body.querySelector('[data-view-order]')?.addEventListener('click', () => {
          body.querySelector('[data-order-notice]')?.classList.remove('hidden');
        });
        body.querySelector('[data-order-done]')?.addEventListener('click', doClose);
      },
    });
  }

  function initBazaar() {
    const mount = document.getElementById('bazaar-mount');
    if (!mount) return;
    let tab = 'Buy';
    let search = '';
    let type = 'All types';
    let sort = 'Featured';

    const openDetailsModal = (asset) => {
      UI().showModal({
        title: 'Asset Details',
        wide: true,
        bodyHtml: `
          <div class="detail-layout">
            <img src="${esc(resolveAssetImg(asset.image))}" alt="${esc(asset.name)}" />
            <div>
              <span class="eyebrow">${esc(asset.id)} · ${esc(asset.type)}</span>
              <h2>${esc(asset.name)}</h2>
              <p>${esc(asset.location)}</p>
              <p>Size: ${esc(asset.area || '40 × 20 ft')} · Availability: ${esc(asset.days || 30)} days</p>
              <h2>${esc(asset.rate)}</h2>
              <button type="button" class="btn-primary" data-det-buy>Buy Now ${global.icon('arrow-right', 15)}</button>
            </div>
          </div>
        `,
        onMount: (body) => {
          body.querySelector('[data-det-buy]').addEventListener('click', () => openBuyModal(asset));
        },
      });
    };

    const openBuyModal = (asset) => {
      let method = 'UPI';
      const buyer = { name: '', email: '', mobile: '' };
      let agreed = false;
      UI().showModal({
        title: 'Buy Physical Asset',
        bodyHtml: `
          <div class="payment-total">${esc(asset.name)}<strong>${esc(asset.rate)}</strong></div>
          <div class="form-grid">
            <label class="field"><span>Buyer Name<b> *</b></span><input data-b-name required /></label>
            <label class="field"><span>Email<b> *</b></span><input type="email" data-b-email required /></label>
            <label class="field"><span>Mobile Number<b> *</b></span><input data-b-mobile required /></label>
          </div>
          <label class="check-row"><input type="checkbox" data-b-agree />I agree to the asset purchase terms</label>
          ${UI().renderPaymentChoicesHtml(method)}
          <div class="actions end">
            <button type="button" class="btn-outline" data-b-cancel>Cancel</button>
            <button type="button" class="btn-primary" disabled data-b-pay>Pay ${esc(asset.rate)}</button>
          </div>
        `,
        onMount: (body, doClose) => {
          const payBtn = body.querySelector('[data-b-pay]');
          const syncBtn = () => {
            payBtn.disabled = !(buyer.name && buyer.email && buyer.mobile && agreed);
          };
          body.querySelector('[data-b-name]').addEventListener('input', (e) => { buyer.name = e.target.value; syncBtn(); });
          body.querySelector('[data-b-email]').addEventListener('input', (e) => { buyer.email = e.target.value; syncBtn(); });
          body.querySelector('[data-b-mobile]').addEventListener('input', (e) => { buyer.mobile = e.target.value; syncBtn(); });
          body.querySelector('[data-b-agree]').addEventListener('change', (e) => { agreed = e.target.checked; syncBtn(); });
          UI().bindPaymentChoices(body, method, (m) => { method = m; });
          body.querySelector('[data-b-cancel]').addEventListener('click', doClose);
          payBtn.addEventListener('click', () => {
            const order = {
              id: S().uid('ORD'),
              name: asset.name,
              code: asset.code || `ISTK-${asset.id}`,
              amount: asset.rate || '₹0',
              status: 'Paid (demo)',
              date: new Date().toLocaleDateString('en-IN'),
              type: 'Asset',
              previousOwner: asset.brand || 'Registered asset owner',
            };
            S().addDemoItem('orders', order);
            showOrderSuccess(order);
          });
        },
      });
    };

    const draw = () => {
      const data = S().getDemo();
      const orders = data.orders || [];
      const filtered = (data.assets || [])
        .filter(
          (a) =>
            (tab === 'Buy' || a.brand === data.agency.name) &&
            `${a.name} ${a.location} ${a.id}`.toLowerCase().includes(search.toLowerCase()) &&
            (type === 'All types' || a.type === type)
        )
        .sort((a, b) => {
          const pa = Number(String(a.rate || '0').replace(/\D/g, ''));
          const pb = Number(String(b.rate || '0').replace(/\D/g, ''));
          if (sort === 'Price: Low to High') return pa - pb;
          if (sort === 'Price: High to Low') return pb - pa;
          return 0;
        });

      mount.innerHTML = `
        <div class="tabs-with-action">
          <div class="tabs">${['Buy', 'Sell', 'Orders'].map((t) => `<button type="button" class="${t === tab ? 'tab active' : 'tab'}" data-bz-tab="${t}">${global.icon(({ Buy: 'shopping-bag', Sell: 'tag', Orders: 'package-check' })[t] || 'layers', 15)} <span>${t}${t === 'Orders' && orders.length ? ` (${orders.length})` : ''}</span></button>`).join('')}</div>
          <a href="/ooh-bazaar/list" class="btn-outline">${global.icon('plus', 16)} List New Asset</a>
        </div>
        ${
          tab === 'Orders'
            ? `<h2 class="list-heading">Saved Asset &amp; Hardware Orders <span>(${orders.length})</span></h2>
               <div class="panel">
                 ${
                   orders.length
                     ? `<div class="review-list">
                         ${orders
                           .map(
                             (o) => `<div><span><strong>${esc(o.name)}</strong> · ${esc(o.code || o.id)} · ${esc(o.date || '')} (${esc(o.type || 'Order')})</span><strong>${esc(o.amount)} · ${esc(o.status || 'Paid')}</strong></div>`
                           )
                           .join('')}
                       </div>`
                     : '<p class="empty">No orders recorded yet.</p>'
                 }
               </div>`
            : `<div class="filters">
                <div class="search-field">${global.icon('search', 16)}<input value="${esc(search)}" placeholder="Search by location, asset or code" data-bz-search /></div>
                <select aria-label="Asset type" data-bz-type>
                  ${['All types', 'Static Billboard', 'Billboard', 'Unipole', 'Digital OOH', 'Transit', 'Gantry', 'Bus Shelter', 'Mall LED'].map((t) => `<option ${type === t ? 'selected' : ''}>${t}</option>`).join('')}
                </select>
                <select aria-label="Sort assets" data-bz-sort>
                  ${['Featured', 'Price: Low to High', 'Price: High to Low'].map((s) => `<option ${sort === s ? 'selected' : ''}>${s}</option>`).join('')}
                </select>
              </div>
              <h2 class="list-heading">${tab === 'Buy' ? 'Available physical assets' : 'My asset listings'} <span>(${filtered.length})</span></h2>
              <div class="listing-grid">
                ${filtered
                  .map(
                    (a) => `
                  <article class="listing-card">
                    <div class="reboard-img-stage">
                      <img src="${esc(resolveAssetImg(a.image))}" alt="${esc(a.type)} at ${esc(a.location)}" data-bz-det="${esc(a.id)}" style="cursor:pointer" />
                      <span class="ecom-badge-pill theme-amber">${esc(a.type || 'Billboard')}</span>
                      <span class="ecom-stock-pill">● Available</span>
                      <button type="button" class="ecom-quick-btn" data-bz-zoom="${esc(a.id)}" title="Preview Photo">${global.icon('maximize-2', 12)} Preview</button>
                    </div>
                    <div class="listing-body">
                      <span class="eyebrow">${esc(a.id)} · ${esc(a.type)}</span>
                      ${tab === 'Sell' ? `<button type="button" class="btn-outline btn-sm danger-btn" data-bz-rem="${esc(a.id)}">Remove listing</button>` : ''}
                      <h3 data-bz-det="${esc(a.id)}" style="cursor:pointer">${esc(a.name)}</h3>
                      <p>${global.icon('map-pin', 14)}${esc(a.location)}</p>
                      <div class="listing-meta"><span>Size <strong>${esc(a.area || '40 × 20 ft')}</strong></span><span>Per ${esc(a.days || 30)} days <strong>${esc(a.rate)}</strong></span></div>
                      <div class="actions">
                        <button type="button" class="btn-outline" data-bz-det="${esc(a.id)}">View Details</button>
                        <button type="button" class="btn-primary" data-bz-act="${esc(a.id)}">${tab === 'Buy' ? 'Buy Now' : a.status === 'Draft' ? 'Publish Listing' : 'Unpublish'}</button>
                      </div>
                    </div>
                  </article>`
                  )
                  .join('')}
              </div>
              ${filtered.length === 0 ? '<p class="empty">No listings found. Try another search or list an asset.</p>' : ''}`
        }
      `;
      global.refreshIcons(mount);
      mount.querySelectorAll('[data-bz-tab]').forEach((b) =>
        b.addEventListener('click', () => {
          tab = b.getAttribute('data-bz-tab');
          draw();
        })
      );
      if (tab === 'Orders') return;
      const inp = mount.querySelector('[data-bz-search]');
      inp.addEventListener('input', () => {
        search = inp.value;
        draw();
        const ni = mount.querySelector('[data-bz-search]');
        ni?.focus();
        ni?.setSelectionRange(search.length, search.length);
      });
      mount.querySelector('[data-bz-type]').addEventListener('change', (e) => { type = e.target.value; draw(); });
      mount.querySelector('[data-bz-sort]').addEventListener('change', (e) => { sort = e.target.value; draw(); });
      mount.querySelectorAll('[data-bz-zoom]').forEach((b) =>
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          const item = filtered.find((x) => x.id === b.getAttribute('data-bz-zoom'));
          if (item) {
            UI().showLightbox(
              resolveAssetImg(item.image),
              item.name,
              `${item.id} · ${item.location}`,
              `${item.area || '40 × 20 ft'} · ${item.rate}`
            );
          }
        })
      );
      mount.querySelectorAll('[data-bz-det]').forEach((b) =>
        b.addEventListener('click', () => {
          const item = filtered.find((x) => x.id === b.getAttribute('data-bz-det'));
          if (item) openDetailsModal(item);
        })
      );
      mount.querySelectorAll('[data-bz-act]').forEach((b) =>
        b.addEventListener('click', () => {
          const item = filtered.find((x) => x.id === b.getAttribute('data-bz-act'));
          if (!item) return;
          if (tab === 'Buy') openBuyModal(item);
          else {
            const cur = S().getDemo();
            S().updateDemo({
              assets: cur.assets.map((x) => (x.id === item.id ? { ...x, status: x.status === 'Draft' ? 'Published' : 'Draft' } : x)),
            });
            draw();
          }
        })
      );
      mount.querySelectorAll('[data-bz-rem]').forEach((b) =>
        b.addEventListener('click', () => {
          const item = filtered.find((x) => x.id === b.getAttribute('data-bz-rem'));
          if (item && confirm(`Remove listing ${item.name}?`)) {
            const cur = S().getDemo();
            S().updateDemo({ assets: cur.assets.filter((x) => x.id !== item.id) });
            draw();
          }
        })
      );
    };
    window.addEventListener('taaraa_db_hydrated', draw);
    window.addEventListener('taaraa_demo_update', draw);
    draw();
  }

  // =========================================================
  // List New Physical Asset (/ooh-bazaar/list)
  // =========================================================
  function initListAsset() {
    const mount = document.getElementById('list-asset-mount');
    if (!mount) return;
    const initData = S().getDemo();
    const acceptedAgencies = S().getAcceptedAgencies ? S().getAcceptedAgencies() : (initData.agencies || []);
    const pendingAgencies = S().getPendingAgencies ? S().getPendingAgencies() : [];
    const preAgency = (() => {
      try {
        return new URLSearchParams(window.location.search || '').get('agency') || '';
      } catch {
        return '';
      }
    })();
    const agencyNames = new Set(acceptedAgencies.map((a) => a.name));
    const agencyOpts = preAgency && !agencyNames.has(preAgency)
      ? [...acceptedAgencies, { name: preAgency, nizamId: '' }]
      : acceptedAgencies;
    const defaultAgency = preAgency || (acceptedAgencies[0] && acceptedAgencies[0].name) || initData.agency?.name || '';
    const form = {
      id: S().uid('NIZAM'),
      code: S().uid('ISTK'),
      agency: defaultAgency,
      type: 'Static Billboard',
      name: '',
      ownership: 'Available for Sale',
      description: '',
      location: '',
      pincode: '',
      latitude: '',
      longitude: '',
      width: '20',
      height: '10',
      measurementUnit: 'ft',
      pricingRate: '',
      pricingUnit: 'per_sq_ft',
      link: '',
    };
    let image = '';
    const UNIT_LABELS_LA = { per_sq_ft: '₹ / Sq. Ft.', per_sq_m: '₹ / Sq. Meter' };
    const SQ_M_TO_SQ_FT_LA = 10.7639104167;

    const fields = [
      { label: 'NIZAM™ Asset ID', name: 'id' },
      { label: 'iStake Code', name: 'code' },
      { label: 'Asset Name', name: 'name' },
      { label: 'Location / Address', name: 'location' },
      { label: 'Pincode', name: 'pincode' },
      { label: 'Latitude (optional)', name: 'latitude', type: 'number', step: 'any', required: false },
      { label: 'Longitude (optional)', name: 'longitude', type: 'number', step: 'any', required: false },
      { label: 'Banner Width', name: 'width', type: 'number', step: '0.01', min: '0.1' },
      { label: 'Banner Height', name: 'height', type: 'number', step: '0.01', min: '0.1' },
      { label: 'Rate per Unit (₹)', name: 'pricingRate', type: 'number', step: '0.01', min: '0' },
      { label: 'Asset Description', name: 'description', required: false },
      { label: 'Location Link', name: 'link', required: false },
    ];

    const save = async (publish) => {
      const data = S().getDemo();
      const chosenAgency = form.agency || data.agency.name;
      const w = Number(form.width);
      const h = Number(form.height);
      const rateNum = Number(form.pricingRate);
      if (!(w > 0 && h > 0)) {
        alert('Please enter positive banner width and height.');
        return;
      }
      if (!Number.isFinite(rateNum) || rateNum < 0) {
        alert('Please enter a valid non-negative rate per unit.');
        return;
      }
      const areaRes = await S().calculateAssetAreaBackend(w, h, form.measurementUnit || 'ft');
      const sqFt = areaRes?.success ? areaRes.totalAreaSqFt : (form.measurementUnit === 'm' ? w * h * SQ_M_TO_SQ_FT_LA : w * h);
      const sqM = areaRes?.success ? areaRes.totalAreaSqM : sqFt / SQ_M_TO_SQ_FT_LA;
      const pUnit = form.pricingUnit === 'per_sq_m' ? 'per_sq_m' : 'per_sq_ft';
      const numStr = Number.isInteger(rateNum) ? String(rateNum) : rateNum.toFixed(2);
      const rateDisplay = `₹${numStr} / ${UNIT_LABELS_LA[pUnit].replace('₹ / ', '')}`;
      const a = {
        ...form,
        name: form.name || 'Untitled asset',
        brand: chosenAgency,
        agencyName: chosenAgency,
        width: w,
        height: h,
        measurementUnit: form.measurementUnit || 'ft',
        totalAreaSqFt: Math.round(sqFt * 10000) / 10000,
        totalAreaSqM: Math.round(sqM * 10000) / 10000,
        area: areaRes?.areaDisplay || `${w} × ${h} ${form.measurementUnit === 'm' ? 'm' : 'ft'}`,
        pricingRate: Math.round(rateNum * 100) / 100,
        pricingUnit: pUnit,
        pricingUnitLabel: UNIT_LABELS_LA[pUnit],
        rate: rateDisplay,
        ...(form.latitude !== '' ? { latitude: Number(form.latitude) } : {}),
        ...(form.longitude !== '' ? { longitude: Number(form.longitude) } : {}),
        image,
        status: publish ? 'Published' : 'Draft',
      };
      S().addDemoItem('assets', a);
      UI().showSuccessModal({
        title: publish ? 'Asset listing published successfully' : 'Draft saved',
        description: publish
          ? `Your OOH asset (${a.area} · ${rateDisplay}) has been published.`
          : 'Your draft is saved in this browser.',
        onClose: () => (window.location.href = '/ooh-bazaar'),
        buttonsHtml: publish
          ? '<a href="/ooh-bazaar" class="btn-outline">View Listing</a><a href="/ooh-bazaar" class="btn-primary">Done</a>'
          : '<a href="/ooh-bazaar" class="btn-primary">Done</a>',
      });
    };

    mount.innerHTML = `
      <div class="review-layout">
        <section class="panel">
          <h2>Asset details &amp; measurements</h2>
          <div class="form-grid">
            ${fields
              .map(
                (f) =>
                  `<label class="field"><span>${esc(f.label)}${f.required !== false ? '<b> *</b>' : ''}</span><input name="${esc(f.name)}" type="${esc(f.type || 'text')}" ${f.step ? `step="${f.step}"` : ''} ${f.min ? `min="${f.min}"` : ''} value="${esc(form[f.name])}" data-la-input="${esc(f.name)}" /></label>`
              )
              .join('')}
            <label class="field"><span>Measurement Unit<b> *</b></span><select data-la-input="measurementUnit"><option value="ft" selected>Feet (ft)</option><option value="m">Meters (m)</option></select></label>
            <label class="field"><span>Pricing Unit<b> *</b></span><select data-la-input="pricingUnit"><option value="per_sq_ft" selected>₹ / Sq. Ft.</option><option value="per_sq_m">₹ / Sq. Meter</option></select></label>
            <div class="field"><span>Total Banner Area (Auto-calculated)</span><div class="auto-calc-pill" data-la-area-calc>200.00 Sq. Ft. · 18.58 Sq. M.</div></div>
            <label class="field">
              <span>Approved Agency<b> *</b></span>
              <select data-la-input="agency" required>
                <option value="">Select approved agency</option>
                ${agencyOpts.map((ag) => `<option value="${esc(ag.name)}" ${form.agency === ag.name ? 'selected' : ''}>${esc(ag.name)}${ag.nizamId ? ` (${esc(ag.nizamId)})` : ''}</option>`).join('')}
              </select>
              ${
                pendingAgencies.length
                  ? `<small class="hint">${pendingAgencies.length} pending agency in <a href="/ooh-ad-exchange?tab=Accept+Agency" style="color:#1d4ed8;text-decoration:underline">Accept Agency</a></small>`
                  : ''
              }
            </label>
            <label class="field"><span>Asset Type<b> *</b></span><select data-la-input="type">${['Static Billboard', 'Billboard', 'Unipole', 'Digital OOH', 'Transit', 'Gantry', 'Bus Shelter', 'Mall LED'].map((o) => `<option>${o}</option>`).join('')}</select></label>
            <label class="field"><span>Ownership Status<b> *</b></span><select data-la-input="ownership">${['Available for Sale', 'Agency Owned', 'Third-party Owned'].map((o) => `<option>${o}</option>`).join('')}</select></label>
          </div>
          <label class="upload-zone">
            ${global.icon('plus', 19)}
            <span data-la-upload-txt>Upload asset image</span>
            <small>JPG or PNG</small>
            <input type="file" accept="image/*" data-la-file />
          </label>
          <div class="actions end">
            <button type="button" class="btn-outline" data-la-draft>Save Draft</button>
            <button type="button" class="btn-primary" disabled data-la-pub>Publish Listing</button>
          </div>
        </section>
        <aside class="panel">
          <h3>Listing Preview</h3>
          <img class="preview-image" src="${BILLBOARD_SVG}" alt="Asset listing preview" data-la-prev-img />
          <h3 data-la-prev-name>Your asset name</h3>
          <p class="muted" data-la-prev-loc>Location · 20 × 10 ft</p>
          <strong data-la-prev-rate>₹0 / Sq. Ft.</strong>
        </aside>
      </div>
    `;
    global.refreshIcons(mount);

    const pubBtn = mount.querySelector('[data-la-pub]');
    const updatePreview = () => {
      const w = Number(form.width || 0);
      const h = Number(form.height || 0);
      const u = form.measurementUnit === 'm' ? 'm' : 'ft';
      const sqFt = w > 0 && h > 0 ? (u === 'm' ? w * h * SQ_M_TO_SQ_FT_LA : w * h) : 0;
      const sqM = sqFt / SQ_M_TO_SQ_FT_LA;
      const areaEl = mount.querySelector('[data-la-area-calc]');
      if (areaEl) {
        areaEl.innerHTML = sqFt > 0 ? `<strong>${sqFt.toFixed(2)} Sq. Ft.</strong> · ${sqM.toFixed(2)} Sq. M.` : 'Enter width & height';
      }
      const pUnit = form.pricingUnit === 'per_sq_m' ? 'per_sq_m' : 'per_sq_ft';
      mount.querySelector('[data-la-prev-name]').textContent = form.name || 'Your asset name';
      mount.querySelector('[data-la-prev-loc]').textContent = `${form.location || 'Location'} · ${w || 0} × ${h || 0} ${u}`;
      mount.querySelector('[data-la-prev-rate]').textContent = `${S().money(form.pricingRate || 0)} / ${UNIT_LABELS_LA[pUnit].replace('₹ / ', '')}`;
      pubBtn.disabled = !(form.name && form.location && form.pricingRate !== '' && Number(form.pricingRate) >= 0 && form.pincode && w > 0 && h > 0);
    };

    mount.querySelectorAll('[data-la-input]').forEach((el) => {
      const evt = el.tagName === 'SELECT' ? 'change' : 'input';
      el.addEventListener(evt, (e) => {
        form[el.getAttribute('data-la-input')] = e.target.value;
        updatePreview();
      });
    });
    updatePreview();
    mount.querySelector('[data-la-file]').addEventListener('change', (e) => {
      const f = e.target.files?.[0];
      if (f) {
        const r = new FileReader();
        r.onload = async () => {
          image = r.result;
          mount.querySelector('[data-la-prev-img]').src = image;
          mount.querySelector('[data-la-upload-txt]').textContent = 'Uploading image...';
          try {
            const sbRes = await S().uploadToSupabase(image, { folder: 'taaraa_os/assets', fileName: f.name });
            if (sbRes?.url) image = sbRes.url;
          } catch {}
          mount.querySelector('[data-la-prev-img]').src = image;
          mount.querySelector('[data-la-upload-txt]').textContent = 'Image selected & saved';
        };
        r.readAsDataURL(f);
      }
    });
    mount.querySelector('[data-la-draft]').addEventListener('click', () => save(false));
    pubBtn.addEventListener('click', () => save(true));
  }

  // =========================================================
  // Eye Store (/eye-store)
  // =========================================================
  function initEyeStore() {
    const mount = document.getElementById('eyestore-mount');
    if (!mount) return;
    const storeProducts = [
      {
        id: 'IBOX',
        name: 'RZMT iBox™',
        category: 'Smart Hardware',
        badge: 'Bestseller',
        badgeTheme: 'emerald',
        image: '/static/images/eye-ibox.jpg?v=20261209c',
        price: 2999,
        mrp: 3999,
        rating: '4.9',
        reviews: 128,
        description: 'Rugged weatherproof OOH telemetry & day-night verification unit with live LED status indicators.',
        specs: ['IP67 Weatherproof', 'Live LED Status', 'Easy Bolt Mount'],
        details: [
          ['Enclosure', 'IP67 Rugged Composite'],
          ['Connectivity', '4G LTE / Dual-Band'],
          ['Indicators', '3x High-Vis Cyan Status LEDs'],
          ['Warranty', '1 Year RZMT Replacement'],
        ],
      },
      {
        id: 'ITAG',
        name: 'RZMT iTag™',
        category: 'Asset Identity',
        badge: 'Popular',
        badgeTheme: 'blue',
        image: '/static/images/eye-itag.jpg?v=20261209c',
        price: 599,
        mrp: 799,
        rating: '4.8',
        reviews: 94,
        description: 'Heavy-duty bolt-mount RF digital identity tag engineered for billboards, unipoles, and transit assets.',
        specs: ['RF Signal Tag', 'Heavy Bolt Mount', 'All-Weather'],
        details: [
          ['Mounting', 'Dual Hex-Bolt Steel Anchors'],
          ['Material', 'UV-Stabilized Matte Polymer'],
          ['Detection', 'NFC + Long-Range RF'],
          ['Warranty', '1 Year RZMT Replacement'],
        ],
      },
      {
        id: 'ISTICKER',
        name: 'RZMT iSticker™',
        category: 'Verification Seal',
        badge: 'Essential',
        badgeTheme: 'amber',
        image: '/static/images/eye-isticker.jpg?v=20261209c',
        price: 299,
        mrp: 399,
        rating: '4.9',
        reviews: 210,
        description: 'High-contrast weather-resistant QR verification seal built for instant ProofRunner™ field scanning.',
        specs: ['Instant QR Scan', 'UV & Rain Proof', 'Tamper-Safe'],
        details: [
          ['Finish', 'Brushed Matte Anti-Glare'],
          ['Scan Engine', 'High-Density ProofRunner™ QR'],
          ['Adhesion', 'Industrial Outdoor Grade'],
          ['Warranty', 'Weatherproof Guarantee'],
        ],
      },
    ];
    const qty = {};
    let selectedCat = 'All';
    let addedFlash = '';

    const addToCart = (productId, amount) => {
      const curCart = S().getDemo().cart || {};
      S().updateDemo({ cart: { ...curCart, [productId]: (curCart[productId] || 0) + (amount || 1) } });
      addedFlash = productId;
      draw();
      setTimeout(() => {
        if (addedFlash === productId) {
          addedFlash = '';
          if (document.body.contains(mount)) draw();
        }
      }, 1200);
    };

    const openProductModal = (p) => {
      const disc = Math.round(((p.mrp - p.price) / p.mrp) * 100);
      let modalQty = qty[p.id] || 1;
      const renderBody = () => `
        <div class="detail-layout">
          <div style="background:#eceef0;border-radius:12px;padding:18px;display:flex;align-items:center;justify-content:center;border:1px solid #e2e8f0">
            <img src="${esc(p.image)}" alt="${esc(p.name)}" style="max-height:260px;width:100%;object-fit:contain;border-radius:8px" />
          </div>
          <div>
            <span class="eyebrow">${esc(p.category)} · ★ ${esc(p.rating)} (${p.reviews} reviews)</span>
            <h2 style="margin:6px 0 8px">${esc(p.name)}</h2>
            <p style="color:#475569;font-size:13px;line-height:1.5;margin-bottom:12px">${esc(p.description)}</p>
            <div class="ecom-price-row" style="margin-bottom:14px">
              <strong style="font-size:22px">${S().money(p.price)}</strong>
              <span class="ecom-mrp">${S().money(p.mrp)}</span>
              <span class="ecom-discount">${disc}% OFF</span>
            </div>
            <div class="review-list compact" style="margin-bottom:16px">
              ${p.details.map(([k, v]) => `<div><span>${esc(k)}</span><strong>${esc(v)}</strong></div>`).join('')}
            </div>
            <div class="ecom-actions">
              <div class="stepper">
                <button type="button" class="btn-ghost icon-button" data-pm-dec>−</button>
                <span data-pm-qty>${modalQty}</span>
                <button type="button" class="btn-ghost icon-button" data-pm-inc>+</button>
              </div>
              <button type="button" class="btn-outline" data-pm-add>${global.icon('shopping-cart', 15)} Add to Cart</button>
              <button type="button" class="btn-primary" data-pm-buy>Buy Now</button>
            </div>
          </div>
        </div>
      `;
      UI().showModal({
        title: p.name,
        wide: true,
        bodyHtml: renderBody(),
        onMount: (body, doClose) => {
          const bind = () => {
            body.querySelector('[data-pm-dec]').addEventListener('click', () => {
              modalQty = Math.max(1, modalQty - 1);
              body.querySelector('[data-pm-qty]').textContent = String(modalQty);
            });
            body.querySelector('[data-pm-inc]').addEventListener('click', () => {
              modalQty += 1;
              body.querySelector('[data-pm-qty]').textContent = String(modalQty);
            });
            body.querySelector('[data-pm-add]').addEventListener('click', () => {
              qty[p.id] = modalQty;
              addToCart(p.id, modalQty);
              doClose();
            });
            body.querySelector('[data-pm-buy]').addEventListener('click', () => {
              const curCart = S().getDemo().cart || {};
              S().updateDemo({ cart: { ...curCart, [p.id]: (curCart[p.id] || 0) + modalQty } });
              draw();
              openCheckoutModal();
            });
          };
          bind();
        },
      });
    };

    const openCartModal = () => {
      const data = S().getDemo();
      const cart = data.cart || {};
      const lines = storeProducts.filter((p) => cart[p.id]);
      const total = storeProducts.reduce((a, p) => a + p.price * (cart[p.id] || 0), 0);
      UI().showModal({
        title: 'Your Shopping Cart',
        bodyHtml: `
          <div class="cart-lines">
            ${
              lines.length
                ? lines
                    .map(
                      (p) => `
                  <div style="gap:10px">
                    <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1">
                      <img src="${esc(p.image)}" alt="${esc(p.name)}" class="ecom-cart-thumb" />
                      <div style="min-width:0">
                        <strong style="display:block;font-size:13px">${esc(p.name)}</strong>
                        <small style="color:#64748b">${S().money(p.price)} each</small>
                      </div>
                    </div>
                    <div class="stepper" style="height:30px">
                      <button type="button" class="btn-ghost icon-button" data-cart-dec="${p.id}">−</button>
                      <span style="min-width:22px">${cart[p.id]}</span>
                      <button type="button" class="btn-ghost icon-button" data-cart-inc="${p.id}">+</button>
                    </div>
                    <strong style="min-width:74px;text-align:right">${S().money(p.price * cart[p.id])}</strong>
                    <button type="button" class="btn-ghost icon-button" data-rm-cart="${p.id}" title="Remove">×</button>
                  </div>`
                    )
                    .join('')
                : '<p class="empty">Your cart is empty. Add hardware items to get started.</p>'
            }
          </div>
          ${lines.length ? '<div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;color:#047857;background:#ecfdf5;border:1px solid #a7f3d0;padding:8px 12px;border-radius:8px;margin-top:8px"><span>✓ Free Express Pan-India Dispatch</span><strong>Included</strong></div>' : ''}
          <div class="payment-total">Subtotal <strong>${S().money(total)}</strong></div>
          <div class="actions end">
            <button type="button" class="btn-outline" data-cart-cont>Continue Shopping</button>
            <button type="button" class="btn-primary" ${lines.length ? '' : 'disabled'} data-cart-checkout>Proceed to Checkout</button>
          </div>
        `,
        onMount: (body, doClose) => {
          body.querySelector('[data-cart-cont]').addEventListener('click', doClose);
          body.querySelectorAll('[data-cart-dec]').forEach((b) =>
            b.addEventListener('click', () => {
              const id = b.getAttribute('data-cart-dec');
              const nextCart = { ...(S().getDemo().cart || {}) };
              if ((nextCart[id] || 0) <= 1) delete nextCart[id];
              else nextCart[id] -= 1;
              S().updateDemo({ cart: nextCart });
              draw();
              openCartModal();
            })
          );
          body.querySelectorAll('[data-cart-inc]').forEach((b) =>
            b.addEventListener('click', () => {
              const id = b.getAttribute('data-cart-inc');
              const nextCart = { ...(S().getDemo().cart || {}) };
              nextCart[id] = (nextCart[id] || 0) + 1;
              S().updateDemo({ cart: nextCart });
              draw();
              openCartModal();
            })
          );
          body.querySelectorAll('[data-rm-cart]').forEach((b) =>
            b.addEventListener('click', () => {
              const nextCart = { ...(S().getDemo().cart || {}) };
              delete nextCart[b.getAttribute('data-rm-cart')];
              S().updateDemo({ cart: nextCart });
              draw();
              openCartModal();
            })
          );
          body.querySelector('[data-cart-checkout]')?.addEventListener('click', () => openCheckoutModal());
        },
      });
    };

    const openCheckoutModal = () => {
      const data = S().getDemo();
      const cart = data.cart || {};
      const lines = storeProducts.filter((p) => cart[p.id]);
      const total = storeProducts.reduce((a, p) => a + p.price * (cart[p.id] || 0), 0);
      const recv = { name: '', address: '', mobile: '', pincode: '' };
      let method = 'UPI';
      UI().showModal({
        title: 'Eye Store Checkout',
        bodyHtml: `
          <div class="cart-lines">${lines.map((p) => `<div><span>${esc(p.name)} × ${cart[p.id]}</span><strong>${S().money(p.price * cart[p.id])}</strong></div>`).join('')}</div>
          <div class="payment-total">Total Payable <strong>${S().money(total)}</strong></div>
          <div class="form-grid">
            <label class="field"><span>Receiver Name<b> *</b></span><input data-r-name required /></label>
            <label class="field"><span>Delivery Address<b> *</b></span><input data-r-addr required /></label>
            <label class="field"><span>Contact Number<b> *</b></span><input data-r-mob required /></label>
            <label class="field"><span>Pincode<b> *</b></span><input data-r-pin required /></label>
          </div>
          ${UI().renderPaymentChoicesHtml(method)}
          <div class="actions end">
            <button type="button" class="btn-outline" data-ck-cancel>Cancel</button>
            <button type="button" class="btn-primary" disabled data-ck-pay>Pay ${S().money(total)}</button>
          </div>
        `,
        onMount: (body, doClose) => {
          const payBtn = body.querySelector('[data-ck-pay]');
          const sync = () => {
            payBtn.disabled = !(recv.name && recv.address && recv.mobile && recv.pincode);
          };
          body.querySelector('[data-r-name]').addEventListener('input', (e) => { recv.name = e.target.value; sync(); });
          body.querySelector('[data-r-addr]').addEventListener('input', (e) => { recv.address = e.target.value; sync(); });
          body.querySelector('[data-r-mob]').addEventListener('input', (e) => { recv.mobile = e.target.value; sync(); });
          body.querySelector('[data-r-pin]').addEventListener('input', (e) => { recv.pincode = e.target.value; sync(); });
          UI().bindPaymentChoices(body, method, (m) => { method = m; });
          body.querySelector('[data-ck-cancel]').addEventListener('click', doClose);
          payBtn.addEventListener('click', () => {
            const order = {
              id: S().uid('ORD'),
              name: lines.map((p) => p.name).join(', '),
              code: lines.map((p) => p.id).join(', '),
              status: 'Paid (demo)',
              amount: S().money(total),
              date: new Date().toLocaleDateString('en-IN'),
              type: 'Product',
            };
            S().addDemoItem('orders', order);
            S().updateDemo({ cart: {} });
            draw();
            showOrderSuccess(order);
          });
        },
      });
    };

    const draw = () => {
      const data = S().getDemo();
      const cart = data.cart || {};
      const count = storeProducts.reduce((a, p) => a + (cart[p.id] || 0), 0);
      const cartSubtotal = storeProducts.reduce((a, p) => a + p.price * (cart[p.id] || 0), 0);
      const categories = ['All', ...storeProducts.map((p) => p.category)];
      const visibleProducts = selectedCat === 'All' ? storeProducts : storeProducts.filter((p) => p.category === selectedCat);

      mount.innerHTML = `
        <div class="store-banner eye-store-poster-banner" data-poster-zoom style="cursor:pointer" title="Click to enlarge poster">
          <img src="/static/images/eye-store-poster.jpg?v=20261209c" alt="RZMT Eye Store Collection — iBox™, iTag™ and iSticker™" />
        </div>
        <div class="ecom-toolbar">
          <div>
            <h2>Shop RZMT Hardware</h2>
            <p>Official OOH verification &amp; tracking hardware • Free pan-India dispatch</p>
          </div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">
            <div class="ecom-filter-pills">
              ${categories
                .map(
                  (c) => `<button type="button" class="ecom-filter-pill ${selectedCat === c ? 'active' : ''}" data-ecom-cat="${esc(c)}">${esc(c)}</button>`
                )
                .join('')}
            </div>
            <button type="button" class="btn-outline ecom-cart-btn" data-open-cart>
              ${global.icon('shopping-cart', 16)}
              <span>Cart${count > 0 ? ` (${count})` : ''}</span>
              ${cartSubtotal > 0 ? `<strong style="color:#003ba8;margin-left:2px">• ${S().money(cartSubtotal)}</strong>` : ''}
            </button>
          </div>
        </div>
        <div class="ecom-grid">
          ${visibleProducts
            .map((p) => {
              const disc = Math.round(((p.mrp - p.price) / p.mrp) * 100);
              const isAdded = addedFlash === p.id;
              return `
            <article class="ecom-card">
              <div class="ecom-img-stage">
                <img src="${esc(p.image)}" alt="${esc(p.name)}" data-quick-view="${p.id}" style="cursor:pointer" />
                <span class="ecom-badge-pill theme-${p.badgeTheme}">${esc(p.badge)}</span>
                <span class="ecom-stock-pill">● In Stock</span>
                <button type="button" class="ecom-quick-btn" data-quick-view="${p.id}" title="Quick View">${global.icon('maximize-2', 13)} Quick View</button>
              </div>
              <div class="ecom-body">
                <div class="ecom-meta-row">
                  <span class="eyebrow">${esc(p.category)}</span>
                  <span class="ecom-rating">★ ${esc(p.rating)} <small>(${p.reviews})</small></span>
                </div>
                <h3 data-quick-view="${p.id}" style="cursor:pointer">${esc(p.name)}</h3>
                <p>${esc(p.description)}</p>
                <div class="ecom-specs">
                  ${p.specs.map((sp) => `<span class="ecom-spec-chip">${esc(sp)}</span>`).join('')}
                </div>
                <div class="ecom-price-row">
                  <strong>${S().money(p.price)}</strong>
                  <span class="ecom-mrp">${S().money(p.mrp)}</span>
                  <span class="ecom-discount">${disc}% OFF</span>
                  <small style="margin-left:auto;color:#64748b;font-size:10.5px">Incl. GST</small>
                </div>
                <div class="ecom-actions">
                  <div class="stepper">
                    <button type="button" class="btn-ghost icon-button" data-dec="${p.id}">−</button>
                    <span>${qty[p.id] || 1}</span>
                    <button type="button" class="btn-ghost icon-button" data-inc="${p.id}">+</button>
                  </div>
                  <button type="button" class="${isAdded ? 'btn-primary' : 'btn-outline'}" style="${isAdded ? 'background:#059669;border-color:#059669;color:#fff;flex:1' : 'flex:1'}" data-add-cart="${p.id}">
                    ${isAdded ? `${global.icon('check', 14)} Added` : `${global.icon('shopping-cart', 14)} Add to Cart`}
                  </button>
                  <button type="button" class="btn-primary" data-buy-now="${p.id}">Buy Now</button>
                </div>
              </div>
            </article>`;
            })
            .join('')}
        </div>
        ${
          (data.orders || []).length
            ? `<section class="panel" style="margin-top:24px">
                <div class="panel-top">
                  <div><span class="eyebrow">ORDER HISTORY</span><h3>Saved Orders (${data.orders.length})</h3></div>
                </div>
                <div class="review-list">
                  ${(data.orders || [])
                    .map(
                      (o) => `<div><span><strong>${esc(o.name)}</strong> · ${esc(o.code || o.id)} · ${esc(o.date || '')}</span><strong>${esc(o.amount)} · ${esc(o.status || 'Paid')}</strong></div>`
                    )
                    .join('')}
                </div>
              </section>`
            : ''
        }
      `;
      global.refreshIcons(mount);
      mount.querySelector('[data-poster-zoom]')?.addEventListener('click', () => {
        UI().showLightbox('/static/images/eye-store-poster.jpg?v=20261209c', 'RZMT Eye Store Collection', 'iBox™ • iTag™ • iSticker™', 'Official OOH verification & tracking hardware lineup');
      });
      mount.querySelectorAll('[data-ecom-cat]').forEach((b) =>
        b.addEventListener('click', () => {
          selectedCat = b.getAttribute('data-ecom-cat');
          draw();
        })
      );
      mount.querySelector('[data-open-cart]').addEventListener('click', openCartModal);
      mount.querySelectorAll('[data-quick-view]').forEach((el) =>
        el.addEventListener('click', () => {
          const item = storeProducts.find((x) => x.id === el.getAttribute('data-quick-view'));
          if (item) openProductModal(item);
        })
      );
      mount.querySelectorAll('[data-dec]').forEach((b) =>
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-dec');
          qty[id] = Math.max(1, (qty[id] || 1) - 1);
          draw();
        })
      );
      mount.querySelectorAll('[data-inc]').forEach((b) =>
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-inc');
          qty[id] = (qty[id] || 1) + 1;
          draw();
        })
      );
      mount.querySelectorAll('[data-add-cart]').forEach((b) =>
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-add-cart');
          addToCart(id, qty[id] || 1);
        })
      );
      mount.querySelectorAll('[data-buy-now]').forEach((b) =>
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-buy-now');
          const curCart = S().getDemo().cart || {};
          S().updateDemo({ cart: { ...curCart, [id]: (curCart[id] || 0) + (qty[id] || 1) } });
          draw();
          openCheckoutModal();
        })
      );
    };
    window.addEventListener('taaraa_db_hydrated', draw);
    window.addEventListener('taaraa_demo_update', draw);
    draw();
  }

  function initMediaBazaar() {
    const bzSearchEl = document.getElementById('bazaar-google-search');
    if (bzSearchEl) {
      UI().mountGlobalSearch(bzSearchEl, {
        variant: 'google',
        placeholder: 'Search Media Bazaar — OOH Yard, Eye Store, Reboard, studios or assets',
        chips: [
          { label: 'OOH Ad Exchange', icon: 'megaphone', to: '/ooh-ad-exchange' },
          { label: 'Taara Franchise', icon: 'store', to: '/ooh-ad-exchange?tab=Taara+Franchise' },
          { label: 'Reboard', icon: 'map-pinned', to: '/ooh-bazaar' },
          { label: 'Eye Store', icon: 'eye', to: '/eye-store' },
        ],
      });
    }
    const grid = document.querySelector('[data-media-bazaar-grid]');
    if (!grid) return;
    bindBazaarFeatureTriggers(grid);
  }

  document.addEventListener('DOMContentLoaded', () => {
    initHome();
    initMediaBazaar();
    initPartners();
    initBazaar();
    initListAsset();
    initEyeStore();
  });
})(window);
