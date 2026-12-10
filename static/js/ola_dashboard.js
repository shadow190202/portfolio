// ==========================================================================
// Ola Bengaluru Ride Telemetry — Interactive 5-Page Power BI Web Console
// ==========================================================================

document.addEventListener('DOMContentLoaded', () => {
  const consoleRoot = document.querySelector('[data-ola-console]');
  const dataEl = document.getElementById('ola-cube-data');
  if (!consoleRoot || !dataEl) return;

  let cube;
  try {
    cube = JSON.parse(dataEl.textContent);
  } catch (err) {
    console.error('Failed to parse Ola telemetry cube:', err);
    return;
  }

  const allDays = Object.values(cube.daily || {}).sort((a, b) => a.date.localeCompare(b.date));
  if (!allDays.length) return;

  const minDate = allDays[0].date;
  const maxDate = allDays[allDays.length - 1].date;

  const state = {
    activePage: consoleRoot.dataset.defaultPage || 'overall',
    startDate: minDate,
    endDate: maxDate,
    vehicle: 'All',
    trendMetric: 'total', // 'total' | 'value'
    revListMode: 'customers', // 'customers' | 'pickups'
    hoveredDayIndex: null,
    activeStatusKey: null,
  };

  // DOM References
  const tabBtns = consoleRoot.querySelectorAll('[data-ola-tab]');
  const panels = consoleRoot.querySelectorAll('[data-ola-panel]');
  const presetBtns = consoleRoot.querySelectorAll('[data-ola-range]');
  const metricBtns = consoleRoot.querySelectorAll('[data-ola-metric]');
  const revListBtns = consoleRoot.querySelectorAll('[data-ola-rev-list]');
  const startSelect = document.getElementById('ola-start-day');
  const endSelect = document.getElementById('ola-end-day');
  const vehicleSelect = document.getElementById('ola-vehicle-filter');
  const resetBtn = document.getElementById('ola-reset-filters');
  const viewTitle = document.getElementById('ola-view-title');
  const windowLabel = document.getElementById('ola-active-window-label');

  const PAGE_TITLES = {
    overall: 'Overall overview',
    vehicle: 'Vehicle fleet performance',
    revenue: 'Revenue & payment channels',
    cancellation: 'Cancellation root causes',
    ratings: 'Driver & customer ratings',
  };

  // Populate day selectors
  if (startSelect && endSelect) {
    allDays.forEach((d) => {
      const label = formatShortDate(d.date);
      const opt1 = new Option(label, d.date);
      const opt2 = new Option(label, d.date);
      startSelect.add(opt1);
      endSelect.add(opt2);
    });
    startSelect.value = state.startDate;
    endSelect.value = state.endDate;
  }

  // Formatting helpers
  function formatInt(n) {
    return Math.round(n).toLocaleString('en-US');
  }

  function formatCompact(n) {
    if (n >= 1000000) return `${(n / 1000000).toFixed(2)}M`;
    if (n >= 1000) return `${(n / 1000).toFixed(n >= 100000 ? 0 : 1)}K`;
    return formatInt(n);
  }

  function formatINR(n) {
    if (n >= 10000000) return `₹${(n / 1000000).toFixed(2)}M`;
    if (n >= 1000000) return `₹${(n / 1000000).toFixed(2)}M`;
    if (n >= 100000) return `₹${(n / 100000).toFixed(2)}L`;
    return `₹${Math.round(n).toLocaleString('en-IN')}`;
  }

  function formatShortDate(iso) {
    const day = iso.slice(8, 10);
    return `Oct ${day}`;
  }

  // Compute live filtered slice from the 100k cube
  function computeSlice() {
    let s = state.startDate;
    let e = state.endDate;
    if (s > e) [s, e] = [e, s];

    const filteredDays = allDays.filter((d) => d.date >= s && d.date <= e);
    const vehFilter = state.vehicle !== 'All' ? state.vehicle : null;

    let total = 0;
    let success = 0;
    let drvCancel = 0;
    let custCancel = 0;
    let dnf = 0;
    let value = 0;
    let distance = 0;
    let distCnt = 0;
    let drvRatSum = 0;
    let drvRatCnt = 0;
    let custRatSum = 0;
    let custRatCnt = 0;

    const vehiclesAgg = {};
    const paymentsAgg = {};
    const drvReasons = {};
    const custReasons = {};
    const series = [];

    filteredDays.forEach((d) => {
      Object.entries(d.vehicles || {}).forEach(([vName, vs]) => {
        if (!vehiclesAgg[vName]) {
          vehiclesAgg[vName] = {
            vehicle: vName,
            total: 0,
            success: 0,
            value: 0,
            distance: 0,
            drvRatSum: 0,
            drvRatCnt: 0,
            custRatSum: 0,
            custRatCnt: 0,
          };
        }
        const va = vehiclesAgg[vName];
        va.total += vs.total;
        va.success += vs.success;
        va.value += vs.value;
        va.distance += vs.distance;
        va.drvRatSum += vs.drv_rat;
        va.drvRatCnt += vs.drv_cnt;
        va.custRatSum += vs.cust_rat;
        va.custRatCnt += vs.cust_cnt;
      });

      let dayTotal = d.total;
      let daySuccess = d.success;
      let dayValue = d.value;
      let dayDist = d.distance;

      if (vehFilter && d.vehicles && d.vehicles[vehFilter]) {
        const vs = d.vehicles[vehFilter];
        dayTotal = vs.total;
        daySuccess = vs.success;
        dayValue = vs.value;
        dayDist = vs.distance;

        const dayUnf = Math.max(0, dayTotal - daySuccess);
        const allUnf = Math.max(1, d.driver_cancel + d.customer_cancel + d.driver_not_found);
        const dDrv = Math.round(dayUnf * (d.driver_cancel / allUnf));
        const dCust = Math.round(dayUnf * (d.customer_cancel / allUnf));
        const dDnf = Math.max(0, dayUnf - dDrv - dCust);

        total += dayTotal;
        success += daySuccess;
        drvCancel += dDrv;
        custCancel += dCust;
        dnf += dDnf;
        value += dayValue;
        distance += dayDist;
        distCnt += daySuccess;
        drvRatSum += vs.drv_rat;
        drvRatCnt += vs.drv_cnt;
        custRatSum += vs.cust_rat;
        custRatCnt += vs.cust_cnt;
      } else {
        total += d.total;
        success += d.success;
        drvCancel += d.driver_cancel;
        custCancel += d.customer_cancel;
        dnf += d.driver_not_found;
        value += d.value;
        distance += d.distance;
        distCnt += d.dist_count;
        drvRatSum += d.drv_rat_sum;
        drvRatCnt += d.drv_rat_cnt;
        custRatSum += d.cust_rat_sum;
        custRatCnt += d.cust_rat_cnt;
      }

      Object.entries(d.payments || {}).forEach(([pm, ps]) => {
        if (!paymentsAgg[pm]) paymentsAgg[pm] = { method: pm, count: 0, value: 0 };
        paymentsAgg[pm].count += ps.count;
        paymentsAgg[pm].value += ps.value;
      });

      Object.entries(d.drv_reasons || {}).forEach(([r, c]) => {
        drvReasons[r] = (drvReasons[r] || 0) + c;
      });

      Object.entries(d.cust_reasons || {}).forEach(([r, c]) => {
        custReasons[r] = (custReasons[r] || 0) + c;
      });

      series.push({
        date: d.date,
        label: formatShortDate(d.date),
        total: dayTotal,
        success: daySuccess,
        value: dayValue,
        distance: dayDist,
      });
    });

    const vehiclesList = Object.values(vehiclesAgg)
      .map((v) => ({
        ...v,
        successRate: v.total ? (v.success / v.total) * 100 : 0,
        avgFare: v.success ? v.value / v.success : 0,
        avgDist: v.success ? v.distance / v.success : 0,
        driverRating: v.drvRatCnt ? v.drvRatSum / v.drvRatCnt : 0,
        customerRating: v.custRatCnt ? v.custRatSum / v.custRatCnt : 0,
      }))
      .sort((a, b) => b.total - a.total);

    const payTotalVal = Object.values(paymentsAgg).reduce((acc, p) => acc + p.value, 0) || 1;
    const paymentsList = Object.values(paymentsAgg)
      .map((p) => ({
        ...p,
        share: (p.value / payTotalVal) * 100,
      }))
      .sort((a, b) => b.value - a.value);

    const drvReasonList = Object.entries(drvReasons)
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count);

    const custReasonList = Object.entries(custReasons)
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count);

    return {
      daysCount: filteredDays.length,
      startDate: s,
      endDate: e,
      total,
      success,
      drvCancel,
      custCancel,
      dnf,
      unfulfilled: drvCancel + custCancel + dnf,
      value,
      distance,
      avgFare: success ? value / success : 0,
      avgDist: distCnt ? distance / distCnt : 0,
      completionRate: total ? (success / total) * 100 : 0,
      cancelRate: total ? ((drvCancel + custCancel) / total) * 100 : 0,
      driverRating: drvRatCnt ? drvRatSum / drvRatCnt : 0,
      customerRating: custRatCnt ? custRatSum / custRatCnt : 0,
      series,
      vehiclesList,
      paymentsList,
      drvReasonList,
      custReasonList,
    };
  }

  function syncControlsUI() {
    const isDefault = state.startDate === minDate && state.endDate === maxDate && state.vehicle === 'All';
    if (resetBtn) {
      resetBtn.classList.toggle('hidden', isDefault);
    }
    if (startSelect) startSelect.value = state.startDate;
    if (endSelect) endSelect.value = state.endDate;
    if (vehicleSelect) vehicleSelect.value = state.vehicle;

    if (windowLabel) {
      const vehTag = state.vehicle === 'All' ? '' : ` · ${state.vehicle}`;
      windowLabel.textContent = `${formatShortDate(state.startDate)} – ${formatShortDate(state.endDate)}, 2026${vehTag}`;
    }

    presetBtns.forEach((btn) => {
      const r = btn.dataset.olaRange;
      const active =
        (r === 'all' && state.startDate === '2026-10-01' && state.endDate === '2026-10-31') ||
        (r === 'w1' && state.startDate === '2026-10-01' && state.endDate === '2026-10-10') ||
        (r === 'w2' && state.startDate === '2026-10-11' && state.endDate === '2026-10-20') ||
        (r === 'w3' && state.startDate === '2026-10-21' && state.endDate === '2026-10-31');
      btn.classList.toggle('is-active', active);
    });
  }

  // Render Overall KPIs, SVG Trend Line & Donut Chart
  function renderOverall(slice) {
    const setText = (id, text) => {
      const el = document.getElementById(id);
      if (el) el.textContent = text;
    };

    const dailyAvg = slice.daysCount ? Math.round(slice.total / slice.daysCount) : 0;
    const cancelPct = slice.total ? ((slice.drvCancel + slice.custCancel) / slice.total) * 100 : 0;
    const dnfPct = slice.total ? (slice.dnf / slice.total) * 100 : 0;

    setText('ola-kpi-total', formatInt(slice.total));
    setText('ola-kpi-total-sub', `${formatInt(dailyAvg)} avg per day`);
    setText('ola-kpi-success', formatInt(slice.success));
    setText('ola-kpi-success-sub', `${slice.completionRate.toFixed(1)}% completion rate`);
    setText('ola-kpi-value', formatINR(slice.value));
    setText('ola-kpi-value-sub', `₹${slice.avgFare.toFixed(2)} avg fare`);
    setText('ola-kpi-unfulfilled', formatInt(slice.unfulfilled));
    setText('ola-kpi-unfulfilled-sub', `${cancelPct.toFixed(0)}% cancel · ${dnfPct.toFixed(0)}% no driver`);

    renderTrendChart(slice);
    renderDonutChart(slice);
  }

  function renderTrendChart(slice) {
    const svg = document.getElementById('ola-trend-svg');
    const readout = document.getElementById('ola-trend-hover-readout');
    const tooltip = document.getElementById('ola-trend-tooltip');
    if (!svg) return;

    const pts = slice.series;
    if (!pts.length) {
      svg.innerHTML = '';
      return;
    }

    const W = 680;
    const H = 240;
    const padL = 48;
    const padR = 16;
    const padT = 18;
    const padB = 28;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const metric = state.trendMetric;
    const values = pts.map((p) => (metric === 'value' ? p.value : p.total));
    let minV = Math.min(...values);
    let maxV = Math.max(...values);
    if (minV === maxV) {
      minV = Math.max(0, minV * 0.9);
      maxV = maxV * 1.1 || 10;
    } else {
      const span = maxV - minV;
      minV = Math.max(0, minV - span * 0.15);
      maxV = maxV + span * 0.12;
    }

    const coords = pts.map((p, i) => {
      const x = pts.length === 1 ? padL + plotW / 2 : padL + (i / (pts.length - 1)) * plotW;
      const val = metric === 'value' ? p.value : p.total;
      const y = padT + plotH - ((val - minV) / (maxV - minV)) * plotH;
      return { x, y, p, val };
    });

    // Smooth monotonic-ish quadratic curve path
    let lineD = `M ${coords[0].x.toFixed(1)} ${coords[0].y.toFixed(1)}`;
    for (let i = 0; i < coords.length - 1; i++) {
      const c0 = coords[i];
      const c1 = coords[i + 1];
      const midX = ((c0.x + c1.x) / 2).toFixed(1);
      lineD += ` C ${midX} ${c0.y.toFixed(1)}, ${midX} ${c1.y.toFixed(1)}, ${c1.x.toFixed(1)} ${c1.y.toFixed(1)}`;
    }

    const areaD = `${lineD} L ${coords[coords.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;

    // Horizontal grid lines (4 steps)
    let gridSvg = '';
    for (let g = 0; g <= 3; g++) {
      const ratio = g / 3;
      const gy = padT + plotH - ratio * plotH;
      const gv = minV + ratio * (maxV - minV);
      const label = metric === 'value' ? formatINR(gv) : formatInt(gv);
      gridSvg += `
        <line x1="${padL}" y1="${gy.toFixed(1)}" x2="${W - padR}" y2="${gy.toFixed(1)}" stroke="rgba(237,237,237,0.06)" stroke-dasharray="3 3" />
        <text x="${padL - 8}" y="${(gy + 3).toFixed(1)}" text-anchor="end" fill="#85858b" font-size="10" font-family="JetBrains Mono, monospace">${label}</text>
      `;
    }

    // X-axis date ticks (~5 evenly spaced)
    let xTicks = '';
    const tickCount = Math.min(5, coords.length);
    for (let t = 0; t < tickCount; t++) {
      const idx = tickCount === 1 ? 0 : Math.round((t / (tickCount - 1)) * (coords.length - 1));
      const c = coords[idx];
      xTicks += `<text x="${c.x.toFixed(1)}" y="${H - 6}" text-anchor="middle" fill="#85858b" font-size="10" font-family="JetBrains Mono, monospace">${c.p.label}</text>`;
    }

    svg.innerHTML = `
      <defs>
        <linearGradient id="olaAreaFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#a3e635" stop-opacity="0.16" />
          <stop offset="100%" stop-color="#a3e635" stop-opacity="0.0" />
        </linearGradient>
      </defs>
      ${gridSvg}
      ${xTicks}
      <path d="${areaD}" fill="url(#olaAreaFill)" />
      <path d="${lineD}" fill="none" stroke="#a3e635" stroke-width="2" stroke-linecap="round" />
      <line id="ola-hover-line" x1="0" y1="${padT}" x2="0" y2="${padT + plotH}" stroke="rgba(237,237,237,0.22)" stroke-width="1" style="display:none" />
      <circle id="ola-hover-dot" cx="0" cy="0" r="4.5" fill="#a3e635" stroke="#141415" stroke-width="2" style="display:none" />
      <rect id="ola-hover-catcher" x="${padL}" y="${padT}" width="${plotW}" height="${plotH}" fill="transparent" style="cursor:crosshair" />
    `;

    const catcher = svg.getElementById('ola-hover-catcher');
    const hLine = svg.getElementById('ola-hover-line');
    const hDot = svg.getElementById('ola-hover-dot');

    function showPoint(clientX) {
      const rect = svg.getBoundingClientRect();
      const relX = ((clientX - rect.left) / rect.width) * W;
      let nearest = coords[0];
      let minDist = Infinity;
      coords.forEach((c) => {
        const d = Math.abs(c.x - relX);
        if (d < minDist) {
          minDist = d;
          nearest = c;
        }
      });

      hLine.setAttribute('x1', nearest.x.toFixed(1));
      hLine.setAttribute('x2', nearest.x.toFixed(1));
      hLine.style.display = 'block';
      hDot.setAttribute('cx', nearest.x.toFixed(1));
      hDot.setAttribute('cy', nearest.y.toFixed(1));
      hDot.style.display = 'block';

      const msg = `${nearest.p.label} · ${formatInt(nearest.p.total)} rides · ${formatInt(nearest.p.success)} completed · ${formatINR(nearest.p.value)}`;
      if (readout) readout.textContent = msg;
      if (tooltip) {
        tooltip.textContent = `${nearest.p.label}: ${metric === 'value' ? formatINR(nearest.p.value) : `${formatInt(nearest.p.total)} rides`}`;
        tooltip.classList.remove('hidden');
        const pctLeft = (nearest.x / W) * 100;
        tooltip.style.left = `${Math.min(72, Math.max(8, pctLeft - 8))}%`;
      }
    }

    function hidePoint() {
      hLine.style.display = 'none';
      hDot.style.display = 'none';
      if (tooltip) tooltip.classList.add('hidden');
      if (readout) readout.textContent = 'Hover chart to inspect daily bookings and revenue';
    }

    catcher.addEventListener('mousemove', (e) => showPoint(e.clientX));
    catcher.addEventListener('mouseleave', hidePoint);
    catcher.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches && e.touches[0]) showPoint(e.touches[0].clientX);
      },
      { passive: true }
    );
  }

  function renderDonutChart(slice) {
    const svg = document.getElementById('ola-donut-svg');
    const centerVal = document.getElementById('ola-donut-center-val');
    const legendEl = document.getElementById('ola-status-legend');
    if (!svg || !legendEl) return;

    if (centerVal) centerVal.textContent = formatCompact(slice.total);

    const segments = [
      { key: 'success', label: 'Success', value: slice.success, color: '#4cc38a' },
      { key: 'driver', label: 'Canceled by driver', value: slice.drvCancel, color: '#e5484d' },
      { key: 'customer', label: 'Canceled by customer', value: slice.custCancel, color: '#d99b26' },
      { key: 'dnf', label: 'Driver not found', value: slice.dnf, color: '#6b7280' },
    ];

    const total = Math.max(1, slice.total);
    const radius = 64;
    const circumference = 2 * Math.PI * radius;
    let cumulative = 0;

    let circlesHtml = `
      <circle cx="84" cy="84" r="${radius}" fill="none" stroke="rgba(237,237,237,0.06)" stroke-width="18" />
    `;

    segments.forEach((seg) => {
      const pct = seg.value / total;
      const dash = Math.max(0, pct * circumference - 2);
      const offset = -cumulative * circumference;
      cumulative += pct;
      const dimmed = state.activeStatusKey && state.activeStatusKey !== seg.key ? '0.28' : '1';
      circlesHtml += `
        <circle
          cx="84" cy="84" r="${radius}"
          fill="none"
          stroke="${seg.color}"
          stroke-width="18"
          stroke-dasharray="${dash.toFixed(2)} ${circumference.toFixed(2)}"
          stroke-dashoffset="${offset.toFixed(2)}"
          transform="rotate(-90 84 84)"
          opacity="${dimmed}"
          data-seg-key="${seg.key}"
          class="ola-donut-seg"
        />
      `;
    });

    svg.innerHTML = circlesHtml;

    legendEl.innerHTML = segments
      .map((seg) => {
        const pct = ((seg.value / total) * 100).toFixed(1);
        const isActive = state.activeStatusKey === seg.key;
        return `
          <button
            type="button"
            data-seg-key="${seg.key}"
            class="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-left transition-colors ${isActive ? 'bg-[#232325]' : 'hover:bg-white/[0.03]'}"
          >
            <span class="flex items-center gap-2 text-[#a1a1a6]">
              <span class="w-2 h-2 rounded-full shrink-0" style="background:${seg.color}"></span>
              <span>${seg.label}</span>
            </span>
            <span class="font-mono ola-tabular text-[#ededed]">${formatCompact(seg.value)} <span class="text-[#85858b]">(${pct}%)</span></span>
          </button>
        `;
      })
      .join('');

    const toggleSegment = (key) => {
      state.activeStatusKey = state.activeStatusKey === key ? null : key;
      renderDonutChart(slice);
    };

    svg.querySelectorAll('[data-seg-key]').forEach((el) => {
      el.addEventListener('click', () => toggleSegment(el.dataset.segKey));
    });
    legendEl.querySelectorAll('[data-seg-key]').forEach((el) => {
      el.addEventListener('click', () => toggleSegment(el.dataset.segKey));
    });
  }

  // Render Vehicle Type Page
  function renderVehicles(slice) {
    const list = slice.vehiclesList;
    if (!list.length) return;

    const topVol = list[0];
    const topRev = [...list].sort((a, b) => b.value - a.value)[0];
    const totDist = list.reduce((acc, v) => acc + v.distance, 0);
    const maxVol = Math.max(1, topVol.total);

    const setText = (id, t) => {
      const el = document.getElementById(id);
      if (el) el.textContent = t;
    };

    setText('ola-veh-top-vol', topVol.vehicle);
    setText('ola-veh-top-vol-sub', `${formatInt(topVol.total)} bookings`);
    setText('ola-veh-top-rev', topRev.vehicle);
    setText('ola-veh-top-rev-sub', `${formatINR(topRev.value)} booking value`);
    setText('ola-veh-tot-dist', `${formatInt(totDist)} km`);
    setText('ola-veh-avg-dist', `${slice.avgDist.toFixed(2)} km avg trip`);

    const tbody = document.getElementById('ola-vehicle-tbody');
    if (!tbody) return;

    tbody.innerHTML = list
      .map((v) => {
        const sharePct = (v.total / maxVol) * 100;
        const isSelected = state.vehicle === v.vehicle;
        return `
          <tr
            data-vehicle-row="${v.vehicle}"
            class="ola-table-row cursor-pointer ${isSelected ? 'is-selected' : ''}"
            tabindex="0"
            aria-label="Filter by ${v.vehicle}"
          >
            <td class="py-3 px-5 font-medium text-[#ededed]">
              <span class="inline-flex items-center gap-2">
                <span class="w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-[#a3e635]' : 'bg-[#85858b]'}"></span>
                <span>${v.vehicle}</span>
              </span>
            </td>
            <td class="py-3 px-4 text-right font-mono text-[#ededed]">${formatInt(v.total)}</td>
            <td class="py-3 px-4">
              <div class="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                <div class="h-full rounded-full ${isSelected ? 'bg-[#a3e635]' : 'bg-[#a1a1a6]'}" style="width: ${sharePct.toFixed(1)}%"></div>
              </div>
            </td>
            <td class="py-3 px-4 text-right font-mono text-[#4cc38a]">${v.successRate.toFixed(1)}%</td>
            <td class="py-3 px-4 text-right font-mono text-[#ededed]">${formatINR(v.value)}</td>
            <td class="py-3 px-4 text-right font-mono text-[#a1a1a6]">₹${v.avgFare.toFixed(0)}</td>
            <td class="py-3 px-5 text-right font-mono text-[#a1a1a6]">${formatInt(v.distance)} km</td>
          </tr>
        `;
      })
      .join('');

    tbody.querySelectorAll('[data-vehicle-row]').forEach((row) => {
      const handleSelect = () => {
        const vName = row.dataset.vehicleRow;
        state.vehicle = state.vehicle === vName ? 'All' : vName;
        renderAll();
      };
      row.addEventListener('click', handleSelect);
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleSelect();
        }
      });
    });
  }

  // Render Revenue Page
  function renderRevenue(slice) {
    const badge = document.getElementById('ola-rev-total-badge');
    const topMethodEl = document.getElementById('ola-rev-top-method');
    const barsEl = document.getElementById('ola-payment-bars');
    const ledgerEl = document.getElementById('ola-rev-ledger');
    const listTitleEl = document.getElementById('ola-rev-list-title');

    if (badge) badge.textContent = formatINR(slice.value);

    const payments = slice.paymentsList;
    if (payments.length && topMethodEl) {
      topMethodEl.textContent = `${payments[0].method} · ${payments[0].share.toFixed(1)}% share`;
    }

    if (barsEl) {
      const maxVal = payments.length ? payments[0].value : 1;
      barsEl.innerHTML = payments
        .map((p, idx) => {
          const widthPct = (p.value / maxVal) * 100;
          const barColor = idx === 0 ? '#a3e635' : '#85858b';
          return `
            <div>
              <div class="flex items-center justify-between text-xs mb-1.5">
                <span class="font-medium text-[#ededed]">${p.method}</span>
                <span class="font-mono ola-tabular text-[#a1a1a6]">
                  ${formatINR(p.value)} <span class="text-[#85858b]">(${p.share.toFixed(1)}% · ${formatInt(p.count)} rides)</span>
                </span>
              </div>
              <div class="w-full h-2 rounded-full bg-white/[0.06] overflow-hidden">
                <div class="h-full rounded-full ola-bar-fill" style="width: ${widthPct.toFixed(1)}%; background:${barColor}"></div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    if (ledgerEl) {
      if (state.revListMode === 'customers') {
        if (listTitleEl) listTitleEl.textContent = 'Top 5 customers';
        const rows = (cube.top_customers || []).slice(0, 5);
        ledgerEl.innerHTML = rows
          .map(
            (c, idx) => `
              <div class="py-3 flex items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                  <span class="w-5 text-xs font-mono text-[#85858b]">0${idx + 1}</span>
                  <div>
                    <div class="font-mono text-[#ededed]">${c.id}</div>
                    <div class="text-xs text-[#85858b]">${c.rides} completed rides</div>
                  </div>
                </div>
                <div class="font-mono text-[#ededed]">${formatINR(c.value)}</div>
              </div>
            `
          )
          .join('');
      } else {
        if (listTitleEl) listTitleEl.textContent = 'Top 5 Bengaluru pickup hubs';
        const rows = (cube.top_pickups || []).slice(0, 5);
        ledgerEl.innerHTML = rows
          .map(
            (p, idx) => `
              <div class="py-3 flex items-center justify-between gap-3">
                <div class="flex items-center gap-3">
                  <span class="w-5 text-xs font-mono text-[#85858b]">0${idx + 1}</span>
                  <div>
                    <div class="font-medium text-[#ededed]">${p.location}</div>
                    <div class="text-xs text-[#85858b]">${formatInt(p.total)} bookings · ${formatInt(p.success)} completed</div>
                  </div>
                </div>
                <div class="font-mono text-[#ededed]">${formatINR(p.value)}</div>
              </div>
            `
          )
          .join('');
      }
    }
  }

  // Render Cancellation Page
  function renderCancellations(slice) {
    const setText = (id, t) => {
      const el = document.getElementById(id);
      if (el) el.textContent = t;
    };

    const totalCancelled = slice.drvCancel + slice.custCancel;
    const denom = Math.max(1, slice.total);

    setText('ola-can-total', formatInt(totalCancelled));
    setText('ola-can-rate', `${slice.cancelRate.toFixed(1)}% cancel rate`);
    setText('ola-can-driver', formatInt(slice.drvCancel));
    setText('ola-can-driver-pct', `${((slice.drvCancel / denom) * 100).toFixed(1)}% of bookings`);
    setText('ola-can-cust', formatInt(slice.custCancel));
    setText('ola-can-cust-pct', `${((slice.custCancel / denom) * 100).toFixed(1)}% of bookings`);
    setText('ola-can-dnf', formatInt(slice.dnf));
    setText('ola-can-dnf-pct', `${((slice.dnf / denom) * 100).toFixed(1)}% supply gap`);

    function renderReasonList(containerId, items, barColor) {
      const el = document.getElementById(containerId);
      if (!el) return;
      const sum = items.reduce((a, b) => a + b.count, 0) || 1;
      const top = items.length ? items[0].count : 1;
      el.innerHTML = items
        .map((item) => {
          const w = (item.count / top) * 100;
          const pct = (item.count / sum) * 100;
          return `
            <div>
              <div class="flex items-center justify-between gap-3 text-xs mb-1.5">
                <span class="text-[#ededed]">${item.reason}</span>
                <span class="font-mono ola-tabular text-[#a1a1a6] shrink-0">${formatInt(item.count)} <span class="text-[#85858b]">(${pct.toFixed(1)}%)</span></span>
              </div>
              <div class="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                <div class="h-full rounded-full" style="width:${w.toFixed(1)}%; background:${barColor}"></div>
              </div>
            </div>
          `;
        })
        .join('');
    }

    renderReasonList('ola-driver-reasons', slice.drvReasonList, '#e5484d');
    renderReasonList('ola-customer-reasons', slice.custReasonList, '#d99b26');
  }

  // Render Ratings Page
  function renderRatings(slice) {
    const drvEl = document.getElementById('ola-rat-driver');
    const custEl = document.getElementById('ola-rat-cust');
    const gridEl = document.getElementById('ola-ratings-grid');

    if (drvEl) drvEl.textContent = slice.driverRating.toFixed(2);
    if (custEl) custEl.textContent = slice.customerRating.toFixed(2);

    if (gridEl) {
      gridEl.innerHTML = slice.vehiclesList
        .map((v) => {
          const drvPct = (v.driverRating / 5) * 100;
          const custPct = (v.customerRating / 5) * 100;
          const activeBorder = state.vehicle === v.vehicle ? 'border-[#a3e635]/50 bg-[#232325]' : '';
          return `
            <div class="p-4 rounded-xl bg-[#141415] border border-white/[0.08] ${activeBorder}">
              <div class="flex items-center justify-between mb-3">
                <span class="text-sm font-medium text-[#ededed]">${v.vehicle}</span>
                <span class="text-xs font-mono text-[#85858b] ola-tabular">${formatInt(v.success)} trips</span>
              </div>

              <div class="space-y-2.5 text-xs">
                <div>
                  <div class="flex justify-between mb-1">
                    <span class="text-[#a1a1a6]">Driver rating</span>
                    <span class="font-mono text-[#a3e635] ola-tabular">${v.driverRating.toFixed(2)}</span>
                  </div>
                  <div class="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div class="h-full rounded-full bg-[#a3e635]" style="width:${drvPct.toFixed(1)}%"></div>
                  </div>
                </div>

                <div>
                  <div class="flex justify-between mb-1">
                    <span class="text-[#a1a1a6]">Customer rating</span>
                    <span class="font-mono text-[#ededed] ola-tabular">${v.customerRating.toFixed(2)}</span>
                  </div>
                  <div class="w-full h-1.5 rounded-full bg-white/[0.06] overflow-hidden">
                    <div class="h-full rounded-full bg-[#ededed]" style="width:${custPct.toFixed(1)}%"></div>
                  </div>
                </div>
              </div>
            </div>
          `;
        })
        .join('');
    }
  }

  function applyPageSwitch(pageKey) {
    state.activePage = pageKey;
    tabBtns.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.olaTab === pageKey);
    });
    panels.forEach((panel) => {
      const show = panel.dataset.olaPanel === pageKey;
      panel.classList.toggle('hidden', !show);
    });
    if (viewTitle) {
      viewTitle.textContent = PAGE_TITLES[pageKey] || 'Telemetry';
    }
  }

  let isSwitchingPage = false;

  function switchPage(pageKey, withCurtain = false) {
    if (!withCurtain || !window.MotionCurtains || pageKey === state.activePage) {
      applyPageSwitch(pageKey);
      return;
    }
    if (isSwitchingPage) return;
    const canvasBody = document.getElementById('ola-canvas-body');
    if (!canvasBody) {
      applyPageSwitch(pageKey);
      return;
    }
    isSwitchingPage = true;
    window.MotionCurtains
      .curtains(() => applyPageSwitch(pageKey), {
        scope: canvasBody,
        effect: window.MotionCurtains.clipWipe({ direction: 'left' }),
        transition: [{ duration: 0.14 }, { duration: 0.2 }],
      })
      .finally(() => {
        isSwitchingPage = false;
      });
  }

  function renderAll() {
    syncControlsUI();
    const slice = computeSlice();
    renderOverall(slice);
    renderVehicles(slice);
    renderRevenue(slice);
    renderCancellations(slice);
    renderRatings(slice);
  }

  // Event bindings
  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => switchPage(btn.dataset.olaTab, true));
  });

  presetBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const r = btn.dataset.olaRange;
      if (r === 'all') {
        state.startDate = '2026-10-01';
        state.endDate = '2026-10-31';
      } else if (r === 'w1') {
        state.startDate = '2026-10-01';
        state.endDate = '2026-10-10';
      } else if (r === 'w2') {
        state.startDate = '2026-10-11';
        state.endDate = '2026-10-20';
      } else if (r === 'w3') {
        state.startDate = '2026-10-21';
        state.endDate = '2026-10-31';
      }
      renderAll();
    });
  });

  if (startSelect) {
    startSelect.addEventListener('change', () => {
      state.startDate = startSelect.value;
      if (state.startDate > state.endDate) state.endDate = state.startDate;
      renderAll();
    });
  }

  if (endSelect) {
    endSelect.addEventListener('change', () => {
      state.endDate = endSelect.value;
      if (state.endDate < state.startDate) state.startDate = state.endDate;
      renderAll();
    });
  }

  if (vehicleSelect) {
    vehicleSelect.addEventListener('change', () => {
      state.vehicle = vehicleSelect.value;
      renderAll();
    });
  }

  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      state.startDate = minDate;
      state.endDate = maxDate;
      state.vehicle = 'All';
      state.activeStatusKey = null;
      renderAll();
    });
  }

  metricBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.trendMetric = btn.dataset.olaMetric;
      metricBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      renderTrendChart(computeSlice());
    });
  });

  revListBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      state.revListMode = btn.dataset.olaRevList;
      revListBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      renderRevenue(computeSlice());
    });
  });

  // Initial render
  switchPage(state.activePage);
  renderAll();
});
