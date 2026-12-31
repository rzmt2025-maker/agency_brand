/* TAARAA OS Auth, Registration & Agency Profile Pages */
(function (global) {
  const S = () => global.TaaraaStore;
  const esc = (v) => S().escapeHtml(v);

  const AGENCY_FIELDS = [
    { label: 'Agency Permanent ID', name: 'nizamId', required: false, disabled: true, defaultDisplay: 'Auto generated (AGY-XXXX-XXXX)' },
    { label: "Agency Stakeholder's ID", name: 'agencyStakeholderId', required: false, disabled: true, defaultDisplay: 'Auto generated (STK-AGY-XXXXX)' },
    { label: 'Organization Name', name: 'name', placeholder: 'e.g. Horizon Media Agency' },
    { label: 'Business Type', name: 'business', options: ['OOH Media Agency', 'Advertising Agency', 'Brand', 'Media Owner', 'Creative Agency'] },
    { label: 'Office Address', name: 'address', placeholder: 'City, State' },
    { label: 'Contact Person', name: 'contact', placeholder: 'Full name' },
    { label: 'Mobile Number', name: 'mobile', type: 'tel', placeholder: '+91 98765 43210' },
    { label: 'GST Number', name: 'gst', placeholder: 'e.g. 33AABCH1234F1Z5' },
  ];

  const PROFILE_FIELDS = [
    ...AGENCY_FIELDS,
    { label: 'Email Address', name: 'email', type: 'email', placeholder: 'ops@agency.com' },
  ];

  function renderGenericFields(fields, initial, opts) {
    const mode = (opts && opts.mode) || 'register';
    return fields
      .map((f) => {
        const req = f.required !== false && !f.disabled;
        const val = (initial && initial[f.name]) || '';
        if (f.disabled) {
          const displayVal = mode === 'profile'
            ? (initial && (initial.code || initial[f.name])) || f.defaultDisplay || 'Auto generated (Permanent ID)'
            : f.defaultDisplay || 'Auto generated (Permanent ID)';
          return `<label class="field field-disabled"><span>${esc(f.label)}</span><input name="${esc(f.name)}" type="text" value="${esc(displayVal)}" disabled aria-disabled="true" tabindex="-1" class="input-disabled-permanent" /></label>`;
        }
        if (f.options) {
          return `<label class="field"><span>${esc(f.label)}${req ? '<b> *</b>' : ''}</span><select name="${esc(f.name)}" ${req ? 'required' : ''}>${f.options
            .map((o) => `<option value="${esc(o)}" ${val === o ? 'selected' : ''}>${esc(o)}</option>`)
            .join('')}</select></label>`;
        }
        return `<label class="field"><span>${esc(f.label)}${req ? '<b> *</b>' : ''}</span><input name="${esc(f.name)}" type="${esc(f.type || 'text')}" value="${esc(val)}" ${req ? 'required' : ''} placeholder="${esc(f.placeholder || '')}" /></label>`;
      })
      .join('');
  }

  const BRAND_FIELDS = [
    { label: 'Brand Permanent ID', name: 'brandId', required: false, disabled: true, defaultDisplay: 'Auto generated (BRD-XXXX-XXXX)' },
    { label: 'Brand Name', name: 'name', placeholder: 'e.g. Apex Footwear' },
    { label: 'Industry / Category', name: 'business', options: ['Retail & Fashion', 'FMCG & Beverage', 'Automotive', 'Real Estate', 'Technology & Electronics', 'Healthcare', 'Other'] },
    { label: 'Office Address', name: 'address', placeholder: 'City, State' },
    { label: 'Contact Person', name: 'contact', placeholder: 'Full name' },
    { label: 'Mobile Number', name: 'mobile', type: 'tel', placeholder: '+91 98765 43210' },
    { label: 'GST Number', name: 'gst', placeholder: 'e.g. 33AABCA1234F1Z5' },
  ];

  function initRegister() {
    const mount = document.getElementById('register-form-mount');
    if (!mount) return;
    const data = S().getDemo();
    const sp = new URLSearchParams(window.location.search || '');
    let accountRole = (sp.get('role') || sp.get('type') || '').trim().toLowerCase() === 'brand' ? 'brand' : 'agency';
    let draftVals = {
      name: sp.get('name') || '',
      business: sp.get('business') || '',
      address: sp.get('address') || '',
      contact: sp.get('contact') || '',
      mobile: sp.get('mobile') || '',
      email: sp.get('email') || '',
      gst: sp.get('gst') || '',
      password: '',
      confirmPassword: '',
      ...(sp.get('nizamId') ? { nizamId: sp.get('nizamId') } : {}),
    };
    let showRegPass = false;
    let showRegConfirm = false;

    const captureDraft = () => {
      const formEl = mount.querySelector('[data-generic-form]');
      if (!formEl) return;
      formEl.querySelectorAll('input[name], select[name]').forEach((el) => {
        if (el.disabled) return;
        draftVals[el.name] = el.value;
      });
    };

    const drawRegister = () => {
      const isBrand = accountRole === 'brand';
      const activeFields = isBrand ? BRAND_FIELDS : AGENCY_FIELDS;
      mount.innerHTML = `
        <div class="portal-role-switcher" role="tablist" aria-label="Select Account Type">
          <button type="button" role="tab" aria-selected="${!isBrand ? 'true' : 'false'}" class="portal-role-btn ${!isBrand ? 'active is-agency' : ''}" data-reg-role="agency">
            <span class="portal-role-icon">${global.icon('building-2', 16)}</span>
            <span><strong>Agency</strong><small>OOH Media Agency</small></span>
          </button>
          <button type="button" role="tab" aria-selected="${isBrand ? 'true' : 'false'}" class="portal-role-btn ${isBrand ? 'active is-brand' : ''}" data-reg-role="brand">
            <span class="portal-role-icon">${global.icon('award', 16)}</span>
            <span><strong>Brand</strong><small>Advertiser / Brand</small></span>
          </button>
        </div>
        <form data-generic-form>
          <div class="form-grid">
            ${renderGenericFields(activeFields, draftVals)}
            <label class="field" style="grid-column:1/-1"><span>Email<b> *</b></span><input name="email" type="email" required value="${esc(draftVals.email || '')}" placeholder="${isBrand ? 'brand@company.com' : 'agency@company.com'}" autocomplete="email" /></label>
            <label class="field">
              <span>Password<b> *</b></span>
              <div class="password-box">
                <input name="password" type="${showRegPass ? 'text' : 'password'}" minlength="6" required value="${esc(draftVals.password || '')}" placeholder="Password" autocomplete="new-password" data-reg-pass />
                <button type="button" class="btn-ghost icon-button" data-reg-toggle-pass aria-label="Show password">${global.icon(showRegPass ? 'eye-off' : 'eye', 17)}</button>
              </div>
            </label>
            <label class="field">
              <span>Confirm Password<b> *</b></span>
              <div class="password-box">
                <input name="confirmPassword" type="${showRegConfirm ? 'text' : 'password'}" minlength="6" required value="${esc(draftVals.confirmPassword || '')}" placeholder="Confirm Password" autocomplete="new-password" data-reg-confirm />
                <button type="button" class="btn-ghost icon-button" data-reg-toggle-confirm aria-label="Show confirm password">${global.icon(showRegConfirm ? 'eye-off' : 'eye', 17)}</button>
              </div>
            </label>
          </div>
          <div style="display:none;background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;padding:9px 12px;border-radius:8px;font-size:12.5px;margin:12px 0" data-reg-error></div>
          <button type="submit" class="btn-primary w-full mt-4 ${isBrand ? 'is-brand-submit' : ''}" data-reg-submit>Register ${isBrand ? 'Brand' : 'Agency'} ${global.icon('arrow-right', 15)}</button>
        </form>
      `;
      global.refreshIcons(mount);

      const errBox = mount.querySelector('[data-reg-error]');
      const showErr = (msg) => {
        if (!errBox) return;
        errBox.textContent = msg;
        errBox.style.display = msg ? 'block' : 'none';
      };

      mount.querySelectorAll('[data-reg-role]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const nextRole = btn.getAttribute('data-reg-role') === 'brand' ? 'brand' : 'agency';
          if (nextRole === accountRole) return;
          captureDraft();
          draftVals.business = '';
          accountRole = nextRole;
          drawRegister();
        });
      });

      mount.querySelector('[data-reg-toggle-pass]')?.addEventListener('click', () => {
        captureDraft();
        showRegPass = !showRegPass;
        drawRegister();
      });
      mount.querySelector('[data-reg-toggle-confirm]')?.addEventListener('click', () => {
        captureDraft();
        showRegConfirm = !showRegConfirm;
        drawRegister();
      });

      mount.querySelector('[data-generic-form]')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        showErr('');
        captureDraft();
        const fd = new FormData(e.target);
        const v = Object.fromEntries(fd.entries());
        const email = String(v.email || '').trim().toLowerCase();
        const password = String(v.password || '');
        const confirmPassword = String(v.confirmPassword || '');
        if (password.length < 6) {
          showErr('Password must be at least 6 characters long.');
          return;
        }
        if (password !== confirmPassword) {
          showErr('Password and Confirm Password do not match.');
          return;
        }
        const { password: _p, confirmPassword: _cp, nizamId: _ignoredNizam, brandId: _ignoredBrandId, ...orgFields } = v;
        const submitBtn = mount.querySelector('[data-reg-submit]');
        if (submitBtn) {
          submitBtn.disabled = true;
          submitBtn.textContent = 'Creating account...';
        }
        const presetNizam = (sp.get('nizamId') || '').trim();
        let code = isBrand
          ? `BRD-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`
          : (presetNizam || `AGY-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`);
        let agencyStakeholderId = isBrand ? '' : `STK-AGY-${Math.floor(10000 + Math.random() * 90000)}`;
        let savedRecord = { ...orgFields, email, role: accountRole, code };
        let serverResponded = false;
        try {
          const res = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...orgFields, role: accountRole, email, password, ...(isBrand ? {} : { nizamId: code }) }),
          });
          if (res.status !== 404) {
            serverResponded = true;
            const json = await res.json().catch(() => ({}));
            if (!res.ok || !json?.success) {
              showErr(json?.error || `Could not register ${isBrand ? 'brand' : 'agency'} account. Please try again.`);
              if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.innerHTML = `Register ${isBrand ? 'Brand' : 'Agency'} ${global.icon('arrow-right', 15)}`;
                global.refreshIcons(submitBtn);
              }
              return;
            }
            code = json.brandId || json.agencyId || json.code || json.account?.code || code;
            agencyStakeholderId = isBrand ? '' : (json.agencyStakeholderId || json.stakeholderId || json.account?.agencyStakeholderId || agencyStakeholderId);
            savedRecord = isBrand
              ? (json.account?.brand || { ...savedRecord, brandId: code, code })
              : (json.account?.agency || { ...savedRecord, code, agencyId: code, agencyStakeholderId, stakeholderId: agencyStakeholderId });
          }
        } catch {
          if (serverResponded) return;
        }

        const cur = S().getDemo();
        if (isBrand) {
          S().updateDemo({ signedIn: false });
        } else {
          S().updateDemo({ signedIn: false, agency: { ...cur.agency, ...savedRecord, email, code, agencyId: code, agencyStakeholderId, stakeholderId: agencyStakeholderId } });
        }
        try {
          sessionStorage.setItem('taaraa_last_registered_email', email);
          sessionStorage.setItem(
            'taaraa_last_registered_account',
            JSON.stringify({
              role: accountRole,
              email,
              code,
              agencyStakeholderId,
              record: savedRecord,
            })
          );
          localStorage.setItem('taaraa_remembered_email', email);
          localStorage.removeItem('taaraa_registered_users');
        } catch {}
        S().recordWorkflowEventInDb({ eventType: isBrand ? 'BRAND_REGISTERED' : 'AGENCY_REGISTERED', role: accountRole, details: { name: savedRecord.name, email, code } });
        window.location.href = '/register/review';
      });
    };

    drawRegister();
  }

  function initRegisterReview() {
    const mount = document.getElementById('register-review-mount');
    if (!mount) return;
    const data = S().getDemo();
    let regAcct = null;
    try {
      const raw = sessionStorage.getItem('taaraa_last_registered_account');
      regAcct = raw ? JSON.parse(raw) : null;
    } catch {}
    const isBrand = regAcct && regAcct.role === 'brand';
    const rec = (regAcct && regAcct.record) || data.agency || {};
    const reviewFields = isBrand
      ? [...BRAND_FIELDS, { label: 'Email Address', name: 'email' }]
      : PROFILE_FIELDS;
    const checks = [
      'I confirm my mobile number is correct',
      'I confirm my email address is correct',
      'I agree to the Terms of Service and Privacy Policy',
    ];
    mount.innerHTML = `
      <div style="margin-bottom:12px">
        <span class="role-pill-badge ${isBrand ? 'is-brand' : 'is-agency'}">${isBrand ? 'Brand Account' : 'Agency Account'}</span>
      </div>
      <div class="review-list">
        ${reviewFields.map((f) => {
          const val = f.name === 'nizamId'
            ? (rec.agencyId || rec.code || regAcct?.code || 'Auto generated (Permanent ID)')
            : f.name === 'brandId'
            ? (rec.brandId || rec.code || regAcct?.code || 'Auto generated (BRD-XXXX-XXXX)')
            : f.name === 'agencyStakeholderId'
            ? (rec.agencyStakeholderId || rec.stakeholderId || regAcct?.agencyStakeholderId || 'Auto generated (STK-AGY-XXXXX)')
            : (rec[f.name] || '—');
          return `<div><span>${esc(f.label)}</span><strong>${esc(val)}</strong></div>`;
        }).join('')}
      </div>
      <h3 class="section-label">Confirmation</h3>
      ${checks
        .map(
          (t, i) =>
            `<label class="check-row"><input type="checkbox" checked data-rev-check="${i}" />${esc(t)}</label>`
        )
        .join('')}
      <button type="button" class="btn-primary w-full mt-5 ${isBrand ? 'is-brand-submit' : ''}" data-create-agency-btn>Create ${isBrand ? 'Brand' : 'Agency'} Account ${global.icon('arrow-right', 15)}</button>
    `;
    global.refreshIcons(mount);
    const btn = mount.querySelector('[data-create-agency-btn]');
    const boxes = mount.querySelectorAll('[data-rev-check]');
    const sync = () => {
      btn.disabled = !Array.from(boxes).every((b) => b.checked);
    };
    boxes.forEach((b) => b.addEventListener('change', sync));
    btn.addEventListener('click', () => {
      window.location.href = '/register/success';
    });
  }

  function initRegisterSuccess() {
    const codeEl = document.getElementById('agency-code-display');
    const codeLabelEl = document.getElementById('account-code-label');
    const stkWrapEl = document.getElementById('agency-stk-wrap');
    const stkEl = document.getElementById('agency-stakeholder-id-display');
    const emailEl = document.getElementById('agency-email-display');
    const copyBtn = document.getElementById('copy-agency-code-btn');
    const dlBtn = document.getElementById('download-agency-code-btn');
    if (!codeEl) return;
    let regAcct = null;
    try {
      const raw = sessionStorage.getItem('taaraa_last_registered_account');
      regAcct = raw ? JSON.parse(raw) : null;
    } catch {}
    const isBrand = regAcct && regAcct.role === 'brand';
    const agency = S().getDemo().agency || {};
    const code = isBrand
      ? (regAcct.code || regAcct.record?.brandId || 'BRD-4827-1936')
      : (regAcct?.code || agency.agencyId || agency.code || 'AGY-4827-1936');
    const stkId = isBrand ? '' : (regAcct?.agencyStakeholderId || agency.agencyStakeholderId || agency.stakeholderId || 'STK-AGY-48271');
    let regEmail = regAcct?.email || agency.email || '';
    try { regEmail = sessionStorage.getItem('taaraa_last_registered_email') || regEmail; } catch {}
    if (codeLabelEl) codeLabelEl.textContent = isBrand ? 'Brand ID' : 'Agency ID';
    codeEl.textContent = code;
    if (stkWrapEl) stkWrapEl.style.display = isBrand ? 'none' : '';
    if (stkEl && stkId) stkEl.textContent = stkId;
    if (emailEl) emailEl.textContent = `Login Email: ${regEmail || '—'}`;
    if (copyBtn) copyBtn.innerHTML = `${global.icon('copy', 15)} ${isBrand ? 'Copy Brand ID' : 'Copy IDs'}`;
    global.refreshIcons(copyBtn);
    copyBtn?.addEventListener('click', async () => {
      const copyTxt = isBrand ? `Brand ID: ${code}` : `Agency Permanent ID: ${code} | Agency Stakeholder ID: ${stkId}`;
      await navigator.clipboard?.writeText(copyTxt);
      copyBtn.innerHTML = `${global.icon('copy', 15)} Copied`;
      global.refreshIcons(copyBtn);
      setTimeout(() => {
        copyBtn.innerHTML = `${global.icon('copy', 15)} ${isBrand ? 'Copy Brand ID' : 'Copy IDs'}`;
        global.refreshIcons(copyBtn);
      }, 2000);
    });
    dlBtn?.addEventListener('click', () => {
      const txt = isBrand
        ? `TAARAA OS Brand ID: ${code}\nEmail: ${regEmail}\n`
        : `TAARAA OS Agency Permanent ID: ${code}\nTAARAA OS Agency Stakeholder ID: ${stkId}\nEmail: ${regEmail}\n`;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([txt], { type: 'text/plain' }));
      a.download = isBrand ? 'taaraa-brand-id.txt' : 'taaraa-agency-ids.txt';
      a.click();
      URL.revokeObjectURL(a.href);
    });
  }

  function initSignIn() {
    const mount = document.getElementById('signin-mount');
    if (!mount) return;
    let showPass = false;
    let authError = '';
    let signingIn = false;
    let remembered = true;
    let userEmail = '';
    try {
      const qp = new URLSearchParams(window.location.search);
      userEmail = (qp.get('email') || localStorage.getItem('taaraa_remembered_email') || '').trim();
    } catch {}
    let userPass = '';

    const isPathAllowedForRole = (path, role) => {
      const clean = String(path || '').split('?')[0];
      if (!clean.startsWith('/') || clean.startsWith('//') || clean === '/signin' || clean === '/register') return false;
      if (role === 'brand') {
        return clean === '/brand' || clean.startsWith('/brand/') || clean.startsWith('/campaigns/');
      }
      return !(clean === '/brand' || clean.startsWith('/brand/'));
    };

    const draw = () => {
      mount.innerHTML = `
        <div>
          <div class="auth-switch-tabs" style="display:flex;gap:6px;background:#f1f5f9;padding:4px;border-radius:12px;margin-bottom:16px">
            <a href="/signin" style="flex:1;text-align:center;padding:8px 12px;border-radius:9px;font-size:13px;font-weight:700;background:#ffffff;color:#0f172a;text-decoration:none;box-shadow:0 1px 2px rgba(15,23,42,.08)">Sign In</a>
            <a href="/register" style="flex:1;text-align:center;padding:8px 12px;border-radius:9px;font-size:13px;font-weight:700;color:#475569;text-decoration:none">Register</a>
          </div>
          <h1>Sign In</h1>
          ${authError ? `<div style="background:#fef2f2;border:1px solid #fecaca;color:#b91c1c;padding:9px 12px;border-radius:8px;font-size:12.5px;margin-bottom:12px" data-si-error>${esc(authError)}</div>` : ''}
          <form data-signin-form>
            <label class="field"><span>Email</span><input type="email" required placeholder="you@company.com" value="${esc(userEmail)}" autocomplete="email" data-si-email /></label>
            <label class="field">
              <span>Password</span>
              <div class="password-box">
                <input type="${showPass ? 'text' : 'password'}" required placeholder="Password" value="${esc(userPass)}" autocomplete="current-password" data-si-pass />
                <button type="button" class="btn-ghost icon-button" data-toggle-pass aria-label="${showPass ? 'Hide password' : 'Show password'}">${global.icon(showPass ? 'eye-off' : 'eye', 17)}</button>
              </div>
            </label>
            <button class="btn-primary w-full mt-4" type="submit" ${signingIn ? 'disabled' : ''}>${signingIn ? 'Signing in...' : `Sign In ${global.icon('arrow-right', 15)}`}</button>
          </form>
        </div>
      `;
      global.refreshIcons(mount);

      const clearErr = () => {
        authError = '';
        mount.querySelector('[data-si-error]')?.remove();
      };
      mount.querySelector('[data-si-email]')?.addEventListener('input', (e) => {
        userEmail = e.target.value;
        clearErr();
      });
      mount.querySelector('[data-si-pass]')?.addEventListener('input', (e) => {
        userPass = e.target.value;
        clearErr();
      });
      mount.querySelector('[data-toggle-pass]')?.addEventListener('click', () => {
        showPass = !showPass;
        draw();
      });
      mount.querySelector('[data-signin-form]')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const em = (mount.querySelector('[data-si-email]')?.value || userEmail).trim().toLowerCase();
        const pw = mount.querySelector('[data-si-pass]')?.value ?? userPass;
        userEmail = em;
        userPass = pw;
        signingIn = true;
        authError = '';
        draw();

        let match = null;
        try {
          const res = await fetch('/api/auth/signin', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: em, password: pw }),
          });
          const json = await res.json().catch(() => ({}));
          if (res.ok && json?.success && json.session) {
            match = json.session;
          } else {
            signingIn = false;
            authError = json?.error || 'Invalid email or password. Please verify your credentials.';
            draw();
            return;
          }
        } catch {
          signingIn = false;
          authError = 'Unable to connect to the authentication server. Please try again.';
          draw();
          return;
        }
        const authRole = String(match.role || 'agency').toLowerCase();
        const defaultTarget = match.target || (authRole === 'brand' ? '/brand' : '/home');
        try { sessionStorage.removeItem('taaraa_last_registered_email'); } catch {}
        try {
          if (remembered) localStorage.setItem('taaraa_remembered_email', em);
          else localStorage.removeItem('taaraa_remembered_email');
          localStorage.setItem(
            'taaraa_auth_session',
            JSON.stringify({
              signedIn: true,
              email: match.email,
              role: authRole,
              label: match.label,
              code: match.code || '',
              target: defaultTarget,
              signedInAt: new Date().toISOString(),
            })
          );
        } catch {}
        const cur = S().getDemo();
        S().updateDemo({
          signedIn: true,
          ...(match.agency && typeof match.agency === 'object' ? { agency: { ...cur.agency, ...match.agency } } : {}),
        });
        S().recordWorkflowEventInDb({ eventType: 'USER_SIGNED_IN', role: authRole, details: { email: match.email, target: defaultTarget } });
        let nextDest = defaultTarget;
        try {
          const qp = new URLSearchParams(window.location.search);
          const nextParam = (qp.get('next') || '').trim();
          if (nextParam && isPathAllowedForRole(nextParam, authRole)) {
            nextDest = nextParam;
          }
        } catch {}
        window.location.href = nextDest;
      });
    };

    draw();
  }

  function initProfile() {
    const mount = document.getElementById('agency-profile-mount');
    if (!mount) return;
    let editing = false;

    const draw = () => {
      const data = S().getDemo();
      mount.innerHTML = `
        <div class="panel narrow">
          <div class="panel-top">
            <h2>${esc(data.agency.name)}</h2>
            <span class="status status-approved">Active Agency Account</span>
          </div>
          ${
            editing
              ? `<form data-profile-form>
                  <div class="form-grid">${renderGenericFields(PROFILE_FIELDS, data.agency, { mode: 'profile' })}</div>
                  <div class="actions end">
                    <button type="button" class="btn-outline" data-cancel-edit>Cancel</button>
                    <button type="submit" class="btn-primary">Save Profile</button>
                  </div>
                </form>`
              : `<div class="review-list">
                  <div><span>Agency Permanent ID</span><strong>${esc(data.agency.agencyId || data.agency.code || '—')} · Permanently assigned</strong></div>
                  <div><span>Agency Stakeholder's ID</span><strong>${esc(data.agency.agencyStakeholderId || data.agency.stakeholderId || '—')} · Linked across modules</strong></div>
                  <div><span>Account Status</span><strong>Active Agency Account</strong></div>
                  ${PROFILE_FIELDS.filter((f) => f.name !== 'nizamId' && f.name !== 'agencyStakeholderId').map((f) => `<div><span>${esc(f.label)}</span><strong>${esc(data.agency[f.name] || '—')}</strong></div>`).join('')}
                </div>
                <div class="actions end">
                  <a href="/home" class="btn-outline">Back to Home</a>
                  <button type="button" class="btn-primary" data-start-edit>Edit Profile</button>
                </div>`
          }
        </div>
      `;
      mount.querySelector('[data-start-edit]')?.addEventListener('click', () => {
        editing = true;
        draw();
      });
      mount.querySelector('[data-cancel-edit]')?.addEventListener('click', () => {
        editing = false;
        draw();
      });
      mount.querySelector('[data-profile-form]')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const v = Object.fromEntries(new FormData(e.target).entries());
        const cur = S().getDemo();
        S().updateDemo({ agency: { ...cur.agency, ...v } });
        S().recordWorkflowEventInDb({ eventType: 'AGENCY_PROFILE_UPDATED', role: 'agency', details: { name: v.name } });
        editing = false;
        draw();
      });
    };
    window.addEventListener('taaraa_db_hydrated', () => { if (!editing) draw(); });
    draw();
  }

  document.addEventListener('DOMContentLoaded', () => {
    initRegister();
    initRegisterReview();
    initRegisterSuccess();
    initSignIn();
    initProfile();
  });
})(window);
