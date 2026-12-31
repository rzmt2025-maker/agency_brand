/* TAARAA OS Shared State Store, Pipeline Sync, Supabase Storage & Vision Client */
(function (global) {
  const DEMO_STORAGE_KEY = 'taaraa-demo-v2';
  const PIPELINE_STORAGE_KEY = 'taaraa_brand_pipeline_state_v1';
  const VISION_CACHE_KEY = 'taaraa_brand_vision_cache_v1';
  const READ_NOTIF_KEY = 'taaraa-read';
  const BRAND_CREATIVES_KEY = 'taaraa_brand_creatives_map';
  const BOARD_WORKFLOW_KEY = 'taaraa_board_workflow_v1';
  const SUPABASE_PROOFS_KEY = 'taaraa_supabase_proofs_map_v1';
  const SUPABASE_BUCKET_INDEX_KEY = 'taaraa_supabase_bucket_index_v1';
  const BOARD_PROOFS_KEY = 'taaraa_board_proofs_map_v1';
  const IBOX_FEEDS_KEY = 'taaraa_ibox_feeds_v1';
  const CLEAN_RESET_TOKEN = 'taaraa_clean_reset_20261220_v2';
  const EXPECTED_SERVER_RESET_TOKEN = '20261220_v2';
  let serverResetVerified = false;

  const PRESERVED_BROWSER_KEYS = new Set([
    'taaraa_clean_reset_token',
    'taaraa_registered_users',
    'taaraa_remembered_email',
    'taaraa_auth_session',
  ]);

  function clearAllBrowserTaaraaStorage() {
    try {
      const rmLocal = [];
      for (let i = 0; i < localStorage.length; i += 1) {
        const k = localStorage.key(i);
        if (k && !PRESERVED_BROWSER_KEYS.has(k) && (k.startsWith('taaraa') || k.startsWith('TAARAA'))) {
          rmLocal.push(k);
        }
      }
      rmLocal.forEach((k) => { try { localStorage.removeItem(k); } catch {} });
    } catch {}
    try {
      const rmSession = [];
      for (let i = 0; i < sessionStorage.length; i += 1) {
        const k = sessionStorage.key(i);
        if (k && !PRESERVED_BROWSER_KEYS.has(k) && (k.startsWith('taaraa') || k.startsWith('TAARAA'))) rmSession.push(k);
      }
      rmSession.forEach((k) => { try { sessionStorage.removeItem(k); } catch {} });
    } catch {}
  }
  const BOARD_PROCESS_SEQUENCE = [
    { step: 1, role: 'fabricator', label: 'Fabricator', processLabel: 'Process 1', partnerHint: 'Metro Signworks • Frame & Hardware' },
    { step: 2, role: 'printer', label: 'Printer', processLabel: 'Process 2', partnerHint: 'Chennai Print Hub • Flex & Vinyl Print' },
    { step: 3, role: 'logistics', label: 'Logistics', processLabel: 'Process 3', partnerHint: 'FastMove Logistics • Transit & Delivery' },
    { step: 4, role: 'installer', label: 'Installer', processLabel: 'Process 4', partnerHint: 'Skyline Installers • Mounting & Rigging' },
    { step: 5, role: 'proof-runner', label: 'Proof Runner', processLabel: 'Process 5', partnerHint: 'ProofRunner™ • Field QR & Site Audit' },
  ];
  const STATUS_RANK = { completed: 3, dispatched: 2, pending: 1 };

  function normalizeKey(v) {
    return String(v || '').trim().toLowerCase().replace(/\s+/g, ' ');
  }

  function escapeHtml(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function money(v) {
    const n = Number(String(v === undefined || v === null ? 0 : v).replace(/[^0-9.-]/g, '') || 0);
    if (!Number.isFinite(n)) return '₹0';
    const rounded = Math.round(n * 100) / 100;
    const hasCents = Math.abs(rounded - Math.trunc(rounded)) > 0.001;
    return '₹' + rounded.toLocaleString('en-IN', hasCents ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : {});
  }

  function uid(prefix) {
    return prefix + '-' + Math.floor(10000 + Math.random() * 90000);
  }

  function campaignJobCode(campaign) {
    if (!campaign) return '';
    const existing = String(campaign.jobCode || '').trim();
    if (existing && !/^JOB-(?:FAB|PRN|LOG|INS|PRF)-/i.test(existing)) return existing;
    const cid = String(campaign.id || '').trim();
    if (!cid) return existing;
    return cid.startsWith('CMP-') ? 'JOB-' + cid.slice(4) : 'JOB-' + cid;
  }

  function safeSetStorage(key, val) {
    try {
      localStorage.setItem(key, typeof val === 'string' ? val : JSON.stringify(val));
      return true;
    } catch (e) {
      console.warn('[Storage] Could not persist', key, e);
      return false;
    }
  }

  const SAMPLE_ASSETS = [
    {
      id: 'OOH-CH01',
      code: 'CH17-01-001',
      name: 'Mount Road Prime Billboard',
      brand: 'Metro Media Outdoors',
      category: 'Asset',
      type: 'Billboard',
      location: 'Anna Salai, Mount Road, Chennai',
      pincode: '600002',
      latitude: 13.0604,
      longitude: 80.2496,
      width: 40,
      height: 20,
      measurementUnit: 'ft',
      totalAreaSqFt: 800,
      totalAreaSqM: 74.3224,
      area: '40 × 20 ft',
      pricingRate: 5,
      pricingUnit: 'per_sq_ft',
      pricingUnitLabel: '₹ / Sq. Ft.',
      rate: '₹5 / Sq. Ft.',
      image: '/static/images/reboard-billboard.jpg?v=20261209d',
    },
    {
      id: 'OOH-CH02',
      code: 'CH17-02-002',
      name: 'Panagal Park T. Nagar Unipole',
      brand: 'SouthStar OOH Assets',
      category: 'Asset',
      type: 'Unipole',
      location: 'Panagal Park, T. Nagar, Chennai',
      pincode: '600017',
      latitude: 13.0418,
      longitude: 80.2341,
      width: 30,
      height: 15,
      measurementUnit: 'ft',
      totalAreaSqFt: 450,
      totalAreaSqM: 41.8064,
      area: '30 × 15 ft',
      pricingRate: 6,
      pricingUnit: 'per_sq_ft',
      pricingUnitLabel: '₹ / Sq. Ft.',
      rate: '₹6 / Sq. Ft.',
      image: '/static/images/reboard-billboard.jpg?v=20261209d',
    },
    {
      id: 'OOH-CH03',
      code: 'CH17-03-003',
      name: 'OMR IT Corridor Digital LED',
      brand: 'Lumino DOOH Network',
      category: 'Asset',
      type: 'Digital OOH',
      location: 'Tidel Park Junction, OMR, Chennai',
      pincode: '600113',
      latitude: 12.9896,
      longitude: 80.2485,
      width: 25,
      height: 12,
      measurementUnit: 'ft',
      totalAreaSqFt: 300,
      totalAreaSqM: 27.8709,
      area: '25 × 12 ft',
      pricingRate: 12,
      pricingUnit: 'per_sq_ft',
      pricingUnitLabel: '₹ / Sq. Ft.',
      rate: '₹12 / Sq. Ft.',
      image: '/static/images/reboard-billboard.jpg?v=20261209d',
    },
    {
      id: 'OOH-CH04',
      code: 'CH17-04-004',
      name: 'Anna Nagar 2nd Avenue Gantry',
      brand: 'CityGate Outdoor',
      category: 'Asset',
      type: 'Gantry',
      location: '2nd Avenue Roundtana, Anna Nagar, Chennai',
      pincode: '600040',
      latitude: 13.085,
      longitude: 80.2101,
      width: 50,
      height: 10,
      measurementUnit: 'ft',
      totalAreaSqFt: 500,
      totalAreaSqM: 46.4515,
      area: '50 × 10 ft',
      pricingRate: 8,
      pricingUnit: 'per_sq_ft',
      pricingUnitLabel: '₹ / Sq. Ft.',
      rate: '₹8 / Sq. Ft.',
      image: '/static/images/reboard-billboard.jpg?v=20261209d',
    },
    {
      id: 'OOH-CH05',
      code: 'CH17-05-005',
      name: 'Guindy Kathipara Transit Arch',
      brand: 'Chennai Transit Media',
      category: 'Asset',
      type: 'Transit',
      location: 'Kathipara Flyover, Guindy, Chennai',
      pincode: '600032',
      latitude: 13.0067,
      longitude: 80.2063,
      width: 35,
      height: 15,
      measurementUnit: 'ft',
      totalAreaSqFt: 525,
      totalAreaSqM: 48.7741,
      area: '35 × 15 ft',
      pricingRate: 7,
      pricingUnit: 'per_sq_ft',
      pricingUnitLabel: '₹ / Sq. Ft.',
      rate: '₹7 / Sq. Ft.',
      image: '/static/images/reboard-billboard.jpg?v=20261209d',
    },
    {
      id: 'OOH-CH06',
      code: 'CH17-06-006',
      name: 'Velachery Phoenix Mall LED',
      brand: 'Prime Retail Screens',
      category: 'Asset',
      type: 'Mall LED',
      location: 'Velachery Main Road, Chennai',
      pincode: '600042',
      latitude: 12.9815,
      longitude: 80.218,
      width: 20,
      height: 12,
      measurementUnit: 'ft',
      totalAreaSqFt: 240,
      totalAreaSqM: 22.2967,
      area: '20 × 12 ft',
      pricingRate: 15,
      pricingUnit: 'per_sq_ft',
      pricingUnitLabel: '₹ / Sq. Ft.',
      rate: '₹15 / Sq. Ft.',
      image: '/static/images/reboard-billboard.jpg?v=20261209d',
    },
    {
      id: 'OOH-CH07',
      code: 'CH17-07-007',
      name: 'Adyar LB Road Bus Shelter',
      brand: 'Civic Shelter Media',
      category: 'Asset',
      type: 'Bus Shelter',
      location: 'LB Road Signal, Adyar, Chennai',
      pincode: '600020',
      latitude: 13.0012,
      longitude: 80.2565,
      width: 12,
      height: 6,
      measurementUnit: 'ft',
      totalAreaSqFt: 72,
      totalAreaSqM: 6.689,
      area: '12 × 6 ft',
      pricingRate: 10,
      pricingUnit: 'per_sq_ft',
      pricingUnitLabel: '₹ / Sq. Ft.',
      rate: '₹10 / Sq. Ft.',
      image: '/static/images/reboard-billboard.jpg?v=20261209d',
    },
    {
      id: 'OOH-CH08',
      code: 'CH17-08-008',
      name: 'Porur Bypass Highway Hoarding',
      brand: 'Highway Vision OOH',
      category: 'Asset',
      type: 'Billboard',
      location: 'Porur Junction Bypass, Chennai',
      pincode: '600116',
      latitude: 13.0382,
      longitude: 80.1565,
      width: 40,
      height: 20,
      measurementUnit: 'ft',
      totalAreaSqFt: 800,
      totalAreaSqM: 74.3224,
      area: '40 × 20 ft',
      pricingRate: 4,
      pricingUnit: 'per_sq_ft',
      pricingUnitLabel: '₹ / Sq. Ft.',
      rate: '₹4 / Sq. Ft.',
      image: '/static/images/reboard-billboard.jpg?v=20261209d',
    },
  ];

  const SAMPLE_PARTNERS = [
    {
      id: 'FAB-001',
      category: 'Fabricators',
      stakeholderType: 'fabricator',
      name: 'Metro Signworks & Fabricators',
      contact: 'Karthik Raja',
      mobile: '+91 98765 43210',
      email: 'fab@metrosignworks.in',
      location: '12 Mount Road, Chennai',
      pincode: '600002',
      latitude: 13.0604,
      longitude: 80.2496,
      gst: '33AABCM1234F1Z5',
      service: 'MS Unipole & Hoarding Frame Fabrication',
      pricingRate: 1.5,
      pricingUnit: 'per_sq_ft',
      pricingUnitLabel: '₹ / Sq. Ft.',
      rate: '₹1.50 / Sq. Ft.',
    },
    {
      id: 'FAB-002',
      category: 'Fabricators',
      stakeholderType: 'fabricator',
      name: 'Shree Steel OOH Structures',
      contact: 'Senthil Nathan',
      mobile: '+91 98401 22311',
      email: 'ops@shreesteelooh.in',
      location: 'Guindy Industrial Estate, Chennai',
      pincode: '600032',
      latitude: 13.0067,
      longitude: 80.2206,
      gst: '33AABCS4412F1Z2',
      service: 'Heavy Truss, Gantry & ACP Box Fabrication',
      pricingRate: 18,
      pricingUnit: 'per_sq_m',
      pricingUnitLabel: '₹ / Sq. Meter',
      rate: '₹18 / Sq. Meter',
    },
    {
      id: 'PRN-001',
      category: 'Printers',
      stakeholderType: 'printer',
      name: 'Chennai Print Hub',
      contact: 'Vignesh Babu',
      mobile: '+91 98765 54321',
      email: 'print@chennaiprinthub.in',
      location: '24 Anna Salai, Mount Road, Chennai',
      pincode: '600002',
      latitude: 13.0604,
      longitude: 80.2496,
      gst: '33AABCC1234A1Z5',
      service: 'Star Flex & UV Backlit Printing',
      pricingRate: 2,
      pricingUnit: 'per_sq_ft',
      pricingUnitLabel: '₹ / Sq. Ft.',
      rate: '₹2 / Sq. Ft.',
    },
    {
      id: 'PRN-002',
      category: 'Printers',
      stakeholderType: 'printer',
      name: 'Apex Large Format Prints',
      contact: 'Deepa Sundar',
      mobile: '+91 98409 77812',
      email: 'jobs@apexprints.in',
      location: 'Usman Road, T. Nagar, Chennai',
      pincode: '600017',
      latitude: 13.041,
      longitude: 80.2335,
      gst: '33AABCA8811P1Z9',
      service: 'Eco-Solvent Vinyl & Anti-Glare Flex Printing',
      pricingRate: 22,
      pricingUnit: 'per_sq_m',
      pricingUnitLabel: '₹ / Sq. Meter',
      rate: '₹22 / Sq. Meter',
    },
    {
      id: 'LOG-001',
      category: 'Logistics',
      stakeholderType: 'logistics',
      name: 'FastMove OOH Logistics',
      contact: 'Manoj Kumar',
      mobile: '+91 98989 89800',
      email: 'ops@fastmovelogistics.in',
      location: '88 GST Road, Guindy, Chennai',
      pincode: '600032',
      latitude: 13.0067,
      longitude: 80.2206,
      gst: '33AABCL1234A1Z6',
      service: 'Flatbed Crane Carrier & Site Delivery',
      pricingRate: 15,
      pricingUnit: 'per_km',
      pricingUnitLabel: '₹ / KM',
      rate: '₹15 / KM',
    },
    {
      id: 'LOG-002',
      category: 'Logistics',
      stakeholderType: 'logistics',
      name: 'SouthWay Freight & Transit',
      contact: 'Aravind Swamy',
      mobile: '+91 97890 44120',
      email: 'dispatch@southwayfreight.in',
      location: 'Koyambedu Market Road, Chennai',
      pincode: '600107',
      latitude: 13.0694,
      longitude: 80.1948,
      gst: '33AABCS9921L1Z4',
      service: 'Metro & Inter-City OOH Material Transit',
      pricingRate: 18,
      pricingUnit: 'per_km',
      pricingUnitLabel: '₹ / KM',
      rate: '₹18 / KM',
    },
    {
      id: 'INS-001',
      category: 'Installers',
      stakeholderType: 'installer',
      name: 'Skyline Installers Crew',
      contact: 'Suresh Kumar',
      mobile: '+91 98765 12345',
      email: 'field@skylineinstallers.in',
      location: '15 Usman Road, T. Nagar, Chennai',
      pincode: '600017',
      latitude: 13.041,
      longitude: 80.2335,
      gst: '33AABCI1234A1Z5',
      service: 'Crane Mounting & Tension Rigging',
      pricingRate: 1,
      pricingUnit: 'per_sq_ft',
      pricingUnitLabel: '₹ / Sq. Ft.',
      rate: '₹1 / Sq. Ft.',
    },
    {
      id: 'INS-002',
      category: 'Installers',
      stakeholderType: 'installer',
      name: 'Apex Rigging & Erectors',
      contact: 'Prakash Vel',
      mobile: '+91 98412 66540',
      email: 'crew@apexrigging.in',
      location: 'OMR Perungudi, Chennai',
      pincode: '600096',
      latitude: 12.9654,
      longitude: 80.2461,
      gst: '33AABCA5544I1Z1',
      service: 'Hoarding Erection, LED Mounting & Safety Audit',
      pricingRate: 12,
      pricingUnit: 'per_sq_m',
      pricingUnitLabel: '₹ / Sq. Meter',
      rate: '₹12 / Sq. Meter',
    },
    {
      id: 'PRF-001',
      category: 'Proof Runners',
      stakeholderType: 'proof_runner',
      name: 'Ravi Kumar Field Audits',
      contact: 'Ravi Kumar',
      mobile: '+91 98765 43219',
      email: 'ravi.audits@taaraa.in',
      location: 'T. Nagar, Chennai',
      pincode: '600017',
      latitude: 13.0418,
      longitude: 80.2341,
      gst: '33AABCP1234A1Z7',
      service: 'Daily QR Scan, GPS & Field Proof Audit',
      pricingRate: 50,
      pricingUnit: 'per_km',
      pricingUnitLabel: '₹ / KM',
      rate: '₹50 / KM',
    },
    {
      id: 'PRF-002',
      category: 'Proof Runners',
      stakeholderType: 'proof_runner',
      name: 'Priya GeoVerify Squad',
      contact: 'Priya Nair',
      mobile: '+91 98407 33190',
      email: 'verify@geoverifysquad.in',
      location: 'LB Road, Adyar, Chennai',
      pincode: '600020',
      latitude: 13.0012,
      longitude: 80.2565,
      gst: '33AABCG7788P1Z3',
      service: 'Multi-Angle Billboard Sightline & iSticker Audit',
      pricingRate: 52,
      pricingUnit: 'per_km',
      pricingUnitLabel: '₹ / KM',
      rate: '₹52 / KM',
    },
  ];

  // =========================================================
  // Clean Initial State (campaigns/brands/orders clean; sample assets & partners preloaded)
  // =========================================================
  const INITIAL_DEMO = {
    agency: {
      name: '',
      business: '',
      address: '',
      contact: '',
      mobile: '',
      email: '',
      gst: '',
      code: '',
    },
    agencies: [],
    signedIn: false,
    brands: [],
    partners: SAMPLE_PARTNERS,
    assets: SAMPLE_ASSETS,
    campaigns: [],
    franchises: [],
    cart: {},
    orders: [],
    wallet: 0,
  };

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function mergeAgencies(localArr, remoteArr) {
    const out = [];
    const byKey = new Map();
    const statusWeight = { Accepted: 3, Rejected: 2, Pending: 1 };
    const pushItem = (a) => {
      if (!a || !a.name) return;
      const keyName = String(a.name).trim().toLowerCase();
      const keyId = a.id ? String(a.id) : '';
      const keyNizam = a.nizamId ? String(a.nizamId) : '';
      const normalized = {
        ...a,
        nizamId: a.nizamId || `NIZAM-AGY-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`,
        status: a.status || 'Accepted',
      };
      const existingIdx = byKey.get(keyName);
      if (existingIdx !== undefined) {
        const prev = out[existingIdx];
        const prevTs = String(prev.updatedAt || prev.approvedAt || prev.createdAt || '');
        const nextTs = String(normalized.updatedAt || normalized.approvedAt || normalized.createdAt || '');
        const prevW = statusWeight[prev.status] || 0;
        const nextW = statusWeight[normalized.status] || 0;
        if (nextTs > prevTs || (nextTs === prevTs && nextW > prevW)) {
          out[existingIdx] = { ...prev, ...normalized };
        } else {
          out[existingIdx] = { ...normalized, ...prev };
        }
        return;
      }
      const idx = out.length;
      out.push(normalized);
      byKey.set(keyName, idx);
      if (keyId) byKey.set(keyId, idx);
      if (keyNizam) byKey.set(keyNizam, idx);
    };
    (Array.isArray(localArr) ? localArr : []).forEach(pushItem);
    (Array.isArray(remoteArr) ? remoteArr : []).forEach(pushItem);
    return out;
  }

  function generateAgencyNizamId() {
    return `NIZAM-AGY-${Math.floor(1000 + Math.random() * 9000)}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  function mergeAssetsById(primaryArr, fallbackArr) {
    const out = [];
    const seen = new Set();
    const pushItem = (a) => {
      if (!a || !a.id) return;
      const key = String(a.id);
      if (seen.has(key)) return;
      seen.add(key);
      out.push(a);
    };
    (Array.isArray(primaryArr) ? primaryArr : []).forEach(pushItem);
    (Array.isArray(fallbackArr) ? fallbackArr : []).forEach(pushItem);
    return out;
  }

  function getDemo() {
    try {
      const stored = localStorage.getItem(DEMO_STORAGE_KEY);
      if (stored) {
        const saved = JSON.parse(stored);
        return {
          ...clone(INITIAL_DEMO),
          ...saved,
          agency: { ...INITIAL_DEMO.agency, ...(saved.agency || {}) },
          agencies: Array.isArray(saved.agencies) ? saved.agencies : [],
          brands: Array.isArray(saved.brands) ? saved.brands : [],
          partners: Array.isArray(saved.partners) && saved.partners.length ? saved.partners : clone(SAMPLE_PARTNERS),
          assets: Array.isArray(saved.assets) && saved.assets.length ? saved.assets : clone(SAMPLE_ASSETS),
          campaigns: (Array.isArray(saved.campaigns) ? saved.campaigns : []).map((c) => ({
            ...c,
            jobCode: campaignJobCode(c),
          })),
          franchises: Array.isArray(saved.franchises) ? saved.franchises : [],
          cart: saved.cart || {},
          orders: Array.isArray(saved.orders) ? saved.orders : [],
          wallet: typeof saved.wallet === 'number' ? saved.wallet : 0,
        };
      }
    } catch {}
    return clone(INITIAL_DEMO);
  }

  function saveDemo(next) {
    const enriched = { ...next, lastUpdated: new Date().toISOString() };
    safeSetStorage(DEMO_STORAGE_KEY, enriched);
    window.dispatchEvent(new CustomEvent('taaraa_demo_update', { detail: enriched }));
    syncWorkspaceToDb(enriched, 0);
    return enriched;
  }

  function updateDemo(patch) {
    const cur = getDemo();
    const next = { ...cur, ...patch };
    return saveDemo(next);
  }

  function addDemoItem(key, item) {
    const cur = getDemo();
    const arr = Array.isArray(cur[key]) ? cur[key] : [];
    const next = { ...cur, [key]: [item, ...arr] };
    const saved = saveDemo(next);
    if (key === 'campaigns' && item && item.id) {
      ensureBoardWorkflowForCampaign(item, saved.agency);
    }
    return saved;
  }

  function getAgencies() {
    const d = getDemo();
    return Array.isArray(d.agencies) ? d.agencies : clone(INITIAL_DEMO.agencies);
  }

  function getAcceptedAgencies() {
    return getAgencies().filter((a) => (a.status || 'Accepted') === 'Accepted');
  }

  function getPendingAgencies() {
    return getAgencies().filter((a) => a.status === 'Pending');
  }

  function setAgencyStatus(id, nextStatus) {
    const cur = getDemo();
    const existing = Array.isArray(cur.agencies) ? cur.agencies : clone(INITIAL_DEMO.agencies);
    const nowIso = new Date().toISOString();
    let updatedRow = null;
    const nextAgencies = existing.map((a) => {
      if (!a || a.id !== id) return a;
      updatedRow = {
        ...a,
        status: nextStatus,
        updatedAt: nowIso,
        ...(nextStatus === 'Accepted' ? { approvedAt: nowIso } : {}),
      };
      return updatedRow;
    });
    if (!updatedRow) return null;
    updateDemo({ agencies: nextAgencies });
    recordWorkflowEventInDb({
      eventType: nextStatus === 'Accepted' ? 'AGENCY_APPROVED' : nextStatus === 'Rejected' ? 'AGENCY_REJECTED' : 'AGENCY_STATUS_UPDATED',
      role: 'agency',
      details: { id: updatedRow.id, name: updatedRow.name, nizamId: updatedRow.nizamId, status: nextStatus },
    });
    return updatedRow;
  }

  function approveAgency(id) {
    return setAgencyStatus(id, 'Accepted');
  }

  function rejectAgency(id) {
    return setAgencyStatus(id, 'Rejected');
  }

  function addAgency(agencyInput) {
    const cur = getDemo();
    const existing = Array.isArray(cur.agencies) ? cur.agencies : clone(INITIAL_DEMO.agencies);
    const nizamId = (agencyInput && agencyInput.nizamId) || generateAgencyNizamId();
    const nowIso = new Date().toISOString();
    const entry = {
      id: uid('AGY'),
      name: String(agencyInput?.name || '').trim(),
      contact: String(agencyInput?.contact || '').trim(),
      email: String(agencyInput?.email || '').trim(),
      phone: String(agencyInput?.phone || '').trim(),
      location: String(agencyInput?.location || '').trim(),
      business: String(agencyInput?.business || 'OOH Media Agency').trim(),
      gst: String(agencyInput?.gst || '').trim(),
      notify: String(agencyInput?.notify || 'Email').trim(),
      status: agencyInput?.status || 'Accepted',
      nizamId,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const nextAgencies = mergeAgencies([entry], existing);
    updateDemo({ agencies: nextAgencies });
    recordWorkflowEventInDb({
      eventType: 'AGENCY_CREATED',
      role: 'agency',
      details: { id: entry.id, name: entry.name, nizamId: entry.nizamId, status: entry.status },
    });
    return entry;
  }

  function getBrands() {
    const d = getDemo();
    return Array.isArray(d.brands) ? d.brands : [];
  }

  function getAcceptedBrands() {
    return getBrands().filter((b) => (b.status || 'Accepted') === 'Accepted');
  }

  function getPendingBrands() {
    return getBrands().filter((b) => b.status === 'Pending');
  }

  function setBrandStatus(id, nextStatus) {
    const cur = getDemo();
    const existing = Array.isArray(cur.brands) ? cur.brands : [];
    const nowIso = new Date().toISOString();
    let updatedRow = null;
    const nextBrands = existing.map((b) => {
      if (!b || b.id !== id) return b;
      updatedRow = {
        ...b,
        status: nextStatus,
        updatedAt: nowIso,
        ...(nextStatus === 'Accepted' ? { approvedAt: nowIso } : {}),
      };
      return updatedRow;
    });
    if (!updatedRow) return null;
    updateDemo({ brands: nextBrands });
    recordWorkflowEventInDb({
      eventType: nextStatus === 'Accepted' ? 'BRAND_APPROVED' : nextStatus === 'Rejected' ? 'BRAND_REJECTED' : 'BRAND_STATUS_UPDATED',
      role: 'brand',
      details: { id: updatedRow.id, name: updatedRow.name, agency: updatedRow.agency || '', status: nextStatus },
    });
    return updatedRow;
  }

  function approveBrand(id) {
    return setBrandStatus(id, 'Accepted');
  }

  function rejectBrand(id) {
    return setBrandStatus(id, 'Rejected');
  }

  const DELETED_CAMPAIGNS_KEY = 'taaraa_deleted_campaign_ids';

  function getDeletedCampaignIds() {
    const out = new Set();
    try {
      const raw = sessionStorage.getItem(DELETED_CAMPAIGNS_KEY);
      if (raw) {
        const arr = JSON.parse(raw);
        if (Array.isArray(arr)) arr.forEach((id) => { if (id) out.add(String(id)); });
      }
    } catch {}
    return out;
  }

  function markCampaignDeletedLocal(id) {
    if (!id) return;
    const cid = String(id);
    const set = getDeletedCampaignIds();
    set.add(cid);
    try {
      sessionStorage.setItem(DELETED_CAMPAIGNS_KEY, JSON.stringify(Array.from(set)));
    } catch {}
  }

  function unmarkCampaignDeletedLocal(id) {
    if (!id) return;
    const set = getDeletedCampaignIds();
    if (set.delete(String(id))) {
      try {
        sessionStorage.setItem(DELETED_CAMPAIGNS_KEY, JSON.stringify(Array.from(set)));
      } catch {}
    }
  }

  function changeCampaign(id, patch) {
    const cur = getDemo();
    const next = {
      ...cur,
      campaigns: cur.campaigns.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    };
    const saved = saveDemo(next);
    const updatedCamp = saved.campaigns.find((c) => c.id === id);
    if (updatedCamp) {
      ensureBoardWorkflowForCampaign(updatedCamp, saved.agency);
      saveCampaignToSupabase(updatedCamp, { agency: saved.agency }).catch(() => {});
    }
    return saved;
  }

  async function deleteCampaign(id) {
    const cid = String(id || '').trim();
    if (!cid) return { success: false, error: 'Campaign ID is required' };
    markCampaignDeletedLocal(cid);

    // 1. Remove immediately from local workspace cache
    try {
      const cur = getDemo();
      const next = {
        ...cur,
        campaigns: (cur.campaigns || []).filter((c) => c && String(c.id) !== cid),
        lastUpdated: new Date().toISOString(),
      };
      safeSetStorage(DEMO_STORAGE_KEY, next);
      window.dispatchEvent(new CustomEvent('taaraa_demo_update', { detail: next }));
    } catch {}

    // 2. Remove from local board workflow, iBox feeds, and brand creatives map
    try {
      const wfMap = getBoardWorkflowState();
      if (wfMap && Object.prototype.hasOwnProperty.call(wfMap, cid)) {
        delete wfMap[cid];
        safeSetStorage(BOARD_WORKFLOW_KEY, wfMap);
        window.dispatchEvent(new CustomEvent('taaraa_board_workflow_update', { detail: wfMap }));
      }
    } catch {}
    try {
      const feeds = getIboxFeeds();
      if (feeds && Object.prototype.hasOwnProperty.call(feeds, cid)) {
        delete feeds[cid];
        safeSetStorage(IBOX_FEEDS_KEY, feeds);
      }
    } catch {}
    try {
      const crRaw = localStorage.getItem(BRAND_CREATIVES_KEY);
      if (crRaw) {
        const crMap = JSON.parse(crRaw) || {};
        let changed = false;
        Object.keys(crMap).forEach((k) => {
          if (k === `id:${cid}` || (crMap[k] && String(crMap[k].campaignId || '') === cid)) {
            delete crMap[k];
            changed = true;
          }
        });
        if (changed) safeSetStorage(BRAND_CREATIVES_KEY, crMap);
      }
    } catch {}

    // 3. Persist permanent deletion to backend
    try {
      const res = await fetch('/api/db/campaigns/' + encodeURIComponent(cid), {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await _parseJsonResponse(res);
      if (res.ok && data && data.success) {
        return data;
      }
      return { success: false, error: (data && data.error) || `HTTP ${res.status}` };
    } catch (err) {
      return { success: false, error: err?.message || 'Delete request failed' };
    }
  }

  function sanitizeCampaignForPayload(c) {
    if (!c || typeof c !== 'object') return {};
    const out = { ...c };
    delete out.creativeDataUrl;
    if (typeof out.creativeUrl === 'string' && out.creativeUrl.trim().toLowerCase().startsWith('data:')) {
      out.creativeUrl = '';
    }
    return out;
  }

  function isRealCreativeUrl(u) {
    return Boolean(u && typeof u === 'string' && u.trim() && !String(u).toLowerCase().includes('data:image/svg+xml'));
  }

  function isSupabaseUrlFast(u) {
    return Boolean(
      u &&
        typeof u === 'string' &&
        (u.includes('.supabase.co/storage/v1/object/public/') || u.includes('/storage/v1/object/public/TaaraOS/'))
    );
  }

  function pickWinningCreativeUrl(a, b, fallback) {
    const candidates = [a, b, fallback].filter(isRealCreativeUrl);
    const sb = candidates.find(isSupabaseUrlFast);
    return sb || candidates[0] || '';
  }

  function mergeWorkspaceCampaigns(localArr, remoteArr) {
    const deleted = getDeletedCampaignIds();
    const byId = {};
    (Array.isArray(remoteArr) ? remoteArr : []).forEach((c) => {
      if (c && c.id && !deleted.has(String(c.id))) byId[c.id] = { ...c };
    });
    (Array.isArray(localArr) ? localArr : []).forEach((c) => {
      if (!c || !c.id || deleted.has(String(c.id))) return;
      if (!byId[c.id]) {
        byId[c.id] = { ...c };
      } else {
        const prev = byId[c.id];
        const winUrl = pickWinningCreativeUrl(c.creativeUrl, prev.creativeUrl);
        const winIsFromPrev = winUrl && winUrl === prev.creativeUrl && winUrl !== c.creativeUrl;
        byId[c.id] = {
          ...prev,
          ...c,
          paid: Boolean(prev.paid || c.paid),
          progress: Math.max(Number(prev.progress || 0), Number(c.progress || 0)) || c.progress || prev.progress,
          ...(winUrl ? { creativeUrl: winUrl } : {}),
          ...(winIsFromPrev && prev.creative ? { creative: prev.creative } : {}),
          creativeObjectKey: (winIsFromPrev ? prev.creativeObjectKey : c.creativeObjectKey) || prev.creativeObjectKey || '',
          creativeUploadedAt: (winIsFromPrev ? prev.creativeUploadedAt : c.creativeUploadedAt) || prev.creativeUploadedAt || '',
          creativeIsSupabase: Boolean(prev.creativeIsSupabase || c.creativeIsSupabase || isSupabaseUrlFast(winUrl)),
        };
      }
    });
    return Object.values(byId);
  }

  // =========================================================
  // Pipeline Sync (ported 1:1 from src/lib/pipeline-sync.ts)
  // =========================================================
  const DEFAULT_BRAND_CONTACT = {
    brandName: 'RAMRAJ COTTON™',
    campaignTitle: 'RAMRAJ Festive Dhoti & Kurta Campaign',
    jobCode: 'JOB-CMP-004',
    officerName: 'Priya Ramanathan',
    designation: 'Head of Brand Marketing & Regional Media',
    mobile: '+91 98400 55667',
    whatsapp: '+91 98400 55667',
    email: 'priya.ramanathan@ramrajcotton.net',
    hqAddress: 'Ramraj Corporate Tower, 14 Usman Road, T. Nagar, Chennai',
    isOnline: true,
    agencyCoordinator: {
      name: 'Aarav Mehta',
      agency: 'Kraft Media Solutions (AGY-4827)',
      mobile: '+91 98765 43210',
    },
  };

  const rawBrandSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="600" viewBox="0 0 1200 600">
  <defs>
    <linearGradient id="brandGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1e3a8a"/>
      <stop offset="50%" stop-color="#2563eb"/>
      <stop offset="100%" stop-color="#1d4ed8"/>
    </linearGradient>
  </defs>
  <rect width="1200" height="600" fill="url(#brandGrad)"/>
  <rect x="25" y="25" width="1150" height="550" fill="none" stroke="#60a5fa" stroke-width="3" stroke-dasharray="14 10"/>
  <circle cx="600" cy="160" r="40" fill="#fbbf24"/>
  <text x="600" y="172" font-family="system-ui,sans-serif" font-size="32" font-weight="900" fill="#1e3a8a" text-anchor="middle">&#9733;</text>
  <text x="600" y="260" font-family="system-ui,-apple-system,sans-serif" font-size="52" font-weight="900" fill="#ffffff" text-anchor="middle" letter-spacing="2">RAMRAJ COTTON</text>
  <text x="600" y="320" font-family="system-ui,-apple-system,sans-serif" font-size="26" font-weight="700" fill="#fef08a" text-anchor="middle">FESTIVE SILK COLLECTION 2026</text>
  <text x="600" y="370" font-family="system-ui,-apple-system,sans-serif" font-size="20" font-weight="500" fill="#e0e7ff" text-anchor="middle">Pure Silk Dhotis &amp; Wedding Kurtas | Panagal Park, Chennai</text>
  <rect x="430" y="420" width="340" height="54" rx="27" fill="#ffffff"/>
  <text x="600" y="455" font-family="system-ui,-apple-system,sans-serif" font-size="20" font-weight="800" fill="#1e40af" text-anchor="middle">NOW LIVE IN ALL STORES</text>
</svg>`;
  const DEFAULT_BRAND_SVG = 'data:image/svg+xml;utf8,' + encodeURIComponent(rawBrandSvg);

  function isProjectAsset(url) {
    if (!url) return false;
    if (
      url.startsWith('/media/') ||
      url.startsWith('http://') ||
      url.startsWith('https://') ||
      url.startsWith('data:image/png;base64,') ||
      url.startsWith('data:image/jpeg;base64,')
    ) {
      return false;
    }
    return (
      url.includes('/assets/') ||
      url.includes('src/assets/') ||
      url.endsWith('.jpg') ||
      url.endsWith('.png') ||
      url.endsWith('.webp')
    );
  }

  function sanitizeAsset(url) {
    if (!url || isProjectAsset(url)) return undefined;
    return url;
  }

  const INITIAL_PIPELINE_STATE = {
    campaignId: '',
    campaignName: '',
    jobCode: '',
    brand: '',
    location: '',
    status: 'Pending',
    stageStep: 0,
    progress: 0,
    totalDays: 45,
    verifiedDays: 0,
    stages: {
      live: {
        reached: true,
        time: '01 Oct 2026, 10:00 AM',
        note: 'Payment received (₹75,000) and campaign pushed live to network by Kraft Media Agency.',
      },
      fabricator: {
        reached: true,
        time: '01 Oct 2026, 05:00 PM',
        note: 'Metro Signworks manufactured MS Unipole structure and brackets. Handed over to logistics transport.',
        proofPhoto: undefined,
        handoverPhoto: undefined,
      },
      printing: {
        reached: true,
        time: '02 Oct 2026, 03:30 PM',
        note: 'Chennai Print Hub completed 40 × 20 ft Star Flex printing. Dual proofs verified.',
        proofPhoto: undefined,
        installerPhoto: undefined,
      },
      logistics: {
        reached: true,
        time: '03 Oct 2026, 11:15 AM',
        note: 'FastMove Logistics collected fabricated frame & banner and delivered safely on site at Panagal Park.',
        proofPhoto: undefined,
        deliveryPhoto: undefined,
      },
      installing: {
        reached: true,
        time: '04 Oct 2026, 06:00 PM',
        note: 'Skyline Installers erected MS Unipole structure and tensioned flex banner with certified safety rigging.',
        proofPhoto: undefined,
        handoverPhoto: undefined,
      },
      campaign: {
        reached: true,
        time: '05 Oct 2026, 08:30 AM',
        note: 'Campaign running live on 45-day cycle. Daily 4-part multi-angle audit verified by Board cameras & ProofRunner.',
        currentDay: 28,
        proofPhoto: undefined,
        eveningPhoto: undefined,
      },
      completed: {
        reached: false,
        time: 'Pending Day 45 Settlement',
        note: 'Automated final settlement will release remaining performance escrow upon Day 45 verification.',
      },
    },
    creative: {
      fileName: 'ramraj_festive_dhoti_kurta_40x20.jpg',
      imageUrl: DEFAULT_BRAND_SVG,
      uploadedAt: '01 Oct 2026, 09:15 AM',
      publishedByBoard: false,
      publishedAt: null,
      boardId: 'ST-BOARD-CH01',
      aspectRatio: '2:1 (40 × 20 ft)',
      fileSize: '4.8 MB',
    },
    brandContact: DEFAULT_BRAND_CONTACT,
    dailyProofs: {},
    lastUpdated: new Date().toISOString(),
  };

  function getPipelineState() {
    try {
      const raw = localStorage.getItem(PIPELINE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const baseStages = clone(INITIAL_PIPELINE_STATE.stages);
        const sanitizedStages = { ...baseStages, ...(parsed.stages || {}) };
        if (sanitizedStages.fabricator) {
          sanitizedStages.fabricator.proofPhoto = sanitizeAsset(sanitizedStages.fabricator.proofPhoto);
          sanitizedStages.fabricator.handoverPhoto = sanitizeAsset(sanitizedStages.fabricator.handoverPhoto);
        }
        if (sanitizedStages.printing) {
          sanitizedStages.printing.proofPhoto = sanitizeAsset(sanitizedStages.printing.proofPhoto);
          sanitizedStages.printing.installerPhoto = sanitizeAsset(sanitizedStages.printing.installerPhoto);
        }
        if (sanitizedStages.logistics) {
          sanitizedStages.logistics.proofPhoto = sanitizeAsset(sanitizedStages.logistics.proofPhoto);
          sanitizedStages.logistics.deliveryPhoto = sanitizeAsset(sanitizedStages.logistics.deliveryPhoto);
          sanitizedStages.logistics.handoverPhoto = sanitizeAsset(sanitizedStages.logistics.handoverPhoto);
        }
        if (sanitizedStages.installing) {
          sanitizedStages.installing.proofPhoto = sanitizeAsset(sanitizedStages.installing.proofPhoto);
          sanitizedStages.installing.handoverPhoto = sanitizeAsset(sanitizedStages.installing.handoverPhoto);
        }
        if (sanitizedStages.campaign) {
          sanitizedStages.campaign.proofPhoto = sanitizeAsset(sanitizedStages.campaign.proofPhoto);
          sanitizedStages.campaign.eveningPhoto = sanitizeAsset(sanitizedStages.campaign.eveningPhoto);
        }
        if (sanitizedStages.completed) {
          sanitizedStages.completed.proofPhoto = sanitizeAsset(sanitizedStages.completed.proofPhoto);
          sanitizedStages.completed.finalBillboardPhoto = sanitizeAsset(sanitizedStages.completed.finalBillboardPhoto);
        }
        const creativeImg = sanitizeAsset(parsed.creative?.imageUrl) || DEFAULT_BRAND_SVG;
        const rawDaily = parsed.dailyProofs && typeof parsed.dailyProofs === 'object' ? parsed.dailyProofs : {};
        const sanitizedDaily = {};
        Object.keys(rawDaily).forEach((dayKey) => {
          const entry = rawDaily[dayKey];
          if (!entry || typeof entry !== 'object') return;
          sanitizedDaily[dayKey] = {
            ...entry,
            iboxMorning: sanitizeAsset(entry.iboxMorning),
            iboxEvening: sanitizeAsset(entry.iboxEvening),
            proofRunnerMorning: sanitizeAsset(entry.proofRunnerMorning),
            proofRunnerEvening: sanitizeAsset(entry.proofRunnerEvening),
          };
        });
        return {
          ...clone(INITIAL_PIPELINE_STATE),
          ...parsed,
          stages: sanitizedStages,
          creative: { ...INITIAL_PIPELINE_STATE.creative, ...(parsed.creative || {}), imageUrl: creativeImg },
          brandContact: { ...DEFAULT_BRAND_CONTACT, ...(parsed.brandContact || {}) },
          dailyProofs: sanitizedDaily,
        };
      }
    } catch (err) {
      console.warn('Error reading pipeline state:', err);
    }
    return clone(INITIAL_PIPELINE_STATE);
  }

  function savePipelineState(state) {
    const enriched = { ...state, lastUpdated: new Date().toISOString() };
    safeSetStorage(PIPELINE_STORAGE_KEY, enriched);
    window.dispatchEvent(new CustomEvent('taaraa_pipeline_sync_event', { detail: enriched }));
    syncPipelineToDb(enriched);
  }

  function recordStakeholderCompletion(role, details) {
    const current = getPipelineState();
    const timeStr = 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const next = { ...current };

    if (role === 'printer') {
      next.stages.printing = {
        reached: true,
        time: timeStr,
        note: details.note || 'Chennai Print Hub submitted verified printing proof. Output & Installer Handover confirmed.',
        proofPhoto: details.proofPhoto || current.stages.printing.proofPhoto,
        installerPhoto: details.installerPhoto || details.secondPhoto || current.stages.printing.installerPhoto,
      };
      if (next.stageStep < 2) next.stageStep = 2;
      next.progress = Math.max(next.progress, 40);
    } else if (role === 'fabricator') {
      next.stages.fabricator = {
        reached: true,
        time: timeStr,
        note: details.note || 'Metro Signworks completed fabrication of billboard frames and mounting brackets.',
        proofPhoto: details.proofPhoto || current.stages.fabricator?.proofPhoto,
        handoverPhoto: details.secondPhoto || details.installerPhoto || current.stages.fabricator?.handoverPhoto,
      };
      if (next.stages.printing) {
        next.stages.printing.note += ' • Structural framework verified by Fabricator at ' + timeStr;
      }
      next.progress = Math.max(next.progress, 45);
    } else if (role === 'logistics') {
      next.stages.logistics = {
        reached: true,
        time: timeStr,
        note: details.note || 'FastMove Logistics collected product from fabricator and delivered safely on site.',
        proofPhoto: details.proofPhoto || current.stages.logistics.proofPhoto,
        deliveryPhoto: details.secondPhoto || details.installerPhoto || current.stages.logistics.deliveryPhoto,
        handoverPhoto: details.secondPhoto || details.installerPhoto || current.stages.logistics.handoverPhoto,
      };
      if (next.stageStep < 3) next.stageStep = 3;
      next.progress = Math.max(next.progress, 60);
    } else if (role === 'installer') {
      next.stages.installing = {
        reached: true,
        time: timeStr,
        note: details.note || 'Skyline Installers collected banner and completed installation onto site.',
        proofPhoto: details.proofPhoto || current.stages.installing.proofPhoto,
        handoverPhoto: details.secondPhoto || details.installerPhoto || current.stages.installing.handoverPhoto,
      };
      if (next.stageStep < 4) next.stageStep = 4;
      next.progress = Math.max(next.progress, 80);
      next.stages.campaign.reached = true;
    } else if (role === 'proof-runner') {
      next.verifiedDays = Math.min(next.totalDays, (next.verifiedDays || 28) + 1);
      next.stages.campaign.currentDay = next.verifiedDays;
      next.stages.campaign.note = 'ProofRunner™ completed Daylight & Scanner verification for Day ' + next.verifiedDays + '.';
      if (details.proofPhoto) next.stages.campaign.proofPhoto = details.proofPhoto;
      if (details.secondPhoto) next.stages.campaign.eveningPhoto = details.secondPhoto;
      next.progress = Math.min(100, Math.round((next.verifiedDays / next.totalDays) * 100));
      if (next.verifiedDays >= next.totalDays) {
        next.stageStep = 5;
        next.stages.completed.reached = true;
        next.status = 'Completed';
      }
    }
    savePipelineState(next);
  }

  function updateStakeholderLiveSlot(role, slot, imageUrl, note) {
    const current = getPipelineState();
    const timeStr = 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const next = { ...current, stages: { ...(current.stages || {}) } };

    if (role === 'printer') {
      next.stages.printing = { ...(next.stages.printing || {}), reached: true, time: timeStr };
      if (slot === 1) next.stages.printing.proofPhoto = imageUrl;
      else next.stages.printing.installerPhoto = imageUrl;
      if (note) next.stages.printing.note = note;
    } else if (role === 'fabricator') {
      next.stages.fabricator = { ...(next.stages.fabricator || {}), reached: true, time: timeStr };
      if (slot === 1) next.stages.fabricator.proofPhoto = imageUrl;
      else next.stages.fabricator.handoverPhoto = imageUrl;
      if (note) next.stages.fabricator.note = note;
    } else if (role === 'logistics') {
      next.stages.logistics = { ...(next.stages.logistics || {}), reached: true, time: timeStr };
      if (slot === 1) next.stages.logistics.proofPhoto = imageUrl;
      else {
        next.stages.logistics.deliveryPhoto = imageUrl;
        next.stages.logistics.handoverPhoto = imageUrl;
      }
      if (note) next.stages.logistics.note = note;
    } else if (role === 'installer') {
      next.stages.installing = { ...(next.stages.installing || {}), reached: true, time: timeStr };
      if (slot === 1) next.stages.installing.proofPhoto = imageUrl;
      else next.stages.installing.handoverPhoto = imageUrl;
      if (note) next.stages.installing.note = note;
    } else if (role === 'proof-runner') {
      next.stages.campaign = { ...(next.stages.campaign || {}), reached: true };
      if (slot === 1) next.stages.campaign.proofPhoto = imageUrl;
      else next.stages.campaign.eveningPhoto = imageUrl;
      if (note) next.stages.campaign.note = note;
    } else if (role === 'completed') {
      next.stages.completed = { ...(next.stages.completed || {}), reached: true, time: timeStr };
      if (slot === 1) next.stages.completed.finalBillboardPhoto = imageUrl;
      else next.stages.completed.proofPhoto = imageUrl;
      if (note) next.stages.completed.note = note;
    }
    const enriched = { ...next, lastUpdated: new Date().toISOString() };
    safeSetStorage(PIPELINE_STORAGE_KEY, enriched);
    window.dispatchEvent(new CustomEvent('taaraa_pipeline_sync_event', { detail: enriched }));
    syncPipelineToDb(enriched, 0);
  }

  function getIboxFeeds() {
    try {
      const raw = localStorage.getItem(IBOX_FEEDS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {}
    return {};
  }

  function getIboxFeedForCampaign(campaignId) {
    if (!campaignId) return null;
    const feeds = getIboxFeeds();
    return feeds[campaignId] || null;
  }

  function updateDailyProofSlot(day, slotKey, imageUrl, campaignId, meta) {
    const current = getPipelineState();
    const dayNum = Math.max(1, Number(day || 1));
    const cid = (campaignId || '').trim();
    const masterKey = cid ? `camp:${cid}` : '1';
    const dayKey = cid ? `camp:${cid}:d${dayNum}` : String(dayNum);
    const prevDaily = current.dailyProofs && typeof current.dailyProofs === 'object' ? current.dailyProofs : {};
    const prevDayObj = prevDaily[dayKey] && typeof prevDaily[dayKey] === 'object' ? prevDaily[dayKey] : {};
    const nowIso = new Date().toISOString();
    const updatedDayObj = {
      ...prevDayObj,
      [slotKey]: imageUrl,
      updatedAt: nowIso,
    };
    const nextDaily = {
      ...prevDaily,
      [dayKey]: updatedDayObj,
      [String(dayNum)]: updatedDayObj,
    };
    if (dayNum === 1 || !prevDaily[masterKey]) {
      const prevMaster = prevDaily[masterKey] && typeof prevDaily[masterKey] === 'object' ? prevDaily[masterKey] : {};
      nextDaily[masterKey] = {
        ...prevMaster,
        [slotKey]: imageUrl,
        updatedAt: nowIso,
      };
    }
    if (!cid) {
      nextDaily['1'] = updatedDayObj;
    }

    // Also update local IBOX_FEEDS_KEY immediately
    if (cid && imageUrl) {
      try {
        const feeds = getIboxFeeds();
        const prevFeed = feeds[cid] && typeof feeds[cid] === 'object' ? feeds[cid] : { campaignId: cid, days: {} };
        const daysMap = { ...(prevFeed.days || {}) };
        const prevIboxDay = daysMap[String(dayNum)] && typeof daysMap[String(dayNum)] === 'object' ? daysMap[String(dayNum)] : { day: dayNum, slots: {} };
        const slotNumMap = { iboxMorning: '1', iboxEvening: '2', proofRunnerMorning: '3', proofRunnerEvening: '4' };
        const sn = slotNumMap[slotKey] || '1';
        const updatedIboxDay = {
          ...prevIboxDay,
          day: dayNum,
          [slotKey]: imageUrl,
          slots: { ...(prevIboxDay.slots || {}), [sn]: imageUrl },
          updatedAt: nowIso,
        };
        daysMap[String(dayNum)] = updatedIboxDay;
        feeds[cid] = {
          ...prevFeed,
          campaignId: cid,
          days: daysMap,
          ...(dayNum === 1 ? { day01: updatedIboxDay } : {}),
          latestDay: Math.max(Number(prevFeed.latestDay || 0), dayNum),
          latest: updatedIboxDay,
          [slotKey]: imageUrl,
          totalDaysWithProofs: Object.keys(daysMap).length,
          updatedAt: nowIso,
        };
        safeSetStorage(IBOX_FEEDS_KEY, feeds);
      } catch {}
    }

    const next = {
      ...current,
      dailyProofs: nextDaily,
    };
    const enriched = { ...next, lastUpdated: nowIso };
    safeSetStorage(PIPELINE_STORAGE_KEY, enriched);
    window.dispatchEvent(new CustomEvent('taaraa_pipeline_sync_event', { detail: enriched }));
    if (!(meta && meta.skipRemote) && cid && imageUrl) {
      saveDailyProofToBoard({
        campaignId: cid,
        day: dayNum,
        slotKey,
        imageUrl,
        ...(meta || {}),
      });
    } else if (!(meta && meta.skipRemote)) {
      syncPipelineToDb(enriched, 0);
    }
  }

  function uploadBrandCreative(fileName, imageUrl, fileSize, meta) {
    const current = getPipelineState();
    const m = meta || {};
    const timeStr = 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const next = {
      ...current,
      ...(m.campaignId ? { campaignId: m.campaignId } : {}),
      ...(m.jobCode ? { jobCode: m.jobCode } : {}),
      ...(m.brandName ? { brand: m.brandName } : {}),
      ...(m.campaignName ? { campaignName: m.campaignName } : {}),
      creative: {
        ...(current.creative || {}),
        fileName,
        imageUrl,
        ...(isSupabaseUrlFast(imageUrl) ? { supabaseUrl: imageUrl, isSupabase: true } : {}),
        ...(m.objectKey ? { objectKey: m.objectKey } : {}),
        uploadedAt: timeStr,
        publishedByBoard: false,
        publishedAt: null,
        boardId: (current.creative && current.creative.boardId) || 'ST-BOARD-CH01',
        aspectRatio: '2:1 (40 × 20 ft)',
        fileSize: fileSize || (current.creative && current.creative.fileSize) || '5.2 MB',
      },
    };
    safeSetStorage('taaraa_brand_creative_url', imageUrl);
    saveAppStateKV('brandCreativeUrl', imageUrl);
    savePipelineState(next);
  }

  function publishCreativeFromBoard(boardId) {
    const current = getPipelineState();
    const bid = boardId || 'ST-BOARD-CH01';
    const timeStr = 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const next = {
      ...current,
      stageStep: Math.max(current.stageStep || 0, 1),
      creative: {
        ...current.creative,
        publishedByBoard: true,
        publishedAt: timeStr,
        boardId: bid,
      },
      stages: {
        ...current.stages,
        live: {
          reached: true,
          time: timeStr,
          note: `Creative published by Smart Board (${bid}). Pushed to print & display network.`,
        },
      },
    };
    savePipelineState(next);
  }

  function generateDailyProof(day, campaignId) {
    const dayNum = Math.max(1, Number(day || 1));
    const padDay = String(dayNum).padStart(2, '0');
    const d = new Date(2026, 9, dayNum);
    const dateStr = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
    const live = getPipelineState();
    const cid = (campaignId || '').trim();
    const iboxFeed = cid ? getIboxFeedForCampaign(cid) : null;
    const iboxDays = (iboxFeed && iboxFeed.days) || {};
    const sbBucket = getStoredSupabaseBucketIndex();
    const bucketDaily = (cid && sbBucket.byCampaignDailyAudit && sbBucket.byCampaignDailyAudit[cid]) || {};

    const exactSources = cid
      ? [
          iboxDays[String(dayNum)],
          live?.dailyProofs?.[`camp:${cid}:d${dayNum}`],
          bucketDaily[String(dayNum)],
        ]
      : [live?.dailyProofs?.[String(dayNum)]];

    const fallbackSources = cid
      ? [
          iboxDays['1'],
          iboxFeed?.latest,
          live?.dailyProofs?.[`camp:${cid}`],
          bucketDaily['1'],
          ...(cid === 'CMP-004' ? [live?.dailyProofs?.['1'], live?.dailyProofs?._shared] : []),
        ]
      : [live?.dailyProofs?.['1'], live?.dailyProofs?._shared];

    const pickSlot = (slotKey) => {
      for (const src of exactSources) {
        const val = src ? sanitizeAsset(src[slotKey]) : '';
        if (val) return { url: val, exact: true };
      }
      for (const src of fallbackSources) {
        const val = src ? sanitizeAsset(src[slotKey]) : '';
        if (val) return { url: val, exact: false };
      }
      return { url: '', exact: false };
    };

    const sIboxMorning = pickSlot('iboxMorning');
    const sIboxEvening = pickSlot('iboxEvening');
    const sPrMorning = pickSlot('proofRunnerMorning');
    const sPrEvening = pickSlot('proofRunnerEvening');

    const savedIboxMorning = sIboxMorning.url;
    const savedIboxEvening = sIboxEvening.url;
    const savedPrMorning = sPrMorning.url;
    const savedPrEvening = sPrEvening.url;
    const emptyHint = `Click Request Image above to receive Day ${padDay} view`;

    const mImg =
      savedIboxMorning ||
      `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><rect width="800" height="450" fill="%23f8fafc"/><rect x="40" y="40" width="720" height="370" rx="12" fill="%23fef3c7" stroke="%23f59e0b" stroke-width="2"/><text x="400" y="205" font-family="system-ui,sans-serif" font-size="22" font-weight="bold" fill="%2392400e" text-anchor="middle">Day ${padDay} iBox Camera • Morning View</text><text x="400" y="245" font-family="system-ui,sans-serif" font-size="14" fill="%23b45309" text-anchor="middle">08:30 AM IST • ${emptyHint}</text></svg>`;

    const eImg =
      savedIboxEvening ||
      `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><rect width="800" height="450" fill="%230f172a"/><rect x="40" y="40" width="720" height="370" rx="12" fill="%231e1b4b" stroke="%236366f1" stroke-width="2"/><text x="400" y="205" font-family="system-ui,sans-serif" font-size="22" font-weight="bold" fill="%23e0e7ff" text-anchor="middle">Day ${padDay} iBox Camera • Evening View</text><text x="400" y="245" font-family="system-ui,sans-serif" font-size="14" fill="%23a5b4fc" text-anchor="middle">07:45 PM IST • ${emptyHint}</text></svg>`;

    const prDayImg =
      savedPrMorning ||
      `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><rect width="800" height="450" fill="%23f8fafc"/><rect x="40" y="40" width="720" height="370" rx="12" fill="%23ecfdf5" stroke="%2310b981" stroke-width="2"/><text x="400" y="205" font-family="system-ui,sans-serif" font-size="22" font-weight="bold" fill="%23065f46" text-anchor="middle">Day ${padDay} ProofRunner • Morning View</text><text x="400" y="245" font-family="system-ui,sans-serif" font-size="14" fill="%23047857" text-anchor="middle">10:30 AM IST • ${emptyHint}</text></svg>`;

    const prEveImg =
      savedPrEvening ||
      `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450"><rect width="800" height="450" fill="%230f172a"/><rect x="40" y="40" width="720" height="370" rx="12" fill="%23134e4a" stroke="%2314b8a6" stroke-width="2"/><text x="400" y="205" font-family="system-ui,sans-serif" font-size="22" font-weight="bold" fill="%23ccfbf1" text-anchor="middle">Day ${padDay} ProofRunner • Evening View</text><text x="400" y="245" font-family="system-ui,sans-serif" font-size="14" fill="%235eead4" text-anchor="middle">08:15 PM IST • ${emptyHint}</text></svg>`;

    const anyExact = sIboxMorning.exact || sIboxEvening.exact || sPrMorning.exact || sPrEvening.exact;

    return {
      day: dayNum,
      date: dateStr,
      isExactDayGenerated: anyExact,
      morningBoard: {
        image: mImg,
        isGenerated: Boolean(savedIboxMorning),
        isExactDayGenerated: sIboxMorning.exact,
        label: `Day ${padDay} iBox™ Camera View — Morning • 08:30 AM`,
        time: '08:30 AM IST',
        lux: '48,200 Lux (Bright Sunlight)',
        details: 'Morning daylight billboard sightline capture from fixed iBox™ camera sensor. Zero occlusion, 100% visibility.',
      },
      eveningBoard: {
        image: eImg,
        isGenerated: Boolean(savedIboxEvening),
        isExactDayGenerated: sIboxEvening.exact,
        label: `Day ${padDay} iBox™ Camera View — Evening • 07:45 PM`,
        time: '07:45 PM IST',
        lux: '1,950 Lux (Full LED Spotlight)',
        details: 'Evening LED floodlight illumination capture from fixed iBox™ camera sensor with vivid nighttime contrast.',
      },
      proofRunnerDay: {
        image: prDayImg,
        isGenerated: Boolean(savedPrMorning),
        isExactDayGenerated: sPrMorning.exact,
        label: `Day ${padDay} ProofRunner View — Morning • 10:30 AM`,
        time: '10:30 AM IST',
        inspector: 'Ravi Kumar (ProofRunner #PRF-00198) • Morning',
        gps: '13.0827° N, 80.2707° E (Panagal Park Geofence)',
        details: 'Morning on-site ground-level billboard audit by ProofRunner confirming structural integrity and daylight clarity.',
      },
      proofRunnerEvening: {
        image: prEveImg,
        isGenerated: Boolean(savedPrEvening),
        isExactDayGenerated: sPrEvening.exact,
        label: `Day ${padDay} ProofRunner View — Evening • 08:15 PM`,
        time: '08:15 PM IST',
        inspector: 'Ravi Kumar (ProofRunner #PRF-00198) • Evening',
        istickerCode: `ISTK-CH17-02-001-D${padDay}`,
        auditStatus: 'Nighttime Illumination Verified',
        details: 'Evening on-site ground-level illumination & visibility audit by ProofRunner confirming active spotlights.',
      },
      verified: true,
      visibilityRating: '99.8%',
      weather: 'Clear Sky • 31°C • Wind: 8 km/h NW',
    };
  }

  function saveBrandCreativeForCampaign(opts) {
    const o = opts || {};
    const imageUrl = sanitizeAsset(o.imageUrl);
    if (!imageUrl) return;
    try {
      const raw = localStorage.getItem(BRAND_CREATIVES_KEY);
      const map = raw ? JSON.parse(raw) : {};
      const timeStr = 'Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const entry = {
        imageUrl,
        fileName: o.fileName || 'Ad Creative',
        campaignId: o.campaignId || '',
        brandName: o.brandName || '',
        campaignName: o.campaignName || '',
        uploadedAt: timeStr,
      };
      if (o.campaignId) map[`id:${o.campaignId}`] = entry;
      const nb = normalizeKey(o.brandName);
      if (nb) map[`brand:${nb}`] = entry;
      const nc = normalizeKey(o.campaignName);
      if (nc) map[`campaign:${nc}`] = entry;
      safeSetStorage(BRAND_CREATIVES_KEY, map);
      saveAppStateKV('brandCreativesMap', map);
    } catch {}
  }

  function getBrandCreativeForCampaign(opts) {
    const o = opts || {};
    const cid = o.campaignId || '';
    const nb = normalizeKey(o.brandName);
    const nc = normalizeKey(o.campaignName);
    try {
      const demo = getDemo();
      const camps = demo.campaigns || [];
      // (a) Campaign record
      if (cid) {
        const byId = camps.find((c) => c.id === cid && isRealCreativeUrl(c.creativeUrl));
        if (byId?.creativeUrl) {
          return {
            imageUrl: byId.creativeUrl,
            fileName: byId.creative || 'Ad Creative',
            uploadedAt: byId.creativeUploadedAt || '',
            objectKey: byId.creativeObjectKey || '',
            isSupabase: Boolean(byId.creativeIsSupabase || isSupabaseUrlFast(byId.creativeUrl)),
          };
        }
      }
      // (b) BRAND_CREATIVES_KEY by id:<cid>
      const rawMap = localStorage.getItem(BRAND_CREATIVES_KEY);
      const map = rawMap ? JSON.parse(rawMap) : {};
      if (cid && isRealCreativeUrl(map[`id:${cid}`]?.imageUrl)) {
        return map[`id:${cid}`];
      }
      // (c) BOARD_WORKFLOW_KEY[cid]
      if (cid) {
        const wfMap = getBoardWorkflowState();
        const wfEntry = wfMap[cid];
        const wfUrl = wfEntry?.creativeUrl || wfEntry?.brandCreativeUrl;
        if (isRealCreativeUrl(wfUrl)) {
          return {
            imageUrl: wfUrl,
            fileName: wfEntry?.creativeName || wfEntry?.creative || 'Ad Creative',
            uploadedAt: wfEntry?.creativeUploadedAt || '',
            objectKey: wfEntry?.creativeObjectKey || '',
            isSupabase: Boolean(wfEntry?.creativeIsSupabase || isSupabaseUrlFast(wfUrl)),
          };
        }
        // (d) SUPABASE_BUCKET_INDEX_KEY.byCampaignCreative[cid]
        const rawBucket = localStorage.getItem(SUPABASE_BUCKET_INDEX_KEY);
        const bucketIdx = rawBucket ? JSON.parse(rawBucket) : {};
        const bucketCreativeUrl = bucketIdx?.byCampaignCreative?.[cid];
        if (isRealCreativeUrl(bucketCreativeUrl)) {
          return {
            imageUrl: bucketCreativeUrl,
            fileName: 'Brand Creative',
            uploadedAt: '',
            isSupabase: true,
          };
        }
      }
      // (e) Brand / campaign name fallbacks
      if (nb || nc) {
        const byName = camps.find(
          (c) =>
            isRealCreativeUrl(c.creativeUrl) &&
            ((nb && normalizeKey(c.brand) === nb) || (nc && normalizeKey(c.name) === nc))
        );
        if (byName?.creativeUrl) {
          return { imageUrl: byName.creativeUrl, fileName: byName.creative || 'Ad Creative', uploadedAt: byName.creativeUploadedAt || '' };
        }
      }
      if (nb && isRealCreativeUrl(map[`brand:${nb}`]?.imageUrl)) {
        return map[`brand:${nb}`];
      }
      if (nc && isRealCreativeUrl(map[`campaign:${nc}`]?.imageUrl)) {
        return map[`campaign:${nc}`];
      }
      const pipe = getPipelineState();
      if (isRealCreativeUrl(pipe?.creative?.imageUrl)) {
        const pipeBrand = normalizeKey(pipe.brand);
        if ((!cid && !nb && !nc) || (nb && pipeBrand && (pipeBrand === nb || pipeBrand.includes(nb) || nb.includes(pipeBrand)))) {
          return {
            imageUrl: pipe.creative.imageUrl,
            fileName: pipe.creative.fileName || 'Ad Creative',
            uploadedAt: pipe.creative.uploadedAt || '',
          };
        }
      }
    } catch {}
    return null;
  }

  function getUploadedBrandCreative(ctx) {
    if (ctx && typeof ctx === 'object') {
      const matched = getBrandCreativeForCampaign(ctx);
      if (matched?.imageUrl) return matched.imageUrl;
    }
    try {
      const demo = getDemo();
      const active = (demo.campaigns || []).find((c) => c.creativeUrl && !c.creativeUrl.includes('data:image/svg+xml'));
      if (active?.creativeUrl) return active.creativeUrl;

      const pipe = getPipelineState();
      if (pipe?.creative?.imageUrl && !pipe.creative.imageUrl.includes('data:image/svg+xml')) {
        return pipe.creative.imageUrl;
      }

      const rawV1 = localStorage.getItem('taaraa_demo_storage_v1');
      if (rawV1) {
        const parsed = JSON.parse(rawV1);
        const f = (parsed?.campaigns || []).find((c) => c.creativeUrl && !c.creativeUrl.includes('data:image/svg+xml'));
        if (f?.creativeUrl) return f.creativeUrl;
      }

      const brandRaw = localStorage.getItem('taaraa_brand_creative_url');
      if (brandRaw && !brandRaw.includes('data:image/svg+xml')) return brandRaw;
    } catch {}
    return null;
  }

  // =========================================================
  // Supabase Database API Client
  // =========================================================
  let lastKnownStatus = {
    connected: false,
    host: 'merscfrtbbufafegohcl.supabase.co',
    database: 'Supabase (TaaraOS)',
    tables: [],
    latencyMs: 0,
  };
  let syncTimer = null;

  async function checkDbHealth() {
    try {
      const res = await fetch('/api/db/health');
      if (res.ok) {
        const data = await res.json();
        lastKnownStatus = data;
        window.dispatchEvent(new CustomEvent('taaraa:db-status', { detail: data }));
        return data;
      }
    } catch (err) {
      lastKnownStatus = {
        connected: false,
        host: 'merscfrtbbufafegohcl.supabase.co',
        database: 'Supabase (TaaraOS)',
        tables: [],
        latencyMs: 0,
        error: err?.message || 'Network error',
      };
    }
    return lastKnownStatus;
  }

  function getLastDbStatus() {
    return lastKnownStatus;
  }

  let pendingPipelinePayload = null;

  function sendPipelineNow(pipeline) {
    if (!pipeline) return;
    pendingPipelinePayload = null;
    try {
      const bodyStr = JSON.stringify(pipeline);
      fetch('/api/db/pipeline', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyStr,
        keepalive: bodyStr.length < 60000,
      })
        .then((res) => { if (res.ok) lastKnownStatus.connected = true; })
        .catch(() => {});
    } catch {}
  }

  function syncPipelineToDb(pipeline, delayMs) {
    if (syncTimer) clearTimeout(syncTimer);
    pendingPipelinePayload = pipeline;
    const wait = delayMs === 0 ? 0 : (delayMs || 80);
    if (wait === 0) {
      sendPipelineNow(pipeline);
      return;
    }
    syncTimer = setTimeout(() => sendPipelineNow(pendingPipelinePayload), wait);
  }

  async function fetchPipelineFromDb(campaignId) {
    try {
      const res = await fetch('/api/db/pipeline?campaignId=' + encodeURIComponent(campaignId || 'CMP-004'));
      if (res.ok) {
        const data = await res.json();
        if (data && data.success && data.pipeline) {
          lastKnownStatus.connected = true;
          return data.pipeline;
        }
      }
    } catch {}
    return null;
  }

  async function recordProofInDb(proof) {
    try {
      const res = await fetch('/api/db/proof', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(proof),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async function syncCampaignsToDb(campaigns) {
    try {
      const res = await fetch('/api/db/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(campaigns),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  // Compress large raster image data URLs so uploads stay safely below Vercel's 4.5 MB request body limit.
  function compressImageDataUrl(dataUrl, opts) {
    return new Promise((resolve) => {
      if (typeof dataUrl !== 'string') return resolve(dataUrl);
      const raw = dataUrl.trim();
      const maxLen = (opts && opts.maxDataUrlLength) || 2600000; // ~1.9 MB binary / ~2.6 MB base64
      if (!raw.toLowerCase().startsWith('data:image/')) return resolve(raw);
      if (raw.toLowerCase().startsWith('data:image/svg+xml')) return resolve(raw);
      if (raw.length <= maxLen) return resolve(raw);

      try {
        const img = new Image();
        img.onload = () => {
          try {
            const origW = img.naturalWidth || img.width || 1280;
            const origH = img.naturalHeight || img.height || 720;
            const attempts = [
              { maxDim: 1920, q: 0.84 },
              { maxDim: 1600, q: 0.78 },
              { maxDim: 1440, q: 0.72 },
              { maxDim: 1200, q: 0.64 },
              { maxDim: 960, q: 0.56 },
            ];
            let best = raw;
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) return resolve(raw);
            for (let i = 0; i < attempts.length; i += 1) {
              const { maxDim, q } = attempts[i];
              const scale = Math.min(1, maxDim / Math.max(origW, origH));
              const w = Math.max(1, Math.round(origW * scale));
              const h = Math.max(1, Math.round(origH * scale));
              canvas.width = w;
              canvas.height = h;
              ctx.fillStyle = '#ffffff';
              ctx.fillRect(0, 0, w, h);
              ctx.drawImage(img, 0, 0, w, h);
              const out = canvas.toDataURL('image/jpeg', q);
              best = out;
              if (out.length <= maxLen) break;
            }
            resolve(best);
          } catch {
            resolve(raw);
          }
        };
        img.onerror = () => resolve(raw);
        img.src = raw;
      } catch {
        resolve(raw);
      }
    });
  }

  async function saveCampaignToSupabase(campaign, opts) {
    if (!campaign || !campaign.id) {
      return { success: false, error: 'Campaign ID is required' };
    }
    const o = opts || {};
    const curDemo = getDemo();
    const sanitizedCamp = sanitizeCampaignForPayload(campaign);
    let rawCreative = typeof o.creativeDataUrl === 'string' && o.creativeDataUrl.trim().toLowerCase().startsWith('data:') ? o.creativeDataUrl : '';
    if (rawCreative) {
      rawCreative = await compressImageDataUrl(rawCreative, { maxDataUrlLength: 2600000 });
    }
    if (rawCreative && rawCreative.length > 4200000) {
      return {
        success: false,
        error: 'Uploaded creative file is too large (max ~3 MB for PDFs or large images). Please choose a smaller file.',
      };
    }
    const payload = {
      campaign: sanitizedCamp,
      agency: o.agency || curDemo.agency || {},
      creativeDataUrl: rawCreative,
      creativeFileName: o.creativeFileName || sanitizedCamp.creative || '',
    };

    const doPost = async () => {
      const res = await fetch('/api/db/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.status === 413) {
        throw new Error('Creative file is too large for the server limit (HTTP 413). Please upload a smaller image or PDF under 3 MB.');
      }
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        throw new Error(json.error || `HTTP ${res.status}`);
      }
      return json;
    };

    let resData = null;
    try {
      resData = await doPost();
    } catch (firstErr) {
      try {
        resData = await doPost();
      } catch (retryErr) {
        return { success: false, error: retryErr?.message || firstErr?.message || 'Save failed' };
      }
    }

    const savedCamp = resData.campaign || sanitizedCamp;
    const latestDemo = getDemo();
    const prevList = Array.isArray(latestDemo.campaigns) ? latestDemo.campaigns : [];
    const existsIdx = prevList.findIndex((x) => x && x.id === savedCamp.id);
    const nextCampaigns =
      existsIdx >= 0
        ? prevList.map((x) => (x && x.id === savedCamp.id ? { ...x, ...savedCamp } : x))
        : [savedCamp, ...prevList];
    const nextDemo = { ...latestDemo, campaigns: nextCampaigns, lastUpdated: new Date().toISOString() };
    safeSetStorage(DEMO_STORAGE_KEY, nextDemo);

    if (resData.boardWorkflowEntry && resData.boardWorkflowEntry.campaignId) {
      const wfMap = getBoardWorkflowState();
      wfMap[resData.boardWorkflowEntry.campaignId] = resData.boardWorkflowEntry;
      safeSetStorage(BOARD_WORKFLOW_KEY, wfMap);
      window.dispatchEvent(new CustomEvent('taaraa_board_workflow_update', { detail: wfMap }));
    }

    if (resData.creativeUrl) {
      saveBrandCreativeForCampaign({
        campaignId: savedCamp.id,
        jobCode: savedCamp.jobCode || campaignJobCode(savedCamp),
        brandName: savedCamp.brand || '',
        campaignName: savedCamp.name || '',
        fileName: savedCamp.creative || payload.creativeFileName || 'Ad Creative',
        imageUrl: resData.creativeUrl,
        supabaseUrl: resData.creativeIsSupabase ? resData.creativeUrl : '',
        objectKey: savedCamp.creativeObjectKey || '',
        isSupabase: Boolean(resData.creativeIsSupabase),
        uploadedAt: savedCamp.creativeUploadedAt || new Date().toISOString(),
      });
    }

    lastKnownStatus.connected = true;
    window.dispatchEvent(new CustomEvent('taaraa_demo_update', { detail: nextDemo }));
    window.dispatchEvent(new CustomEvent('taaraa_pipeline_sync_event'));
    return {
      success: true,
      persisted: Boolean(resData.persisted),
      campaign: savedCamp,
      boardWorkflowEntry: resData.boardWorkflowEntry || null,
      creativeUrl: resData.creativeUrl || '',
      creativeIsSupabase: Boolean(resData.creativeIsSupabase),
      storageKey: resData.storageKey || '',
    };
  }

  async function pushCampaignToStakeholders(campaign, opts) {
    if (!campaign || !campaign.id) {
      return { success: false, error: 'Campaign ID is required' };
    }
    const o = opts || {};
    const curDemo = getDemo();
    const sanitizedCamp = sanitizeCampaignForPayload(campaign);
    const payload = {
      campaign: sanitizedCamp,
      agency: o.agency || curDemo.agency || {},
      ...(Array.isArray(o.roles) && o.roles.length ? { roles: o.roles } : {}),
    };
    try {
      const res = await fetch('/api/db/campaigns/' + encodeURIComponent(campaign.id) + '/push-stakeholders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        return { success: false, error: json.error || `HTTP ${res.status}` };
      }

      const savedCamp = json.campaign || {
        ...sanitizedCamp,
        status: sanitizedCamp.status === 'Completed' ? 'Completed' : 'Live',
        pushedToStakeholders: true,
        pushedToStakeholdersAt: new Date().toISOString(),
        stakeholderStatus: 'Dispatched',
      };
      const latestDemo = getDemo();
      const prevList = Array.isArray(latestDemo.campaigns) ? latestDemo.campaigns : [];
      const existsIdx = prevList.findIndex((x) => x && x.id === savedCamp.id);
      const nextCampaigns =
        existsIdx >= 0
          ? prevList.map((x) => (x && x.id === savedCamp.id ? { ...x, ...savedCamp } : x))
          : [savedCamp, ...prevList];
      const nextDemo = { ...latestDemo, campaigns: nextCampaigns, lastUpdated: new Date().toISOString() };
      safeSetStorage(DEMO_STORAGE_KEY, nextDemo);

      if (json.boardWorkflowEntry && json.boardWorkflowEntry.campaignId) {
        const wfMap = getBoardWorkflowState();
        wfMap[json.boardWorkflowEntry.campaignId] = json.boardWorkflowEntry;
        safeSetStorage(BOARD_WORKFLOW_KEY, wfMap);
        window.dispatchEvent(new CustomEvent('taaraa_board_workflow_update', { detail: wfMap }));
      }

      lastKnownStatus.connected = true;
      window.dispatchEvent(new CustomEvent('taaraa_demo_update', { detail: nextDemo }));
      window.dispatchEvent(new CustomEvent('taaraa_pipeline_sync_event'));
      return {
        success: true,
        persisted: Boolean(json.persisted),
        campaign: savedCamp,
        dispatch: json.dispatch || null,
        boardWorkflowEntry: json.boardWorkflowEntry || null,
        rolesDispatched: json.rolesDispatched || [],
        savedLocally: Boolean(json.savedLocally),
        cloudSyncPending: Boolean(json.cloudSyncPending),
      };
    } catch (err) {
      return { success: false, error: err?.message || 'Push to stakeholders failed' };
    }
  }

  async function fetchStakeholderDispatches(role) {
    try {
      const qs = role ? '?role=' + encodeURIComponent(role) : '';
      const res = await fetch('/api/db/stakeholders/dispatches' + qs);
      if (!res.ok) return { success: false, dispatches: [], byCampaignId: {} };
      return await res.json();
    } catch {
      return { success: false, dispatches: [], byCampaignId: {} };
    }
  }

  async function recordWorkflowEventInDb(event) {
    try {
      const res = await fetch('/api/db/workflow-event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...event, timestamp: new Date().toISOString() }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  async function fetchWorkflowEventsFromDb(limit) {
    try {
      const res = await fetch('/api/db/workflow-events?limit=' + (limit || 50));
      if (res.ok) {
        const data = await res.json();
        return data?.events || [];
      }
    } catch {}
    return [];
  }

  // Hydrate all application state from Supabase on startup (and seed initial state if DB empty)
  let workspaceSyncTimer = null;
  let pendingWorkspacePayload = null;

  function sendWorkspaceNow(workspace) {
    if (!workspace) return;
    pendingWorkspacePayload = null;
    try {
      const sanitizedWs = {
        ...workspace,
        campaigns: Array.isArray(workspace.campaigns) ? workspace.campaigns.map(sanitizeCampaignForPayload) : [],
      };
      const bodyStr = JSON.stringify(sanitizedWs);
      fetch('/api/db/workspace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyStr,
        keepalive: bodyStr.length < 60000,
      })
        .then((res) => { if (res.ok) lastKnownStatus.connected = true; })
        .catch(() => {});
    } catch {}
  }

  function syncWorkspaceToDb(workspace, delayMs) {
    if (workspaceSyncTimer) clearTimeout(workspaceSyncTimer);
    pendingWorkspacePayload = workspace;
    const wait = delayMs === 0 ? 0 : (delayMs || 50);
    if (wait === 0) {
      sendWorkspaceNow(workspace);
      return;
    }
    workspaceSyncTimer = setTimeout(() => sendWorkspaceNow(pendingWorkspacePayload), wait);
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', () => {
      if (pendingWorkspacePayload) {
        if (workspaceSyncTimer) clearTimeout(workspaceSyncTimer);
        sendWorkspaceNow(pendingWorkspacePayload);
      }
      if (pendingPipelinePayload) {
        if (syncTimer) clearTimeout(syncTimer);
        sendPipelineNow(pendingPipelinePayload);
      }
    });
  }

  async function syncStakeholderToDb(role, data) {
    if (!role) return false;
    try {
      const res = await fetch('/api/db/stakeholder/' + encodeURIComponent(role), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data || {}),
      });
      if (res.ok) lastKnownStatus.connected = true;
      return res.ok;
    } catch {
      return false;
    }
  }

  async function fetchStakeholderFromDb(role) {
    if (!role) return null;
    try {
      const res = await fetch('/api/db/stakeholder/' + encodeURIComponent(role));
      if (res.ok) {
        const data = await res.json();
        return data?.success ? data : null;
      }
    } catch {}
    return null;
  }

  async function syncBoardSignalsToDb(data) {
    try {
      const res = await fetch('/api/db/board-signals', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data || {}),
      });
      if (res.ok) lastKnownStatus.connected = true;
      return res.ok;
    } catch {
      return false;
    }
  }

  async function saveAppStateKV(key, value) {
    if (!key) return false;
    try {
      const res = await fetch('/api/db/kv', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, value }),
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  // =========================================================
  // Sequential Board Workflow State (Fabricator -> Printer -> Logistics -> Installer -> Proof Runner)
  // =========================================================
  function getBoardWorkflowState() {
    try {
      const raw = localStorage.getItem(BOARD_WORKFLOW_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {}
    return {};
  }

  function saveBoardWorkflowState(wfMap) {
    const clean = wfMap && typeof wfMap === 'object' ? wfMap : {};
    safeSetStorage(BOARD_WORKFLOW_KEY, clean);
    saveAppStateKV('boardWorkflow', clean);
    window.dispatchEvent(new CustomEvent('taaraa_board_workflow_update', { detail: clean }));
    return clean;
  }

  function buildEmptyBoardSteps() {
    const steps = {};
    BOARD_PROCESS_SEQUENCE.forEach((m) => {
      steps[m.role] = {
        step: m.step,
        role: m.role,
        label: m.label,
        processLabel: m.processLabel,
        status: 'pending',
        space1Image: null,
        space2Image: null,
        signalId: null,
        uploadedAt: null,
        completedAt: null,
        completedBy: null,
      };
    });
    return steps;
  }

  function ensureBoardWorkflowForCampaign(campaign, agencyOverride) {
    const camp = campaign || { id: 'CMP-004', jobCode: 'JOB-CMP-004', name: 'RAMRAJ Festive Collection 2026', brand: 'RAMRAJ', location: 'Chennai' };
    const wfMap = getBoardWorkflowState();
    const demo = getDemo();
    const resolvedAgencyName = camp.agencyName || agencyOverride?.name || demo.agency?.name || 'Kraft Media Solutions';
    const resolvedAgencyCode = camp.agencyCode || agencyOverride?.code || demo.agency?.code || 'AGY-4827-1936';
    const existing = wfMap[camp.id];
    const baseSteps = buildEmptyBoardSteps();
    const mergedSteps = {};
    let changed = !existing;
    BOARD_PROCESS_SEQUENCE.forEach((m) => {
      const prev = existing?.steps?.[m.role];
      if (!prev) changed = true;
      mergedSteps[m.role] = { ...baseSteps[m.role], ...(prev || {}) };
    });
    const winningCreativeUrl = pickWinningCreativeUrl(camp.creativeUrl, existing?.creativeUrl, existing?.brandCreativeUrl);
    const winningCreativeName = camp.creative || camp.creativeName || existing?.creativeName || existing?.creative || '';
    const winningObjectKey = camp.creativeObjectKey || existing?.creativeObjectKey || '';
    const winningUploadedAt = camp.creativeUploadedAt || existing?.creativeUploadedAt || '';
    const winningIsSupabase = Boolean(camp.creativeIsSupabase || existing?.creativeIsSupabase || isSupabaseUrlFast(winningCreativeUrl));
    const entry = {
      ...(existing || {}),
      campaignId: camp.id,
      jobCode: campaignJobCode(camp) || camp.jobCode || 'JOB-' + camp.id,
      campaignName: camp.name || existing?.campaignName || camp.id,
      brandName: camp.brand || existing?.brandName || '',
      location: camp.location || existing?.location || 'Chennai',
      agencyName: resolvedAgencyName,
      agencyCode: resolvedAgencyCode,
      creative: winningCreativeName,
      creativeName: winningCreativeName,
      creativeUrl: winningCreativeUrl,
      brandCreativeUrl: winningCreativeUrl,
      creativeObjectKey: winningObjectKey,
      creativeUploadedAt: winningUploadedAt,
      creativeIsSupabase: winningIsSupabase,
      createdAt: existing?.createdAt || camp.createdAt || new Date().toISOString(),
      updatedAt: existing?.updatedAt || new Date().toISOString(),
      steps: mergedSteps,
    };
    if (
      existing &&
      (existing.agencyName !== entry.agencyName ||
        existing.campaignName !== entry.campaignName ||
        existing.brandName !== entry.brandName ||
        (entry.creativeUrl && entry.creativeUrl !== existing.creativeUrl))
    ) {
      changed = true;
    }
    if (changed) {
      wfMap[camp.id] = entry;
      saveBoardWorkflowState(wfMap);
    }
    return entry;
  }

  async function dispatchBoardProcessImages(campaign, role, opts) {
    const options = opts || {};
    const stepMeta = BOARD_PROCESS_SEQUENCE.find((m) => m.role === role) || BOARD_PROCESS_SEQUENCE[0];
    const entry = ensureBoardWorkflowForCampaign(campaign, {
      name: options.agencyName,
      code: options.agencyCode,
    });
    const wfMap = getBoardWorkflowState();
    const nowStr = options.pushedAt || ('Today, ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    const sigId = options.signalId || `SIG-${role.slice(0, 3).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;

    entry.steps[role] = {
      ...(entry.steps[role] || {}),
      step: stepMeta.step,
      role,
      label: stepMeta.label,
      processLabel: stepMeta.processLabel,
      status: 'dispatched',
      space1Image: options.space1Image || null,
      space2Image: options.space2Image || null,
      signalId: sigId,
      uploadedAt: nowStr,
    };
    entry.updatedAt = new Date().toISOString();
    wfMap[entry.campaignId] = entry;
    saveBoardWorkflowState(wfMap);

    const payload = {
      signalId: sigId,
      boardId: options.boardId || 'ST-BOARD-CH01',
      role,
      campaignId: entry.campaignId,
      campaignName: entry.campaignName,
      brandName: entry.brandName,
      agencyName: entry.agencyName,
      agencyCode: entry.agencyCode,
      jobCode: entry.jobCode,
      processStep: stepMeta.step,
      processLabel: stepMeta.processLabel,
      space1Image: options.space1Image || null,
      space2Image: options.space2Image || null,
      image: options.space1Image || null,
      imageLabel: `${stepMeta.processLabel} (${stepMeta.label}) • ${entry.campaignName}`,
      pushedAt: nowStr,
      status: 'dispatched',
    };

    let allSignals = {};
    try {
      const rawAll = localStorage.getItem('taaraa_board_signals');
      if (rawAll) allSignals = JSON.parse(rawAll) || {};
    } catch {}
    const nextAll = {
      ...allSignals,
      boardId: payload.boardId,
      lastUpdated: new Date().toISOString(),
      byRole: {
        ...(allSignals.byRole || {}),
        [role]: payload,
      },
    };
    safeSetStorage(`taaraa_board_signal_${role}`, payload);
    safeSetStorage('taaraa_board_signals', nextAll);
    window.dispatchEvent(new CustomEvent('taaraa_board_signal', { detail: { role, payload, allSignals: nextAll } }));

    if (options.space1Image) updateStakeholderLiveSlot(role, 1, options.space1Image, `Board ${stepMeta.processLabel} Space 1 ready`);
    if (options.space2Image) updateStakeholderLiveSlot(role, 2, options.space2Image, `Board ${stepMeta.processLabel} Space 2 ready`);
    await syncBoardSignalsToDb({ role, payload, allSignals: nextAll });
    return { entry, payload };
  }

  function markBoardProcessCompleted(campaignId, role, details) {
    let targetId = campaignId;
    if (!targetId) {
      try {
        const sRaw = localStorage.getItem(`taaraa_board_signal_${role}`);
        if (sRaw) targetId = JSON.parse(sRaw)?.campaignId || null;
      } catch {}
    }
    if (!targetId) targetId = 'CMP-004';

    const demo = getDemo();
    const matchedCamp =
      (demo.campaigns || []).find((c) => c.id === targetId) || {
        id: targetId,
        jobCode: details?.jobCode || 'JOB-' + targetId,
        name: details?.campaignName || targetId,
        brand: details?.brandName || '',
        location: details?.location || 'Chennai',
      };
    const entry = ensureBoardWorkflowForCampaign(matchedCamp, demo.agency);
    const wfMap = getBoardWorkflowState();
    const stepMeta = BOARD_PROCESS_SEQUENCE.find((m) => m.role === role) || BOARD_PROCESS_SEQUENCE[0];
    const prevStep = entry.steps[role] || {};

    entry.steps[role] = {
      ...prevStep,
      step: stepMeta.step,
      role,
      label: stepMeta.label,
      processLabel: stepMeta.processLabel,
      status: 'completed',
      space1Image: details?.space1Image || prevStep.space1Image || null,
      space2Image: details?.space2Image || prevStep.space2Image || null,
      completedAt: details?.completedAt || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      completedBy: details?.completedBy || prevStep.completedBy || '',
    };
    entry.updatedAt = new Date().toISOString();
    wfMap[targetId] = entry;
    saveBoardWorkflowState(wfMap);

    try {
      const sRaw = localStorage.getItem(`taaraa_board_signal_${role}`);
      if (sRaw) {
        const sig = JSON.parse(sRaw);
        if (sig && sig.campaignId === targetId) {
          sig.status = 'completed';
          safeSetStorage(`taaraa_board_signal_${role}`, sig);
          let allSignals = {};
          try {
            const rawAll = localStorage.getItem('taaraa_board_signals');
            if (rawAll) allSignals = JSON.parse(rawAll) || {};
          } catch {}
          const nextAll = {
            ...allSignals,
            byRole: { ...(allSignals.byRole || {}), [role]: sig },
          };
          safeSetStorage('taaraa_board_signals', nextAll);
          syncBoardSignalsToDb({ role, payload: sig, allSignals: nextAll });
        }
      }
    } catch {}

    recordWorkflowEventInDb({
      eventType: 'BOARD_PROCESS_COMPLETED',
      role,
      campaignId: targetId,
      jobCode: details?.jobCode || entry.jobCode,
      brand: details?.brandName || entry.brandName,
      details: { processStep: stepMeta.step, processLabel: stepMeta.processLabel },
    });
    return entry;
  }

  function isSupabaseStorageUrl(url) {
    return Boolean(
      url &&
        typeof url === 'string' &&
        (url.includes('.supabase.co/storage/v1/object/public/') ||
          url.includes('/storage/v1/object/public/TaaraOS/'))
    );
  }

  function extractUrlBasename(url) {
    if (!url || typeof url !== 'string') return '';
    try {
      const clean = url.split('?')[0].split('#')[0];
      const parts = clean.split('/').filter(Boolean);
      return parts.length ? parts[parts.length - 1] : '';
    } catch {
      return '';
    }
  }

  function getStoredSupabaseProofs() {
    try {
      const raw = localStorage.getItem(SUPABASE_PROOFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {}
    return {};
  }

  function getStoredSupabaseBucketIndex() {
    try {
      const raw = localStorage.getItem(SUPABASE_BUCKET_INDEX_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {}
    return { byCampaignRole: {}, byRole: {}, byFilename: {} };
  }

  function getStoredBoardProofs() {
    try {
      const raw = localStorage.getItem(BOARD_PROOFS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {}
    return {};
  }

  function normalizeBoardMediaUrl(url) {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (!trimmed) return '';
    if (isSupabaseStorageUrl(trimmed) || trimmed.startsWith('data:')) return trimmed;
    const localMediaMatch = trimmed.match(/^https?:\/\/(?:127\.0\.0\.1|localhost)(?::\d+)?(\/media\/.+)$/i);
    if (localMediaMatch) return localMediaMatch[1];
    return trimmed;
  }

  function resolveSupabaseSlotUrl(role, slot, currentUrl, jobCode, campaignId, extraJobCode, hasBoardDispatch) {
    if (isSupabaseStorageUrl(currentUrl)) return currentUrl;

    const sk = String(slot);
    const sbBucket = getStoredSupabaseBucketIndex();
    const byFilename = sbBucket.byFilename || {};
    const byCampaignRole = sbBucket.byCampaignRole || {};
    const byRole = sbBucket.byRole || {};

    // Priority 2a: direct basename match in Supabase Storage TaaraOS index
    const fn = extractUrlBasename(currentUrl);
    if (fn && isSupabaseStorageUrl(byFilename[fn])) return byFilename[fn];

    // Priority 2b: exact campaign + role + slot in Supabase Storage index
    if (campaignId && role) {
      const crHit = byCampaignRole[campaignId]?.[role]?.[sk];
      if (isSupabaseStorageUrl(crHit)) return crHit;
    }

    // Priority 2c: role + slot fallback when Board dispatch exists or campaign already has Supabase objects
    if (role && (hasBoardDispatch || Boolean(currentUrl) || Boolean(campaignId && byCampaignRole[campaignId]))) {
      const rHit = byRole[role]?.[sk];
      if (isSupabaseStorageUrl(rHit)) return rHit;
    }

    // Priority 3: Supabase stakeholder_proofs history
    const stripped = jobCode ? String(jobCode).replace(/^JOB-(?:PRN|FAB|LOG|INS|PRF)-/, 'JOB-') : '';
    const candidates = [jobCode, extraJobCode, stripped, campaignId].filter(Boolean);
    const roleSb = getStoredSupabaseProofs()[role];
    if (roleSb && roleSb.byJobCode) {
      for (const key of candidates) {
        const hit = roleSb.byJobCode[key]?.[sk];
        if (isSupabaseStorageUrl(hit)) return hit;
      }
    }

    // Priority 4: normalize existing non-Supabase currentUrl (/media/... proxy on Main Site)
    if (currentUrl) return normalizeBoardMediaUrl(currentUrl);

    // Priority 5: Supabase boardProofs fallback (all board/stakeholder proofs)
    const roleBoard = getStoredBoardProofs()[role];
    if (roleBoard) {
      if (campaignId && roleBoard.byCampaignId?.[campaignId]?.[sk]) {
        return normalizeBoardMediaUrl(roleBoard.byCampaignId[campaignId][sk]);
      }
      if (roleBoard.byJobCode) {
        for (const key of candidates) {
          const hit = roleBoard.byJobCode[key]?.[sk];
          if (hit) return normalizeBoardMediaUrl(hit);
        }
      }
    }
    return null;
  }

  function getBoardSignalForJob(role, campaignId, jobCode) {
    const wfMap = getBoardWorkflowState();
    let baseSig = null;
    if (campaignId && wfMap[campaignId]?.steps?.[role]) {
      const entry = wfMap[campaignId];
      const st = entry.steps[role];
      if (st.space1Image || st.space2Image) {
        baseSig = {
          ...st,
          campaignId: entry.campaignId,
          campaignName: entry.campaignName,
          brandName: entry.brandName,
          agencyName: entry.agencyName,
          agencyCode: entry.agencyCode,
          jobCode: entry.jobCode,
          boardId: 'ST-BOARD-CH01',
          pushedAt: st.uploadedAt || 'Today',
        };
      }
    }
    if (!baseSig) {
      try {
        const sRaw = localStorage.getItem(`taaraa_board_signal_${role}`);
        if (sRaw) {
          const sig = JSON.parse(sRaw);
          if (sig && (!campaignId || sig.campaignId === campaignId) && (sig.space1Image || sig.image)) {
            baseSig = sig;
          }
        }
      } catch {}
    }

    // Fallback synthesis directly from Supabase Storage bucket index when TaaraOS already holds images for this campaign+role
    const sbBucket = getStoredSupabaseBucketIndex();
    const sbSlots = campaignId ? sbBucket.byCampaignRole?.[campaignId]?.[role] : null;
    if (!baseSig && sbSlots && (isSupabaseStorageUrl(sbSlots['1']) || isSupabaseStorageUrl(sbSlots['2']))) {
      const entry = (campaignId && wfMap[campaignId]) || {};
      baseSig = {
        campaignId,
        campaignName: entry.campaignName || '',
        brandName: entry.brandName || '',
        agencyName: entry.agencyName || '',
        agencyCode: entry.agencyCode || '',
        jobCode: jobCode || entry.jobCode || '',
        boardId: 'SUPABASE-TAARAOS',
        pushedAt: 'Live',
        space1Image: sbSlots['1'] || '',
        space2Image: sbSlots['2'] || '',
        status: entry.steps?.[role]?.status || 'uploaded',
      };
    }

    // Fallback synthesis directly from Supabase boardProofs when Board uploaded via separated server
    if (!baseSig) {
      const roleBoard = getStoredBoardProofs()[role];
      if (roleBoard) {
        let bpSlots = campaignId && roleBoard.byCampaignId ? roleBoard.byCampaignId[campaignId] : null;
        if (!bpSlots && roleBoard.byJobCode) {
          const stripped = jobCode ? String(jobCode).replace(/^JOB-(?:PRN|FAB|LOG|INS|PRF)-/, 'JOB-') : '';
          for (const key of [jobCode, stripped, campaignId].filter(Boolean)) {
            if (roleBoard.byJobCode[key]) {
              bpSlots = roleBoard.byJobCode[key];
              break;
            }
          }
        }
        if (bpSlots && (bpSlots['1'] || bpSlots['2'])) {
          const entry = (campaignId && wfMap[campaignId]) || {};
          baseSig = {
            campaignId: campaignId || entry.campaignId || '',
            campaignName: entry.campaignName || '',
            brandName: entry.brandName || '',
            agencyName: entry.agencyName || '',
            agencyCode: entry.agencyCode || '',
            jobCode: jobCode || entry.jobCode || '',
            boardId: 'ST-BOARD-CH01',
            pushedAt: 'Board Stored',
            space1Image: bpSlots['1'] || '',
            space2Image: bpSlots['2'] || '',
            status: entry.steps?.[role]?.status || 'uploaded',
          };
        }
      }
    }

    if (!baseSig) return null;
    const raw1 = resolveSupabaseSlotUrl(role, 1, baseSig.space1Image || baseSig.image, jobCode, campaignId, baseSig.jobCode, true);
    const raw2 = resolveSupabaseSlotUrl(role, 2, baseSig.space2Image || baseSig.image, jobCode, campaignId, baseSig.jobCode, true);
    const space1Image = isSupabaseStorageUrl(raw1) ? raw1 : (normalizeBoardMediaUrl(raw1) || null);
    const space2Image = isSupabaseStorageUrl(raw2) ? raw2 : (normalizeBoardMediaUrl(raw2) || null);
    const isSupabase = isSupabaseStorageUrl(space1Image) || isSupabaseStorageUrl(space2Image);
    return {
      ...baseSig,
      space1Image,
      space2Image,
      isSupabase,
      sourceTag: isSupabase ? 'supabase' : (baseSig.sourceTag || 'board'),
    };
  }

  function getAllBoardImagesForRole(role) {
    if (!role) return [];
    const wfMap = getBoardWorkflowState();
    const sbBucket = getStoredSupabaseBucketIndex();
    const roleBoard = getStoredBoardProofs()[role] || {};
    const campaigns = getDemo().campaigns || [];
    const cmpById = {};
    campaigns.forEach((c) => { if (c && c.id) cmpById[c.id] = c; });

    const cidSet = new Set();
    Object.keys(wfMap).forEach((cid) => {
      const st = wfMap[cid]?.steps?.[role];
      if (st && (st.space1Image || st.space2Image || st.image || st.status === 'dispatched' || st.status === 'completed')) {
        cidSet.add(cid);
      }
    });
    Object.keys(sbBucket.byCampaignRole || {}).forEach((cid) => {
      if (sbBucket.byCampaignRole[cid]?.[role]) cidSet.add(cid);
    });
    Object.keys(roleBoard.byCampaignId || {}).forEach((cid) => {
      cidSet.add(cid);
    });
    try {
      const sRaw = localStorage.getItem(`taaraa_board_signal_${role}`);
      if (sRaw) {
        const sig = JSON.parse(sRaw);
        if (sig?.campaignId && (sig.space1Image || sig.space2Image || sig.image)) {
          cidSet.add(sig.campaignId);
        }
      }
    } catch {}

    const items = [];
    cidSet.forEach((cid) => {
      const wf = wfMap[cid] || {};
      const cmp = cmpById[cid] || {};
      const st = wf.steps?.[role] || {};
      const jobCode = wf.jobCode || cmp.jobCode || `JOB-${cid.replace(/^CMP-/, '')}`;
      const sig = getBoardSignalForJob(role, cid, jobCode);
      const bp = roleBoard.byCampaignId?.[cid] || {};
      const s1Raw = sig?.space1Image || st.space1Image || st.image || bp['1'] || '';
      const s2Raw = sig?.space2Image || st.space2Image || bp['2'] || '';
      const space1Image = isSupabaseStorageUrl(s1Raw) ? s1Raw : normalizeBoardMediaUrl(s1Raw);
      const space2Image = isSupabaseStorageUrl(s2Raw) ? s2Raw : normalizeBoardMediaUrl(s2Raw);
      if (!space1Image && !space2Image) return;
      const isSupabase = isSupabaseStorageUrl(space1Image) || isSupabaseStorageUrl(space2Image);
      const status = st.status || sig?.status || 'dispatched';
      items.push({
        campaignId: cid,
        campaignName: wf.campaignName || cmp.name || sig?.campaignName || cid,
        brandName: wf.brandName || cmp.brand || cmp.brandName || sig?.brandName || 'Brand',
        agencyName: wf.agencyName || cmp.agencyName || sig?.agencyName || '',
        location: cmp.location || 'Chennai',
        jobCode,
        role,
        status,
        uploadedAt: st.uploadedAt || st.completedAt || sig?.pushedAt || 'Board Verified',
        space1Image,
        space2Image,
        isSupabase,
      });
    });

    items.sort((a, b) => {
      const aDone = a.status === 'completed' ? 1 : 0;
      const bDone = b.status === 'completed' ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      return String(b.campaignId).localeCompare(String(a.campaignId));
    });
    return items;
  }

  async function fetchSupabaseImagesForJob(role, campaignId, forceRefresh) {
    try {
      const qs = new URLSearchParams();
      if (role) qs.set('role', role);
      if (campaignId) qs.set('campaignId', campaignId);
      if (forceRefresh) qs.set('refresh', '1');
      const res = await fetch('/api/supabase/images?' + qs.toString(), { cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && data.success) {
        const nextIndex = {
          connected: Boolean(data.connected),
          bucket: data.bucket || 'TaaraOS',
          publicUrl: data.publicUrl || '',
          count: Number(data.count || 0),
          byCampaignRole: data.byCampaignRole || {},
          byRole: data.byRole || {},
          byFilename: data.byFilename || {},
        };
        safeSetStorage(SUPABASE_BUCKET_INDEX_KEY, nextIndex);
        window.dispatchEvent(new CustomEvent('taaraa_supabase_updated', { detail: data }));
        return data;
      }
    } catch {}
    return null;
  }

  async function fetchFullStateFromDb(campaignId) {
    try {
      const res = await fetch('/api/db/state?campaignId=' + encodeURIComponent(campaignId || 'CMP-004'));
      if (res.ok) {
        const data = await res.json();
        if (data && data.success) {
          lastKnownStatus.connected = true;
          return data;
        }
      }
    } catch {}
    return null;
  }

  function mergeBoardWorkflowMaps(localMap, remoteMap) {
    const lMap = localMap && typeof localMap === 'object' ? localMap : {};
    const rMap = remoteMap && typeof remoteMap === 'object' ? remoteMap : {};
    const allIds = Array.from(new Set([...Object.keys(lMap), ...Object.keys(rMap)]));
    const merged = {};
    allIds.forEach((cid) => {
      const lEntry = lMap[cid];
      const rEntry = rMap[cid];
      if (!lEntry) {
        merged[cid] = clone(rEntry);
        return;
      }
      if (!rEntry) {
        merged[cid] = clone(lEntry);
        return;
      }
      const steps = {};
      BOARD_PROCESS_SEQUENCE.forEach((m) => {
        const ls = lEntry.steps?.[m.role] || { step: m.step, role: m.role, label: m.label, processLabel: m.processLabel, status: 'pending' };
        const rs = rEntry.steps?.[m.role] || { step: m.step, role: m.role, label: m.label, processLabel: m.processLabel, status: 'pending' };
        const lr = STATUS_RANK[ls.status] || 0;
        const rr = STATUS_RANK[rs.status] || 0;
        if (rr > lr) {
          steps[m.role] = { ...ls, ...rs };
        } else if (lr > rr) {
          steps[m.role] = { ...rs, ...ls };
        } else {
          const rHasImgs = Boolean(rs.space1Image && rs.space2Image);
          const lHasImgs = Boolean(ls.space1Image && ls.space2Image);
          if (rHasImgs && !lHasImgs) steps[m.role] = { ...ls, ...rs };
          else if (lHasImgs && !rHasImgs) steps[m.role] = { ...rs, ...ls };
          else steps[m.role] = { ...ls, ...rs };
        }
      });
      const rTime = rEntry.updatedAt ? new Date(rEntry.updatedAt).getTime() : 0;
      const lTime = lEntry.updatedAt ? new Date(lEntry.updatedAt).getTime() : 0;
      merged[cid] = {
        ...(rTime >= lTime ? lEntry : rEntry),
        ...(rTime >= lTime ? rEntry : lEntry),
        steps,
        updatedAt: rTime >= lTime ? (rEntry.updatedAt || lEntry.updatedAt) : lEntry.updatedAt,
      };
    });
    return merged;
  }

  async function syncAllToSupabase() {
    const ws = getDemo();
    const pipe = getPipelineState();
    const wfMap = getBoardWorkflowState();
    let creativesMap = {};
    try {
      const crRaw = localStorage.getItem(BRAND_CREATIVES_KEY);
      if (crRaw) creativesMap = JSON.parse(crRaw) || {};
    } catch {}
    let boardSignalsAll = {};
    try {
      const bsRaw = localStorage.getItem('taaraa_board_signals');
      if (bsRaw) boardSignalsAll = JSON.parse(bsRaw) || {};
    } catch {}
    const roles = ['printer', 'fabricator', 'logistics', 'installer', 'proof-runner'];
    const stakeholders = {};
    roles.forEach((rk) => {
      try {
        const pRaw = localStorage.getItem(`taaraa-stakeholder-${rk}`);
        const cJobs = localStorage.getItem(`taaraa_completed_jobs_${rk}`);
        const cIds = localStorage.getItem(`taaraa_completed_agency_job_ids_${rk}`);
        const aIds = localStorage.getItem(`taaraa_accepted_agency_job_ids_${rk}`);
        const indJobs = localStorage.getItem(`taaraa_individual_jobs_${rk}`);
        const jcp = localStorage.getItem(`taaraa_job_completion_proofs_${rk}`);
        const jip = localStorage.getItem(`taaraa_job_installer_proofs_${rk}`);
        const sObj = {};
        if (pRaw) sObj.profile = JSON.parse(pRaw);
        if (cJobs || cIds || aIds || indJobs || jcp || jip) {
          sObj.jobs = {
            completedJobs: cJobs ? JSON.parse(cJobs) : [],
            completedAgencyJobIds: cIds ? JSON.parse(cIds) : {},
            acceptedAgencyJobIds: aIds ? JSON.parse(aIds) : {},
            individualJobs: indJobs ? JSON.parse(indJobs) : [],
            jobCompletionProofs: jcp ? JSON.parse(jcp) : {},
            jobInstallerProofs: jip ? JSON.parse(jip) : {},
          };
        }
        if (Object.keys(sObj).length) stakeholders[rk] = sObj;
      } catch {}
    });
    try {
      const res = await fetch('/api/db/sync-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workspace: ws,
          pipeline: pipe,
          boardWorkflow: wfMap,
          brandCreativesMap: creativesMap,
          appState: { readNotifications: getReadNotifications() },
          boardSignals: Object.keys(boardSignalsAll).length ? { role: 'all', allSignals: boardSignalsAll } : undefined,
          stakeholders,
        }),
      });
      if (res.ok) {
        lastKnownStatus.connected = true;
        return await res.json();
      }
    } catch {}
    return { success: false };
  }

  function applyServerFlushIfNeeded(data) {
    const srvFlush = data && data.appState && data.appState.flushToken;
    if (!srvFlush) return false;
    try {
      if (localStorage.getItem('taaraa_flush_token') === srvFlush) return false;
      Object.keys(localStorage).forEach((k) => {
        if (k.startsWith('taaraa') || k.startsWith('TAARAA')) {
          localStorage.removeItem(k);
        }
      });
      localStorage.setItem('taaraa_flush_token', srvFlush);
      return true;
    } catch {
      return false;
    }
  }

  function hydrateAllFromDbOnLoad() {
    const localPipe = getPipelineState();
    fetchFullStateFromDb(localPipe.campaignId || '').then((data) => {
      if (!data) return;
      serverResetVerified = true;
      const wasFlushed = applyServerFlushIfNeeded(data);

      let needsBackfill = false;
      // 1. Hydrate workspace from authoritative Supabase state (never resurrect flushed/deleted brands or campaigns)
      if (data.hasWorkspace && data.workspace) {
        const w = data.workspace;
        const base = clone(INITIAL_DEMO);
        let parsedLocal = null;
        if (!wasFlushed) {
          try {
            const rawLocal = localStorage.getItem(DEMO_STORAGE_KEY);
            if (rawLocal) parsedLocal = JSON.parse(rawLocal);
          } catch {}
        }
        const remoteCampaigns = Array.isArray(w.campaigns) ? w.campaigns : [];
        const remoteNewer = wasFlushed || !parsedLocal || !parsedLocal.lastUpdated || (w.lastUpdated && new Date(w.lastUpdated) >= new Date(parsedLocal.lastUpdated));
        const mergedAgencies = wasFlushed ? (Array.isArray(w.agencies) ? w.agencies : []) : mergeAgencies(parsedLocal?.agencies, w.agencies || base.agencies);
        const remoteAssetsEmpty = !Array.isArray(w.assets) || w.assets.length === 0;
        const remotePartnersEmpty = !Array.isArray(w.partners) || w.partners.length === 0;
        if (remoteAssetsEmpty || remotePartnersEmpty) needsBackfill = true;
        const mergedAssets = mergeAssetsById(
          remoteNewer ? w.assets : parsedLocal?.assets,
          mergeAssetsById(remoteNewer ? parsedLocal?.assets : w.assets, base.assets)
        );
        const resolvedPartners = Array.isArray(w.partners) && w.partners.length
          ? w.partners
          : (Array.isArray(parsedLocal?.partners) && parsedLocal.partners.length ? parsedLocal.partners : base.partners);
        const mergedDemo = remoteNewer
          ? {
              ...base,
              agency: w.agency && Object.keys(w.agency).length ? { ...base.agency, ...w.agency } : base.agency,
              agencies: mergedAgencies,
              signedIn: Boolean(w.signedIn),
              wallet: w.wallet !== undefined ? w.wallet : base.wallet,
              brands: Array.isArray(w.brands) ? w.brands : [],
              partners: resolvedPartners,
              assets: mergedAssets,
              campaigns: remoteCampaigns,
              cart: w.cart && typeof w.cart === 'object' ? w.cart : {},
              orders: Array.isArray(w.orders) ? w.orders : [],
              lastUpdated: w.lastUpdated || new Date().toISOString(),
            }
          : {
              ...base,
              ...parsedLocal,
              agencies: mergedAgencies,
              partners: resolvedPartners,
              assets: mergedAssets,
              campaigns: remoteCampaigns,
              brands: Array.isArray(w.brands) ? w.brands : (parsedLocal?.brands || []),
            };
        safeSetStorage(DEMO_STORAGE_KEY, mergedDemo);
        window.dispatchEvent(new CustomEvent('taaraa_demo_update', { detail: mergedDemo }));
      } else if (!wasFlushed) {
        needsBackfill = true;
      }

      // 2. Hydrate pipeline or seed initial pipeline
      if (data.pipeline && data.pipeline.lastUpdated) {
        const cur = getPipelineState();
        let hasLocalPipe = false;
        try { hasLocalPipe = Boolean(localStorage.getItem(PIPELINE_STORAGE_KEY)); } catch {}
        if (!hasLocalPipe || !cur.lastUpdated || new Date(data.pipeline.lastUpdated) > new Date(cur.lastUpdated)) {
          const mergedPipe = { ...cur, ...data.pipeline };
          safeSetStorage(PIPELINE_STORAGE_KEY, mergedPipe);
          window.dispatchEvent(new CustomEvent('taaraa_pipeline_sync_event', { detail: mergedPipe }));
        }
      } else if (localPipe.campaignId && localPipe.campaignId !== 'CMP-004') {
        syncPipelineToDb(localPipe, 50);
      }

      // 3. Hydrate stakeholder profiles & jobs
      if (data.stakeholderProfiles) {
        Object.keys(data.stakeholderProfiles).forEach((role) => {
          if (data.stakeholderProfiles[role]) {
            safeSetStorage(`taaraa-stakeholder-${role}`, data.stakeholderProfiles[role]);
          }
        });
      }
      if (data.stakeholderJobs) {
        Object.keys(data.stakeholderJobs).forEach((role) => {
          const sj = data.stakeholderJobs[role];
          if (!sj) return;
          if (Array.isArray(sj.completedJobs)) safeSetStorage(`taaraa_completed_jobs_${role}`, sj.completedJobs);
          if (sj.completedAgencyJobIds) safeSetStorage(`taaraa_completed_agency_job_ids_${role}`, sj.completedAgencyJobIds);
          if (sj.acceptedAgencyJobIds) safeSetStorage(`taaraa_accepted_agency_job_ids_${role}`, sj.acceptedAgencyJobIds);
          if (Array.isArray(sj.individualJobs)) safeSetStorage(`taaraa_individual_jobs_${role}`, sj.individualJobs);
          if (sj.customBillboardPhotos) safeSetStorage(`taaraa_custom_billboard_photos_${role}`, sj.customBillboardPhotos);
          if (sj.customBillboardSpecs) safeSetStorage(`taaraa_custom_billboard_specs_${role}`, sj.customBillboardSpecs);
          if (sj.jobCompletionProofs) safeSetStorage(`taaraa_job_completion_proofs_${role}`, sj.jobCompletionProofs);
          if (sj.jobInstallerProofs) safeSetStorage(`taaraa_job_installer_proofs_${role}`, sj.jobInstallerProofs);
          if (sj.indCompletionProofs) safeSetStorage(`taaraa_ind_completion_proofs_${role}`, sj.indCompletionProofs);
          if (sj.indInstallerProofs) safeSetStorage(`taaraa_ind_installer_proofs_${role}`, sj.indInstallerProofs);
          if (sj.proofRunnerState) safeSetStorage(`taaraa_proof_runner_state_${role}`, sj.proofRunnerState);
        });
      }

      // 4. Hydrate board signals
      if (data.boardSignals) {
        if (data.boardSignals.all && Object.keys(data.boardSignals.all).length) {
          safeSetStorage('taaraa_board_signals', data.boardSignals.all);
        }
        if (data.boardSignals.byRole) {
          Object.keys(data.boardSignals.byRole).forEach((role) => {
            if (data.boardSignals.byRole[role]) {
              safeSetStorage(`taaraa_board_signal_${role}`, data.boardSignals.byRole[role]);
            }
          });
        }
      }

      // 5. Hydrate appState KV keys
      if (data.appState) {
        const kv = data.appState;
        if (Array.isArray(kv.readNotifications)) safeSetStorage(READ_NOTIF_KEY, kv.readNotifications);
        if (typeof kv.brandCreativeUrl === 'string' && kv.brandCreativeUrl) safeSetStorage('taaraa_brand_creative_url', kv.brandCreativeUrl);
        if (kv.visionCache && typeof kv.visionCache === 'object') safeSetStorage(VISION_CACHE_KEY, kv.visionCache);
        if (kv.boardAuth && typeof kv.boardAuth === 'object') safeSetStorage('taaraa-board-auth', kv.boardAuth);
        if (kv.boardWorkflow && typeof kv.boardWorkflow === 'object') {
          const mergedWf = mergeBoardWorkflowMaps(getBoardWorkflowState(), kv.boardWorkflow);
          safeSetStorage(BOARD_WORKFLOW_KEY, mergedWf);
        }
        if (kv.brandCreativesMap && typeof kv.brandCreativesMap === 'object') safeSetStorage(BRAND_CREATIVES_KEY, kv.brandCreativesMap);
      }

      if (data.supabaseProofs && typeof data.supabaseProofs === 'object') {
        safeSetStorage(SUPABASE_PROOFS_KEY, data.supabaseProofs);
      }

      if (data.boardProofs && typeof data.boardProofs === 'object') {
        safeSetStorage(BOARD_PROOFS_KEY, data.boardProofs);
      }

      if (data.supabaseBucket && typeof data.supabaseBucket === 'object') {
        safeSetStorage(SUPABASE_BUCKET_INDEX_KEY, data.supabaseBucket);
      }

      if (data.iboxFeeds && typeof data.iboxFeeds === 'object') {
        safeSetStorage(IBOX_FEEDS_KEY, data.iboxFeeds);
      }

      if (needsBackfill) {
        syncAllToSupabase();
      }
      window.dispatchEvent(new CustomEvent('taaraa_db_hydrated', { detail: data }));
    });
  }

  function stableJson(value) {
    const seen = new WeakSet();
    const norm = (v) => {
      if (v === null || typeof v !== 'object') return v;
      if (seen.has(v)) return null;
      seen.add(v);
      if (Array.isArray(v)) return v.map(norm);
      const out = {};
      Object.keys(v).sort().forEach((k) => {
        if (v[k] !== undefined) out[k] = norm(v[k]);
      });
      return out;
    };
    try {
      return JSON.stringify(norm(value));
    } catch {
      return '';
    }
  }

  function safeParseJson(raw, fallback) {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch {
      return fallback;
    }
  }

  async function syncFromDbNow(_opts) {
    const localPipe = getPipelineState();
    const data = await fetchFullStateFromDb(localPipe.campaignId || '');
    if (!data) return false;
    serverResetVerified = true;
    let anyChanged = false;

    if (data.hasWorkspace && data.workspace && Array.isArray(data.workspace.campaigns)) {
      const deleted = getDeletedCampaignIds();
      const curDemo = getDemo();
      const remoteFiltered = data.workspace.campaigns.filter((c) => c && c.id && !deleted.has(String(c.id)));
      const localById = {};
      (curDemo.campaigns || []).forEach((c) => {
        if (c && c.id && !deleted.has(String(c.id))) localById[c.id] = c;
      });
      const nextCampaigns = remoteFiltered.map((r) => {
        const l = localById[r.id];
        if (!l) return { ...r };
        const winUrl = pickWinningCreativeUrl(r.creativeUrl, l.creativeUrl);
        const winIsFromLocal = winUrl && winUrl === l.creativeUrl && winUrl !== r.creativeUrl;
        return {
          ...l,
          ...r,
          paid: Boolean(r.paid || l.paid),
          progress: Math.max(Number(r.progress || 0), Number(l.progress || 0)) || r.progress || l.progress,
          ...(winUrl ? { creativeUrl: winUrl } : {}),
          ...(winIsFromLocal && l.creative ? { creative: l.creative } : {}),
          creativeIsSupabase: Boolean(r.creativeIsSupabase || l.creativeIsSupabase || isSupabaseUrlFast(winUrl)),
        };
      });
      const stripVolatile = (list) => (Array.isArray(list) ? list.map((c) => {
        if (!c || typeof c !== 'object') return c;
        if (!c.qrBinding || typeof c.qrBinding !== 'object') return c;
        const { updatedAt: _u, ...qrRest } = c.qrBinding;
        return { ...c, qrBinding: qrRest };
      }) : []);
      if (stableJson(stripVolatile(nextCampaigns)) !== stableJson(stripVolatile(curDemo.campaigns))) {
        const nextDemo = { ...curDemo, campaigns: nextCampaigns };
        safeSetStorage(DEMO_STORAGE_KEY, nextDemo);
        window.dispatchEvent(new CustomEvent('taaraa_demo_update', { detail: nextDemo }));
        anyChanged = true;
      }
    }

    if (data.appState?.brandCreativesMap && typeof data.appState.brandCreativesMap === 'object') {
      if (stableJson(data.appState.brandCreativesMap) !== stableJson(safeParseJson(localStorage.getItem(BRAND_CREATIVES_KEY), null))) {
        safeSetStorage(BRAND_CREATIVES_KEY, data.appState.brandCreativesMap);
        anyChanged = true;
      }
    }

    if (data.stakeholderJobs && typeof data.stakeholderJobs === 'object') {
      Object.keys(data.stakeholderJobs).forEach((role) => {
        const sj = data.stakeholderJobs[role];
        if (!sj) return;
        const pairs = [
          [`taaraa_completed_jobs_${role}`, sj.completedJobs],
          [`taaraa_completed_agency_job_ids_${role}`, sj.completedAgencyJobIds],
          [`taaraa_accepted_agency_job_ids_${role}`, sj.acceptedAgencyJobIds],
          [`taaraa_job_completion_proofs_${role}`, sj.jobCompletionProofs],
          [`taaraa_job_installer_proofs_${role}`, sj.jobInstallerProofs],
        ];
        pairs.forEach(([k, val]) => {
          if (!val) return;
          if (stableJson(val) !== stableJson(safeParseJson(localStorage.getItem(k), null))) {
            safeSetStorage(k, val);
            anyChanged = true;
          }
        });
      });
    }

    if (data.boardSignals) {
      if (data.boardSignals.all && Object.keys(data.boardSignals.all).length) {
        if (stableJson(data.boardSignals.all) !== stableJson(safeParseJson(localStorage.getItem('taaraa_board_signals'), null))) {
          safeSetStorage('taaraa_board_signals', data.boardSignals.all);
          anyChanged = true;
        }
      }
      if (data.boardSignals.byRole) {
        Object.keys(data.boardSignals.byRole).forEach((role) => {
          const val = data.boardSignals.byRole[role];
          if (val) {
            const k = `taaraa_board_signal_${role}`;
            if (stableJson(val) !== stableJson(safeParseJson(localStorage.getItem(k), null))) {
              safeSetStorage(k, val);
              window.dispatchEvent(new CustomEvent('taaraa_board_signal', { detail: { role, payload: val } }));
              anyChanged = true;
            }
          }
        });
      }
    }

    if (data.appState?.boardWorkflow && typeof data.appState.boardWorkflow === 'object') {
      const localWf = getBoardWorkflowState();
      const mergedWf = mergeBoardWorkflowMaps(localWf, data.appState.boardWorkflow);
      if (stableJson(mergedWf) !== stableJson(localWf)) {
        safeSetStorage(BOARD_WORKFLOW_KEY, mergedWf);
        window.dispatchEvent(new CustomEvent('taaraa_board_workflow_update', { detail: mergedWf }));
        anyChanged = true;
      }
    }

    if (data.pipeline && data.pipeline.lastUpdated) {
      const cur = getPipelineState();
      if (!cur.lastUpdated || new Date(data.pipeline.lastUpdated) > new Date(cur.lastUpdated)) {
        const mergedPipe = { ...cur, ...data.pipeline };
        if (stableJson(mergedPipe) !== stableJson(safeParseJson(localStorage.getItem(PIPELINE_STORAGE_KEY), null))) {
          safeSetStorage(PIPELINE_STORAGE_KEY, mergedPipe);
          window.dispatchEvent(new CustomEvent('taaraa_pipeline_sync_event', { detail: mergedPipe }));
          anyChanged = true;
        }
      }
    }

    if (data.supabaseProofs && typeof data.supabaseProofs === 'object') {
      if (stableJson(data.supabaseProofs) !== stableJson(safeParseJson(localStorage.getItem(SUPABASE_PROOFS_KEY), null))) {
        safeSetStorage(SUPABASE_PROOFS_KEY, data.supabaseProofs);
        anyChanged = true;
      }
    }

    if (data.boardProofs && typeof data.boardProofs === 'object') {
      if (stableJson(data.boardProofs) !== stableJson(safeParseJson(localStorage.getItem(BOARD_PROOFS_KEY), null))) {
        safeSetStorage(BOARD_PROOFS_KEY, data.boardProofs);
        anyChanged = true;
      }
    }

    if (data.supabaseBucket && typeof data.supabaseBucket === 'object') {
      if (stableJson(data.supabaseBucket) !== stableJson(safeParseJson(localStorage.getItem(SUPABASE_BUCKET_INDEX_KEY), null))) {
        safeSetStorage(SUPABASE_BUCKET_INDEX_KEY, data.supabaseBucket);
        anyChanged = true;
      }
    }

    if (data.iboxFeeds && typeof data.iboxFeeds === 'object') {
      if (stableJson(data.iboxFeeds) !== stableJson(safeParseJson(localStorage.getItem(IBOX_FEEDS_KEY), null))) {
        safeSetStorage(IBOX_FEEDS_KEY, data.iboxFeeds);
        anyChanged = true;
      }
    }

    if (anyChanged) {
      window.dispatchEvent(new CustomEvent('taaraa_db_hydrated', { detail: data }));
    }
    return true;
  }

  async function saveDailyProofToBoard(opts) {
    const o = opts || {};
    const campaignId = (o.campaignId || '').trim() || 'CMP-004';
    const day = Math.max(1, Number(o.day || 1));
    const slotKey = o.slotKey || 'iboxMorning';
    const imageUrl = o.imageUrl || o.fileDataOrUrl || '';
    if (!imageUrl) return { success: false, error: 'Missing imageUrl' };
    try {
      const res = await fetch('/api/db/daily-proof', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaignId,
          day,
          slot: o.slot,
          slotKey,
          imageUrl,
          jobCode: o.jobCode || '',
          brandName: o.brandName || '',
          campaignName: o.campaignName || '',
          assetCode: o.assetCode || '',
          location: o.location || '',
        }),
      });
      const data = await _parseJsonResponse(res);
      if (res.ok && data && data.success) {
        const finalUrl = data.url || imageUrl;
        const resolvedKey = data.slotKey || slotKey;
        if (data.ibox) {
          try {
            const feeds = getIboxFeeds();
            feeds[campaignId] = data.ibox;
            safeSetStorage(IBOX_FEEDS_KEY, feeds);
          } catch {}
        }
        if (data.boardWorkflowEntry) {
          try {
            const wfMap = getBoardWorkflowState();
            wfMap[campaignId] = { ...(wfMap[campaignId] || {}), ...data.boardWorkflowEntry };
            safeSetStorage(BOARD_WORKFLOW_KEY, wfMap);
            window.dispatchEvent(new CustomEvent('taaraa_board_workflow_update', { detail: wfMap }));
          } catch {}
        }
        updateDailyProofSlot(day, resolvedKey, finalUrl, campaignId, { skipRemote: true });
      }
      return data;
    } catch (err) {
      return { success: false, error: err?.message || 'Network error' };
    }
  }

  async function getImageSenderConfig() {
    try {
      const res = await fetch('/api/image-requests/config');
      if (!res.ok) return { success: false, senderUrl: '', configured: false };
      return await res.json();
    } catch (err) {
      return { success: false, senderUrl: '', configured: false, error: err?.message || 'Network error' };
    }
  }

  async function _parseJsonResponse(res) {
    const rawText = await res.text();
    try {
      return JSON.parse(rawText);
    } catch {
      return {
        success: false,
        error: `Server returned HTTP ${res.status} (non-JSON). Please restart python app.py.`,
      };
    }
  }

  async function saveImageSenderConfig(senderUrl) {
    try {
      const res = await fetch('/api/image-requests/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ senderUrl: (senderUrl || '').trim() }),
      });
      return await _parseJsonResponse(res);
    } catch (err) {
      return { success: false, error: err?.message || 'Network error' };
    }
  }

  function _applyIboxResponseToLocal(campaignId, day, iboxObj, bwEntry, storedItems) {
    const cid = (campaignId || '').trim() || 'CMP-004';
    const dNum = Math.max(1, Number(day || 1));
    if (iboxObj && typeof iboxObj === 'object') {
      try {
        const feeds = getIboxFeeds();
        feeds[cid] = iboxObj;
        safeSetStorage(IBOX_FEEDS_KEY, feeds);
      } catch {}
    }
    if (bwEntry && typeof bwEntry === 'object') {
      try {
        const wfMap = getBoardWorkflowState();
        wfMap[cid] = { ...(wfMap[cid] || {}), ...bwEntry };
        safeSetStorage(BOARD_WORKFLOW_KEY, wfMap);
        window.dispatchEvent(new CustomEvent('taaraa_board_workflow_update', { detail: wfMap }));
      } catch {}
    }
    let applied = 0;
    const dayEntry = ((iboxObj || {}).days || {})[String(dNum)] || {};
    ['iboxMorning', 'iboxEvening', 'proofRunnerMorning', 'proofRunnerEvening'].forEach((sk) => {
      const url = dayEntry[sk];
      if (url && !String(url).startsWith('data:image/svg+xml')) {
        updateDailyProofSlot(dNum, sk, url, cid, { skipRemote: true });
        applied += 1;
      }
    });
    if (Array.isArray(storedItems)) {
      storedItems.forEach((st) => {
        if (st && st.url && st.slotKey) {
          updateDailyProofSlot(dNum, st.slotKey, st.url, cid, { skipRemote: true });
        }
      });
    }
    if (dNum === 1 && dayEntry.iboxMorning && !String(dayEntry.iboxMorning).startsWith('data:image/svg+xml')) {
      updateStakeholderLiveSlot('completed', 1, dayEntry.iboxMorning, 'Completed proof updated from Day 01 Morning Daylight View');
    }
    return applied;
  }

  async function requestDailyImages(opts) {
    const o = opts || {};
    const campaignId = (o.campaignId || '').trim() || 'CMP-004';
    const day = Math.max(1, Number(o.day || 1));
    try {
      const res = await fetch('/api/image-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaignId,
          day,
          slot: o.slot ?? 'all',
          slotKey: o.slotKey ?? 'all',
          jobCode: o.jobCode || '',
          brandName: o.brandName || '',
          campaignName: o.campaignName || '',
          assetCode: o.assetCode || '',
          location: o.location || '',
          referencePosterUrl: o.referencePosterUrl || '',
          ...(o.senderUrl ? { senderUrl: o.senderUrl } : {}),
        }),
      });
      const data = await _parseJsonResponse(res);
      if (res.ok && data && data.success) {
        if (data.ibox || data.boardWorkflowEntry || (Array.isArray(data.stored) && data.stored.length)) {
          _applyIboxResponseToLocal(campaignId, day, data.ibox, data.boardWorkflowEntry, data.stored);
        }
      }
      return data;
    } catch (err) {
      return { success: false, error: err?.message || 'Network error' };
    }
  }

  async function pollDailyImages(campaignId, day) {
    const cid = (campaignId || '').trim() || 'CMP-004';
    const dNum = Math.max(1, Number(day || 1));
    try {
      const [iboxRes, reqRes] = await Promise.all([
        fetch('/api/db/ibox?campaignId=' + encodeURIComponent(cid) + '&refresh=1'),
        fetch('/api/image-requests?campaignId=' + encodeURIComponent(cid) + '&day=' + encodeURIComponent(dNum) + '&refresh=1'),
      ]);
      const iboxData = iboxRes.ok ? await iboxRes.json().catch(() => ({})) : {};
      const reqData = reqRes.ok ? await reqRes.json().catch(() => ({})) : {};
      let updatedCount = 0;
      if (iboxData && iboxData.ibox) {
        updatedCount = _applyIboxResponseToLocal(cid, dNum, iboxData.ibox, null, null);
      }
      return {
        success: true,
        ibox: iboxData.ibox || null,
        requests: reqData.requests || [],
        updatedCount,
      };
    } catch (err) {
      return { success: false, requests: [], updatedCount: 0, error: err?.message || 'Network error' };
    }
  }

  async function uploadCampaignCreativeToSupabase(opts) {
    const o = opts || {};
    const campaignId = (o.campaignId || '').trim();
    if (!campaignId || !o.fileDataOrUrl) {
      return { success: false, error: 'Missing campaignId or fileDataOrUrl' };
    }
    try {
      const safeFileData = await compressImageDataUrl(o.fileDataOrUrl, { maxDataUrlLength: 2600000 });
      const res = await fetch('/api/db/campaign-creative', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          campaignId,
          jobCode: o.jobCode || '',
          brandName: o.brandName || '',
          campaignName: o.campaignName || '',
          fileName: o.fileName || 'creative',
          fileDataOrUrl: safeFileData,
          fileSize: o.fileSize || '',
        }),
      });
      if (res.status === 413) {
        return { success: false, error: 'Creative file is too large (HTTP 413). Please upload a smaller image or PDF under 3 MB.' };
      }
      const data = await res.json();
      if (res.ok && data && data.success && data.url) {
        // 1. Update matching campaign in local DEMO_STORAGE_KEY without racing /api/db/workspace
        try {
          const demo = getDemo();
          const updatedDemo = {
            ...demo,
            campaigns: (demo.campaigns || []).map((c) =>
              c.id === campaignId
                ? {
                    ...c,
                    creative: data.fileName || o.fileName || c.creative,
                    creativeUrl: data.url,
                    creativeObjectKey: data.objectKey || '',
                    creativeUploadedAt: data.uploadedAt || new Date().toISOString(),
                    creativeIsSupabase: Boolean(data.isSupabase),
                  }
                : c
            ),
            lastUpdated: new Date().toISOString(),
          };
          safeSetStorage(DEMO_STORAGE_KEY, updatedDemo);
          window.dispatchEvent(new CustomEvent('taaraa_demo_update', { detail: updatedDemo }));
        } catch {}

        // 2. Update local BRAND_CREATIVES_KEY & brandCreativeUrl
        try {
          const rawMap = localStorage.getItem(BRAND_CREATIVES_KEY);
          const map = rawMap ? JSON.parse(rawMap) : {};
          const entry = data.brandCreativeEntry || {
            campaignId,
            jobCode: data.jobCode || o.jobCode || '',
            brandName: o.brandName || '',
            campaignName: o.campaignName || '',
            fileName: data.fileName || o.fileName || 'Ad Creative',
            imageUrl: data.url,
            supabaseUrl: data.isSupabase ? data.url : '',
            objectKey: data.objectKey || '',
            isSupabase: Boolean(data.isSupabase),
            uploadedAt: data.uploadedAt || new Date().toISOString(),
          };
          map[`id:${campaignId}`] = entry;
          const nb = normalizeKey(o.brandName);
          if (nb) map[`brand:${nb}`] = entry;
          const nc = normalizeKey(o.campaignName);
          if (nc) map[`campaign:${nc}`] = entry;
          safeSetStorage(BRAND_CREATIVES_KEY, map);
          safeSetStorage('taaraa_brand_creative_url', data.url);
        } catch {}

        // 3. Update local BOARD_WORKFLOW_KEY[campaignId] & dispatch taaraa_board_workflow_update
        try {
          const wfMap = getBoardWorkflowState();
          const prevBw = wfMap[campaignId] || {};
          const nextEntry = data.boardWorkflowEntry
            ? { ...prevBw, ...data.boardWorkflowEntry }
            : {
                ...prevBw,
                campaignId,
                jobCode: data.jobCode || o.jobCode || prevBw.jobCode || `JOB-${campaignId}`,
                campaignName: o.campaignName || prevBw.campaignName || campaignId,
                brandName: o.brandName || prevBw.brandName || '',
                creative: data.fileName || o.fileName || 'Ad Creative',
                creativeName: data.fileName || o.fileName || 'Ad Creative',
                creativeUrl: data.url,
                brandCreativeUrl: data.url,
                creativeObjectKey: data.objectKey || '',
                creativeUploadedAt: data.uploadedAt || new Date().toISOString(),
                creativeIsSupabase: Boolean(data.isSupabase),
                updatedAt: new Date().toISOString(),
              };
          wfMap[campaignId] = nextEntry;
          safeSetStorage(BOARD_WORKFLOW_KEY, wfMap);
          window.dispatchEvent(new CustomEvent('taaraa_board_workflow_update', { detail: wfMap }));
        } catch {}

        // 4. Update local PIPELINE_STORAGE_KEY
        try {
          const curPipe = getPipelineState();
          const nextPipe = {
            ...curPipe,
            ...(curPipe.campaignId === campaignId ? {} : { campaignId }),
            ...(o.brandName ? { brand: o.brandName } : {}),
            ...(o.campaignName ? { campaignName: o.campaignName } : {}),
            ...(data.jobCode || o.jobCode ? { jobCode: data.jobCode || o.jobCode } : {}),
            creative: {
              ...(curPipe.creative || {}),
              fileName: data.fileName || o.fileName || 'Ad Creative',
              imageUrl: data.url,
              supabaseUrl: data.isSupabase ? data.url : curPipe.creative?.supabaseUrl || '',
              objectKey: data.objectKey || '',
              isSupabase: Boolean(data.isSupabase),
              uploadedAt: data.uploadedAt || new Date().toISOString(),
              boardId: curPipe.creative?.boardId || 'ST-BOARD-CH01',
              ...(o.fileSize ? { fileSize: o.fileSize } : {}),
            },
            lastUpdated: new Date().toISOString(),
          };
          safeSetStorage(PIPELINE_STORAGE_KEY, nextPipe);
          window.dispatchEvent(new CustomEvent('taaraa_pipeline_sync_event', { detail: nextPipe }));
        } catch {}
      }
      return data;
    } catch (err) {
      return {
        success: false,
        url: o.fileDataOrUrl,
        isSupabase: false,
        error: err?.message || 'Campaign creative upload error',
      };
    }
  }

  // =========================================================
  // Supabase Object Storage Client (via Flask /api/supabase/*)
  // =========================================================
  async function uploadToSupabase(fileDataOrUrl, options) {
    const opts = options || {};
    try {
      const safeFileData = await compressImageDataUrl(fileDataOrUrl, { maxDataUrlLength: 2600000 });
      const res = await fetch('/api/supabase/upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileDataOrUrl: safeFileData,
          folder: opts.folder || 'taaraa_os/uploads',
          fileName: opts.fileName || opts.publicId || '',
        }),
      });
      if (res.status === 413) {
        return { success: false, url: fileDataOrUrl, isSupabase: false, error: 'File is too large (HTTP 413). Please upload a file under 3 MB.' };
      }
      return await res.json();
    } catch (err) {
      return {
        success: false,
        url: fileDataOrUrl,
        isSupabase: false,
        error: err?.message || 'Upload error',
      };
    }
  }

  async function checkSupabaseStatus() {
    try {
      const res = await fetch('/api/supabase/status');
      return await res.json();
    } catch (err) {
      return { success: false, connected: false, error: err?.message || 'Network error' };
    }
  }

  // =========================================================
  // OpenAI Vision Brand Reference Service
  // =========================================================
  async function analyzeBrandCreativeWithVision(imageUrl) {
    if (!imageUrl) return '';
    try {
      const stored = localStorage.getItem(VISION_CACHE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.url === imageUrl && parsed.description) return parsed.description;
      }
    } catch {}
    try {
      const res = await fetch('/api/openai/vision', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageUrl }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data?.description) {
          const vObj = { url: imageUrl, description: data.description };
          safeSetStorage(VISION_CACHE_KEY, vObj);
          saveAppStateKV('visionCache', vObj);
          return data.description;
        }
      }
    } catch {}
    return '';
  }

  function getReadNotifications() {
    try {
      return JSON.parse(localStorage.getItem(READ_NOTIF_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function setReadNotifications(ids) {
    safeSetStorage(READ_NOTIF_KEY, ids);
    saveAppStateKV('readNotifications', ids);
  }

  async function bootAndHydrate() {
    try {
      localStorage.setItem('taaraa_clean_reset_token', CLEAN_RESET_TOKEN);
    } catch {}
    serverResetVerified = true;
    hydrateAllFromDbOnLoad();
  }

  let _liveSseSource = null;
  function connectRealtimeSyncStream() {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') return;
    if (_liveSseSource) return;
    try {
      const es = new EventSource('/api/db/stream');
      _liveSseSource = es;
      es.addEventListener('sync', () => {
        if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
          syncFromDbNow({ silent: true });
        }
      });
      es.onerror = () => {
        try { es.close(); } catch {}
        _liveSseSource = null;
        setTimeout(connectRealtimeSyncStream, 4000);
      };
    } catch {}
  }

  if (typeof window !== 'undefined') {
    setTimeout(bootAndHydrate, 40);
    setTimeout(connectRealtimeSyncStream, 250);
    setInterval(() => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') {
        syncFromDbNow({ silent: true });
      }
    }, 3000);
    window.addEventListener('focus', () => syncFromDbNow({ silent: true }));
  }

  // =========================================================
  // Backend OOH Pricing & Route Distance API Clients
  // =========================================================
  async function calculateAssetAreaBackend(width, height, measurementUnit) {
    try {
      const res = await fetch('/api/pricing/calculate-asset-area', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ width, height, measurementUnit: measurementUnit || 'ft' }),
      });
      return await res.json();
    } catch (err) {
      return { success: false, error: err?.message || 'Could not calculate asset area.' };
    }
  }

  async function calculateProofRunnerBackend(payload) {
    try {
      const res = await fetch('/api/pricing/calculate-proof-runner', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload || {}),
      });
      return await res.json();
    } catch (err) {
      return { success: false, errors: [err?.message || 'Could not calculate Proof Runner charges.'] };
    }
  }

  async function calculateCampaignPricingBackend(payload) {
    try {
      const cur = getDemo();
      const res = await fetch('/api/pricing/calculate-campaign', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(payload || {}),
          assets: cur.assets || [],
          partners: cur.partners || [],
        }),
      });
      return await res.json();
    } catch (err) {
      return { success: false, errors: [err?.message || 'Could not calculate campaign pricing.'] };
    }
  }

  global.TaaraaStore = {
    calculateAssetAreaBackend,
    calculateProofRunnerBackend,
    calculateCampaignPricingBackend,
    escapeHtml,
    money,
    uid,
    campaignJobCode,
    safeSetStorage,
    getDemo,
    saveDemo,
    updateDemo,
    addDemoItem,
    generateAgencyNizamId,
    getAgencies,
    getAcceptedAgencies,
    getPendingAgencies,
    setAgencyStatus,
    approveAgency,
    rejectAgency,
    addAgency,
    getBrands,
    getAcceptedBrands,
    getPendingBrands,
    setBrandStatus,
    approveBrand,
    rejectBrand,
    changeCampaign,
    deleteCampaign,
    DEFAULT_BRAND_CONTACT,
    DEFAULT_BRAND_SVG,
    INITIAL_PIPELINE_STATE,
    getPipelineState,
    savePipelineState,
    recordStakeholderCompletion,
    updateStakeholderLiveSlot,
    updateDailyProofSlot,
    uploadBrandCreative,
    publishCreativeFromBoard,
    generateDailyProof,
    getIboxFeeds,
    getIboxFeedForCampaign,
    saveDailyProofToBoard,
    getImageSenderConfig,
    saveImageSenderConfig,
    requestDailyImages,
    pollDailyImages,
    saveBrandCreativeForCampaign,
    getBrandCreativeForCampaign,
    getUploadedBrandCreative,
    checkDbHealth,
    getLastDbStatus,
    syncWorkspaceToDb,
    syncPipelineToDb,
    fetchPipelineFromDb,
    recordProofInDb,
    syncCampaignsToDb,
    saveCampaignToSupabase,
    pushCampaignToStakeholders,
    fetchStakeholderDispatches,
    recordWorkflowEventInDb,
    fetchWorkflowEventsFromDb,
    syncStakeholderToDb,
    fetchStakeholderFromDb,
    syncBoardSignalsToDb,
    BOARD_PROCESS_SEQUENCE,
    getBoardWorkflowState,
    saveBoardWorkflowState,
    mergeBoardWorkflowMaps,
    ensureBoardWorkflowForCampaign,
    dispatchBoardProcessImages,
    markBoardProcessCompleted,
    getBoardSignalForJob,
    normalizeBoardMediaUrl,
    getAllBoardImagesForRole,
    isSupabaseStorageUrl,
    fetchSupabaseImagesForJob,
    syncFromDbNow,
    syncAllToSupabase,
    saveAppStateKV,
    fetchFullStateFromDb,
    uploadToSupabase,
    uploadCampaignCreativeToSupabase,
    checkSupabaseStatus,
    analyzeBrandCreativeWithVision,
    getReadNotifications,
    setReadNotifications,
  };
})(window);
