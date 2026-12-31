/* TAARAA OS Brand Dashboard & Pipeline Review (/brand) */
(function (global) {
  const S = () => global.TaaraaStore;
  const UI = () => global.TaaraaUI;
  const G = () => global.TaaraaGen;
  const esc = (v) => S().escapeHtml(v);

  const STAGES = [
    { key: 'Live', icon: 'radio', defaultNote: 'Payment received and campaign pushed live by the agency.' },
    { key: 'Printing', icon: 'printer', defaultNote: 'Creative sent to the print partner and printed on flex.' },
    { key: 'Fabricator', icon: 'factory', defaultNote: 'Fabricator manufactured structural frames and handed off to logistics.' },
    { key: 'Logistics', icon: 'truck', defaultNote: 'Printed material dispatched to the site.' },
    { key: 'Installing', icon: 'hard-hat', defaultNote: 'Installer mounting the creative on the board.' },
    { key: 'Campaign', icon: 'bar-chart-3', defaultNote: 'Campaign running. Pick a day to see its verified photo.' },
    { key: 'Completed', icon: 'check', defaultNote: 'Campaign finished and verified.' },
  ];

  function mountCampaignPipeline(mount, opts) {
    if (!mount) return;
    if (typeof mount._pipelineCleanup === 'function') mount._pipelineCleanup();

    const options = opts || {};
    const cid = options.campaignId || '';
    const mode = options.mode === 'agency' ? 'agency' : 'brand';
    const pipelineInit = S().getPipelineState();
    let stage = typeof options.initialStage === 'number'
      ? options.initialStage
      : (pipelineInit.stageStep >= 4 ? 5 : Math.min(5, pipelineInit.stageStep || 0));
    let viewMode = 'stage';
    let generatingSlot = null;
    let uploadingPipeCreative = false;
    let notified = false;

    const getStoredStakeholderPair = (role) => {
      let p1 = null;
      let p2 = null;
      try {
        const jcp = JSON.parse(localStorage.getItem(`taaraa_job_completion_proofs_${role}`) || '{}');
        const jip = JSON.parse(localStorage.getItem(`taaraa_job_installer_proofs_${role}`) || '{}');
        p1 = jcp['agency-ramraj'] || Object.values(jcp)[0] || null;
        p2 = jip['agency-ramraj'] || Object.values(jip)[0] || null;
        if (role === 'proof-runner') {
          const prs = JSON.parse(localStorage.getItem('taaraa_proof_runner_state_proof-runner') || '{}');
          p1 = prs.scanImage || p1;
          p2 = prs.billboardImage || p2;
        }
      } catch {}
      return { p1, p2 };
    };

    const getStageDualProofs = (stIndex, pipeline, c) => {
      const campCreative = S().getBrandCreativeForCampaign({ campaignId: c?.id, brandName: c?.brand, campaignName: c?.name });
      const creativeImg = c?.creativeUrl || campCreative?.imageUrl || pipeline.creative.imageUrl || '';
      const creativeFileName = c?.creative || campCreative?.fileName || pipeline.creative.fileName || 'Master Creative File';
      const prnPair = getStoredStakeholderPair('printer');
      const fabPair = getStoredStakeholderPair('fabricator');
      const logPair = getStoredStakeholderPair('logistics');
      const insPair = getStoredStakeholderPair('installer');
      const prfPair = getStoredStakeholderPair('proof-runner');
      switch (stIndex) {
        case 0:
          return {
            stakeholder: 'Brand Operations',
            stageTitle: 'Creative Ingestion & Live Broadcast',
            stageTime: pipeline.stages?.live?.time || '',
            stageNote: pipeline.stages?.live?.note || '',
            proof1: {
              title: '1. Brand Creative Master File',
              subtitle: creativeFileName,
              image: creativeImg,
              status: 'Brand Uploaded',
              desc: `Resolution formatted for 40 × 20 ft Unipole. Aspect ratio: ${pipeline.creative.aspectRatio || '2:1'}.`,
            },
            proof2: {
              title: '2. Campaign Broadcast Signal',
              subtitle: `CH-01 • ${pipeline.creative.publishedByBoard ? 'Broadcasting Live' : 'Ready to Broadcast'}`,
              image: creativeImg,
              status: pipeline.creative.publishedByBoard ? 'Live on Network' : 'Ready to Broadcast',
              desc: 'Central transmission feed broadcasting creative signals to printer, fabricator, and field units.',
            },
          };
        case 1: {
          const img1 = pipeline.stages.printing?.proofPhoto || prnPair.p1 || '';
          const img2 = pipeline.stages.printing?.installerPhoto || prnPair.p2 || '';
          return {
            stakeholder: 'Chennai Print Hub (PRN-001)',
            stageTitle: 'Commercial Printing & Operator Verification',
            stageTime: pipeline.stages.printing?.time || '',
            stageNote: pipeline.stages.printing?.note || '',
            proof1: {
              title: '1. Printer has completed the poster',
              subtitle: 'Large-Format Digital Printing',
              image: img1,
              status: img1 ? 'Print Verified' : 'Awaiting Print',
              desc: 'Large-format digital printer has finished printing the brand poster with accurate colors and details.',
            },
            proof2: {
              title: '2. Poster collected by the installer',
              subtitle: 'Custody Handover to Skyline Crew',
              image: img2,
              status: img2 ? 'Collected by Installer' : 'Pending Handover',
              desc: 'Professional installer carefully collecting the finished printed poster.',
            },
          };
        }
        case 2: {
          const img1 = pipeline.stages.fabricator?.proofPhoto || fabPair.p1 || '';
          const img2 = pipeline.stages.fabricator?.handoverPhoto || fabPair.p2 || '';
          return {
            stakeholder: 'Shree / Metro Fabricators (FAB-001)',
            stageTitle: 'Structural Frame Fabrication & Logistics Handover',
            stageTime: pipeline.stages.fabricator?.time || '',
            stageNote: pipeline.stages.fabricator?.note || '',
            proof1: {
              title: '1. Fabricator has created the ready products',
              subtitle: 'Fabrication Workshop Completion',
              image: img1,
              status: img1 ? 'Fabrication Verified' : 'Awaiting Fabrication',
              desc: 'Fabricator workshop showing completed fabricated structures arranged cleanly with the brand design.',
            },
            proof2: {
              title: '2. Logistic collecting the product from the fabricator',
              subtitle: 'Workshop Loading Handover',
              image: img2,
              status: img2 ? 'Collected by Logistics' : 'Pending Collection',
              desc: 'Logistics worker carefully collecting finished fabricated products from the workshop.',
            },
          };
        }
        case 3: {
          const img1 = pipeline.stages.logistics?.proofPhoto || logPair.p1 || '';
          const img2 = pipeline.stages.logistics?.deliveryPhoto || pipeline.stages.logistics?.handoverPhoto || logPair.p2 || '';
          return {
            stakeholder: 'FastMove Logistics (LOG-001)',
            stageTitle: 'Freight Transit & Site Delivery Handover',
            stageTime: pipeline.stages.logistics?.time || '',
            stageNote: pipeline.stages.logistics?.note || '',
            proof1: {
              title: '1. Logistic delivering the product to the installer',
              subtitle: 'Job Site Logistics Handover',
              image: img1,
              status: img1 ? 'Delivering to Installer' : 'Pending Dispatch',
              desc: 'Logistics worker handing over packaged product to installer at job site.',
            },
            proof2: {
              title: '2. Product delivered safely on site',
              subtitle: 'On-Site Delivery at Anna Salai',
              image: img2,
              status: img2 ? 'Delivered Safely' : 'In Transit',
              desc: 'Delivered billboard structures and printed vinyl rolls safely on site at Panagal Park junction.',
            },
          };
        }
        case 4: {
          const img1 = pipeline.stages.installing?.proofPhoto || insPair.p1 || '';
          const img2 = pipeline.stages.installing?.handoverPhoto || insPair.p2 || '';
          return {
            stakeholder: 'Skyline Installers (INS-001)',
            stageTitle: 'Billboard Erection & Mounting',
            stageTime: pipeline.stages.installing?.time || '',
            stageNote: pipeline.stages.installing?.note || '',
            proof1: {
              title: '1. Installer collecting products from the fabricator',
              subtitle: 'Workshop Loading Handover',
              image: img1,
              status: img1 ? 'Collected from Fabricator' : 'Pending Pickup',
              desc: 'Installer receiving finished fabricated product from fabricator in workshop loading area.',
            },
            proof2: {
              title: '2. Installer has completed the installation',
              subtitle: 'Installed onto Wall / Storefront',
              image: img2,
              status: img2 ? 'Installation Completed' : 'Pending Installation',
              desc: 'Professional installer standing next to freshly installed poster/signage displaying complete brand design.',
            },
          };
        }
        case 5: {
          const img1 = pipeline.stages.campaign?.proofPhoto || prfPair.p1 || '';
          const img2 = pipeline.stages.campaign?.eveningPhoto || prfPair.p2 || '';
          return {
            stakeholder: 'ProofRunner™ Mobile App',
            stageTitle: 'Scanner Interface & Proof Runner Field Verification',
            stageTime: pipeline.stages.campaign?.time || '',
            stageNote: pipeline.stages.campaign?.note || '',
            proof1: {
              title: '1. Scanner interface displaying the design',
              subtitle: 'Smartphone Barcode / QR Scanner UI',
              image: img1,
              status: img1 ? 'Scanner Verified' : 'Pending Audit',
              desc: 'Clean modern smartphone screen mockup showing barcode/QR scanner interface with the brand design visible.',
            },
            proof2: {
              title: '2. Proof runner scanning the product',
              subtitle: 'Field Proof Runner QR Verification',
              image: img2,
              status: img2 ? 'Billboard Capture Verified' : 'Pending Photo',
              desc: 'Professional proof runner holding a smartphone and scanning the barcode/QR code on the branded product/poster.',
            },
          };
        }
        case 6:
        default: {
          const day1Proof = S().generateDailyProof(1, c?.id);
          const morningImg = day1Proof?.morningBoard?.isGenerated
            ? day1Proof.morningBoard.image
            : (pipeline.stages.completed?.finalBillboardPhoto || '');
          return {
            singleProof: true,
            stakeholder: 'TAARAA OS Smart Settlement Contract',
            stageTitle: 'Completed Billboard — Morning Daylight Verification',
            stageTime: pipeline.stages.completed?.time || '',
            stageNote: pipeline.stages.completed?.note || '',
            proof1: {
              title: 'Completed Billboard — Morning Daylight View',
              subtitle: 'Mapped from Day 01 iBox™ Morning Daylight View (08:30 AM IST)',
              image: morningImg,
              status: morningImg ? '✓ Morning Daylight Verified' : 'Awaiting Day 01 Morning View',
              desc: 'Single verified completion proof mapped directly from the Morning Daylight View generated in Campaign Days.',
            },
          };
        }
      }
    };

    const mirrorProofToStakeholder = (role, slotNum, imageUrl) => {
      if (!imageUrl || !['printer', 'fabricator', 'logistics', 'installer', 'proof-runner'].includes(role)) return;
      try {
        const jcpKey = `taaraa_job_completion_proofs_${role}`;
        const jipKey = `taaraa_job_installer_proofs_${role}`;
        const jcp = JSON.parse(localStorage.getItem(jcpKey) || '{}');
        const jip = JSON.parse(localStorage.getItem(jipKey) || '{}');
        if (slotNum === 1) jcp['agency-ramraj'] = imageUrl;
        else jip['agency-ramraj'] = imageUrl;
        S().safeSetStorage(jcpKey, jcp);
        S().safeSetStorage(jipKey, jip);
        const jobsPatch = { jobCompletionProofs: jcp, jobInstallerProofs: jip };
        if (role === 'proof-runner') {
          const prsKey = 'taaraa_proof_runner_state_proof-runner';
          const prs = JSON.parse(localStorage.getItem(prsKey) || '{}');
          if (slotNum === 1) {
            prs.scanImage = imageUrl;
            prs.scanned = true;
            prs.activeView1 = 'scan-photo';
          } else {
            prs.billboardImage = imageUrl;
            prs.captured = true;
          }
          S().safeSetStorage(prsKey, prs);
          jobsPatch.proofRunnerState = prs;
        }
        S().syncStakeholderToDb(role, { jobs: jobsPatch });
      } catch {}
    };

    const handleGenProof = async (stIndex, slotNum, c) => {
      generatingSlot = `${stIndex}-${slotNum}`;
      draw();
      try {
        if (stIndex === 6) {
          const campCr = S().getBrandCreativeForCampaign({ campaignId: c.id, brandName: c.brand, campaignName: c.name });
          const refImgUrl = c.creativeUrl || campCr?.imageUrl || '';
          const res = await G().generateStakeholderAIImage({
            role: 'daily-audit',
            slot: 1,
            day: 1,
            campaignId: c.id,
            campaignName: c.name,
            brandName: c.brand,
            jobCode: S().campaignJobCode(c),
            customReferenceImage: refImgUrl,
          });
          if (res && res.imageUrl) {
            let savedUrl = res.imageUrl;
            if (S().saveDailyProofToBoard) {
              const br = await S().saveDailyProofToBoard({
                campaignId: c.id,
                day: 1,
                slot: 1,
                slotKey: 'iboxMorning',
                imageUrl: res.imageUrl,
                jobCode: S().campaignJobCode(c),
                brandName: c.brand,
                campaignName: c.name,
                assetCode: (c.assetIds || [])[0] || 'CH17-02-001',
                location: c.location,
              });
              if (br && br.url) savedUrl = br.url;
            } else {
              S().updateDailyProofSlot(1, 'iboxMorning', savedUrl, c.id);
            }
            S().updateStakeholderLiveSlot('completed', 1, savedUrl, 'Completed proof loaded from Day 01 Morning Daylight View');
          }
          return;
        }
        const roleMap = { 0: 'printer', 1: 'printer', 2: 'fabricator', 3: 'logistics', 4: 'installer', 5: 'proof-runner' };
        const role = roleMap[stIndex] || 'installer';
        const campCr = S().getBrandCreativeForCampaign({ campaignId: c.id, brandName: c.brand, campaignName: c.name });
        const refImgUrl = c.creativeUrl || campCr?.imageUrl || '';
        const res = await G().generateStakeholderAIImage({
          role,
          slot: slotNum,
          campaignId: c.id,
          campaignName: c.name,
          brandName: c.brand,
          jobCode: S().campaignJobCode(c),
          customReferenceImage: refImgUrl,
        });
        if (res && res.imageUrl) {
          S().updateStakeholderLiveSlot(role, slotNum, res.imageUrl, `Generated verified AI proof for ${role} slot ${slotNum}`);
          mirrorProofToStakeholder(role, slotNum, res.imageUrl);
        }
      } catch (err) {
        alert('Could not generate AI proof: ' + (err?.message || err));
      } finally {
        generatingSlot = null;
        draw();
      }
    };

    const draw = () => {
      const data = S().getDemo();
      const pipeline = S().getPipelineState();
      const c = (data.campaigns || []).find((x) => x.id === cid);
      if (!c) {
        mount.innerHTML = '<p class="empty">Campaign not found.</p>';
        return;
      }

      const stCls = (c.status || '').toLowerCase().replace(/\s+/g, '-');
      const isRamraj = c.brand === 'RAMRAJ' || c.id === 'CMP-004';
      const currentStep = isRamraj ? Math.max((pipeline.stageStep || 0) + 1, 4) : c.status === 'Completed' ? 6 : 5;
      const progress = c.status === 'Completed' ? 100 : isRamraj ? Math.max(pipeline.progress, 75) : c.progress ?? 33;
      const reached = c.status === 'Completed' ? 6 : currentStep;
      const verified = c.status === 'Completed' ? 45 : isRamraj ? pipeline.verifiedDays || 28 : Math.max(c.proofDay ?? 1, Math.ceil(progress * 0.45));

      const renderSlotCard = (stIndex, slotNum, p, isBlue, isSingle) => {
        const isGen = generatingSlot === `${stIndex}-${slotNum}`;
        const isLiveCreativeSlot = stIndex === 0 && slotNum === 1;
        const isSbUrl = S().isSupabaseStorageUrl(p.image);
        const isRemoteUrl = p.image && (p.image.startsWith('https://') || p.image.startsWith('http://') || p.image.startsWith('/media/'));
        const imgHeight = isSingle ? '280px' : '208px';
        return `
          <div style="background:#fff;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;box-shadow:0 1px 2px rgba(0,0,0,.04);display:flex;flex-direction:column;justify-content:space-between">
            <div style="padding:10px 12px;border-bottom:1px solid #f1f5f9;display:flex;align-items:center;justify-content:space-between;background:#f8fafc;gap:6px;flex-wrap:wrap">
              <div style="display:flex;align-items:center;gap:6px">
                <span style="width:18px;height:18px;border-radius:50%;background:${isBlue ? '#4f46e5' : '#2563eb'};color:#fff;font-size:10px;font-weight:700;display:inline-flex;align-items:center;justify-content:center">${slotNum}</span>
                <strong style="font-size:12px;color:#0f172a">${esc(p.title)}</strong>
              </div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                ${isSbUrl ? '<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:4px;background:#ecfdf5;color:#047857;border:1px solid #a7f3d0">Saved ✓</span>' : ''}
                ${isRemoteUrl ? `<a href="${esc(p.image)}" target="_blank" rel="noopener noreferrer" style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:4px;background:#e0f2fe;color:#075985;border:1px solid #7dd3fc;text-decoration:none">Open Image</a>` : ''}
                ${p.image && !isLiveCreativeSlot && !(stIndex === 0 && slotNum === 2) ? '<span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:4px;background:#f3e8ff;color:#6b21a8;border:1px solid #d8b4fe">AI Gen</span>' : ''}
                <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:4px;background:${isBlue ? '#dbeafe' : '#d1fae5'};color:${isBlue ? '#1e40af' : '#065f46'}">${esc(p.status)}</span>
              </div>
            </div>
            ${
              p.image
                ? `<div style="position:relative;height:${imgHeight};background:#f1f5f9;overflow:hidden;cursor:pointer" data-zoom-slot="${stIndex}-${slotNum}">
                    <img src="${esc(p.image)}" alt="${esc(p.title)}" style="width:100%;height:100%;object-fit:cover" />
                  </div>`
                : isLiveCreativeSlot
                ? `<label style="height:${imgHeight};background:#f8fafc;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;text-align:center;cursor:pointer">
                    <strong style="font-size:12px;color:#1e293b">No Brand Creative Uploaded Yet</strong>
                    <p style="font-size:11px;color:#64748b;margin:4px 0 10px;max-width:280px">Upload poster/creative here — saved directly to campaign ${esc(c.id)}.</p>
                    <span class="btn-primary btn-sm" style="background:#059669">${global.icon('upload', 13)} <span>${uploadingPipeCreative ? 'Uploading...' : 'Upload Creative'}</span></span>
                    <input type="file" accept="image/*,.pdf" data-pipe-creative-upload style="display:none" ${uploadingPipeCreative ? 'disabled' : ''} />
                  </label>`
                : `<div style="height:${imgHeight};background:#f8fafc;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:16px;text-align:center">
                    <strong style="font-size:12px;color:#1e293b">${stIndex === 6 ? 'Morning Daylight View Not Generated Yet' : 'No Image Generated Yet'}</strong>
                    <p style="font-size:11px;color:#64748b;margin:4px 0 10px;max-width:280px">${stIndex === 6 ? 'Generate Day 01 Morning Daylight View to populate this Completed proof.' : 'Click below to generate scene matching your brand creative.'}</p>
                    <button type="button" class="btn-primary btn-sm" style="background:${isBlue ? '#4f46e5' : '#2563eb'}" data-gen-slot="${stIndex}-${slotNum}" ${isGen ? 'disabled' : ''}>
                      ${global.icon('sparkles', 13, isGen ? 'animate-spin' : '')} <span>${isGen ? 'Generating AI Proof...' : 'Generate with AI'}</span>
                    </button>
                  </div>`
            }
            <div style="padding:12px;background:#fff;display:flex;align-items:center;justify-content:space-between;gap:8px">
              <div style="min-width:0;flex:1">
                <span style="font-size:11px;font-weight:700;color:#334155;display:block">${esc(p.subtitle)}</span>
                <p style="font-size:11px;color:#64748b;margin:2px 0 0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.desc)}</p>
              </div>
              ${
                isLiveCreativeSlot
                  ? `<label class="btn-outline btn-sm" style="cursor:pointer;white-space:nowrap" title="Upload new creative for this campaign">
                      ${global.icon('upload', 12)} <span>${uploadingPipeCreative ? 'Uploading...' : (p.image ? 'Replace' : 'Upload')}</span>
                      <input type="file" accept="image/*,.pdf" data-pipe-creative-upload style="display:none" ${uploadingPipeCreative ? 'disabled' : ''} />
                    </label>`
                  : (p.image ? `<button type="button" class="btn-ghost icon-button" data-gen-slot="${stIndex}-${slotNum}" title="Re-generate AI proof" ${isGen ? 'disabled' : ''}>${global.icon('refresh-cw', 13, isGen ? 'animate-spin' : '')}</button>` : '')
              }
            </div>
          </div>
        `;
      };

      const stageThemes = ['blue', 'sky', 'amber', 'purple', 'orange', 'teal', 'emerald'];
      const renderModuleCard = (stIndex) => {
        const dual = getStageDualProofs(stIndex, pipeline, c);
        const stageInfo = STAGES[stIndex] || STAGES[1];
        const stageTheme = stageThemes[stIndex] || 'blue';
        const hasAnyImage = dual.proof1.image || dual.proof2?.image;
        const gridStyle = dual.singleProof
          ? 'display:grid;grid-template-columns:1fr;max-width:560px;gap:16px'
          : 'display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:16px';
        return `
          <div style="margin:16px 0;padding:16px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:16px">
            <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:12px;flex-wrap:wrap;gap:8px">
              <div>
                <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">
                  ${global.sectionIcon(stageInfo.icon, stageTheme, 15)}
                  <span style="font-size:10px;font-weight:800;padding:2px 10px;border-radius:999px;background:#dbeafe;color:#1e40af">MODULE ${stIndex === 0 ? 'LIVE' : stIndex}: ${stageInfo.key.toUpperCase()}</span>
                  <span style="font-size:12px;font-weight:700;color:#334155">${hasAnyImage || stIndex <= reached ? '✓ Verified by Stakeholder' : 'Pending Milestone'}</span>
                  ${dual.stageTime ? `<span style="font-size:11px;color:#64748b">• ${esc(dual.stageTime)}</span>` : ''}
                </div>
                <p style="font-size:12px;color:#475569;margin:4px 0 0"><strong>Partner:</strong> ${esc(dual.stakeholder)} • <strong>Module:</strong> ${esc(dual.stageTitle)}</p>
                ${dual.stageNote ? `<p style="font-size:11px;color:#047857;margin:3px 0 0">${esc(dual.stageNote)}</p>` : ''}
              </div>
              <span style="font-size:11px;font-weight:700;color:#64748b;background:#fff;border:1px solid #e2e8f0;padding:4px 10px;border-radius:8px">Job Code: <strong>${esc(c.jobCode || S().campaignJobCode(c))}</strong></span>
            </div>
            <div style="${gridStyle}">
              ${renderSlotCard(stIndex, 1, dual.proof1, false, Boolean(dual.singleProof))}
              ${dual.singleProof ? '' : renderSlotCard(stIndex, 2, dual.proof2, true, false)}
            </div>
          </div>
        `;
      };

      const day1Proof = S().generateDailyProof(1, c.id);
      const hasDay1 = day1Proof.morningBoard.isGenerated || day1Proof.eveningBoard.isGenerated || day1Proof.proofRunnerDay.isGenerated || day1Proof.proofRunnerEvening.isGenerated;
      const topActionHtml = mode === 'agency'
        ? `<a href="/ooh-ad-exchange" class="btn-outline btn-sm" style="text-decoration:none">← OOH Ad Exchange</a>`
        : `<button type="button" class="btn-outline btn-sm" data-back-camps>← All campaigns</button>`;

      mount.innerHTML = `
        <section class="panel">
          <div class="panel-top">
            <div><span class="eyebrow">${esc(c.brand)}</span><h2>${esc(c.name)}</h2><small class="job-code">Campaign ID: ${esc(c.id)} · Job Code: ${esc(S().campaignJobCode(c))}</small></div>
            <div class="actions">
              ${topActionHtml}
              <span class="status status-${stCls}">${esc(c.status)}</span>
            </div>
          </div>
          <div class="chevron-pipeline">
            ${STAGES.map(
              (st, i) => `
              <button type="button" class="chev ${i <= reached ? 'reached' : ''} ${i === stage ? 'active' : ''}" data-chev-stage="${i}">
                <span class="chev-icon">${global.icon(st.icon, 18)}</span>
                <span class="chev-text">
                  <strong>${st.key}</strong>
                  ${i === 5 ? `<small>${esc(c.name)}</small><span class="chev-bar"><i style="width:${progress}%"></i></span><small>${progress}%</small>` : ''}
                </span>
              </button>`
            ).join('')}
          </div>
          <div style="margin:12px 0;padding:10px;background:#fff;border:1px solid #e2e8f0;border-radius:12px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
              <span style="font-size:11px;font-weight:700;color:#64748b">VIEW MODE:</span>
              <button type="button" class="${viewMode === 'stage' ? 'btn-primary btn-sm' : 'btn-outline btn-sm'}" data-vm="stage">${global.icon('layers', 14)} <span>Single Module View</span></button>
              <button type="button" class="${viewMode === 'all-modules' ? 'btn-primary btn-sm' : 'btn-outline btn-sm'}" data-vm="all-modules">${global.icon('layout-grid', 14)} <span>View All 6 Modules Separately</span></button>
            </div>
          </div>
          ${viewMode === 'all-modules' ? [1, 2, 3, 4, 5, 6].map(renderModuleCard).join('') : renderModuleCard(stage)}
          <div class="panel-top">
            <div style="display:flex;align-items:center;gap:10px">${global.sectionIcon('calendar-days', 'emerald', 16)}<div><h3>Campaign Days</h3><small>Total: 45 days • Hover for instant preview or click any day to open the 4-Angle Pop-Up</small></div></div>
            <button type="button" class="btn-link" style="color:#047857;font-weight:700" data-open-day="${hasDay1 ? (verified || 1) : 1}">${hasDay1 ? `Open Today's Day ${String(verified || 1).padStart(2, '0')} Audit →` : 'Open Day 01 Audit →'}</button>
          </div>
          <div class="calendar-demo brand-days">
            ${Array.from({ length: 45 }, (_, i) => {
              const d = i + 1;
              const dp = S().generateDailyProof(d, c.id);
              const ok = dp.isExactDayGenerated || hasDay1 || d <= verified;
              return `<button type="button" class="${ok ? 'filled' : ''}" data-open-day="${d}">${String(d).padStart(2, '0')}</button>`;
            }).join('')}
          </div>
          ${
            mode === 'agency'
              ? `<div class="actions" style="margin-top:16px">
                  <button type="button" class="btn-outline" data-ag-mail>${global.icon('bell', 16)} Push Page in Mail</button>
                  ${c.status !== 'Completed' ? '<button type="button" class="btn-primary" data-ag-comp>Mark Completed &amp; Verified</button>' : ''}
                </div>
                ${notified ? '<div class="inline-notice">Page pushed in mail.</div>' : ''}`
              : ''
          }
        </section>
      `;
      global.refreshIcons(mount);

      mount.querySelector('[data-back-camps]')?.addEventListener('click', () => {
        if (options.onBack) options.onBack();
      });
      mount.querySelectorAll('[data-chev-stage]').forEach((b) =>
        b.addEventListener('click', () => {
          stage = Number(b.getAttribute('data-chev-stage'));
          viewMode = 'stage';
          draw();
        })
      );
      mount.querySelectorAll('[data-vm]').forEach((b) =>
        b.addEventListener('click', () => {
          viewMode = b.getAttribute('data-vm');
          draw();
        })
      );
      mount.querySelectorAll('[data-gen-slot]').forEach((b) =>
        b.addEventListener('click', (e) => {
          e.stopPropagation();
          const [sIdx, sl] = b.getAttribute('data-gen-slot').split('-').map(Number);
          handleGenProof(sIdx, sl, c);
        })
      );
      mount.querySelectorAll('[data-pipe-creative-upload]').forEach((inp) =>
        inp.addEventListener('change', (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          uploadingPipeCreative = true;
          draw();
          const reader = new FileReader();
          reader.onload = async () => {
            try {
              const sizeStr = file.size ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : '';
              const res = await S().uploadCampaignCreativeToSupabase({
                campaignId: c.id,
                jobCode: S().campaignJobCode(c),
                brandName: c.brand,
                campaignName: c.name,
                fileName: file.name,
                fileDataOrUrl: reader.result,
                fileSize: sizeStr,
              });
              if (!res || !res.success) {
                alert('Creative upload failed: ' + (res?.error || 'Unknown error'));
              } else if (!res.isSupabase) {
                alert(`Creative "${file.name}" saved locally.`);
              }
            } catch (err) {
              alert('Creative upload failed: ' + (err?.message || err));
            } finally {
              uploadingPipeCreative = false;
              draw();
            }
          };
          reader.readAsDataURL(file);
        })
      );
      mount.querySelectorAll('[data-zoom-slot]').forEach((div) =>
        div.addEventListener('click', () => {
          const [sIdx, sl] = div.getAttribute('data-zoom-slot').split('-').map(Number);
          const dual = getStageDualProofs(sIdx, S().getPipelineState(), c);
          const p = sl === 1 ? dual.proof1 : dual.proof2;
          if (p) UI().showLightbox(p.image, p.title, p.subtitle, p.desc);
        })
      );
      mount.querySelectorAll('[data-open-day]').forEach((b) =>
        b.addEventListener('click', () => {
          const d = Number(b.getAttribute('data-open-day')) || 1;
          const actRef = S().getBrandCreativeForCampaign({ campaignId: c.id, brandName: c.brand, campaignName: c.name });
          UI().openBrandDailyProofDrawer({
            day: d,
            totalDays: 45,
            campaignId: c.id,
            campaignName: c.name,
            brandName: c.brand,
            jobCode: S().campaignJobCode(c),
            assetCode: (c.assetIds || [])[0] || 'CH17-02-001',
            location: c.location,
            customReferenceImage: (c.creativeUrl && !String(c.creativeUrl).includes('data:image/svg+xml') ? c.creativeUrl : '') || actRef?.imageUrl || '',
            onClose: () => draw(),
          });
        })
      );
      if (UI().bindDailyHoverPopup) {
        UI().bindDailyHoverPopup(mount, () => ({
          campaignId: c.id,
          totalDays: 45,
          campaignName: c.name,
        }));
      }
      mount.querySelector('[data-ag-mail]')?.addEventListener('click', () => {
        notified = true;
        draw();
      });
      mount.querySelector('[data-ag-comp]')?.addEventListener('click', () => {
        S().changeCampaign(c.id, { status: 'Completed', progress: 100, proofDay: verified || 45 });
        draw();
      });
    };

    const onSync = () => {
      if (document.body.contains(mount)) draw();
    };
    const onStorage = (e) => {
      if (e.key && (e.key.startsWith('taaraa_brand_pipeline') || e.key.startsWith('taaraa_job_') || e.key.startsWith('taaraa_proof_runner_state') || e.key === 'taaraa-demo-v2')) {
        onSync();
      }
    };
    window.addEventListener('taaraa_db_hydrated', onSync);
    window.addEventListener('taaraa_pipeline_sync_event', onSync);
    window.addEventListener('taaraa_demo_update', onSync);
    window.addEventListener('storage', onStorage);

    mount._pipelineCleanup = () => {
      window.removeEventListener('taaraa_db_hydrated', onSync);
      window.removeEventListener('taaraa_pipeline_sync_event', onSync);
      window.removeEventListener('taaraa_demo_update', onSync);
      window.removeEventListener('storage', onStorage);
    };

    draw();
  }

  function initBrand() {
    const mount = document.getElementById('brand-mount');
    if (!mount) return;

    const CREATIVE_STUDIOS = [
      {
        id: 'inkvox',
        name: 'InkVox',
        tag: 'COPY & VOICE AI',
        icon: 'pen-tool',
        theme: 'sky',
        desc: 'Generate high-impact OOH headlines, campaign taglines, brand scripts, and voiceover copy in seconds.',
        features: ['OOH Headline & Hook Generator', 'Multilingual Regional Ad Copy', 'Brand Tone & Script Studio'],
      },
      {
        id: 'graphina',
        name: 'GRAPHINA',
        tag: 'VISUAL DESIGN STUDIO',
        icon: 'palette',
        theme: 'indigo',
        desc: 'Create print-ready billboard posters, hoarding layouts, and brand visual systems tailored to every format.',
        features: ['40×20 ft & Unipole Poster Layouts', 'Brand Color & Typography Lock', 'Print-Ready High-Resolution Exports'],
      },
      {
        id: 'reelo-ai',
        name: 'REELO AI',
        tag: 'MOTION & REELS AI',
        icon: 'film',
        theme: 'rose',
        desc: 'Transform static brand creatives into dynamic DOOH motion loops, social reels, and animated ad spots.',
        features: ['DOOH Motion Billboard Loops', 'Short-Form Campaign Reels', 'Auto Aspect-Ratio Adaptation'],
      },
    ];

    let brandFilter = 'All';
    const readCidFromUrl = () => {
      try {
        const sp = new URLSearchParams(window.location.search || '');
        return sp.get('campaignId') || sp.get('cid') || '';
      } catch {
        return '';
      }
    };
    const readSectionFromUrl = () => {
      try {
        if (window.location.pathname === '/brand/add-campaign') return 'add-campaign';
        const sp = new URLSearchParams(window.location.search || '');
        if (sp.get('campaignId') || sp.get('cid')) return 'campaigns';
        const sec = (sp.get('section') || '').trim().toLowerCase();
        if (sec === 'campaigns' || sec === 'creative-suite' || sec === 'office-daily' || sec === 'ticket-box' || sec === 'gram-box' || sec === 'add-agency' || sec === 'add-campaign') return sec;
        const initSec = (mount.getAttribute('data-initial-section') || '').trim().toLowerCase();
        if (initSec) return initSec;
      } catch {}
      return 'hub';
    };
    const readStudioFromUrl = () => {
      try {
        const sp = new URLSearchParams(window.location.search || '');
        return (sp.get('studio') || '').trim().toLowerCase();
      } catch {
        return '';
      }
    };
    try { sessionStorage.removeItem('taaraa_brand_selected_cid'); } catch {}
    let cid = readCidFromUrl();
    let section = cid ? 'campaigns' : readSectionFromUrl();
    let pendingStudioId = readStudioFromUrl();
    let uploadingCreative = false;
    let brandNotice = null;
    let lastCreatedAgency = null;

    // Dedicated Brand Add Campaign state
    const BILLBOARD_IMG = '/static/images/reboard-billboard.jpg?v=20261209d';
    const resolveAssetImg = (img) => (img && !String(img).includes('data:image/svg+xml') ? img : BILLBOARD_IMG);
    const parseNum = (v) => Number(String(v || '').split('/')[0]?.replace(/[^0-9.]/g, '') || 0);
    let campSaving = false;
    let campError = '';
    let campSelectedAssets = [];
    let campSelectedPartners = [];
    let campForm = {
      brand: '',
      customBrand: '',
      agency: '',
      name: '',
      location: '',
      channel: '',
      start: '',
      end: '',
      notify: 'Email',
      creative: '',
      creativeUrl: '',
      creativeDataUrl: '',
    };

    const calcBrandCampCosts = (data) => {
      const days =
        campForm.start && campForm.end
          ? Math.max(1, Math.round((new Date(campForm.end).getTime() - new Date(campForm.start).getTime()) / 864e5) + 1)
          : 0;
      const assetCost = campSelectedAssets.reduce((t, id) => {
        const a = (data.assets || []).find((x) => x.id === id);
        return t + parseNum(a?.amount) * (days || Number(a?.days || 30));
      }, 0);
      const partnerCost = campSelectedPartners.reduce((t, id) => {
        const p = (data.partners || []).find((x) => x.id === id);
        return t + parseNum(p?.rate);
      }, 0);
      const autoBudget = String(Math.round(assetCost + partnerCost));
      return { days, assetCost, partnerCost, autoBudget };
    };

    const openBrandAssetPicker = () => {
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
          <div class="tabs">${['All', 'Billboard', 'Unipole', 'Digital OOH', 'Transit', 'Gantry', 'Bus Shelter', 'Mall LED'].map((t) => `<button type="button" class="${t === filter ? 'tab active' : 'tab'}" data-bap-tab="${t}">${t}</button>`).join('')}</div>
          <div class="search-field" style="margin-bottom:10px">${global.icon('search', 16)}<input value="${esc(q)}" placeholder="Search OOH inventory or location" data-bap-search /></div>
          <div class="picker-list">
            ${items
              .map(
                (a) => `<div class="picker-item">
                <img src="${esc(resolveAssetImg(a.image))}" alt="${esc(a.name)}" />
                <div><strong>${esc(a.name)}</strong><small>${esc(a.id)} · ${esc(a.location)} · ${esc(a.area)}</small></div>
                <b>${esc(a.rate)}</b>
                <button type="button" class="${campSelectedAssets.includes(a.id) ? 'btn-outline btn-sm' : 'btn-primary btn-sm'}" data-bap-pick="${esc(a.id)}">${campSelectedAssets.includes(a.id) ? 'Remove' : '+ Add'}</button>
              </div>`
              )
              .join('')}
          </div>
          <div class="actions end"><button type="button" class="btn-primary" data-bap-done>Done · ${campSelectedAssets.length} selected</button></div>
        `;
        global.refreshIcons(body);
        body.querySelectorAll('[data-bap-tab]').forEach((b) =>
          b.addEventListener('click', () => {
            filter = b.getAttribute('data-bap-tab');
            renderPicker(body, doClose);
          })
        );
        const inp = body.querySelector('[data-bap-search]');
        inp?.addEventListener('input', () => {
          q = inp.value;
          renderPicker(body, doClose);
          const ni = body.querySelector('[data-bap-search]');
          ni?.focus();
          ni?.setSelectionRange(q.length, q.length);
        });
        body.querySelectorAll('[data-bap-pick]').forEach((b) =>
          b.addEventListener('click', () => {
            const id = b.getAttribute('data-bap-pick');
            campSelectedAssets = campSelectedAssets.includes(id)
              ? campSelectedAssets.filter((x) => x !== id)
              : [...campSelectedAssets, id];
            renderPicker(body, doClose);
          })
        );
        body.querySelector('[data-bap-done]')?.addEventListener('click', () => {
          doClose();
          draw();
        });
      };
      UI().showModal({ title: 'Select OOH Inventory Assets', wide: true, bodyHtml: '', onMount: renderPicker });
    };

    const openBrandPartnerPicker = () => {
      let pTab = 'Fabricators';
      let q = '';
      const renderPicker = (body, doClose) => {
        const data = S().getDemo();
        const items = (data.partners || []).filter(
          (p) => p.category === pTab && `${p.name} ${p.location}`.toLowerCase().includes(q.toLowerCase())
        );
        body.innerHTML = `
          <div class="tabs">${['Fabricators', 'Printers', 'Logistics', 'Installers', 'Proof Runners'].map((t) => `<button type="button" class="${t === pTab ? 'tab active' : 'tab'}" data-bpp-tab="${t}">${t}</button>`).join('')}</div>
          <div class="search-field" style="margin-bottom:10px">${global.icon('search', 16)}<input value="${esc(q)}" placeholder="Search delivery partner by name or city" data-bpp-search /></div>
          <div class="picker-list">
            ${items
              .map(
                (p) => `<div class="picker-item">
                <span class="avatar">${esc((p.name || 'P')[0])}</span>
                <div><strong>${esc(p.name)}</strong><small>${esc(p.location)} · ${esc(p.service)}</small></div>
                <b>${esc(p.rate)}</b>
                <button type="button" class="${campSelectedPartners.includes(p.id) ? 'btn-outline btn-sm' : 'btn-primary btn-sm'}" data-bpp-pick="${esc(p.id)}">${campSelectedPartners.includes(p.id) ? 'Remove' : '+ Add'}</button>
              </div>`
              )
              .join('')}
          </div>
          <div class="actions end"><button type="button" class="btn-primary" data-bpp-done>Done · ${campSelectedPartners.length} selected</button></div>
        `;
        global.refreshIcons(body);
        body.querySelectorAll('[data-bpp-tab]').forEach((b) =>
          b.addEventListener('click', () => {
            pTab = b.getAttribute('data-bpp-tab');
            renderPicker(body, doClose);
          })
        );
        const inp = body.querySelector('[data-bpp-search]');
        inp?.addEventListener('input', () => {
          q = inp.value;
          renderPicker(body, doClose);
          const ni = body.querySelector('[data-bpp-search]');
          ni?.focus();
          ni?.setSelectionRange(q.length, q.length);
        });
        body.querySelectorAll('[data-bpp-pick]').forEach((b) =>
          b.addEventListener('click', () => {
            const id = b.getAttribute('data-bpp-pick');
            campSelectedPartners = campSelectedPartners.includes(id)
              ? campSelectedPartners.filter((x) => x !== id)
              : [...campSelectedPartners, id];
            renderPicker(body, doClose);
          })
        );
        body.querySelector('[data-bpp-done]')?.addEventListener('click', () => {
          doClose();
          draw();
        });
      };
      UI().showModal({ title: 'Select Delivery Partners', wide: true, bodyHtml: '', onMount: renderPicker });
    };

    const updateHeaderAndBreadcrumbs = () => {
      const bc = document.getElementById('brand-breadcrumbs');
      const titleEl = document.getElementById('brand-page-title');
      const badgeEl = document.getElementById('brand-page-badge');

      const headerMeta =
        section === 'campaigns'
          ? { title: 'Campaigns', icon: 'megaphone', theme: 'blue', bc: 'Campaigns' }
          : section === 'add-campaign'
            ? { title: 'AD Campaign', icon: 'file-plus', theme: 'blue', bc: 'AD Campaign' }
            : section === 'add-agency'
              ? { title: 'Add Agency', icon: 'building-2', theme: 'blue', bc: 'Add Agency' }
              : section === 'creative-suite'
                ? { title: 'Creative Suite', icon: 'sparkles', theme: 'purple', bc: 'Creative Suite' }
                : section === 'office-daily'
                  ? { title: 'Office Daily', icon: 'briefcase', theme: 'amber', bc: 'Office Daily' }
                  : section === 'ticket-box'
                    ? { title: 'TicketBack', icon: 'ticket', theme: 'emerald', bc: 'TicketBack' }
                    : section === 'gram-box'
                      ? { title: 'GramBox', icon: 'package', theme: 'teal', bc: 'GramBox' }
                      : { title: 'Brand', icon: 'award', theme: 'indigo', bc: '' };

      if (titleEl) titleEl.textContent = headerMeta.title;
      if (badgeEl) {
        badgeEl.className = `page-heading-badge theme-${headerMeta.theme}`;
        badgeEl.innerHTML = `<i data-lucide="${headerMeta.icon}" style="width:22px;height:22px"></i>`;
        global.refreshIcons(badgeEl);
      }
      if (!bc) return;
      if (!headerMeta.bc && !cid) {
        bc.innerHTML = '<a href="/brand" data-bc-hub>Home</a><span>/</span><span>Brand</span>';
      } else if (section === 'add-agency' || section === 'add-campaign') {
        bc.innerHTML = `<a href="/brand" data-bc-hub>Home</a><span>/</span><a href="/brand?section=campaigns" data-bc-camps>Campaigns</a><span>/</span><span>${esc(headerMeta.bc)}</span>`;
        bc.querySelector('[data-bc-camps]')?.addEventListener('click', (e) => {
          e.preventDefault();
          setBrandView('campaigns', '');
          draw();
        });
      } else {
        bc.innerHTML = `<a href="/brand" data-bc-hub>Home</a><span>/</span><span>${esc(headerMeta.bc || 'Campaigns')}</span>`;
      }
      bc.querySelectorAll('[data-bc-hub]').forEach((el) =>
        el.addEventListener('click', (e) => {
          e.preventDefault();
          setBrandView('hub', '');
          if (typeof mount._pipelineCleanup === 'function') mount._pipelineCleanup();
          mount._activePipelineCid = '';
          draw();
        })
      );
    };

    const setBrandView = (nextSection, nextCid, opts) => {
      section = nextCid ? 'campaigns' : (nextSection || 'hub');
      cid = nextCid || '';
      try { sessionStorage.removeItem('taaraa_brand_selected_cid'); } catch {}
      if (!opts?.skipHistory && typeof window !== 'undefined' && window.history?.pushState) {
        const nextUrl = cid
          ? `/brand?campaignId=${encodeURIComponent(cid)}`
          : section === 'add-campaign'
            ? '/brand/add-campaign'
            : section !== 'hub'
              ? `/brand?section=${encodeURIComponent(section)}`
              : '/brand';
        try {
          if (window.location.pathname + window.location.search !== nextUrl) {
            window.history.pushState({ section, cid }, '', nextUrl);
          }
        } catch {}
      }
      updateHeaderAndBreadcrumbs();
    };

    const openAgencyCreatedModal = (created) => {
      if (!created) return;
      const signupUrl =
        `/register?nizamId=${encodeURIComponent(created.nizamId)}` +
        `&name=${encodeURIComponent(created.name || '')}` +
        `&contact=${encodeURIComponent(created.contact || '')}` +
        `&email=${encodeURIComponent(created.email || '')}` +
        `&mobile=${encodeURIComponent(created.phone || '')}` +
        `&address=${encodeURIComponent(created.location || '')}` +
        `&gst=${encodeURIComponent(created.gst || '')}` +
        `&business=${encodeURIComponent(created.business || 'OOH Media Agency')}`;
      UI().showModal({
        title: 'Agency Created Successfully',
        bodyHtml: `
          <div style="text-align:center;padding:6px 0 4px">
            <div class="success-mark">${global.icon('check', 27)}</div>
            <span class="brand-hub-pill theme-emerald" style="margin-bottom:8px">ACTIVE AGENCY</span>
            <h3 style="margin:6px 0 6px;font-size:18px;color:#0f172a">${esc(created.name)} has been created!</h3>
            <p style="margin:0 0 14px;font-size:12.5px;color:#475569">Your agency is active and ready to sign up with its NIZAM ID. Create brands and submit them in <strong>OOH Ad Exchange → Brand Acceptance</strong>.</p>
            <div class="nizam-highlight-box">
              <small>AGENCY NIZAM ID</small>
              <div class="nizam-highlight-row">
                <strong data-modal-nizam-val>${esc(created.nizamId)}</strong>
                <button type="button" class="btn-outline btn-sm" data-modal-copy-nizam>${global.icon('copy', 13)} Copy NIZAM ID</button>
              </div>
            </div>
            <div class="actions center" style="margin-top:18px;flex-wrap:wrap">
              <button type="button" class="btn-outline" data-ag-done>Done</button>
              <a href="${signupUrl}" class="btn-primary" style="text-decoration:none">Sign Up Agency ${global.icon('arrow-right', 15)}</a>
            </div>
          </div>
        `,
        onMount: (body, doClose) => {
          body.querySelector('[data-ag-done]')?.addEventListener('click', doClose);
          const copyBtn = body.querySelector('[data-modal-copy-nizam]');
          copyBtn?.addEventListener('click', async () => {
            try { await navigator.clipboard?.writeText(created.nizamId); } catch {}
            copyBtn.innerHTML = `${global.icon('check', 13)} Copied`;
            global.refreshIcons(copyBtn);
          });
        },
      });
    };

    const draw = () => {
      updateHeaderAndBreadcrumbs();
      const data = S().getDemo();
      const agencies = S().getAgencies ? S().getAgencies() : (data.agencies || []);
      const pipeline = S().getPipelineState();
      const brands = Array.from(new Set((data.campaigns || []).map((x) => x.brand)));
      const c = (data.campaigns || []).find((x) => x.id === cid);

      if (!c) {
        if (typeof mount._pipelineCleanup === 'function') mount._pipelineCleanup();
        mount._activePipelineCid = '';

        if (section === 'hub') {
          mount.innerHTML = `
            <div class="google-search-wrap" id="brand-google-search"></div>
            <section class="icon-tile-grid brand-icon-row" aria-label="Brand Modules">
              <button type="button" class="icon-tile" data-brand-sec="campaigns" aria-label="Campaigns" title="Campaigns">
                <span class="icon-tile-box"><img src="/static/images/icon-campaigns.svg?v=20261228a" alt="Campaigns" class="custom-tile-svg" /></span>
                <span class="icon-tile-label">Campaigns</span>
              </button>
              <button type="button" class="icon-tile" data-brand-sec="creative-suite" aria-label="Creative Suite" title="Creative Suite">
                <span class="icon-tile-box"><img src="/static/images/icon-graphina.svg?v=20261228a" alt="Creative Suite" class="custom-tile-svg" /></span>
                <span class="icon-tile-label">Creative Suite</span>
              </button>
              <button type="button" class="icon-tile" data-brand-sec="office-daily" aria-label="Office Daily" title="Office Daily">
                <span class="icon-tile-box"><img src="/static/images/icon-office-daily.svg?v=20261228a" alt="Office Daily" class="custom-tile-svg" /></span>
                <span class="icon-tile-label">Office Daily</span>
              </button>
              <button type="button" class="icon-tile" data-brand-sec="ticket-box" aria-label="TicketBack" title="TicketBack">
                <span class="icon-tile-box"><img src="/static/images/icon-ticketback.svg?v=20261228a" alt="TicketBack" class="custom-tile-svg" /></span>
                <span class="icon-tile-label">TicketBack</span>
              </button>
              <button type="button" class="icon-tile" data-brand-sec="gram-box" aria-label="GramBox" title="GramBox">
                <span class="icon-tile-box"><img src="/static/images/icon-grambox.svg?v=20261228a" alt="GramBox" class="custom-tile-svg" /></span>
                <span class="icon-tile-label">GramBox</span>
              </button>
            </section>
          `;
          global.refreshIcons(mount);
          UI().mountGlobalSearch(mount.querySelector('#brand-google-search'), {
            variant: 'google',
            bookmarkScope: 'brand',
            placeholder: 'Search Brand — campaigns, studios, tickets or modules',
            chips: [
              { label: 'Campaigns', icon: 'megaphone', section: 'campaigns' },
              { label: 'AD Campaign', icon: 'file-plus', section: 'add-campaign' },
              { label: 'Creative Suite', icon: 'sparkles', section: 'creative-suite' },
              { label: 'TicketBack', icon: 'ticket', section: 'ticket-box' },
              { label: 'GramBox', icon: 'package', section: 'gram-box' },
            ],
            onChipClick: (chip) => {
              if (chip.section) {
                setBrandView(chip.section, '');
                draw();
              }
            },
          });
          mount.querySelectorAll('[data-brand-sec]').forEach((btn) =>
            btn.addEventListener('click', () => {
              setBrandView(btn.getAttribute('data-brand-sec'), '');
              draw();
            })
          );
          return;
        }

        if (section === 'creative-suite') {
          mount.innerHTML = `
            <section class="panel">
              <div class="panel-top">
                <div style="display:flex;align-items:center;gap:10px">
                  ${global.sectionIcon('sparkles', 'purple', 18)}
                  <div><span class="eyebrow">CREATIVE SUITE</span><h2>Creative Suite</h2></div>
                </div>
                <button type="button" class="btn-outline btn-sm" data-brand-sec="hub">← Back to Brand</button>
              </div>
              <div class="brand-suite-grid">
                ${CREATIVE_STUDIOS.map((st) => `
                  <div class="brand-suite-card theme-${esc(st.theme)}">
                    <div class="brand-suite-card-top">
                      <div class="feature-icon theme-${esc(st.theme)}">${global.icon(st.icon, 24)}</div>
                      <span class="brand-hub-pill theme-${esc(st.theme)}">${esc(st.tag)}</span>
                    </div>
                    <h3>${esc(st.name)}</h3>
                    <p>${esc(st.desc)}</p>
                    <ul class="brand-suite-features">
                      ${st.features.map((f) => `<li>${global.icon('check', 13)} <span>${esc(f)}</span></li>`).join('')}
                    </ul>
                    <button type="button" class="btn-primary w-full" data-open-studio="${esc(st.id)}">
                      <span>Launch ${esc(st.name)}</span> ${global.icon('arrow-right', 15)}
                    </button>
                  </div>
                `).join('')}
              </div>
            </section>
          `;
          global.refreshIcons(mount);
          mount.querySelector('[data-brand-sec="hub"]')?.addEventListener('click', () => {
            setBrandView('hub', '');
            draw();
          });
          mount.querySelectorAll('[data-open-studio]').forEach((btn) =>
            btn.addEventListener('click', () => {
              const sid = btn.getAttribute('data-open-studio');
              const studio = CREATIVE_STUDIOS.find((x) => x.id === sid) || CREATIVE_STUDIOS[0];
              UI().showModal({
                title: `${studio.name} • Creative Suite`,
                bodyHtml: `
                  <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px">
                    <div class="feature-icon theme-${esc(studio.theme)}">${global.icon(studio.icon, 24)}</div>
                    <div>
                      <span class="brand-hub-pill theme-${esc(studio.theme)}">${esc(studio.tag)}</span>
                      <h3 style="margin:6px 0 0;font-size:18px;color:#0f172a">${esc(studio.name)}</h3>
                    </div>
                  </div>
                  <p style="font-size:13px;color:#475569;line-height:1.6;margin:0 0 14px">${esc(studio.desc)}</p>
                  <ul class="brand-suite-features" style="margin-bottom:18px">
                    ${studio.features.map((f) => `<li>${global.icon('check', 13)} <span>${esc(f)}</span></li>`).join('')}
                  </ul>
                  <div class="actions end">
                    <button type="button" class="btn-outline" data-studio-close>Close</button>
                    <button type="button" class="btn-primary" data-studio-camps>Go to Campaigns ${global.icon('arrow-right', 14)}</button>
                  </div>
                `,
                onMount: (body, doClose) => {
                  body.querySelector('[data-studio-close]')?.addEventListener('click', doClose);
                  body.querySelector('[data-studio-camps]')?.addEventListener('click', () => {
                    doClose();
                    setBrandView('campaigns', '');
                    draw();
                  });
                },
              });
            })
          );
          if (pendingStudioId) {
            const targetBtn = mount.querySelector(`[data-open-studio="${pendingStudioId}"]`);
            pendingStudioId = '';
            if (targetBtn) targetBtn.click();
          }
          return;
        }

        if (section === 'ticket-box') {
          mount.innerHTML = `
            <section class="panel">
              <div class="panel-top">
                <div style="display:flex;align-items:center;gap:10px">
                  ${global.sectionIcon('ticket', 'emerald', 18)}
                  <div><span class="eyebrow">TICKET BOX</span><h2>Ticket Box</h2></div>
                </div>
                <button type="button" class="btn-outline btn-sm" data-brand-sec="hub">← Back to Brand</button>
              </div>
              <div class="brand-coming-soon">
                <div class="brand-coming-soon-icon theme-emerald">${global.icon('ticket', 36)}</div>
                <span class="brand-hub-pill theme-emerald">COMING SOON</span>
                <h3>Ticket Box — Coming Soon</h3>
                <p>Raise, track, and resolve brand support tickets, artwork revisions, and field issue escalations from one unified inbox.</p>
                <button type="button" class="btn-primary" data-brand-sec="hub">← Back to Brand</button>
              </div>
            </section>
          `;
          global.refreshIcons(mount);
          mount.querySelectorAll('[data-brand-sec="hub"]').forEach((btn) =>
            btn.addEventListener('click', () => {
              setBrandView('hub', '');
              draw();
            })
          );
          return;
        }

        if (section === 'gram-box') {
          mount.innerHTML = `
            <section class="panel">
              <div class="panel-top">
                <div style="display:flex;align-items:center;gap:10px">
                  ${global.sectionIcon('package', 'teal', 18)}
                  <div><span class="eyebrow">GRAM BOX</span><h2>Gram Box</h2></div>
                </div>
                <button type="button" class="btn-outline btn-sm" data-brand-sec="hub">← Back to Brand</button>
              </div>
              <div class="brand-coming-soon">
                <div class="brand-coming-soon-icon theme-teal">${global.icon('package', 36)}</div>
                <span class="brand-hub-pill theme-teal">COMING SOON</span>
                <h3>Gram Box — Coming Soon</h3>
                <p>Bundle social-ready campaign creatives, proof highlights, and localized brand media kits ready for instant sharing.</p>
                <button type="button" class="btn-primary" data-brand-sec="hub">← Back to Brand</button>
              </div>
            </section>
          `;
          global.refreshIcons(mount);
          mount.querySelectorAll('[data-brand-sec="hub"]').forEach((btn) =>
            btn.addEventListener('click', () => {
              setBrandView('hub', '');
              draw();
            })
          );
          return;
        }

        if (section === 'office-daily') {
          mount.innerHTML = `
            <section class="panel">
              <div class="panel-top">
                <div style="display:flex;align-items:center;gap:10px">
                  ${global.sectionIcon('briefcase', 'amber', 18)}
                  <div><span class="eyebrow">OFFICE DAILY</span><h2>Office Daily</h2></div>
                </div>
                <button type="button" class="btn-outline btn-sm" data-brand-sec="hub">← Back to Brand</button>
              </div>
              <div class="brand-coming-soon">
                <div class="brand-coming-soon-icon">${global.icon('clock', 36)}</div>
                <span class="brand-hub-pill theme-amber">COMING SOON</span>
                <h3>Office Daily — Coming Soon</h3>
                <p>Daily brand operations, team checklists, briefings, and approval summaries are currently under preparation and will launch here soon.</p>
                <button type="button" class="btn-primary" data-brand-sec="hub">← Back to Brand</button>
              </div>
            </section>
          `;
          global.refreshIcons(mount);
          mount.querySelectorAll('[data-brand-sec="hub"]').forEach((btn) =>
            btn.addEventListener('click', () => {
              setBrandView('hub', '');
              draw();
            })
          );
          return;
        }

        if (section === 'add-campaign') {
          const { days, assetCost, partnerCost, autoBudget } = calcBrandCampCosts(data);
          const allBrandsList = Array.from(
            new Set([
              ...(data.brands || []).map((b) => b && b.name).filter(Boolean),
              ...(data.campaigns || []).map((x) => x && x.brand).filter(Boolean),
            ])
          );
          const agencyNamesSet = new Set(agencies.map((a) => a.name));
          const extraAgencies = [];
          if (data.agency?.name && !agencyNamesSet.has(data.agency.name)) {
            extraAgencies.push({ name: data.agency.name, nizamId: data.agency.code || '', location: data.agency.address || '' });
            agencyNamesSet.add(data.agency.name);
          }
          if (campForm.agency && !agencyNamesSet.has(campForm.agency)) {
            extraAgencies.push({ name: campForm.agency, nizamId: '', location: '' });
          }
          const allAgencyOpts = [...agencies, ...extraAgencies];
          mount.innerHTML = `
            <section class="workspace campaign-form brand-add-campaign-card">
              <div class="section-heading">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
                  <div style="display:flex;align-items:center;gap:12px">
                    ${global.sectionIcon('file-plus', 'blue', 19)}
                    <div>
                      <span class="eyebrow">BRAND PORTAL • AD CAMPAIGN</span>
                      <h2 style="margin:2px 0 2px">AD Campaign</h2>
                      <p style="margin:0">Select your agency, configure OOH inventory &amp; delivery partners, and upload creative directly inside Brand.</p>
                    </div>
                  </div>
                  <div class="actions" style="gap:8px">
                    <button type="button" class="btn-outline btn-sm" data-back-to-camps>← Back to Campaigns</button>
                  </div>
                </div>
              </div>
              <form data-brand-add-camp-form>
                <div class="form-grid">
                  <label class="field">
                    <span>Select Agency<b> *</b></span>
                    <select required data-bcf="agency">
                      <option value="">Select agency</option>
                      ${allAgencyOpts.map((a) => `<option value="${esc(a.name)}" ${campForm.agency === a.name ? 'selected' : ''}>${esc(a.name)}${a.nizamId ? ` (${esc(a.nizamId)})` : ''}</option>`).join('')}
                    </select>
                    <small class="hint">Need a new agency? <button type="button" class="btn-link" style="padding:0;font-size:11px" data-bcf-add-agency>+ Add Agency</button></small>
                  </label>
                  <label class="field">
                    <span>Campaign Name<b> *</b></span>
                    <input required value="${esc(campForm.name)}" placeholder="e.g. Festive Launch 2026" data-bcf="name" />
                  </label>
                  <label class="field field-disabled">
                    <span>Campaign ID &amp; Job Code</span>
                    <input type="text" value="Auto generated (Permanent ID)" disabled aria-disabled="true" tabindex="-1" class="input-disabled-permanent" />
                  </label>
                  <label class="field">
                    <span>Location / City<b> *</b></span>
                    <input required value="${esc(campForm.location)}" placeholder="e.g. Chennai, Tamil Nadu" data-bcf="location" />
                  </label>
                  <label class="field">
                    <span>Ad Channel<b> *</b></span>
                    <select required data-bcf="channel">
                      <option value="">Select channel</option>
                      ${['Billboard', 'Unipole', 'Transit', 'Digital OOH'].map((ch) => `<option ${campForm.channel === ch ? 'selected' : ''}>${ch}</option>`).join('')}
                    </select>
                  </label>
                  <div class="field">
                    <span>OOH Inventory Assets<b> *</b></span>
                    <button type="button" class="btn-outline" data-bcf-open-assets>${global.icon('plus', 15)} Select Asset ${campSelectedAssets.length ? `(${campSelectedAssets.length})` : ''}</button>
                  </div>
                  <div class="field">
                    <span>Delivery Partners</span>
                    <button type="button" class="btn-outline" data-bcf-open-partners>${global.icon('plus', 15)} Select Participants ${campSelectedPartners.length ? `(${campSelectedPartners.length})` : ''}</button>
                  </div>
                  <label class="field">
                    <span>Start Date<b> *</b></span>
                    <input type="date" required value="${esc(campForm.start)}" data-bcf="start" />
                  </label>
                  <label class="field">
                    <span>End Date<b> *</b></span>
                    <input type="date" required min="${esc(campForm.start)}" value="${esc(campForm.end)}" data-bcf="end" />
                  </label>
                  <label class="field">
                    <span>Campaign Budget (₹) · auto-calculated</span>
                    <input readonly value="${Number(autoBudget) ? S().money(autoBudget) : ''}" placeholder="Select OOH assets &amp; partners" data-bcf-budget />
                    <small class="hint" data-bcf-hint>Assets ${S().money(assetCost)} (${days || 'default'} days) + partners ${S().money(partnerCost)}</small>
                  </label>
                  <label class="field">
                    <span>Notification Preference</span>
                    <select data-bcf="notify">
                      ${['Email', 'SMS', 'Email and SMS'].map((n) => `<option ${campForm.notify === n ? 'selected' : ''}>${n}</option>`).join('')}
                    </select>
                  </label>
                </div>
                <label class="upload-zone" style="margin-top:12px">
                  ${global.icon('upload', 20)}
                  <span>${esc(campForm.creative || 'Upload Brand Ad Creative (Poster / Artwork)')}</span>
                  <small>Optional • Saved directly with your brand campaign</small>
                  <input type="file" accept="image/*,.pdf" data-bcf-creative-upload />
                </label>
                ${
                  campForm.creativeUrl || campForm.creativeDataUrl
                    ? `<div style="margin:8px 0 4px;padding:10px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap">
                        <div style="display:flex;align-items:center;gap:10px">
                          <img src="${esc(campForm.creativeDataUrl || campForm.creativeUrl)}" alt="Creative preview" style="width:60px;height:40px;object-fit:cover;border-radius:4px;border:1px solid #cbd5e1" />
                          <div><strong style="font-size:12px;color:#0f172a;display:block">${esc(campForm.creative || 'Campaign Creative')}</strong><span style="font-size:11px;color:#64748b">Ready to save with campaign</span></div>
                        </div>
                        <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;background:#d1fae5;color:#065f46">Selected ✓</span>
                      </div>`
                    : ''
                }
                ${
                  campSelectedAssets.length
                    ? `<div class="selection-strip"><strong>Selected assets</strong>${campSelectedAssets
                        .map((id) => `<span class="chip">${esc((data.assets || []).find((a) => a.id === id)?.name || id)}<button type="button" class="btn-ghost icon-button" data-bcf-rm-asset="${esc(id)}">×</button></span>`)
                        .join('')}</div>`
                    : ''
                }
                ${
                  campSelectedPartners.length
                    ? `<div class="selection-strip"><strong>Participants</strong>${campSelectedPartners
                        .map((id) => `<span class="chip">${esc((data.partners || []).find((p) => p.id === id)?.name || id)}<button type="button" class="btn-ghost icon-button" data-bcf-rm-part="${esc(id)}">×</button></span>`)
                        .join('')}</div>`
                    : ''
                }
                <div class="price-strip">
                  <div><span>Net campaign amount</span><strong data-bp-net>${S().money(autoBudget)}</strong></div>
                  <div><span>Platform fee · 1.5%</span><strong data-bp-fee>${S().money(Number(autoBudget) * 0.015)}</strong></div>
                  <div><span>GST · 18%</span><strong data-bp-gst>${S().money(Number(autoBudget) * 1.015 * 0.18)}</strong></div>
                  <div><span>Brand total payable</span><strong data-bp-tot>${S().money(Number(autoBudget) * 1.1977)}</strong></div>
                </div>
                ${campError ? `<p class="form-error">${esc(campError)}</p>` : ''}
                <div class="actions end" style="margin-top:16px">
                  <button type="button" class="btn-outline" data-back-to-camps>Cancel</button>
                  <button type="submit" class="btn-primary" ${campSaving ? 'disabled' : ''}>${campSaving ? 'Creating AD Campaign...' : 'Create AD Campaign'} ${global.icon('arrow-right', 15)}</button>
                </div>
              </form>
            </section>
          `;
          global.refreshIcons(mount);
          mount.querySelectorAll('[data-back-to-camps]').forEach((b) =>
            b.addEventListener('click', () => {
              setBrandView('campaigns', '');
              draw();
            })
          );
          mount.querySelector('[data-bcf-add-agency]')?.addEventListener('click', () => {
            setBrandView('add-agency', '');
            draw();
          });
          mount.querySelectorAll('[data-bcf]').forEach((el) => {
            const key = el.getAttribute('data-bcf');
            const evt = el.tagName === 'SELECT' || el.type === 'date' ? 'change' : 'input';
            el.addEventListener(evt, (e) => {
              campForm[key] = e.target.value;
              if (key === 'brand') {
                if (campForm.brand !== '__custom__') {
                  const curData = S().getDemo();
                  const brandRow = (curData.brands || []).find((b) => b && b.name === campForm.brand);
                  if (brandRow && brandRow.agency && !campForm.agency) {
                    campForm.agency = brandRow.agency;
                  }
                }
                draw();
                return;
              }
              if (key === 'start' || key === 'end') {
                const cObj = calcBrandCampCosts(S().getDemo());
                const bEl = mount.querySelector('[data-bcf-budget]');
                const hEl = mount.querySelector('[data-bcf-hint]');
                if (bEl) bEl.value = Number(cObj.autoBudget) ? S().money(cObj.autoBudget) : '';
                if (hEl) hEl.textContent = `Assets ${S().money(cObj.assetCost)} (${cObj.days || 'default'} days) + partners ${S().money(cObj.partnerCost)}`;
                const nEl = mount.querySelector('[data-bp-net]');
                const fEl = mount.querySelector('[data-bp-fee]');
                const gEl = mount.querySelector('[data-bp-gst]');
                const tEl = mount.querySelector('[data-bp-tot]');
                if (nEl) nEl.textContent = S().money(cObj.autoBudget);
                if (fEl) fEl.textContent = S().money(Number(cObj.autoBudget) * 0.015);
                if (gEl) gEl.textContent = S().money(Number(cObj.autoBudget) * 1.015 * 0.18);
                if (tEl) tEl.textContent = S().money(Number(cObj.autoBudget) * 1.1977);
              }
            });
          });
          mount.querySelector('[data-bcf-open-assets]')?.addEventListener('click', openBrandAssetPicker);
          mount.querySelector('[data-bcf-open-partners]')?.addEventListener('click', openBrandPartnerPicker);
          mount.querySelectorAll('[data-bcf-rm-asset]').forEach((b) =>
            b.addEventListener('click', () => {
              campSelectedAssets = campSelectedAssets.filter((x) => x !== b.getAttribute('data-bcf-rm-asset'));
              draw();
            })
          );
          mount.querySelectorAll('[data-bcf-rm-part]').forEach((b) =>
            b.addEventListener('click', () => {
              campSelectedPartners = campSelectedPartners.filter((x) => x !== b.getAttribute('data-bcf-rm-part'));
              draw();
            })
          );
          mount.querySelector('[data-bcf-creative-upload]')?.addEventListener('change', (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const reader = new FileReader();
            reader.onload = () => {
              campForm.creative = f.name;
              campForm.creativeDataUrl = reader.result;
              campForm.creativeUrl = reader.result;
              draw();
            };
            reader.readAsDataURL(f);
          });
          mount.querySelector('[data-brand-add-camp-form]')?.addEventListener('submit', async (e) => {
            e.preventDefault();
            campError = '';
            const latest = S().getDemo();
            const selectedAgencyName = campForm.agency.trim();
            if (!selectedAgencyName) {
              campError = 'Please select an agency to continue.';
              draw();
              return;
            }
            let sessionBrandLabel = '';
            try {
              const ses = JSON.parse(localStorage.getItem('taaraa_auth_session') || 'null');
              if (ses && ses.role === 'brand' && ses.label && ses.label !== 'Brand') {
                sessionBrandLabel = ses.label;
              }
            } catch {}
            const matchingAgencyBrand = (latest.brands || []).find((b) => b && b.agency === selectedAgencyName)?.name || '';
            const resolvedBrand = sessionBrandLabel || matchingAgencyBrand || (latest.brands?.[0]?.name) || campForm.name.trim() || 'Brand';
            if (!campSelectedAssets.length) {
              campError = 'Please select at least one OOH inventory asset to continue.';
              draw();
              return;
            }
            const cObj = calcBrandCampCosts(latest);
            if (!Number(cObj.autoBudget)) {
              campError = 'Campaign budget could not be calculated. Select assets and valid dates.';
              draw();
              return;
            }
            campSaving = true;
            draw();
            const randId = (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)).toUpperCase().slice(0, 8);
            const targetCid = `CMP-${randId}`;
            const targetJobCode = `JOB-${randId}`;
            const agenciesList = S().getAgencies ? S().getAgencies() : (latest.agencies || []);
            const resolvedAgencyName = selectedAgencyName || latest.agency?.name || '';
            const resolvedAgencyObj = agenciesList.find((a) => a.name === resolvedAgencyName);
            const resolvedAgencyCode = resolvedAgencyObj?.nizamId || resolvedAgencyObj?.agencyId || latest.agency?.agencyId || latest.agency?.code || '';

            const newCamp = {
              id: targetCid,
              jobCode: targetJobCode,
              name: campForm.name.trim(),
              brand: resolvedBrand,
              location: campForm.location.trim(),
              channel: campForm.channel,
              start: campForm.start,
              end: campForm.end,
              budget: cObj.autoBudget,
              assetIds: [...campSelectedAssets],
              participants: [...campSelectedPartners],
              agencyName: resolvedAgencyName,
              agencyCode: resolvedAgencyCode,
              createdAt: new Date().toISOString(),
              status: 'Pending',
              paid: false,
              notify: campForm.notify || 'Email',
              ...(campForm.creative ? { creative: campForm.creative } : {}),
            };
            const saveRes = await S().saveCampaignToSupabase(newCamp, {
              agency: { ...(latest.agency || {}), name: resolvedAgencyName, code: resolvedAgencyCode },
              creativeDataUrl: campForm.creativeDataUrl,
              creativeFileName: campForm.creative || 'creative',
            });
            campSaving = false;
            if (!saveRes || !saveRes.success) {
              campError = 'Could not create campaign: ' + (saveRes?.error || 'Please try again.');
              draw();
              return;
            }
            window.dispatchEvent(new CustomEvent('taaraa_pipeline_sync_event'));
            campForm = {
              brand: '',
              customBrand: '',
              agency: '',
              name: '',
              location: '',
              channel: '',
              start: '',
              end: '',
              notify: 'Email',
              creative: '',
              creativeUrl: '',
              creativeDataUrl: '',
            };
            campSelectedAssets = [];
            campSelectedPartners = [];
            campError = '';
            brandNotice = {
              type: 'campaign',
              title: `Campaign "${newCamp.name}" created!`,
              detail: `Campaign ID: ${newCamp.id} · Job Code: ${newCamp.jobCode} · Ready for review & payment inside Brand.`,
            };
            setBrandView('campaigns', '');
            draw();
            UI().showSuccessModal({
              title: 'AD Campaign Created',
              description: `${newCamp.name} (${newCamp.id} · ${newCamp.jobCode}) has been created and saved in your Brand Campaigns.`,
              buttonsHtml: `<button type="button" class="btn-outline" data-success-done>All Campaigns</button><button type="button" class="btn-primary" data-open-new-camp>Review Campaign →</button>`,
              onMount: (mBody, mClose) => {
                mBody.querySelector('[data-open-new-camp]')?.addEventListener('click', () => {
                  mClose();
                  setBrandView('campaigns', newCamp.id);
                  draw();
                });
              },
            });
          });
          return;
        }

        if (section === 'add-agency') {
          mount.innerHTML = `
            <section class="workspace campaign-form">
              <div class="section-heading">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap">
                  <div>
                    <h2>Add Agency</h2>
                    <p>Set up the agency profile and generate its NIZAM ID.</p>
                  </div>
                  <button type="button" class="btn-outline btn-sm" data-back-to-camps>← Back to Campaigns</button>
                </div>
              </div>
              <form data-add-agency-form>
                <div class="form-grid">
                  <label class="field"><span>Agency Name *</span><input required name="name" placeholder="e.g. Horizon Media Agency" /></label>
                  <label class="field"><span>Contact Person *</span><input required name="contact" placeholder="e.g. Rajesh Kumar" /></label>
                  <label class="field"><span>Email Address *</span><input type="email" required name="email" placeholder="ops@agency.com" /></label>
                  <label class="field"><span>Phone Number *</span><input type="tel" required name="phone" placeholder="+91 98765 43210" /></label>
                  <label class="field"><span>Location *</span><input required name="location" placeholder="Enter city or region" /></label>
                  <label class="field">
                    <span>Business Type *</span>
                    <select required name="business">
                      <option value="OOH Media Agency">OOH Media Agency</option>
                      <option value="Advertising Agency">Advertising Agency</option>
                      <option value="Media Owner">Media Owner</option>
                      <option value="Creative Agency">Creative Agency</option>
                    </select>
                  </label>
                  <label class="field"><span>GST Number *</span><input required name="gst" placeholder="e.g. 33AABCH1234F1Z5" /></label>
                  <label class="field"><span>NIZAM ID</span><input readonly value="Generated when agency is created" /></label>
                  <label class="field">
                    <span>Notification preference</span>
                    <select name="notify">
                      <option value="Email">Email</option>
                      <option value="SMS">SMS</option>
                      <option value="Email and SMS">Email and SMS</option>
                    </select>
                  </label>
                </div>
                <div class="actions end" style="margin-top:18px">
                  <button type="button" class="btn-outline" data-back-to-camps>Cancel</button>
                  <button type="submit" class="btn-primary">Create Agency ${global.icon('arrow-right', 15)}</button>
                </div>
              </form>
            </section>
          `;
          global.refreshIcons(mount);
          mount.querySelectorAll('[data-back-to-camps]').forEach((b) =>
            b.addEventListener('click', () => {
              setBrandView('campaigns', '');
              draw();
            })
          );
          mount.querySelector('[data-add-agency-form]')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const vals = Object.fromEntries(new FormData(e.target).entries());
            const created = S().addAgency(vals);
            lastCreatedAgency = created;
            brandNotice = {
              type: 'agency',
              title: `Agency "${created.name}" created!`,
              detail: `NIZAM ID: ${created.nizamId} • Use this ID to sign up your agency account.`,
              nizamId: created.nizamId,
            };
            setBrandView('campaigns', '');
            draw();
            openAgencyCreatedModal(created);
          });
          return;
        }

        const list = (data.campaigns || []).filter((x) => brandFilter === 'All' || x.brand === brandFilter);
        mount.innerHTML = `
          <section class="panel">
            <div class="panel-top">
              <div style="display:flex;align-items:center;gap:10px">${global.sectionIcon('megaphone', 'blue', 18)}<div><span class="eyebrow">CAMPAIGNS</span><h2>Campaigns</h2></div></div>
              <div class="actions" style="flex-wrap:wrap">
                <button type="button" class="btn-outline btn-sm" data-open-add-agency>${global.icon('building-2', 14)} + Add Agency</button>
                <a href="/brand/add-campaign" class="btn-primary btn-sm" style="text-decoration:none" data-open-add-campaign>${global.icon('plus', 14)} AD Campaign</a>
                <select class="brand-filter" aria-label="Filter by brand" data-br-filter>
                  <option>All</option>
                  ${brands.map((b) => `<option ${brandFilter === b ? 'selected' : ''}>${esc(b)}</option>`).join('')}
                </select>
              </div>
            </div>
            ${
              brandNotice
                ? `<div class="brand-notice-bar">
                    <div class="brand-notice-main">
                      ${global.icon('check-circle-2', 18)}
                      <div>
                        <strong>${esc(brandNotice.title)}</strong>
                        <span>${esc(brandNotice.detail)}</span>
                      </div>
                    </div>
                    <div class="actions" style="gap:8px">
                      ${brandNotice.nizamId ? `<button type="button" class="btn-outline btn-sm" data-notice-copy="${esc(brandNotice.nizamId)}">${global.icon('copy', 13)} Copy NIZAM ID</button>` : ''}
                      <button type="button" class="btn-ghost icon-button" aria-label="Dismiss notification" data-dismiss-notice>${global.icon('x', 15)}</button>
                    </div>
                  </div>`
                : ''
            }
            <div class="campaign-list">
              ${list
                .map((x) => {
                  const stageLabel = ['Live', 'Completed'].includes(x.status) ? 'View Pipeline' : x.paid ? 'View Status' : 'Review & Pay';
                  const stCls = (x.status || '').toLowerCase().replace(/\s+/g, '-');
                  return `<div class="campaign-row brand-pick-row">
                    <button type="button" class="campaign-row-main brand-pick-open" data-open-camp="${esc(x.id)}">
                      <span class="avatar">${esc((x.brand || 'B')[0])}</span>
                      <div class="campaign-title"><strong>${esc(x.name)}</strong><small class="job-code">Campaign ID: ${esc(x.id)} · Job Code: ${esc(S().campaignJobCode(x))}</small><span>${esc(x.brand)}${x.agencyName ? ` · Agency: ${esc(x.agencyName)}` : ''} · ${esc(x.location)} · ${esc(x.channel)}</span></div>
                      <span class="status status-${stCls}">${esc(x.status)}</span>
                      <span class="status status-${x.paid ? 'payment-successful' : 'payment-pending'}">${x.paid ? 'Payment Successful' : 'Payment Pending'}</span>
                      <span class="campaign-money">${S().money(x.budget)}</span>
                      <span class="brand-pick-cta">${stageLabel} ${global.icon('arrow-right', 14)}</span>
                    </button>
                    <button type="button" class="btn-outline btn-sm danger-btn campaign-delete-btn" data-delete-camp="${esc(x.id)}" title="Delete campaign" aria-label="Delete ${esc(x.name)}">${global.icon('trash-2', 14)} <span>Delete</span></button>
                  </div>`;
                })
                .join('')}
            </div>
            ${!list.length ? '<p class="empty">No campaigns for this brand yet.</p>' : ''}
          </section>
        `;
        global.refreshIcons(mount);
        mount.querySelectorAll('[data-open-add-agency]').forEach((b) =>
          b.addEventListener('click', () => {
            setBrandView('add-agency', '');
            draw();
          })
        );
        mount.querySelectorAll('[data-open-add-campaign]').forEach((b) =>
          b.addEventListener('click', (e) => {
            e.preventDefault();
            setBrandView('add-campaign', '');
            draw();
          })
        );
        mount.querySelector('[data-dismiss-notice]')?.addEventListener('click', () => {
          brandNotice = null;
          draw();
        });
        mount.querySelector('[data-notice-copy]')?.addEventListener('click', async (e) => {
          const val = e.currentTarget.getAttribute('data-notice-copy');
          try { await navigator.clipboard?.writeText(val); } catch {}
          e.currentTarget.innerHTML = `${global.icon('check', 13)} Copied`;
          global.refreshIcons(e.currentTarget);
        });
        mount.querySelector('[data-br-filter]').addEventListener('change', (e) => { brandFilter = e.target.value; draw(); });
        mount.querySelectorAll('[data-open-camp]').forEach((b) =>
          b.addEventListener('click', () => {
            setBrandView('campaigns', b.getAttribute('data-open-camp'));
            draw();
          })
        );
        mount.querySelectorAll('[data-delete-camp]').forEach((b) =>
          b.addEventListener('click', (e) => {
            e.stopPropagation();
            const targetId = b.getAttribute('data-delete-camp');
            const camp = (data.campaigns || []).find((x) => x.id === targetId);
            if (!camp) return;
            UI().showModal({
              title: 'Delete Campaign',
              bodyHtml: `
                <div style="text-align:center;padding:6px 0 4px">
                  <div class="icon-tile-glyph theme-rose" style="width:60px;height:60px;border-radius:18px;margin:0 auto 12px">${global.icon('trash-2', 26)}</div>
                  <h3 style="margin:0 0 8px;font-size:18px;color:#0f172a">Delete “${esc(camp.name)}”?</h3>
                  <p style="margin:0 0 18px;font-size:12.5px;color:#475569;line-height:1.6">Job Code: <strong>${esc(S().campaignJobCode(camp))}</strong> · ${esc(camp.brand || '')}<br/>This will permanently remove the campaign and its workflow records from the database.</p>
                  <div class="actions center">
                    <button type="button" class="btn-outline" data-del-cancel>Cancel</button>
                    <button type="button" class="btn-primary" style="background:#be123c;border-color:#be123c" data-del-confirm>${global.icon('trash-2', 14)} Delete Campaign</button>
                  </div>
                </div>
              `,
              onMount: (body, doClose) => {
                body.querySelector('[data-del-cancel]')?.addEventListener('click', doClose);
                const confirmBtn = body.querySelector('[data-del-confirm]');
                confirmBtn?.addEventListener('click', async () => {
                  confirmBtn.disabled = true;
                  confirmBtn.textContent = 'Deleting...';
                  const res = await S().deleteCampaign(camp.id);
                  doClose();
                  if (res && res.success) {
                    brandNotice = {
                      type: 'deleted',
                      title: `Campaign "${camp.name}" deleted`,
                      detail: `Removed Job Code ${S().campaignJobCode(camp)} from campaigns and workflow records.`,
                    };
                  } else {
                    brandNotice = {
                      type: 'deleted',
                      title: `Campaign "${camp.name}" removed locally`,
                      detail: (res && res.error) ? `Server sync warning: ${res.error}` : 'Deleted from local view.',
                    };
                  }
                  draw();
                });
              },
            });
          })
        );
        return;
      }

      if (['Live', 'Completed'].includes(c.status)) {
        if (mount._activePipelineCid !== c.id) {
          mount._activePipelineCid = c.id;
          mountCampaignPipeline(mount, {
            campaignId: c.id,
            mode: 'brand',
            onBack: () => {
              setBrandView('campaigns', '');
              if (typeof mount._pipelineCleanup === 'function') mount._pipelineCleanup();
              mount._activePipelineCid = '';
              draw();
            },
          });
        }
        return;
      }

      if (typeof mount._pipelineCleanup === 'function') mount._pipelineCleanup();
      mount._activePipelineCid = '';
      const net = Number(c.budget), fee = net * 0.015, sub = net + fee, gst = sub * 0.18, total = sub + gst;
      const campCreative = S().getBrandCreativeForCampaign({ campaignId: c.id, brandName: c.brand, campaignName: c.name });
      const campCreativeUrl = c.creativeUrl || campCreative?.imageUrl || '';
      const campCreativeName = c.creative || campCreative?.fileName || 'Upload Ad Creative';
      const campCreativeOnSupabase = S().isSupabaseStorageUrl(campCreativeUrl);
      const awaiting = !c.paid && !['Live', 'Completed'].includes(c.status);
      mount.innerHTML = `
        <div class="review-layout">
          <section class="panel">
            <div class="panel-top">
              <div class="brand-head">
                <span class="brand-logo">${esc(c.brand)}</span>
                <div>
                  <h2>${esc(c.brand)}</h2><p>${esc(c.name)}</p><small class="job-code">Campaign ID: ${esc(c.id)} · Job Code: ${esc(S().campaignJobCode(c))}</small>
                  <div><span class="status status-${awaiting ? (c.status === 'Rework requested' ? 'rework-requested' : 'awaiting-your-approval') : 'payment-successful'}">${awaiting ? (c.status === 'Rework requested' ? 'Rework requested' : 'Awaiting your approval') : 'Payment Successful'}</span></div>
                </div>
              </div>
              <div class="actions">
                <button type="button" class="btn-outline btn-sm" data-back-camps>← All campaigns</button>
              </div>
            </div>
            <h3 class="section-label">Campaign summary</h3>
            <div class="summary-grid">
              <div>${global.icon('monitor', 17)}<small>Asset selected</small><strong>${(c.assetIds || []).length} OOH asset${(c.assetIds || []).length === 1 ? '' : 's'}</strong></div>
              <div>${global.icon('map-pin', 17)}<small>Location</small><strong>${esc(c.location)}</strong></div>
              <div>${global.icon('calendar-days', 17)}<small>Duration</small><strong>${c.start && c.end ? `${Math.max(1, Math.round((new Date(c.end).getTime() - new Date(c.start).getTime()) / 864e5) + 1)} days` : '45 days'}</strong></div>
            </div>
            <label class="upload-zone" style="${uploadingCreative ? 'opacity:.65;pointer-events:none' : ''}">
              ${global.icon('upload', 22)}
              <span>${uploadingCreative ? 'Uploading creative...' : esc(campCreativeName)}</span>
              <small>Upload ad creative • Saved directly to campaign ${esc(c.id)}</small>
              <input type="file" accept="image/*,.pdf" data-br-rev-upload ${uploadingCreative ? 'disabled' : ''} />
            </label>
            ${
              campCreativeUrl
                ? `<div style="padding:12px;margin:8px 0;border-radius:12px;background:#f8fafc;border:1px solid #e2e8f0;display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:12px;flex-wrap:wrap">
                    <div style="display:flex;align-items:center;gap:10px">
                      <img src="${esc(campCreativeUrl)}" alt="Uploaded Creative Preview" style="width:56px;height:40px;object-fit:cover;border-radius:4px;border:1px solid #cbd5e1" />
                      <div><strong style="color:#1e293b;display:block">${esc(campCreativeName)}</strong><span style="font-size:11px;color:#64748b">Linked to ${esc(c.brand)} (${esc(c.id)})${campCreative?.uploadedAt ? ` • ${esc(campCreative.uploadedAt)}` : ''}</span></div>
                    </div>
                    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">
                      ${campCreativeOnSupabase ? `<a href="${esc(campCreativeUrl)}" target="_blank" rel="noopener noreferrer" style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:4px;background:#e0f2fe;color:#075985;border:1px solid #7dd3fc;text-decoration:none">Open Image</a>` : ''}
                      <span style="font-size:10px;font-weight:700;padding:2px 8px;border-radius:999px;background:${campCreativeOnSupabase ? '#d1fae5;color:#065f46' : '#fef3c7;color:#92400e'}">${campCreativeOnSupabase ? `✓ Creative Saved (${esc(c.id)})` : '✓ Creative Saved'}</span>
                    </div>
                  </div>`
                : ''
            }
          </section>
          <aside class="panel">
            <h3>Price breakup</h3>
            <div class="price-lines">
              <div><span>Net campaign amount</span><strong>${S().money(net)}</strong></div>
              <div><span>Platform fee (1.5%)</span><strong>${S().money(fee)}</strong></div>
              <div><span>Subtotal before GST</span><strong>${S().money(sub)}</strong></div>
              <div><span>GST (18%)</span><strong>${S().money(gst)}</strong></div>
              <div class="total"><span>Brand total payable</span><strong>${S().money(total)}</strong></div>
            </div>
            ${
              awaiting
                ? `<p class="hint">ⓘ Please review the campaign details before approval.</p>
                   <div class="actions brand-actions">
                     <button type="button" class="btn-outline" data-br-revert>REVERT CAMPAIGN</button>
                     <button type="button" class="btn-primary" data-br-pay>PAY NOW</button>
                   </div>`
                : '<p class="hint">Payment received. The agency can now push this campaign live — you\'ll see the pipeline here once it\'s live.</p>'
            }
          </aside>
        </div>
      `;
      global.refreshIcons(mount);
      mount.querySelector('[data-back-camps]').addEventListener('click', () => { setBrandView('campaigns', ''); draw(); });
      mount.querySelector('[data-br-rev-upload]')?.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        uploadingCreative = true;
        draw();
        const reader = new FileReader();
        reader.onload = async () => {
          try {
            const sizeStr = file.size ? `${(file.size / (1024 * 1024)).toFixed(2)} MB` : '';
            const sbRes = await S().uploadCampaignCreativeToSupabase({
              campaignId: c.id,
              jobCode: S().campaignJobCode(c),
              brandName: c.brand,
              campaignName: c.name,
              fileName: file.name,
              fileDataOrUrl: reader.result,
              fileSize: sizeStr,
            });
            uploadingCreative = false;
            draw();
            if (!sbRes || !sbRes.success) {
              alert('Failed to upload creative: ' + (sbRes?.error || 'Unknown error'));
            } else if (sbRes.isSupabase) {
              alert(`✓ Creative "${file.name}" saved for campaign ${c.id}!`);
            } else {
              alert(`Creative "${file.name}" saved for campaign ${c.id}.`);
            }
          } catch (err) {
            uploadingCreative = false;
            draw();
            alert('Failed to upload creative: ' + (err?.message || err));
          }
        };
        reader.readAsDataURL(file);
      });
      mount.querySelector('[data-br-revert]')?.addEventListener('click', () => {
        S().changeCampaign(c.id, { status: 'Rework requested', reworkNote: 'Brand requested changes.' });
        UI().showSuccessModal({
          title: 'Campaign sent for rework',
          description: 'Sorry, we will review and send rework for your approval.',
          onClose: () => { setBrandView('campaigns', ''); draw(); },
        });
      });
      mount.querySelector('[data-br-pay]')?.addEventListener('click', () => {
        let method = 'UPI';
        let agreed = true;
        UI().showModal({
          title: 'SELECT PAYMENT METHOD',
          bodyHtml: `
            <div class="payment-total center-text">Campaign Total<strong>${S().money(total)}</strong></div>
            ${UI().renderPaymentChoicesHtml(method)}
            <label class="check-row"><input type="checkbox" checked data-br-agree />I agree to the payment terms</label>
            <div class="actions end" style="margin-top:20px">
              <button type="button" class="btn-outline" data-br-pcancel>CANCEL</button>
              <button type="button" class="btn-primary" data-br-pproceed>PROCEED TO PAY</button>
            </div>
          `,
          onMount: (body, doClose) => {
            const procBtn = body.querySelector('[data-br-pproceed]');
            body.querySelector('[data-br-agree]').addEventListener('change', (e) => {
              agreed = e.target.checked;
              procBtn.disabled = !agreed;
            });
            UI().bindPaymentChoices(body, method, (m) => { method = m; });
            body.querySelector('[data-br-pcancel]').addEventListener('click', doClose);
            procBtn.addEventListener('click', () => {
              S().changeCampaign(c.id, { paid: true, status: 'Approved' });
              S().recordWorkflowEventInDb({
                eventType: 'BRAND_PAYMENT_COMPLETED',
                campaignId: c.id,
                brand: c.brand,
                jobCode: S().campaignJobCode(c),
                details: { amount: total, method, brand: c.brand, creative: S().getPipelineState().creative?.fileName },
              });
              doClose();
              UI().showSuccessModal({
                title: 'Payment Successful',
                description: `${S().money(total)} paid via ${method} for ${c.name} · Job Code: ${S().campaignJobCode(c)}. The agency can now push it live.`,
                buttonsHtml: '<button type="button" class="btn-primary" data-success-done>Back to Dashboard</button>',
                onClose: () => { setBrandView('campaigns', ''); draw(); },
              });
            });
          },
        });
      });
    };
    window.addEventListener('popstate', () => {
      cid = readCidFromUrl();
      section = cid ? 'campaigns' : readSectionFromUrl();
      if (typeof mount._pipelineCleanup === 'function') mount._pipelineCleanup();
      mount._activePipelineCid = '';
      draw();
    });
    window.addEventListener('taaraa_brand_reset_list', () => {
      setBrandView('hub', '', { skipHistory: true });
      if (typeof mount._pipelineCleanup === 'function') mount._pipelineCleanup();
      mount._activePipelineCid = '';
      draw();
    });
    window.addEventListener('taaraa_db_hydrated', draw);
    window.addEventListener('taaraa_pipeline_sync_event', draw);
    window.addEventListener('storage', (e) => {
      if (e.key && (e.key.startsWith('taaraa_brand_pipeline') || e.key.startsWith('taaraa_job_') || e.key.startsWith('taaraa_proof_runner_state'))) {
        draw();
      }
    });
    window.addEventListener('focus', () => {
      S().fetchFullStateFromDb(S().getPipelineState().campaignId || 'CMP-004').then((data) => {
        if (!data) return;
        if (data.pipeline) {
          const cur = S().getPipelineState();
          S().safeSetStorage('taaraa_brand_pipeline_state_v1', { ...cur, ...data.pipeline });
        }
        if (data.stakeholderJobs) {
          Object.keys(data.stakeholderJobs).forEach((role) => {
            const sj = data.stakeholderJobs[role];
            if (!sj) return;
            if (sj.jobCompletionProofs) S().safeSetStorage(`taaraa_job_completion_proofs_${role}`, sj.jobCompletionProofs);
            if (sj.jobInstallerProofs) S().safeSetStorage(`taaraa_job_installer_proofs_${role}`, sj.jobInstallerProofs);
            if (sj.proofRunnerState) S().safeSetStorage(`taaraa_proof_runner_state_${role}`, sj.proofRunnerState);
          });
        }
        window.dispatchEvent(new CustomEvent('taaraa_pipeline_sync_event'));
        draw();
      });
    });
    draw();
  }

  global.TaaraaPipelineView = { mountCampaignPipeline };
  document.addEventListener('DOMContentLoaded', initBrand);
})(window);
