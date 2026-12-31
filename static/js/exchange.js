/* TAARAA OS OOH Ad Exchange, Campaign Review & Campaign Monitor */
(function (global) {
  const S = () => global.TaaraaStore;
  const UI = () => global.TaaraaUI;
  const esc = (v) => S().escapeHtml(v);

  const BILLBOARD_SVG = '/static/images/reboard-billboard.jpg?v=20261209d';
  const resolveAssetImg = (img) => (img && !String(img).includes('data:image/svg+xml') ? img : BILLBOARD_SVG);

  // =========================================================
  // OOH Ad Exchange (/ooh-ad-exchange)
  // =========================================================
  function initExchange() {
    const mount = document.getElementById('exchange-mount');
    if (!mount) return;
    const exchangeTabs = ['Brands', 'Brand Acceptance', 'Create Campaign', 'Approval Status', 'In-Live Campaign', 'Completed', 'Taara Franchise'];
    const exchangeTabIcons = {
      Brands: 'building-2',
      'Brand Acceptance': 'badge-check',
      'Create Campaign': 'file-plus',
      'Approval Status': 'clock',
      'In-Live Campaign': 'radio',
      Completed: 'check-circle-2',
      'Taara Franchise': 'store',
    };
    const brandFields = [
      { label: 'Brand Name', name: 'name' },
      { label: 'Email Address', name: 'email', type: 'email' },
      { label: 'GST Number', name: 'gst' },
      { label: 'Contact Person', name: 'contact' },
      { label: 'Phone Number', name: 'phone', type: 'tel' },
    ];

    const readTabFromUrl = () => {
      try {
        const sp = new URLSearchParams(window.location.search || '');
        const raw = (sp.get('tab') || '').trim();
        if (exchangeTabs.includes(raw)) return raw;
      } catch {}
      return 'Brands';
    };

    let tab = readTabFromUrl();
    let editingId = '';
    let search = '';
    let brandStatusFilter = 'All';
    let expanded = '';
    let formError = '';
    let savingCampaign = false;
    let selectedAssets = [];
    let selectedPartners = [];
    let form = {
      agency: '',
      name: '',
      brand: '',
      location: '',
      channel: '',
      start: '',
      end: '',
      budget: '',
      notify: 'Email',
      creative: '',
      creativeUrl: '',
      creativeDataUrl: '',
      logisticsRecurring: false,
      proofRunnerRecurring: false,
    };
    let livePricing = null;
    let pricingLoading = false;
    let pricingReqSeq = 0;

    const renderPricingBreakdownHtml = () => {
      if (!selectedAssets.length) {
        return `
          <div class="pricing-engine-card is-empty">
            <div class="pricing-engine-head">
              <div>
                <strong>${global.icon('calculator', 16)} Campaign Cost Summary</strong>
                <small>Select one or more OOH assets and optional delivery partners to calculate campaign charges.</small>
              </div>
            </div>
          </div>
        `;
      }
      if (pricingLoading && !livePricing) {
        return `
          <div class="pricing-engine-card is-loading">
            <div class="pricing-engine-head">
              <strong>${global.icon('loader-2', 16)} Calculating campaign costs...</strong>
              <span class="auto-calc-pill">Syncing</span>
            </div>
          </div>
        `;
      }
      if (!livePricing) return '';

      const errs = Array.isArray(livePricing.errors) ? livePricing.errors : [];
      const warns = Array.isArray(livePricing.warnings) ? livePricing.warnings : [];
      const days = livePricing.campaignDays || 1;
      const assetsB = Array.isArray(livePricing.assetsBreakdown) ? livePricing.assetsBreakdown : [];
      const sb = livePricing.stakeholderBreakdown || {};
      const totals = livePricing.totals || {};

      const stakeholderRows = [];
      if (sb.assetOwner) {
        stakeholderRows.push({
          role: 'OOH Asset Owner',
          name: `${sb.assetOwner.assetCount} selected asset${sb.assetOwner.assetCount === 1 ? '' : 's'}`,
          basis: `${Number(sb.assetOwner.totalAreaSqFt || 0).toFixed(2)} Sq. Ft. (${Number(sb.assetOwner.totalAreaSqM || 0).toFixed(2)} Sq. M.) × ${days} day${days === 1 ? '' : 's'}`,
          daily: `${S().money(sb.assetOwner.costPerDay)}/day`,
          total: sb.assetOwner.totalCost,
        });
      }
      ['printer', 'fabricator', 'installer'].forEach((k) => {
        const row = sb[k];
        if (!row) return;
        stakeholderRows.push({
          role: row.role,
          name: row.name,
          basis: row.formula || `${S().money(row.pricingRate)} · ${row.pricingUnitLabel}`,
          daily: `${S().money(row.costPerDay)}/day`,
          total: row.totalCost,
        });
      });
      if (sb.logistics) {
        const legsHtml = (sb.logistics.legs || [])
          .map(
            (l) =>
              `<div class="pr-leg-row"><span>${esc(l.from)} → ${esc(l.to)}</span><strong>${Number(l.distanceKm || 0).toFixed(2)} KM</strong></div>`
          )
          .join('');
        stakeholderRows.push({
          role: 'Logistics Provider',
          name: sb.logistics.name,
          basis: `${sb.logistics.formula || ''}`,
          daily: `${Number(sb.logistics.distanceKm || 0).toFixed(2)} KM (${sb.logistics.routingSource === 'osrm_driving_route' ? 'Road Route' : 'Est. Road'})`,
          total: sb.logistics.totalCost,
          extraHtml: `
            <label class="pricing-rec-toggle">
              <input type="checkbox" data-cf-log-rec ${form.logisticsRecurring ? 'checked' : ''} />
              <span>Recurring daily service (multiply by ${days} campaign day${days === 1 ? '' : 's'})</span>
            </label>
            ${legsHtml ? `<div class="pr-route-legs-list" style="margin-top:6px">${legsHtml}</div>` : ''}
          `,
        });
      }
      if (sb.proofRunner) {
        const prLegsHtml = (sb.proofRunner.legs || [])
          .map(
            (l) =>
              `<div class="pr-leg-row"><span>${esc(l.from)} → ${esc(l.to)}</span><strong>${Number(l.distanceKm || 0).toFixed(2)} KM</strong></div>`
          )
          .join('');
        stakeholderRows.push({
          role: 'Proof Runner',
          name: sb.proofRunner.name,
          basis: `${sb.proofRunner.formula || ''}`,
          daily: `${Number(sb.proofRunner.distanceKm || 0).toFixed(2)} KM (Independent Route)`,
          total: sb.proofRunner.totalCost,
          extraHtml: `
            <label class="pricing-rec-toggle">
              <input type="checkbox" data-cf-pr-rec ${form.proofRunnerRecurring ? 'checked' : ''} />
              <span>Recurring daily audit route (multiply by ${days} campaign day${days === 1 ? '' : 's'})</span>
            </label>
            ${prLegsHtml ? `<div class="pr-route-legs-list" style="margin-top:6px">${prLegsHtml}</div>` : ''}
          `,
        });
      }

      return `
        <div class="pricing-engine-card">
          <div class="pricing-engine-head">
            <div>
              <strong>${global.icon('calculator', 16)} Campaign Cost Breakdown</strong>
              <small>${days} campaign day${days === 1 ? '' : 's'}</small>
            </div>
            <span class="auto-calc-pill">${pricingLoading ? 'Recalculating...' : livePricing.success ? 'Verified ✓' : 'Action Needed'}</span>
          </div>

          ${
            errs.length
              ? `<div class="pricing-validation-box is-error">
                  <strong>${global.icon('alert-triangle', 15)} Pricing Validation Required</strong>
                  <ul>${errs.map((er) => `<li>${esc(er)}</li>`).join('')}</ul>
                </div>`
              : ''
          }
          ${
            warns.length
              ? `<div class="pricing-validation-box is-warn">
                  <ul>${warns.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>
                </div>`
              : ''
          }

          ${
            assetsB.length
              ? `<div class="pricing-subtable-wrap">
                  <div class="pricing-subtable-title">Selected OOH Assets (${assetsB.length})</div>
                  <table class="pricing-breakdown-table">
                    <thead>
                      <tr>
                        <th>Asset &amp; Location</th>
                        <th>Dimensions &amp; Area</th>
                        <th>Asset Rate</th>
                        <th>Daily Cost</th>
                        <th>Total (${days}d)</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${assetsB
                        .map(
                          (a) => `
                        <tr>
                          <td>
                            <strong>${esc(a.name)}</strong>
                            <small>${esc(a.location)}${a.latitude != null && a.longitude != null ? ` · GPS ${Number(a.latitude).toFixed(4)}, ${Number(a.longitude).toFixed(4)}` : ' · GPS Missing'}</small>
                          </td>
                          <td>
                            <strong>${esc(a.areaDisplay)}</strong>
                            <small>${Number(a.totalAreaSqFt || 0).toFixed(2)} Sq. Ft. · ${Number(a.totalAreaSqM || 0).toFixed(2)} Sq. M.</small>
                          </td>
                          <td><span class="rate-unit-badge">${S().money(a.assetOwnerRate)} ${esc(a.assetOwnerUnitLabel || '')}</span></td>
                          <td>${S().money(a.assetCostPerDay)}</td>
                          <td><strong>${S().money(a.assetTotalCost)}</strong></td>
                        </tr>`
                        )
                        .join('')}
                    </tbody>
                  </table>
                </div>`
              : ''
          }

          ${
            stakeholderRows.length
              ? `<div class="pricing-subtable-wrap">
                  <div class="pricing-subtable-title">Stakeholder Cost Summary</div>
                  <table class="pricing-breakdown-table">
                    <thead>
                      <tr>
                        <th>Stakeholder</th>
                        <th>Calculation Basis</th>
                        <th>Rate / Route</th>
                        <th>Total Charge</th>
                      </tr>
                    </thead>
                    <tbody>
                      ${stakeholderRows
                        .map(
                          (r) => `
                        <tr>
                          <td><strong>${esc(r.role)}</strong><small>${esc(r.name)}</small></td>
                          <td>
                            <span>${esc(r.basis)}</span>
                            ${r.extraHtml || ''}
                          </td>
                          <td><small>${esc(r.daily)}</small></td>
                          <td><strong>${S().money(r.total)}</strong></td>
                        </tr>`
                        )
                        .join('')}
                    </tbody>
                    <tfoot>
                      <tr>
                        <td colspan="3"><strong>Grand Total (Net Campaign Cost)</strong></td>
                        <td><strong>${S().money(totals.grandTotal || 0)}</strong></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>`
              : ''
          }
        </div>
      `;
    };

    const bindPricingToggles = () => {
      mount.querySelector('[data-cf-log-rec]')?.addEventListener('change', (e) => {
        form.logisticsRecurring = Boolean(e.target.checked);
        refreshBackendPricing();
      });
      mount.querySelector('[data-cf-pr-rec]')?.addEventListener('change', (e) => {
        form.proofRunnerRecurring = Boolean(e.target.checked);
        refreshBackendPricing();
      });
    };

    const updatePricingDom = () => {
      if (tab !== 'Create Campaign') return;
      const box = mount.querySelector('[data-pricing-breakdown-mount]');
      if (box) {
        box.innerHTML = renderPricingBreakdownHtml();
        global.refreshIcons(box);
        bindPricingToggles();
      }
      const totals = livePricing?.totals || {};
      const grandTotal = livePricing?.success ? Number(totals.grandTotal || 0) : 0;
      const bEl = mount.querySelector('[data-cf-budget]');
      const hEl = mount.querySelector('[data-cf-hint]');
      if (bEl) bEl.value = grandTotal > 0 ? S().money(grandTotal) : '';
      if (hEl) {
        if (!selectedAssets.length) {
          hEl.textContent = 'Select OOH assets & delivery partners to calculate';
        } else if (pricingLoading) {
          hEl.textContent = 'Calculating...';
        } else if (livePricing?.success) {
          hEl.textContent = `${livePricing.campaignDays} day${livePricing.campaignDays === 1 ? '' : 's'} · Assets ${S().money(totals.assetCost || 0)} + Partners ${S().money(grandTotal - Number(totals.assetCost || 0))}`;
        } else {
          hEl.textContent = (livePricing?.errors && livePricing.errors[0]) || 'Fix validation errors below';
        }
      }
      const pNet = mount.querySelector('[data-p-net]');
      const pFee = mount.querySelector('[data-p-fee]');
      const pGst = mount.querySelector('[data-p-gst]');
      const pTot = mount.querySelector('[data-p-tot]');
      if (pNet) pNet.textContent = S().money(livePricing?.success ? totals.grandTotal || 0 : 0);
      if (pFee) pFee.textContent = S().money(livePricing?.success ? totals.platformFee || 0 : 0);
      if (pGst) pGst.textContent = S().money(livePricing?.success ? totals.gstAmount || 0 : 0);
      if (pTot) pTot.textContent = S().money(livePricing?.success ? totals.brandTotalPayable || 0 : 0);
      const subBtn = mount.querySelector('[data-camp-submit]');
      if (subBtn && !savingCampaign) {
        subBtn.disabled = pricingLoading || (selectedAssets.length > 0 && livePricing && !livePricing.success);
      }
    };

    const refreshBackendPricing = async () => {
      if (!selectedAssets.length) {
        pricingReqSeq += 1;
        livePricing = null;
        pricingLoading = false;
        updatePricingDom();
        return null;
      }
      const seq = ++pricingReqSeq;
      pricingLoading = true;
      updatePricingDom();
      const res = await S().calculateCampaignPricingBackend({
        assetIds: selectedAssets,
        partnerIds: selectedPartners,
        startDate: form.start,
        endDate: form.end,
        logisticsRecurring: Boolean(form.logisticsRecurring),
        proofRunnerRecurring: Boolean(form.proofRunnerRecurring),
      });
      if (seq !== pricingReqSeq) return null;
      livePricing = res;
      pricingLoading = false;
      updatePricingDom();
      return res;
    };

    const openBrandModal = (brandItem, modalOpts) => {
      const data = S().getDemo();
      const agencies = S().getAgencies ? S().getAgencies() : (data.agencies || []);
      const defaultAgency = (modalOpts && modalOpts.preselectedAgency) || (brandItem && brandItem.agency) || (agencies[0] && agencies[0].name) || data.agency.name || '';
      const initial = brandItem || { agency: defaultAgency };
      const agencyNames = agencies.map((a) => a.name);
      const extraAgencyOpt = initial.agency && !agencyNames.includes(initial.agency) ? [{ name: initial.agency, nizamId: '' }] : [];
      const currentAgOpt = data.agency?.name && !agencyNames.includes(data.agency.name) && data.agency.name !== initial.agency
        ? [{ name: data.agency.name, nizamId: data.agency.code || '' }]
        : [];
      const allAgencyOpts = [...agencies, ...currentAgOpt, ...extraAgencyOpt];
      UI().showModal({
        title: brandItem ? 'Edit Brand' : 'Create Brand',
        bodyHtml: `
          <form data-brand-form>
            <div class="form-grid">
              <label class="field">
                <span>Associated Agency</span>
                <select name="agency">
                  <option value="">Select agency (optional)</option>
                  ${allAgencyOpts
                    .map(
                      (a) => `<option value="${esc(a.name)}" ${initial.agency === a.name ? 'selected' : ''}>${esc(a.name)}${a.nizamId ? ` (${esc(a.nizamId)})` : ''}</option>`
                    )
                    .join('')}
                </select>
              </label>
              ${brandFields
                .map(
                  (f) => `<label class="field"><span>${esc(f.label)}<b> *</b></span><input name="${esc(f.name)}" type="${esc(f.type || 'text')}" value="${esc(initial[f.name] || '')}" required /></label>`
                )
                .join('')}
            </div>
            <div class="actions end">
              <button type="button" class="btn-outline" data-bm-cancel>Cancel</button>
              <button type="submit" class="btn-primary">${brandItem ? 'Save Brand' : 'Add Brand'}</button>
            </div>
          </form>
        `,
        onMount: (body, doClose) => {
          body.querySelector('[data-bm-cancel]').addEventListener('click', doClose);
          body.querySelector('[data-brand-form]').addEventListener('submit', (e) => {
            e.preventDefault();
            const v = Object.fromEntries(new FormData(e.target).entries());
            const cur = S().getDemo();
            const nowIso = new Date().toISOString();
            let savedBrand = null;
            if (brandItem) {
              savedBrand = { ...brandItem, ...v, updatedAt: nowIso };
              S().updateDemo({ brands: cur.brands.map((b) => (b.id === brandItem.id ? savedBrand : b)) });
            } else {
              savedBrand = { ...v, id: S().uid('BR'), status: 'Pending', createdAt: nowIso, updatedAt: nowIso };
              S().addDemoItem('brands', savedBrand);
            }
            if (modalOpts && typeof modalOpts.onSaved === 'function') {
              modalOpts.onSaved(savedBrand);
            }
            doClose();
            draw();
            if (brandItem) {
              UI().showSuccessModal({
                title: 'Success',
                description: 'Brand updated successfully.',
              });
            } else {
              UI().showSuccessModal({
                title: 'Brand Created — Pending Acceptance',
                description: `Brand "${savedBrand.name}" was created and sent to OOH Ad Exchange → Brand Acceptance for approval.`,
                buttonsHtml: `<button type="button" class="btn-outline" data-success-done>Done</button><button type="button" class="btn-primary" data-go-brand-accept>Go to Brand Acceptance →</button>`,
                onMount: (mBody, mClose) => {
                  mBody.querySelector('[data-go-brand-accept]')?.addEventListener('click', () => {
                    mClose();
                    tab = 'Brand Acceptance';
                    brandStatusFilter = 'Pending';
                    search = '';
                    draw();
                  });
                },
              });
            }
          });
        },
      });
    };

    const openAssetPicker = () => {
      let filter = 'All';
      let q = '';
      const renderPicker = (body, doClose) => {
        const data = S().getDemo();
        const items = (data.assets || []).filter(
          (a) =>
            (filter === 'All' || a.type === filter || (filter === 'Billboard' && String(a.type || '').includes('Billboard'))) &&
            `${a.name} ${a.location} ${a.id}`.toLowerCase().includes(q.toLowerCase())
        );
        body.innerHTML = `
          <div class="tabs">${['All', 'Billboard', 'Unipole', 'Digital OOH', 'Transit', 'Gantry', 'Bus Shelter', 'Mall LED'].map((t) => `<button type="button" class="${t === filter ? 'tab active' : 'tab'}" data-ap-tab="${t}">${t}</button>`).join('')}</div>
          <div class="search-field" style="margin-bottom:10px">${global.icon('search', 16)}<input value="${esc(q)}" placeholder="Search inventory or location" data-ap-search /></div>
          <div class="picker-list">
            ${items
              .map(
                (a) => `<div class="picker-item">
                <img src="${esc(resolveAssetImg(a.image))}" alt="${esc(a.name)}" />
                <div><strong>${esc(a.name)}</strong><small>${esc(a.id)} · ${esc(a.location)} · ${esc(a.area)}${a.totalAreaSqFt ? ` (${Number(a.totalAreaSqFt).toFixed(0)} Sq. Ft.)` : ''}${a.latitude != null && a.longitude != null ? ' · GPS ✓' : ' · GPS Missing'}</small></div>
                <b>${esc(a.rate)}</b>
                <button type="button" class="${selectedAssets.includes(a.id) ? 'btn-outline btn-sm' : 'btn-primary btn-sm'}" data-ap-pick="${esc(a.id)}">${selectedAssets.includes(a.id) ? 'Remove' : '+ Add'}</button>
              </div>`
              )
              .join('')}
          </div>
          <div class="actions end"><button type="button" class="btn-primary" data-ap-done>Done · ${selectedAssets.length} selected</button></div>
        `;
        global.refreshIcons(body);
        body.querySelectorAll('[data-ap-tab]').forEach((b) => b.addEventListener('click', () => { filter = b.getAttribute('data-ap-tab'); renderPicker(body, doClose); }));
        const inp = body.querySelector('[data-ap-search]');
        inp.addEventListener('input', () => {
          q = inp.value;
          renderPicker(body, doClose);
          const ni = body.querySelector('[data-ap-search]');
          ni?.focus();
          ni?.setSelectionRange(q.length, q.length);
        });
        body.querySelectorAll('[data-ap-pick]').forEach((b) =>
          b.addEventListener('click', () => {
            const id = b.getAttribute('data-ap-pick');
            selectedAssets = selectedAssets.includes(id) ? selectedAssets.filter((x) => x !== id) : [...selectedAssets, id];
            renderPicker(body, doClose);
          })
        );
        body.querySelector('[data-ap-done]').addEventListener('click', () => {
          doClose();
          draw();
          refreshBackendPricing();
        });
      };
      UI().showModal({ title: 'Select Asset', wide: true, bodyHtml: '', onMount: renderPicker });
    };

    const openParticipantPicker = () => {
      let pTab = 'Fabricators';
      let q = '';
      const renderPicker = (body, doClose) => {
        const data = S().getDemo();
        const items = (data.partners || []).filter(
          (p) => p.category === pTab && `${p.name} ${p.location}`.toLowerCase().includes(q.toLowerCase())
        );
        body.innerHTML = `
          <div class="tabs">${['Fabricators', 'Printers', 'Logistics', 'Installers', 'Proof Runners'].map((t) => `<button type="button" class="${t === pTab ? 'tab active' : 'tab'}" data-pp-tab="${t}">${t}</button>`).join('')}</div>
          <p class="hint" style="margin:0 0 8px">Select one partner per stakeholder role (duplicate role charges are automatically prevented).</p>
          <div class="search-field" style="margin-bottom:10px">${global.icon('search', 16)}<input value="${esc(q)}" placeholder="Search by participant name or location" data-pp-search /></div>
          <div class="picker-list">
            ${items
              .map(
                (p) => `<div class="picker-item">
                <span class="avatar">${esc((p.name || 'P')[0])}</span>
                <div><strong>${esc(p.name)}</strong><small>${esc(p.location)} · ${esc(p.service || p.category)}${(p.category === 'Logistics' || p.category === 'Proof Runners') ? (p.latitude != null && p.longitude != null ? ' · GPS ✓' : ' · GPS Missing') : ''}</small></div>
                <b>${esc(p.rate)}</b>
                <button type="button" class="${selectedPartners.includes(p.id) ? 'btn-outline btn-sm' : 'btn-primary btn-sm'}" data-pp-pick="${esc(p.id)}">${selectedPartners.includes(p.id) ? 'Remove' : 'Select'}</button>
              </div>`
              )
              .join('')}
          </div>
          <div class="actions end"><button type="button" class="btn-primary" data-pp-done>Done · ${selectedPartners.length} selected</button></div>
        `;
        global.refreshIcons(body);
        body.querySelectorAll('[data-pp-tab]').forEach((b) => b.addEventListener('click', () => { pTab = b.getAttribute('data-pp-tab'); renderPicker(body, doClose); }));
        const inp = body.querySelector('[data-pp-search]');
        inp.addEventListener('input', () => {
          q = inp.value;
          renderPicker(body, doClose);
          const ni = body.querySelector('[data-pp-search]');
          ni?.focus();
          ni?.setSelectionRange(q.length, q.length);
        });
        body.querySelectorAll('[data-pp-pick]').forEach((b) =>
          b.addEventListener('click', () => {
            const id = b.getAttribute('data-pp-pick');
            if (selectedPartners.includes(id)) {
              selectedPartners = selectedPartners.filter((x) => x !== id);
            } else {
              const allP = S().getDemo().partners || [];
              const picked = allP.find((x) => x.id === id);
              // Enforce single selection per stakeholder category to prevent duplicate charges
              const sameCatIds = new Set(allP.filter((x) => picked && x.category === picked.category).map((x) => x.id));
              selectedPartners = [...selectedPartners.filter((x) => !sameCatIds.has(x)), id];
            }
            renderPicker(body, doClose);
          })
        );
        body.querySelector('[data-pp-done]').addEventListener('click', () => {
          doClose();
          draw();
          refreshBackendPricing();
        });
      };
      UI().showModal({ title: 'Select Participants', wide: true, bodyHtml: '', onMount: renderPicker });
    };

    const DEFAULT_FRANCHISE_TERRITORIES = [
      { code: 'TFR-CHN-01', city: 'Chennai', zone: 'Chennai Metro Hub', tier: 'Zonal Master', boards: '180+ Sites', investment: '₹12L – ₹18L', availability: 'Open' },
      { code: 'TFR-BLR-02', city: 'Bengaluru', zone: 'Bengaluru Corridor', tier: 'Zonal Master', boards: '210+ Sites', investment: '₹15L – ₹22L', availability: 'Limited Slots' },
      { code: 'TFR-HYD-03', city: 'Hyderabad', zone: 'Hyderabad Tech Belt', tier: 'City Partner', boards: '140+ Sites', investment: '₹9L – ₹14L', availability: 'Open' },
      { code: 'TFR-MUM-04', city: 'Mumbai', zone: 'Mumbai Western Express', tier: 'Zonal Master', boards: '260+ Sites', investment: '₹20L – ₹30L', availability: 'Limited Slots' },
      { code: 'TFR-CBE-05', city: 'Coimbatore', zone: 'Coimbatore Industrial', tier: 'District Hub', boards: '95+ Sites', investment: '₹6L – ₹10L', availability: 'Open' },
      { code: 'TFR-MDU-06', city: 'Madurai', zone: 'Madurai South Zone', tier: 'District Hub', boards: '75+ Sites', investment: '₹5L – ₹8L', availability: 'Open' },
    ];

    const openFranchiseModal = (prefillCity = '') => {
      UI().showModal({
        title: 'Apply for Taara Franchise',
        wide: true,
        bodyHtml: `
          <form data-franchise-form>
            <div class="form-grid">
              <label class="field"><span>Applicant Name<b> *</b></span><input name="applicant" required placeholder="Full name" /></label>
              <label class="field"><span>Company / Agency Name<b> *</b></span><input name="company" required placeholder="e.g. Skyline Media Works" /></label>
              <label class="field"><span>City / Territory<b> *</b></span><input name="city" required value="${esc(prefillCity)}" placeholder="e.g. Chennai" /></label>
              <label class="field"><span>Franchise Model<b> *</b></span>
                <select name="tier" required>
                  <option value="City Partner">City Partner</option>
                  <option value="Zonal Master">Zonal Master</option>
                  <option value="District Hub">District Hub</option>
                </select>
              </label>
              <label class="field"><span>Phone Number<b> *</b></span><input name="phone" type="tel" required placeholder="+91 98765 43210" /></label>
              <label class="field"><span>Email Address<b> *</b></span><input name="email" type="email" required placeholder="partner@company.com" /></label>
            </div>
            <label class="field" style="margin-top:10px"><span>Notes / Existing OOH Experience</span><textarea name="notes" rows="3" placeholder="Share current sites, team capacity, or preferred launch timeline (optional)"></textarea></label>
            <div class="actions end">
              <button type="button" class="btn-outline" data-cancel-franchise>Cancel</button>
              <button type="submit" class="btn-primary">${global.icon('check', 15)} Submit Application</button>
            </div>
          </form>
        `,
        onMount: (body, doClose) => {
          body.querySelector('[data-cancel-franchise]')?.addEventListener('click', doClose);
          body.querySelector('[data-franchise-form]')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const v = Object.fromEntries(new FormData(e.target).entries());
            const rand = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)).toUpperCase().slice(0, 6);
            const entry = {
              id: `TFR-${rand}`,
              applicant: (v.applicant || '').trim(),
              company: (v.company || '').trim(),
              city: (v.city || '').trim(),
              tier: v.tier || 'City Partner',
              phone: (v.phone || '').trim(),
              email: (v.email || '').trim(),
              notes: (v.notes || '').trim(),
              status: 'Pending Review',
              createdAt: new Date().toISOString(),
            };
            const cur = S().getDemo();
            S().updateDemo({ franchises: [entry, ...(cur.franchises || [])] });
            doClose();
            draw();
            UI().showSuccessModal({
              title: 'Franchise Application Submitted',
              description: `${entry.company} (${entry.city}) has been registered for review. Reference ID: ${entry.id}.`,
            });
          });
        },
      });
    };

    const openReportModal = (report) => {
      const pipe = S().getPipelineState();
      const reportImg =
        report.creativeUrl ||
        pipe.stages?.completed?.finalBillboardPhoto ||
        pipe.stages?.installing?.handoverPhoto ||
        pipe.stages?.campaign?.proofPhoto ||
        pipe.creative?.imageUrl ||
        BILLBOARD_SVG;
      UI().showModal({
        title: 'Campaign Completion Report',
        wide: true,
        bodyHtml: `
          <div class="report-head">
            <div>
              <span class="eyebrow">VERIFIED CAMPAIGN</span>
              <h2>${esc(report.name)}</h2>
              <small class="job-code">Job Code: ${esc(S().campaignJobCode(report))}</small>
              <p>${esc(report.brand)} · ${esc(report.location)}</p>
            </div>
            ${global.icon('shield-check', 40)}
          </div>
          <div class="summary-grid">
            <div><small>Campaign ID</small><strong>${esc(report.id)}</strong></div>
            <div><small>Duration</small><strong>${esc(report.start)} to ${esc(report.end)}</strong></div>
            <div><small>Completion</small><strong>100% verified</strong></div>
          </div>
          <div class="proof-card">
            <img src="${esc(reportImg)}" alt="Verified campaign proof" />
            <div><strong>Final installation proof</strong><small>Location verified · Completion recorded · Live evidence</small><span class="status status-completed">Completed</span></div>
          </div>
          <div class="actions end">
            <button type="button" class="btn-outline" data-dl-report>${global.icon('download', 15)} Download Report</button>
            <button type="button" class="btn-primary" data-close-report>Done</button>
          </div>
        `,
        onMount: (body, doClose) => {
          body.querySelector('[data-close-report]').addEventListener('click', doClose);
          body.querySelector('[data-dl-report]').addEventListener('click', () => {
            const text = `TAARAA OS Campaign Report\n${report.name}\nJob Code: ${S().campaignJobCode(report)}\nCampaign: ${report.id}\nBrand: ${report.brand}\nStatus: Completed and verified\nDemo report only`;
            const a = document.createElement('a');
            a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
            a.download = `${report.id}-report.txt`;
            a.click();
            URL.revokeObjectURL(a.href);
          });
        },
      });
    };

    const draw = () => {
      const data = S().getDemo();
      const q = search.toLowerCase();
      const lpTotals = livePricing?.success ? (livePricing.totals || {}) : {};
      const autoBudget = Number(lpTotals.grandTotal || 0);

      let bodyHtml = '';
      if (tab === 'Brands') {
        const list = (data.brands || []).filter((b) => Object.values(b).join(' ').toLowerCase().includes(q));
        bodyHtml = `
          <section class="workspace">
            <div class="toolbar">
              <div class="search-field">${global.icon('search', 16)}<input value="${esc(search)}" placeholder="Search by brand name" data-ex-search /></div>
              <button type="button" class="btn-primary" data-create-brand>${global.icon('plus', 16)} Create Brand</button>
            </div>
            <div class="table-scroll">
              <table>
                <thead><tr><th>Brand</th><th>Contact person</th><th>Email address</th><th>Phone</th><th>GST number</th><th>Agency</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  ${list
                    .map((b) => {
                      const st = b.status || 'Accepted';
                      const stCls = st === 'Accepted' ? 'approved' : st === 'Rejected' ? 'rework-requested' : 'pending';
                      return `<tr>
                      <td><span class="avatar">${esc((b.name || 'B').slice(0, 1))}</span><strong>${esc(b.name)}</strong></td>
                      <td>${esc(b.contact)}</td>
                      <td>${esc(b.email)}</td>
                      <td>${esc(b.phone)}</td>
                      <td>${esc(b.gst)}</td>
                      <td>${esc(b.agency || data.agency?.name || '—')}</td>
                      <td><span class="status status-${stCls}">${esc(st)}</span></td>
                      <td>
                        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                          ${st !== 'Accepted' ? `<button type="button" class="btn-primary btn-sm" data-approve-brand="${esc(b.id)}">${global.icon('check', 13)} Accept</button>` : ''}
                          <button type="button" class="btn-outline btn-sm" data-edit-brand="${esc(b.id)}">${global.icon('pencil', 13)} Edit</button>
                          <button type="button" class="btn-outline btn-sm danger-btn" data-del-brand="${esc(b.id)}">${global.icon('trash-2', 13)} Delete</button>
                        </div>
                      </td>
                    </tr>`;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
            ${list.length === 0 ? '<p class="empty">No brands match your search.</p>' : ''}
          </section>
        `;
      } else if (tab === 'Brand Acceptance') {
        const allBrands = S().getBrands ? S().getBrands() : (data.brands || []);
        const filteredBrands = allBrands
          .filter((b) => brandStatusFilter === 'All' || (b.status || 'Accepted') === brandStatusFilter)
          .filter((b) => `${b.id || ''} ${b.name || ''} ${b.email || ''} ${b.contact || ''} ${b.gst || ''} ${b.agency || ''}`.toLowerCase().includes(q));
        const pendingCount = allBrands.filter((b) => b.status === 'Pending').length;
        const acceptedCount = allBrands.filter((b) => (b.status || 'Accepted') === 'Accepted').length;
        const rejectedCount = allBrands.filter((b) => b.status === 'Rejected').length;
        bodyHtml = `
          <section class="workspace">
            <div class="toolbar" style="flex-wrap:wrap;gap:10px">
              <div class="search-field">${global.icon('search', 16)}<input value="${esc(search)}" placeholder="Search brands by name, email, contact, GST or agency" data-ex-search /></div>
              <div class="actions" style="flex-wrap:wrap">
                <button type="button" class="btn-primary" data-create-brand>${global.icon('plus', 15)} Create Brand</button>
              </div>
            </div>
            <div class="tabs" style="margin-bottom:14px">
              ${[
                ['All', allBrands.length],
                ['Pending', pendingCount],
                ['Accepted', acceptedCount],
                ['Rejected', rejectedCount],
              ]
                .map(
                  ([st, cnt]) =>
                    `<button type="button" class="${brandStatusFilter === st ? 'tab active' : 'tab'}" data-br-status-filter="${st}"><span>${st} (${cnt})</span></button>`
                )
                .join('')}
            </div>
            <div class="table-scroll">
              <table>
                <thead><tr><th>Brand</th><th>Contact</th><th>GST &amp; Agency</th><th>Status</th><th>Actions</th></tr></thead>
                <tbody>
                  ${filteredBrands
                    .map((b) => {
                      const st = b.status || 'Accepted';
                      const stCls = st === 'Accepted' ? 'approved' : st === 'Rejected' ? 'rework-requested' : 'pending';
                      return `<tr>
                        <td><span class="avatar">${esc((b.name || 'B').slice(0, 1))}</span><strong>${esc(b.name)}</strong><br><small style="color:#64748b">${esc(b.id || '—')}</small></td>
                        <td><strong>${esc(b.contact || '—')}</strong><br><small style="color:#64748b">${esc(b.email || '')}${b.phone ? ` · ${esc(b.phone)}` : ''}</small></td>
                        <td>${esc(b.gst || '—')}<br><small style="color:#64748b">Agency: ${esc(b.agency || data.agency?.name || '—')}</small></td>
                        <td><span class="status status-${stCls}">${esc(st)}</span></td>
                        <td>
                          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center">
                            ${
                              st === 'Accepted'
                                ? `<button type="button" class="btn-primary btn-sm" data-br-create-camp="${esc(b.name)}" data-br-agency="${esc(b.agency || '')}">${global.icon('file-plus', 13)} Create Campaign</button>
                                   <button type="button" class="btn-outline btn-sm" data-edit-brand="${esc(b.id)}">${global.icon('pencil', 13)} Edit</button>`
                                : `<button type="button" class="btn-primary btn-sm" data-approve-brand="${esc(b.id)}">${global.icon('check', 13)} Accept Brand</button>
                                   ${st === 'Pending' ? `<button type="button" class="btn-outline btn-sm danger-btn" data-reject-brand="${esc(b.id)}">${global.icon('x', 13)} Reject</button>` : ''}`
                            }
                          </div>
                        </td>
                      </tr>`;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>
            ${filteredBrands.length === 0 ? '<p class="empty">No brands found for this filter.</p>' : ''}
          </section>
        `;
      } else if (tab === 'Create Campaign') {
        const editCamp = editingId ? data.campaigns.find((c) => c.id === editingId) : null;
        const acceptedBrands = S().getAcceptedBrands ? S().getAcceptedBrands() : (data.brands || []).filter((b) => (b.status || 'Accepted') === 'Accepted');
        const pendingBrandsList = S().getPendingBrands ? S().getPendingBrands() : [];
        const brandOpts = form.brand && !acceptedBrands.some((b) => b.name === form.brand)
          ? [...acceptedBrands, { name: form.brand }]
          : acceptedBrands;
        const brandHintHtml = pendingBrandsList.length
          ? `${pendingBrandsList.length} brand${pendingBrandsList.length === 1 ? '' : 's'} awaiting approval in <button type="button" class="btn-link" style="padding:0;font-size:11px" data-jump-brand-acceptance>Brand Acceptance</button>.`
          : 'Only accepted brands appear here.';
        bodyHtml = `
          <section class="workspace campaign-form">
            <div class="section-heading"><h2>${editingId ? 'Edit campaign' : 'Create campaign'}</h2><p>Set up the campaign, inventory, and delivery partners.</p></div>
            <form data-camp-form>
              <div class="form-grid">
                <label class="field">
                  <span>Brand *</span>
                  <select required data-cf="brand">
                    <option value="">Select accepted brand</option>
                    ${brandOpts.map((b) => `<option ${form.brand === b.name ? 'selected' : ''}>${esc(b.name)}</option>`).join('')}
                  </select>
                  <small class="hint">${brandHintHtml}</small>
                </label>
                <label class="field"><span>Campaign Name *</span><input required value="${esc(form.name)}" placeholder="e.g. Summer Collection 2026" data-cf="name" /></label>
                <label class="field"><span>Campaign ID &amp; Job Code</span><input readonly value="${esc(editCamp ? `${editCamp.id} · ${S().campaignJobCode(editCamp)}` : 'Generated when campaign is created')}" /></label>
                <label class="field"><span>Location *</span><input required value="${esc(form.location)}" placeholder="Enter city or region" data-cf="location" /></label>
                <label class="field"><span>Channel *</span><select required data-cf="channel"><option value="">Select channel</option>${['Billboard', 'Unipole', 'Transit', 'Digital OOH'].map((ch) => `<option ${form.channel === ch ? 'selected' : ''}>${ch}</option>`).join('')}</select></label>
                <div class="field"><span>OOH inventory *</span><button type="button" class="btn-outline" data-open-assets>${global.icon('plus', 15)} Select Asset ${selectedAssets.length ? `(${selectedAssets.length})` : ''}</button></div>
                <div class="field"><span>Delivery partners</span><button type="button" class="btn-outline" data-open-partners>${global.icon('plus', 15)} Select Participants ${selectedPartners.length ? `(${selectedPartners.length})` : ''}</button></div>
                <label class="field"><span>Start Date *</span><input type="date" required value="${esc(form.start)}" data-cf="start" /></label>
                <label class="field"><span>End Date *</span><input type="date" required min="${esc(form.start)}" value="${esc(form.end)}" data-cf="end" /></label>
                <label class="field"><span>Campaign Budget (₹)</span><input readOnly value="${autoBudget > 0 ? S().money(autoBudget) : ''}" placeholder="Calculated from selected assets &amp; routes" data-cf-budget /><small class="hint" data-cf-hint>${!selectedAssets.length ? 'Select OOH assets &amp; delivery partners to calculate' : pricingLoading ? 'Calculating...' : livePricing?.success ? `${livePricing.campaignDays} day${livePricing.campaignDays === 1 ? '' : 's'} · Assets ${S().money(lpTotals.assetCost || 0)} + Partners ${S().money(autoBudget - Number(lpTotals.assetCost || 0))}` : esc((livePricing?.errors && livePricing.errors[0]) || 'Pending calculation')}</small></label>
                <label class="field"><span>Notification preference</span><select data-cf="notify">${['Email', 'SMS', 'Email and SMS'].map((n) => `<option ${form.notify === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
              </div>
              <label class="upload-zone" style="margin-top:12px">
                ${global.icon('upload', 20)}
                <span>${esc(form.creative || 'Upload Brand Ad Creative (Poster / Artwork)')}</span>
                <small>Optional • Saved and linked to this campaign</small>
                <input type="file" accept="image/*,.pdf" data-cf-creative-upload />
              </label>
              ${
                form.creativeUrl || form.creativeDataUrl
                  ? `<div style="margin:8px 0 4px;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
                      <div style="display:flex;align-items:center;gap:10px">
                        <img src="${esc(form.creativeDataUrl || form.creativeUrl)}" alt="Creative preview" style="width:60px;height:40px;object-fit:cover;border-radius:4px;border:1px solid #cbd5e1" />
                        <div><strong style="font-size:12px;color:#0f172a;display:block">${esc(form.creative || 'Campaign Creative')}</strong><span style="font-size:11px;color:#64748b">${S().isSupabaseStorageUrl(form.creativeUrl) && !form.creativeDataUrl ? 'Saved &amp; linked to campaign' : 'Ready to upload on save'}</span></div>
                      </div>
                      <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;background:#d1fae5;color:#065f46">${S().isSupabaseStorageUrl(form.creativeUrl) && !form.creativeDataUrl ? 'Saved ✓' : 'Selected'}</span>
                    </div>`
                  : ''
              }
              ${
                selectedAssets.length
                  ? `<div class="selection-strip"><strong>Selected assets</strong>${selectedAssets
                      .map((id) => {
                        const a = data.assets.find((x) => x.id === id);
                        return `<span class="chip">${esc(a?.name || id)}${a?.rate ? ` · ${esc(a.rate)}` : ''}<button type="button" class="btn-ghost icon-button" data-rm-asset="${esc(id)}">×</button></span>`;
                      })
                      .join('')}</div>`
                  : ''
              }
              ${
                selectedPartners.length
                  ? `<div class="selection-strip"><strong>Participants</strong>${selectedPartners
                      .map((id) => {
                        const p = data.partners.find((x) => x.id === id);
                        return `<span class="chip">${esc(p?.name || id)}${p?.category ? ` (${esc(p.category)})` : ''}${p?.rate ? ` · ${esc(p.rate)}` : ''}<button type="button" class="btn-ghost icon-button" data-rm-part="${esc(id)}">×</button></span>`;
                      })
                      .join('')}</div>`
                  : ''
              }
              <div data-pricing-breakdown-mount>${renderPricingBreakdownHtml()}</div>
              <div class="price-strip">
                <div><span>Grand Total (Net)</span><strong data-p-net>${S().money(lpTotals.grandTotal || 0)}</strong></div>
                <div><span>Platform fee · 1.5%</span><strong data-p-fee>${S().money(lpTotals.platformFee || 0)}</strong></div>
                <div><span>GST · 18%</span><strong data-p-gst>${S().money(lpTotals.gstAmount || 0)}</strong></div>
                <div><span>Brand total payable</span><strong data-p-tot>${S().money(lpTotals.brandTotalPayable || 0)}</strong></div>
              </div>
              ${formError ? `<p class="form-error">${esc(formError)}</p>` : ''}
              <div class="actions end"><button type="submit" class="btn-primary" data-camp-submit ${savingCampaign || pricingLoading || (selectedAssets.length > 0 && livePricing && !livePricing.success) ? 'disabled' : ''}>${savingCampaign ? 'Saving &amp; Uploading...' : (editingId ? 'Save Campaign' : 'Notify Brand')} ${global.icon('arrow-right', 15)}</button></div>
            </form>
          </section>
        `;
      } else if (tab === 'Taara Franchise') {
        const allTerritories = DEFAULT_FRANCHISE_TERRITORIES.filter((t) =>
          `${t.code} ${t.city} ${t.zone} ${t.tier} ${t.availability}`.toLowerCase().includes(q)
        );
        const allApps = (data.franchises || []).filter((f) =>
          `${f.id || ''} ${f.applicant || ''} ${f.company || ''} ${f.city || ''} ${f.tier || ''} ${f.status || ''} ${f.email || ''}`.toLowerCase().includes(q)
        );
        bodyHtml = `
          <section class="workspace">
            <div class="toolbar">
              <div class="search-field">${global.icon('search', 16)}<input value="${esc(search)}" placeholder="Search territories, cities or franchise applications" data-ex-search /></div>
              <button type="button" class="btn-primary" data-open-franchise-modal>${global.icon('plus', 15)} Apply for Franchise</button>
            </div>
            <div class="franchise-hero">
              <div class="franchise-hero-copy">
                <span class="eyebrow">TAARAA FRANCHISE NETWORK</span>
                <h2>Expand OOH with Taara Franchise</h2>
                <p>Launch a branded city, district, or zonal franchise powered by TAARAA OS exchange inventory, live monitoring, and partner payouts.</p>
              </div>
              <div class="franchise-kpis">
                <div class="franchise-kpi"><strong>${DEFAULT_FRANCHISE_TERRITORIES.length}</strong><span>Active Territories</span></div>
                <div class="franchise-kpi"><strong>3 Tiers</strong><span>City · Zonal · District</span></div>
                <div class="franchise-kpi"><strong>Up to 70%</strong><span>Revenue Share</span></div>
                <div class="franchise-kpi"><strong>${(data.franchises || []).length}</strong><span>Applications</span></div>
              </div>
            </div>
            <div class="section-heading" style="margin:22px 0 12px"><h2>Available Territories</h2><p>Select a high-growth market to start your franchise onboarding.</p></div>
            <div class="franchise-grid">
              ${allTerritories
                .map(
                  (t) => `
                  <article class="franchise-card">
                    <div class="franchise-card-top">
                      <div>
                        <small class="franchise-code">${esc(t.code)}</small>
                        <h3>${esc(t.zone)}</h3>
                      </div>
                      <span class="status ${t.availability === 'Open' ? 'status-live' : 'status-payment-pending'}">${esc(t.availability)}</span>
                    </div>
                    <div class="franchise-meta">
                      <div><span>City</span><strong>${esc(t.city)}</strong></div>
                      <div><span>Model</span><strong>${esc(t.tier)}</strong></div>
                      <div><span>Capacity</span><strong>${esc(t.boards)}</strong></div>
                      <div><span>Est. Setup</span><strong>${esc(t.investment)}</strong></div>
                    </div>
                    <button type="button" class="btn-outline btn-sm w-full" data-apply-territory="${esc(t.city)}">Apply Territory ${global.icon('arrow-right', 14)}</button>
                  </article>`
                )
                .join('')}
            </div>
            ${allTerritories.length === 0 ? '<p class="empty">No territories match your search.</p>' : ''}
            <div class="section-heading" style="margin:28px 0 12px"><h2>Franchise Applications</h2><p>Review submitted applications, approve territories, or manage inquiries.</p></div>
            <div class="table-wrap">
              <table>
                <thead><tr><th>Franchise ID</th><th>Applicant &amp; Company</th><th>Territory &amp; Model</th><th>Contact</th><th>Status</th><th></th></tr></thead>
                <tbody>
                  ${allApps
                    .map(
                      (f) => `
                      <tr>
                        <td><strong>${esc(f.id)}</strong></td>
                        <td><strong>${esc(f.company || '-')}</strong><div class="hint">${esc(f.applicant || '-')}</div></td>
                        <td>${esc(f.city || '-')}<div class="hint">${esc(f.tier || 'City Partner')}</div></td>
                        <td>${esc(f.phone || '-')}<div class="hint">${esc(f.email || '-')}</div></td>
                        <td><span class="status ${f.status === 'Approved' ? 'status-completed' : 'status-payment-pending'}">${esc(f.status || 'Pending Review')}</span></td>
                        <td class="row-actions">
                          ${f.status !== 'Approved' ? `<button type="button" class="btn-primary btn-sm" data-approve-franchise="${esc(f.id)}">${global.icon('check', 13)} Approve</button>` : ''}
                          <button type="button" class="btn-outline btn-sm danger" data-del-franchise="${esc(f.id)}">${global.icon('trash-2', 13)} Delete</button>
                        </td>
                      </tr>`
                    )
                    .join('')}
                </tbody>
              </table>
              ${allApps.length === 0 ? '<p class="empty">No franchise applications yet. Click &ldquo;Apply for Franchise&rdquo; or pick a territory above.</p>' : ''}
            </div>
          </section>
        `;
      } else {
        const list = (data.campaigns || [])
          .filter((c) =>
            tab === 'Approval Status' ? !['Live', 'Completed'].includes(c.status) : tab === 'In-Live Campaign' ? c.status === 'Live' : c.status === 'Completed'
          )
          .filter((c) => `${c.name} ${S().campaignJobCode(c)} ${c.brand} ${c.agencyName || ''} ${c.location}`.toLowerCase().includes(q));

        bodyHtml = `
          <section class="workspace">
            <div class="toolbar">
              <div class="search-field">${global.icon('search', 16)}<input value="${esc(search)}" placeholder="Search campaigns, brands or job codes" data-ex-search /></div>
            </div>
            <div class="campaign-list">
              ${list
                .map((c) => {
                  const stCls = (c.status || '').toLowerCase().replace(/\s+/g, '-');
                  return `<article class="campaign-row">
                    <div class="campaign-row-main">
                      ${
                        c.creativeUrl && !String(c.creativeUrl).includes('data:image/svg+xml')
                          ? `<img src="${esc(c.creativeUrl)}" alt="${esc(c.brand)}" style="width:42px;height:42px;object-fit:cover;border-radius:10px;border:1px solid #e2e8f0;flex-shrink:0" />`
                          : `<span class="avatar">${esc((c.brand || 'C')[0])}</span>`
                      }
                      <div class="campaign-title">
                        <strong>${esc(c.name)}</strong>
                        <small class="job-code">Campaign ID: ${esc(c.id)} · Job Code: ${esc(S().campaignJobCode(c))}${S().isSupabaseStorageUrl(c.creativeUrl) ? ' · <span style="color:#059669">Creative ✓</span>' : ''}</small>
                        <span>${esc(c.brand)}${c.agencyName ? ` · Agency: ${esc(c.agencyName)}` : ''} · ${esc(c.location)} · ${esc(c.channel)}</span>
                        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;font-size:11px;align-items:center">
                          <span style="padding:2px 7px;border-radius:999px;background:#eff6ff;color:#1d4ed8;font-weight:700">Agency ID: ${esc(c.agencyId || c.agencyCode || '—')}</span>
                          ${c.agencyStakeholderId ? `<span style="padding:2px 7px;border-radius:999px;background:#f0fdf4;color:#166534;font-weight:700">Agency STK: ${esc(c.agencyStakeholderId)}</span>` : ''}
                          ${Array.isArray(c.stakeholderIds) && c.stakeholderIds.length ? `<span style="padding:2px 7px;border-radius:999px;background:#f5f3ff;color:#6d28d9;font-weight:700">Stakeholders (${c.stakeholderIds.length}): ${esc(c.stakeholderIds.slice(0, 3).join(', '))}${c.stakeholderIds.length > 3 ? '…' : ''}</span>` : ''}
                          ${c.qrBinding?.qrId ? `<span style="padding:2px 7px;border-radius:999px;background:${c.qrBinding.verified ? '#ecfdf5' : '#fefce8'};color:${c.qrBinding.verified ? '#047857' : '#a16207'};font-weight:700">QR: ${esc(c.qrBinding.qrId)} (${esc(c.qrBinding.deviceId || 'RZMT001')})${c.qrBinding.verified ? ' ✓ Verified' : ''}</span>` : ''}
                          ${c.identityMatch?.status ? `<span style="padding:2px 7px;border-radius:999px;background:${c.identityMatch.status === 'VERIFIED_MATCH' ? '#dcfce7' : '#e0f2fe'};color:${c.identityMatch.status === 'VERIFIED_MATCH' ? '#15803d' : '#0369a1'};font-weight:700">${esc(c.identityMatch.status.replace(/_/g, ' '))}</span>` : ''}
                        </div>
                      </div>
                      <span class="status status-${stCls}">${esc(c.status)}</span>
                      <span class="campaign-money">${S().money(c.budget)}</span>
                      ${tab === 'Completed' ? `<button type="button" class="btn-ghost icon-button" data-exp-camp="${esc(c.id)}">${global.icon('chevron-down', 17)}</button>` : ''}
                    </div>
                    <div class="campaign-actions">
                      ${
                        tab === 'Approval Status'
                          ? `<span class="status status-${c.paid ? 'payment-successful' : 'payment-pending'}">${c.paid ? 'Payment Successful' : 'Payment Pending'}</span>
                             <button type="button" class="btn-outline btn-sm" data-edit-camp="${esc(c.id)}">${global.icon('pencil', 13)} Edit</button>
                             <button type="button" class="btn-primary btn-sm" ${c.paid ? '' : 'disabled'} data-push-camp="${esc(c.id)}" title="${c.paid ? 'Push Live' : 'Available after brand payment'}">${global.icon('rocket', 15)} Push Live</button>`
                          : tab === 'In-Live Campaign'
                          ? `<span class="status status-payment-successful">Payment Successful</span><span class="hint">Progress ${c.progress ?? 1}%</span>${
                              c.pushedToStakeholders
                                ? `<span class="status status-completed">Dispatched to Stakeholders ✓</span><button type="button" class="btn-outline btn-sm" data-push-stakeholders="${esc(c.id)}">${global.icon('send', 14)} Re-Push to Stakeholders</button>`
                                : `<button type="button" class="btn-primary btn-sm" data-push-stakeholders="${esc(c.id)}">${global.icon('send', 14)} Push to Stakeholders</button>`
                            }<a href="/campaigns/${esc(c.id)}/monitor" class="btn-primary btn-sm">${global.icon('activity', 14)} Monitor</a>`
                          : `<span class="status status-payment-successful">Payment Successful</span><button type="button" class="btn-outline btn-sm" data-rep-camp="${esc(c.id)}">${global.icon('file-text', 14)} Report</button>`
                      }
                    </div>
                    ${
                      tab === 'Completed' && expanded === c.id
                        ? `<div class="campaign-details"><div><span>Campaign ID</span><strong>${esc(c.id)}</strong></div><div><span>Duration</span><strong>${esc(c.start)} — ${esc(c.end)}</strong></div><div><span>Progress</span><strong>${c.progress ?? 100}%</strong></div></div>`
                        : ''
                    }
                  </article>`;
                })
                .join('')}
            </div>
            ${list.length === 0 ? '<p class="empty">No campaigns found in this view.</p>' : ''}
          </section>
        `;
      }

      const pendingBrandCount = (S().getPendingBrands ? S().getPendingBrands() : []).length;
      mount.innerHTML = `
        <div class="tabs">${exchangeTabs
          .map(
            (t) =>
              `<button type="button" class="${t === tab ? 'tab active' : 'tab'}" data-ex-tab="${t}">${global.icon(exchangeTabIcons[t] || 'layers', 15)} <span>${t}${t === 'Brand Acceptance' && pendingBrandCount ? ` (${pendingBrandCount})` : ''}</span></button>`
          )
          .join('')}</div>
        ${bodyHtml}
      `;
      global.refreshIcons(mount);

      mount.querySelectorAll('[data-ex-tab]').forEach((b) =>
        b.addEventListener('click', () => {
          tab = b.getAttribute('data-ex-tab');
          search = '';
          if (tab === 'Create Campaign') {
            editingId = '';
            form = {
              agency: '',
              name: '',
              brand: '',
              location: '',
              channel: '',
              start: '',
              end: '',
              budget: '',
              notify: 'Email',
              creative: '',
              creativeUrl: '',
              creativeDataUrl: '',
              logisticsRecurring: false,
              proofRunnerRecurring: false,
            };
            selectedAssets = [];
            selectedPartners = [];
            livePricing = null;
            pricingLoading = false;
            formError = '';
          }
          draw();
        })
      );

      const sInp = mount.querySelector('[data-ex-search]');
      if (sInp) {
        sInp.addEventListener('input', () => {
          search = sInp.value;
          draw();
          const ni = mount.querySelector('[data-ex-search]');
          ni?.focus();
          ni?.setSelectionRange(search.length, search.length);
        });
      }

      mount.querySelector('[data-create-brand]')?.addEventListener('click', () => openBrandModal(null));
      mount.querySelectorAll('[data-br-status-filter]').forEach((b) =>
        b.addEventListener('click', () => {
          brandStatusFilter = b.getAttribute('data-br-status-filter');
          draw();
        })
      );
      mount.querySelectorAll('[data-approve-brand]').forEach((b) =>
        b.addEventListener('click', () => {
          const br = S().approveBrand(b.getAttribute('data-approve-brand'));
          if (!br) return;
          draw();
          UI().showSuccessModal({
            title: 'Brand Accepted & Approved',
            description: `${br.name} is now accepted and unlocked for campaign creation.`,
            buttonsHtml: `<button type="button" class="btn-outline" data-success-done>Done</button><button type="button" class="btn-primary" data-br-mod-camp>Create Campaign →</button>`,
            onMount: (body, doClose) => {
              body.querySelector('[data-br-mod-camp]')?.addEventListener('click', () => {
                doClose();
                form.brand = br.name;
                form.agency = br.agency || '';
                tab = 'Create Campaign';
                draw();
              });
            },
          });
        })
      );
      mount.querySelectorAll('[data-reject-brand]').forEach((b) =>
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-reject-brand');
          if (confirm('Reject this brand?')) {
            S().rejectBrand(id);
            draw();
          }
        })
      );
      mount.querySelectorAll('[data-br-create-camp]').forEach((b) =>
        b.addEventListener('click', () => {
          form.brand = b.getAttribute('data-br-create-camp') || '';
          form.agency = b.getAttribute('data-br-agency') || '';
          tab = 'Create Campaign';
          search = '';
          draw();
        })
      );
      mount.querySelector('[data-jump-brand-acceptance]')?.addEventListener('click', () => {
        tab = 'Brand Acceptance';
        brandStatusFilter = 'Pending';
        search = '';
        draw();
      });
      mount.querySelectorAll('[data-edit-brand]').forEach((b) =>
        b.addEventListener('click', () => {
          const item = data.brands.find((x) => x.id === b.getAttribute('data-edit-brand'));
          if (item) openBrandModal(item);
        })
      );
      mount.querySelectorAll('[data-del-brand]').forEach((b) =>
        b.addEventListener('click', () => {
          const item = data.brands.find((x) => x.id === b.getAttribute('data-del-brand'));
          if (item && confirm(`Delete brand ${item.name}?`)) {
            S().updateDemo({ brands: data.brands.filter((x) => x.id !== item.id) });
            draw();
            UI().showSuccessModal({ title: 'Success', description: 'Brand deleted.' });
          }
        })
      );

      // Taara Franchise bindings
      mount.querySelector('[data-open-franchise-modal]')?.addEventListener('click', () => openFranchiseModal(''));
      mount.querySelectorAll('[data-apply-territory]').forEach((b) =>
        b.addEventListener('click', () => openFranchiseModal(b.getAttribute('data-apply-territory') || ''))
      );
      mount.querySelectorAll('[data-approve-franchise]').forEach((b) =>
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-approve-franchise');
          const cur = S().getDemo();
          const list = cur.franchises || [];
          const found = list.find((f) => f.id === id);
          if (!found) return;
          S().updateDemo({
            franchises: list.map((f) => (f.id === id ? { ...f, status: 'Approved', approvedAt: new Date().toISOString() } : f)),
          });
          draw();
          UI().showSuccessModal({
            title: 'Franchise Approved',
            description: `${found.company} (${found.city}) — ${found.id} is now approved as a Taara Franchise partner.`,
          });
        })
      );
      mount.querySelectorAll('[data-del-franchise]').forEach((b) =>
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-del-franchise');
          const cur = S().getDemo();
          const list = cur.franchises || [];
          const found = list.find((f) => f.id === id);
          if (found && confirm(`Delete franchise application ${found.id} (${found.company})?`)) {
            S().updateDemo({ franchises: list.filter((f) => f.id !== id) });
            draw();
          }
        })
      );

      // Create Campaign bindings
      mount.querySelectorAll('[data-cf]').forEach((el) => {
        const key = el.getAttribute('data-cf');
        const evt = el.tagName === 'SELECT' || el.type === 'date' ? 'change' : 'input';
        el.addEventListener(evt, (e) => {
          form[key] = e.target.value;
          if (key === 'brand') {
            const curData = S().getDemo();
            const brandRow = (curData.brands || []).find((b) => b && b.name === form.brand);
            if (brandRow && brandRow.agency && !form.agency) {
              form.agency = brandRow.agency;
              const agSel = mount.querySelector('[data-cf="agency"]');
              if (agSel) agSel.value = form.agency;
            }
          }
          if (key === 'agency' || key === 'brand') {
            const agHintEl = mount.querySelector('[data-cf-agency-hint]');
            if (agHintEl) {
              const agenciesList = S().getAgencies ? S().getAgencies() : (S().getDemo().agencies || []);
              const picked = agenciesList.find((a) => a.name === form.agency);
              agHintEl.innerHTML = picked
                ? `${picked.nizamId ? `NIZAM ID: ${esc(picked.nizamId)}` : 'Selected agency'}${picked.location ? ` · ${esc(picked.location)}` : ''}`
                : 'Select an agency for this campaign';
            }
          }
          if (key === 'start' || key === 'end') {
            refreshBackendPricing();
          }
        });
      });
      bindPricingToggles();
      mount.querySelector('[data-open-assets]')?.addEventListener('click', openAssetPicker);
      mount.querySelector('[data-open-partners]')?.addEventListener('click', openParticipantPicker);
      mount.querySelectorAll('[data-rm-asset]').forEach((b) =>
        b.addEventListener('click', () => {
          selectedAssets = selectedAssets.filter((x) => x !== b.getAttribute('data-rm-asset'));
          draw();
          refreshBackendPricing();
        })
      );
      mount.querySelectorAll('[data-rm-part]').forEach((b) =>
        b.addEventListener('click', () => {
          selectedPartners = selectedPartners.filter((x) => x !== b.getAttribute('data-rm-part'));
          draw();
          refreshBackendPricing();
        })
      );
      mount.querySelector('[data-cf-creative-upload]')?.addEventListener('change', (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        const reader = new FileReader();
        reader.onload = () => {
          form.creative = f.name;
          form.creativeDataUrl = reader.result;
          form.creativeUrl = reader.result;
          draw();
        };
        reader.readAsDataURL(f);
      });
      mount.querySelector('[data-camp-form]')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const latest = S().getDemo();
        if (!selectedAssets.length) {
          formError = 'Select at least one asset to continue.';
          draw();
          return;
        }
        savingCampaign = true;
        formError = '';
        draw();

        // Always verify authoritative calculation with backend pricing engine before saving
        const pricingRes = await S().calculateCampaignPricingBackend({
          assetIds: selectedAssets,
          partnerIds: selectedPartners,
          startDate: form.start,
          endDate: form.end,
          logisticsRecurring: Boolean(form.logisticsRecurring),
          proofRunnerRecurring: Boolean(form.proofRunnerRecurring),
        });
        livePricing = pricingRes;
        if (!pricingRes || !pricingRes.success) {
          savingCampaign = false;
          formError = (pricingRes?.errors && pricingRes.errors.join(' ')) || 'Backend campaign pricing validation failed.';
          draw();
          return;
        }
        const computedBudget = String(Number(pricingRes.totals?.grandTotal || 0).toFixed(2));
        if (!(Number(computedBudget) > 0)) {
          savingCampaign = false;
          formError = 'Calculated campaign budget must be greater than zero.';
          draw();
          return;
        }

        let targetCid = '';
        let targetJobCode = '';
        if (editingId) {
          const existing = latest.campaigns.find((x) => x.id === editingId);
          if (!existing) {
            savingCampaign = false;
            formError = 'This campaign is no longer available.';
            draw();
            return;
          }
          targetCid = existing.id;
          targetJobCode = S().campaignJobCode(existing);
          const brandRow = (latest.brands || []).find((b) => b && b.name === form.brand);
          const resolvedAgencyName = latest.agency?.name || existing.agencyName || brandRow?.agency || '';
          const agenciesList = S().getAgencies ? S().getAgencies() : (latest.agencies || []);
          const resolvedAgencyObj = agenciesList.find((a) => a.name === resolvedAgencyName);
          const resolvedAgencyCode = latest.agency?.agencyId || latest.agency?.code || resolvedAgencyObj?.nizamId || existing.agencyCode || '';
          const updatedCamp = {
            ...existing,
            name: form.name,
            brand: form.brand,
            location: form.location,
            channel: form.channel,
            start: form.start,
            end: form.end,
            campaignDays: pricingRes.campaignDays,
            logisticsRecurring: Boolean(form.logisticsRecurring),
            proofRunnerRecurring: Boolean(form.proofRunnerRecurring),
            budget: computedBudget,
            pricingSnapshot: pricingRes.snapshot,
            assetIds: selectedAssets,
            participants: selectedPartners,
            agencyName: resolvedAgencyName,
            agencyCode: resolvedAgencyCode,
            notify: form.notify || 'Email',
            ...(form.creative ? { creative: form.creative } : {}),
            ...(form.creativeUrl && !form.creativeDataUrl ? { creativeUrl: form.creativeUrl } : {}),
          };
          const saveRes = await S().saveCampaignToSupabase(updatedCamp, {
            agency: { ...(latest.agency || {}), name: resolvedAgencyName, code: resolvedAgencyCode },
            creativeDataUrl: form.creativeDataUrl,
            creativeFileName: form.creative || 'creative',
          });
          if (!saveRes || !saveRes.success) {
            savingCampaign = false;
            formError = 'Could not update campaign: ' + (saveRes?.error || 'Please try again.');
            draw();
            return;
          }
          const crNotice = form.creativeDataUrl && saveRes.creativeUrl ? ' & creative saved.' : '';
          UI().showSuccessModal({ title: 'Success', description: `Campaign updated across stakeholder portals${crNotice}` });
        } else {
          const id = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)).toUpperCase().slice(0, 8);
          targetCid = `CMP-${id}`;
          targetJobCode = `JOB-${id}`;
          const brandRow = (latest.brands || []).find((b) => b && b.name === form.brand);
          const resolvedAgencyName = latest.agency?.name || brandRow?.agency || '';
          const agenciesList = S().getAgencies ? S().getAgencies() : (latest.agencies || []);
          const resolvedAgencyObj = agenciesList.find((a) => a.name === resolvedAgencyName);
          const resolvedAgencyCode = latest.agency?.agencyId || latest.agency?.code || resolvedAgencyObj?.nizamId || '';
          const campaign = {
            id: targetCid,
            jobCode: targetJobCode,
            name: form.name,
            brand: form.brand,
            location: form.location,
            channel: form.channel,
            start: form.start,
            end: form.end,
            campaignDays: pricingRes.campaignDays,
            logisticsRecurring: Boolean(form.logisticsRecurring),
            proofRunnerRecurring: Boolean(form.proofRunnerRecurring),
            budget: computedBudget,
            pricingSnapshot: pricingRes.snapshot,
            assetIds: selectedAssets,
            participants: selectedPartners,
            agencyName: resolvedAgencyName,
            agencyCode: resolvedAgencyCode,
            createdAt: new Date().toISOString(),
            status: 'Pending',
            paid: false,
            notify: form.notify || 'Email',
            ...(form.creative ? { creative: form.creative } : {}),
          };
          const saveRes = await S().saveCampaignToSupabase(campaign, {
            agency: { ...(latest.agency || {}), name: resolvedAgencyName, code: resolvedAgencyCode },
            creativeDataUrl: form.creativeDataUrl,
            creativeFileName: form.creative || 'creative',
          });
          if (!saveRes || !saveRes.success) {
            savingCampaign = false;
            formError = 'Could not save campaign: ' + (saveRes?.error || 'Please try again.');
            draw();
            return;
          }
          UI().showSuccessModal({
            title: 'Success',
            description: `Brand notified (demo only). ${campaign.name} · Job Code: ${campaign.jobCode} is Pending. Live work orders${saveRes.creativeUrl ? ' & creative' : ''} dispatched to stakeholders.`,
          });
        }
        savingCampaign = false;
        window.dispatchEvent(new CustomEvent('taaraa_pipeline_sync_event'));
        editingId = '';
        form = {
          agency: '',
          name: '',
          brand: '',
          location: '',
          channel: '',
          start: '',
          end: '',
          budget: '',
          notify: 'Email',
          creative: '',
          creativeUrl: '',
          creativeDataUrl: '',
          logisticsRecurring: false,
          proofRunnerRecurring: false,
        };
        selectedAssets = [];
        selectedPartners = [];
        livePricing = null;
        pricingLoading = false;
        formError = '';
        tab = 'Approval Status';
        draw();
      });

      // Campaign rows actions
      mount.querySelectorAll('[data-edit-camp]').forEach((b) =>
        b.addEventListener('click', () => {
          const c = data.campaigns.find((x) => x.id === b.getAttribute('data-edit-camp'));
          if (!c) return;
          editingId = c.id;
          form = {
            agency: c.agencyName || '',
            name: c.name,
            brand: c.brand,
            location: c.location,
            channel: c.channel,
            start: c.start,
            end: c.end,
            budget: c.budget,
            notify: c.notify || 'Email',
            creative: c.creative || '',
            creativeUrl: c.creativeUrl || '',
            creativeDataUrl: '',
            logisticsRecurring: Boolean(c.logisticsRecurring || c.pricingSnapshot?.logisticsRecurring),
            proofRunnerRecurring: Boolean(c.proofRunnerRecurring || c.pricingSnapshot?.proofRunnerRecurring),
          };
          selectedAssets = [...(c.assetIds || [])];
          selectedPartners = [...(c.participants || [])];
          livePricing = null;
          formError = '';
          tab = 'Create Campaign';
          draw();
          refreshBackendPricing();
        })
      );
      mount.querySelectorAll('[data-push-camp]').forEach((b) =>
        b.addEventListener('click', async () => {
          const c = data.campaigns.find((x) => x.id === b.getAttribute('data-push-camp'));
          if (c && c.paid) {
            b.disabled = true;
            const pushedCamp = { ...c, status: 'Live', progress: 1, proofDay: 1 };
            const res = await S().pushCampaignToStakeholders(pushedCamp, { agency: S().getDemo().agency });
            if (!res?.success) {
              b.disabled = false;
              alert('Could not push campaign live: ' + (res?.error || 'Please try again.'));
              return;
            }
            UI().showSuccessModal({
              title: 'Campaign Live & Dispatched',
              description: `${c.name} is now Live, saved in the database, and dispatched to all Stakeholders (Fabricator, Printer, Logistics, Installer, Proof Runner).`,
            });
            draw();
          }
        })
      );
      mount.querySelectorAll('[data-push-stakeholders]').forEach((b) =>
        b.addEventListener('click', async () => {
          const c = data.campaigns.find((x) => x.id === b.getAttribute('data-push-stakeholders'));
          if (!c) return;
          b.disabled = true;
          const res = await S().pushCampaignToStakeholders(c, { agency: S().getDemo().agency });
          if (!res?.success) {
            b.disabled = false;
            alert('Could not push campaign to stakeholders: ' + (res?.error || 'Please try again.'));
            return;
          }
          UI().showSuccessModal({
            title: 'Dispatched to Stakeholders',
            description: `${c.name} (${S().campaignJobCode(c)}) has been stored in the database and assigned across all Stakeholders (Fabricator, Printer, Logistics, Installer, Proof Runner).`,
          });
          draw();
        })
      );
      mount.querySelectorAll('[data-exp-camp]').forEach((b) =>
        b.addEventListener('click', () => {
          const id = b.getAttribute('data-exp-camp');
          expanded = expanded === id ? '' : id;
          draw();
        })
      );
      mount.querySelectorAll('[data-rep-camp]').forEach((b) =>
        b.addEventListener('click', () => {
          const c = data.campaigns.find((x) => x.id === b.getAttribute('data-rep-camp'));
          if (c) openReportModal(c);
        })
      );
    };
    const onBackgroundSync = () => {
      // Never wipe the Create Campaign form on background polls/SSE updates
      if (tab === 'Create Campaign') {
        const brandSelect = mount.querySelector('[data-cf="brand"]');
        if (brandSelect && document.activeElement !== brandSelect) {
          const accepted = S().getAcceptedBrands ? S().getAcceptedBrands() : ((S().getDemo().brands || []).filter((b) => (b.status || 'Accepted') === 'Accepted'));
          const opts = form.brand && !accepted.some((b) => b.name === form.brand) ? [...accepted, { name: form.brand }] : accepted;
          const desired = ['<option value="">Select accepted brand</option>', ...opts.map((b) => `<option ${form.brand === b.name ? 'selected' : ''}>${esc(b.name)}</option>`)].join('');
          if (brandSelect.innerHTML !== desired) {
            const curVal = brandSelect.value;
            brandSelect.innerHTML = desired;
            brandSelect.value = curVal || form.brand || '';
          }
        }
        return;
      }
      // Never steal focus while user is actively typing/selecting inside this view
      const active = document.activeElement;
      if (active && mount.contains(active) && ['INPUT', 'SELECT', 'TEXTAREA'].includes(active.tagName)) {
        return;
      }
      draw();
    };
    window.addEventListener('taaraa_db_hydrated', onBackgroundSync);
    window.addEventListener('taaraa_demo_update', onBackgroundSync);
    window.addEventListener('taaraa_pipeline_sync_event', onBackgroundSync);
    draw();
  }

  // =========================================================
  // Campaign Review (/campaigns/<id>/review)
  // =========================================================
  function initCampaignReview() {
    const mount = document.getElementById('campaign-review-mount');
    if (!mount) return;
    const cid = mount.getAttribute('data-campaign-id');
    let uploadingReviewCreative = false;

    const draw = () => {
      const data = S().getDemo();
      const c = (data.campaigns || []).find((x) => x.id === cid);
      if (!c) {
        mount.innerHTML = '<p class="empty">This campaign could not be found.</p>';
        return;
      }
      const snap = c.pricingSnapshot && typeof c.pricingSnapshot === 'object' ? c.pricingSnapshot : null;
      const snapTotals = snap?.totals || null;
      const net = snapTotals ? Number(snapTotals.grandTotal) : Number(c.budget);
      const fee = snapTotals ? Number(snapTotals.platformFee) : Number((net * 0.015).toFixed(2));
      const subtotal = snapTotals ? Number(snapTotals.subtotalBeforeGst) : Number((net + fee).toFixed(2));
      const gst = snapTotals ? Number(snapTotals.gstAmount) : Number((subtotal * 0.18).toFixed(2));
      const total = snapTotals ? Number(snapTotals.brandTotalPayable) : Number((subtotal + gst).toFixed(2));
      const snapSb = snap?.stakeholderBreakdown || null;
      const stCls = (c.status || '').toLowerCase().replace(/\s+/g, '-');
      const pipe = S().getPipelineState();
      const liveProofImg =
        c.creativeUrl ||
        pipe.stages?.completed?.finalBillboardPhoto ||
        pipe.stages?.installing?.handoverPhoto ||
        pipe.stages?.campaign?.proofPhoto ||
        pipe.creative?.imageUrl ||
        BILLBOARD_SVG;

      mount.innerHTML = `
        <div class="review-layout">
          <section class="panel">
            <div class="panel-top">
              <div><span class="eyebrow">${esc(c.brand)}</span><h2>${esc(c.name)}</h2><small class="job-code">Campaign ID: ${esc(c.id)} · Job Code: ${esc(S().campaignJobCode(c))}</small></div>
              <span class="status status-${stCls}">${esc(c.status)}</span>
            </div>
            <div class="preview-status">
              <div><small>Approval status</small><strong>${esc(c.status)}</strong></div>
              <div><small>Payment status</small><strong>${c.paid ? 'Payment Successful' : 'Pending'}</strong></div>
              <div><small>Progress</small><strong>${c.progress ?? 0}%</strong></div>
            </div>
            <h3 class="section-label">Campaign summary</h3>
            <div class="summary-grid">
              <div>${global.icon('map-pin', 17)}<small>Location</small><strong>${esc(c.location)}</strong></div>
              <div>${global.icon('monitor', 17)}<small>Channel</small><strong>${esc(c.channel)}</strong></div>
              <div>${global.icon('calendar-days', 17)}<small>Duration</small><strong>${esc(c.start)} to ${esc(c.end)}</strong></div>
            </div>
            <h3 class="section-label">Campaign preview status</h3>
            <div class="preview-status">
              <div><small>iStake Code</small><strong>${(c.assetIds || []).map((id) => data.assets.find((a) => a.id === id)?.code || `ISTK-${id}`).join(', ')}</strong></div>
              <div><small>iBox status</small><strong>${c.status === 'Completed' ? 'Retrieved' : c.status === 'Live' ? 'Installed & transmitting' : c.paid ? 'Dispatched' : 'Awaiting payment'}</strong></div>
              <div><small>Live status</small><strong>${c.status === 'Live' ? `Live · ${c.progress ?? 0}% · day ${c.proofDay ?? 1}/45` : c.status === 'Completed' ? 'Completed · verified' : 'Not live'}</strong></div>
            </div>
            <h3 class="section-label">Selected assets</h3>
            ${(c.assetIds || [])
              .map((id) => {
                const a = data.assets.find((x) => x.id === id);
                return `<div class="asset-line"><img src="${esc(resolveAssetImg(a?.image))}" alt="Billboard" /><span><strong>${esc(a?.name || id)}</strong><small>${esc(a?.location || '')}</small></span></div>`;
              })
              .join('')}
            <h3 class="section-label">Creative</h3>
            <label class="upload-zone" style="${uploadingReviewCreative ? 'opacity:.65;pointer-events:none' : ''}">
              ${global.icon('upload', 22)}
              <span>${uploadingReviewCreative ? 'Uploading creative...' : esc(c.creative || 'Upload Ad Creative')}</span>
              <small>Upload ad creative • Saved directly to campaign ${esc(c.id)}</small>
              <input type="file" accept="image/*,.pdf" data-cr-upload ${uploadingReviewCreative ? 'disabled' : ''} />
            </label>
            ${
              c.creativeUrl
                ? `<div style="margin-top:8px;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
                    <div style="display:flex;align-items:center;gap:10px">
                      <img src="${esc(c.creativeUrl)}" alt="Brand creative preview" style="width:64px;height:40px;object-fit:cover;border-radius:4px" />
                      <div><strong style="font-size:12px;display:block;color:#1e293b">${esc(c.creative || 'Brand Artwork')}</strong><small style="font-size:10px;color:${S().isSupabaseStorageUrl(c.creativeUrl) ? '#047857' : '#92400e'}">${S().isSupabaseStorageUrl(c.creativeUrl) ? `✓ Creative Saved (${esc(c.id)})` : '✓ Saved with Campaign Review'}</small></div>
                    </div>
                    ${S().isSupabaseStorageUrl(c.creativeUrl) ? `<a href="${esc(c.creativeUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:10px;font-weight:700;padding:3px 9px;border-radius:4px;background:#e0f2fe;color:#075985;border:1px solid #7dd3fc;text-decoration:none">Open Image</a>` : ''}
                  </div>`
                : ''
            }
            <div class="actions end">
              ${
                (() => {
                  let r = 'agency';
                  try {
                    const s = JSON.parse(localStorage.getItem('taaraa_auth_session') || '{}');
                    if (s && s.role) r = String(s.role).toLowerCase();
                  } catch {}
                  return r === 'brand'
                    ? '<a href="/brand" class="btn-outline">Back to Brand Home</a>'
                    : '<a href="/ooh-ad-exchange" class="btn-outline">Back to OOH Ad Exchange</a>';
                })()
              }
              ${c.paid ? '<span class="status status-payment-successful">Payment Successful</span>' : `<button type="button" class="btn-primary" data-cr-pay>PAY NOW (${S().money(total)})</button>`}
            </div>
          </section>
          <aside class="panel">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px">
              <h3 style="margin:0">Price breakdown</h3>
              ${snap ? '<span class="auto-calc-pill">Snapshot Locked ✓</span>' : ''}
            </div>
            ${
              snapSb
                ? `<div class="price-lines snapshot-breakdown" style="margin-bottom:12px;padding-bottom:10px;border-bottom:1px dashed #cbd5e1">
                    <div><span>OOH Asset Cost (${snap.campaignDays || 1}d)</span><strong>${S().money(snapTotals.assetCost || 0)}</strong></div>
                    ${snapSb.printer ? `<div><span>Printer (${esc(snapSb.printer.name)})</span><strong>${S().money(snapTotals.printerCost || 0)}</strong></div>` : ''}
                    ${snapSb.fabricator ? `<div><span>Fabricator (${esc(snapSb.fabricator.name)})</span><strong>${S().money(snapTotals.fabricatorCost || 0)}</strong></div>` : ''}
                    ${snapSb.installer ? `<div><span>Installer (${esc(snapSb.installer.name)})</span><strong>${S().money(snapTotals.installerCost || 0)}</strong></div>` : ''}
                    ${snapSb.logistics ? `<div><span>Logistics (${Number(snapSb.logistics.distanceKm || 0).toFixed(2)} KM)</span><strong>${S().money(snapTotals.logisticsCost || 0)}</strong></div>` : ''}
                    ${snapSb.proofRunner ? `<div><span>Proof Runner (${Number(snapSb.proofRunner.distanceKm || 0).toFixed(2)} KM)</span><strong>${S().money(snapTotals.proofRunnerCost || 0)}</strong></div>` : ''}
                  </div>`
                : ''
            }
            <div class="price-lines">
              <div><span>Grand Total (Net)</span><strong>${S().money(net)}</strong></div>
              <div><span>Platform fee (1.5%)</span><strong>${S().money(fee)}</strong></div>
              <div><span>Subtotal before GST</span><strong>${S().money(subtotal)}</strong></div>
              <div><span>GST (18%)</span><strong>${S().money(gst)}</strong></div>
              <div class="total"><span>Brand total payable</span><strong>${S().money(total)}</strong></div>
            </div>
            <p class="hint">${snap ? 'Historical campaign pricing snapshot is preserved even if stakeholder master rates are updated later.' : 'Payments and brand notifications are recorded live across all modules.'}</p>
          </aside>
        </div>
      `;
      global.refreshIcons(mount);

      mount.querySelector('[data-cr-upload]')?.addEventListener('change', (e) => {
        const f = e.target.files?.[0];
        if (!f) return;
        uploadingReviewCreative = true;
        draw();
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const sizeStr = f.size ? `${(f.size / (1024 * 1024)).toFixed(2)} MB` : '';
            const sbRes = await S().uploadCampaignCreativeToSupabase({
              campaignId: c.id,
              jobCode: S().campaignJobCode(c),
              brandName: c.brand,
              campaignName: c.name,
              fileName: f.name,
              fileDataOrUrl: reader.result,
              fileSize: sizeStr,
            });
            if (!sbRes || !sbRes.success) {
              alert('Failed to upload creative: ' + (sbRes?.error || 'Unknown error'));
            }
          } catch (err) {
            alert('Failed to upload creative: ' + (err?.message || err));
          } finally {
            uploadingReviewCreative = false;
            draw();
          }
        };
        reader.readAsDataURL(f);
      });

      mount.querySelector('[data-cr-pay]')?.addEventListener('click', () => {
        S().changeCampaign(c.id, { paid: true, status: 'Approved' });
        S().recordWorkflowEventInDb({
          eventType: 'BRAND_PAYMENT_COMPLETED',
          campaignId: c.id,
          brand: c.brand,
          jobCode: S().campaignJobCode(c),
          details: { amount: total, brand: c.brand, creative: c.creative },
        });
        UI().showSuccessModal({
          title: 'Notice',
          description: `Payment of ${S().money(total)} received! Campaign approved and work orders activated across all partner portals.`,
        });
        draw();
      });
    };
    const onReviewSync = () => {
      if (uploadingReviewCreative) return;
      const active = document.activeElement;
      if (active && mount.contains(active) && ['INPUT', 'SELECT', 'TEXTAREA'].includes(active.tagName)) {
        return;
      }
      draw();
    };
    window.addEventListener('taaraa_db_hydrated', onReviewSync);
    window.addEventListener('taaraa_demo_update', onReviewSync);
    window.addEventListener('taaraa_pipeline_sync_event', onReviewSync);
    draw();
  }

  // =========================================================
  // Campaign Monitor (/campaigns/<id>/monitor)
  // =========================================================
  function initCampaignMonitor() {
    const mount = document.getElementById('campaign-monitor-mount');
    if (!mount) return;
    const cid = mount.getAttribute('data-campaign-id');
    if (global.TaaraaPipelineView && global.TaaraaPipelineView.mountCampaignPipeline) {
      global.TaaraaPipelineView.mountCampaignPipeline(mount, { campaignId: cid, mode: 'agency' });
      return;
    }
    mount.innerHTML = '<p class="empty">Campaign pipeline view failed to load.</p>';
  }

  document.addEventListener('DOMContentLoaded', () => {
    initExchange();
    initCampaignReview();
    initCampaignMonitor();
  });
})(window);
