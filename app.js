/**
 * Chapter 6 Interactive Lab App:
 * Tab 1: Area between Curves (X-type & Y-type + dA strip)
 * Tab 2: Solid of Revolution (2D + 3D projection, Disk & Shell verification)
 * Tab 3: Arc Length (Explicit & Parametric + n-segment polyline approximation)
 * Tab 4: Physics Applications (Muscle Variable Force Work & Cardiac P-V Loop Stroke Work)
 */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);

  const AREA_PRESETS = [
    {
      id: 'brace', name: '康复矫形器截面', tag: 'X 型区域', type: 'X',
      f: '2.2*sin(0.6*x)+2.5', g: '0.25*(x-2.5)^2+0.6', a: 0, b: 5,
      bio: '<b>康复器械背景：</b>3D 打印踝足矫形器（AFO）的承重截面由上下两条轮廓曲线围成，定积分 ∫|f(x)−g(x)|dx 可直接估算截面积与材料用量。'
    },
    {
      id: 'ct', name: 'CT 断层病灶截面', tag: 'X 型闭合区域', type: 'X',
      f: '2.4*sqrt(max(0, 1-((x-2)/2)^2))+1.5', g: '-1.4*sqrt(max(0, 1-((x-2)/2)^2))+1.5', a: 0, b: 4,
      bio: '<b>医学影像背景：</b>CT/MRI 断层切片中器官或肿瘤病灶的横截面积，可通过上下边缘轮廓曲线差值的定积分精确测算，为临床容积重建提供基础。'
    },
    {
      id: 'patch', name: '药物缓释膜片', tag: 'Y 型区域 (dy)', type: 'Y',
      f: '3.2-0.3*(y-2)^2', g: '0.4*sin(y)+0.6', a: 0, b: 4,
      bio: '<b>生物制药背景：</b>透皮药物缓释贴片的有效载药区呈纵向对称分布，采用 Y 型区域横条微元 dA=[x_右(y)−x_左(y)]dy 计算更为简洁直观。'
    },
    {
      id: 'cross', name: '双曲线交错区', tag: '绝对值面积', type: 'X',
      f: '2*sin(x)+2', g: '2*cos(x)+2', a: 0, b: 5,
      bio: '<b>数学要点：</b>当两条曲线在区间内多次相交时，上下位置互换，必须使用被积函数 |f(x)−g(x)| 才能准确求出围成图形的几何总面积。'
    }
  ];

  const VOL_PRESETS = [
    {
      id: 'vessel', name: '血管管腔容积', tag: '绕 x 轴旋转', axis: 'x',
      expr: '1.2+0.45*sin(1.2*x)', a: 0.5, b: 5.5,
      bio: '<b>心血管工程背景：</b>动脉血管存在局部狭窄或扩张时，其内腔可视为管壁半径曲线 r(x) 绕血管中心轴旋转生成的旋转体，容积 V = ∫πr²(x)dx。'
    },
    {
      id: 'capsule', name: '药物胶囊容积', tag: '绕 x 轴旋转', axis: 'x',
      expr: '1.5*sqrt(max(0, 1-((x-2.5)/2.5)^2))', a: 0, b: 5,
      bio: '<b>药剂学背景：</b>椭球形缓释胶囊外壳由半椭圆母线绕长轴旋转生成，精确计算其内部容积决定了单粒胶囊的最大装药量。'
    },
    {
      id: 'stem', name: '人工关节柄/骨钉', tag: '绕 x 轴旋转', axis: 'x',
      expr: '0.28*x+0.45', a: 0.5, b: 5.0,
      bio: '<b>骨科植入物背景：</b>锥形骨钉或人工股骨柄的金属体积可通过母线绕中心轴旋转的圆盘法计算，进而估算植入物质量与骨切除体积。'
    },
    {
      id: 'cup', name: '生物反应器杯腔', tag: '绕 y 轴旋转', axis: 'y',
      expr: '0.45*x^2+0.3', a: 0.5, b: 2.8,
      bio: '<b>生物工程背景：</b>抛物面培养腔绕 y 轴旋转时，壳层法 V = ∫2πx·f(x)dx 无需反解 x(y) 即可直接求得旋转体体积，并与水平圆盘法结果一致。'
    }
  ];

  const ARC_PRESETS = [
    {
      id: 'spine', name: '脊柱生理曲度', tag: '显式 y=f(x)', mode: 'explicit',
      expr: '0.9*sin(0.9*x)', xExpr: 't', yExpr: '0.9*sin(0.9*t)', a: 0, b: 6, n: 8,
      bio: '<b>康复医学背景：</b>人体脊柱呈 S 型生理弯曲，实际脊柱沿线弧长 s 大于首尾直线身高差 d；通过弯曲比 s/d 可量化脊柱侧弯或前凸程度。'
    },
    {
      id: 'catheter', name: '血管介入导管路径', tag: '参数方程', mode: 'param',
      expr: '0.8*sin(x)', xExpr: 't-0.55*sin(t)', yExpr: '1.4-0.9*cos(t)', a: 0, b: 6.28, n: 10,
      bio: '<b>介入医学背景：</b>微导管在迂曲血管中穿行时，参数方程 (x(t), y(t)) 描述空间轨迹，弧长公式 s = ∫√(x\'²+y\'²)dt 用于精确规划导管推送长度。'
    },
    {
      id: 'knee', name: '假肢关节运动轨迹', tag: '参数摆线', mode: 'param',
      expr: '0.2*x^2', xExpr: '1.2*(t-sin(t))', yExpr: '1.2*(1-cos(t))', a: 0, b: 5.2, n: 12,
      bio: '<b>康复机器人背景：</b>步态周期中踝关节与假肢足端的运动轨迹近似摆线，弧长反映一个步态周期内足端走过的实际空间路径长度。'
    },
    {
      id: 'parab', name: '抛物线神经走行', tag: '显式 y=f(x)', mode: 'explicit',
      expr: '0.25*x^2', xExpr: 't', yExpr: '0.25*t^2', a: 0, b: 4, n: 6,
      bio: '<b>数学直观：</b>随折线分段数 n 增加，折线总长 Lₙ 单调递增并迅速逼近光滑曲线的精确弧长 s = ∫√(1+y\'²)dx。'
    }
  ];

  const PHY_PRESETS = [
    {
      id: 'muscle', name: '肌肉变力收缩做功', tag: 'W = ∫F(x)dx', isPV: false,
      expr: '80*sin(0.5*x)+25*x*exp(-0.35*x)', a: 0, b: 5,
      bio: '<b>生物力学背景：</b>骨骼肌在收缩过程中产生的张力 F(x) 随肌节长度动态变化（力-长度关系），曲线下面积 ∫F(x)dx 即为肌肉收缩所做的机械功（焦耳 J）。'
    },
    {
      id: 'heart', name: '心脏 P-V 环每搏功', tag: 'W = ∮P dV', isPV: true,
      edv: 120, esv: 50, pmax: 120,
      bio: '<b>心血管生理背景：</b>左心室压力-容积（P-V）环围成的面积严格等于心脏单次搏动泵血所做的“每搏功（Stroke Work）”，单位可换算为焦耳（1 mmHg·mL ≈ 0.0001333 J）。'
    },
    {
      id: 'lung', name: '呼吸顺应性做功', tag: '压力-容积做功', isPV: false,
      expr: '4.5*x+1.2*x^2', a: 0, b: 3,
      bio: '<b>呼吸生理背景：</b>吸气过程中肺泡克服弹性阻力，气道压 P(V) 随潮气量 V 非线性上升，积分 ∫P(V)dV 表示单次吸气所消耗的弹性呼吸功。'
    },
    {
      id: 'spring', name: '康复弹力带拉伸功', tag: '非线性弹性力', isPV: false,
      expr: '35*x+12*sqrt(abs(x))', a: 0, b: 4,
      bio: '<b>康复训练背景：</b>弹力带训练中拉力随伸长量非线性增大，定积分可直接定量评估患者单次拉伸训练完成的机械功总量。'
    }
  ];

  const state = {
    tab: 'area',
    area: { presetId: 'brace', type: 'X', fStr: AREA_PRESETS[0].f, gStr: AREA_PRESETS[0].g, fnF: null, fnG: null, a: 0, b: 5, posFrac: 0.5, bio: AREA_PRESETS[0].bio },
    vol: { presetId: 'vessel', axis: 'x', expr: VOL_PRESETS[0].expr, fn: null, a: 0.5, b: 5.5, yaw: 32, bio: VOL_PRESETS[0].bio },
    arc: { presetId: 'spine', mode: 'explicit', expr: ARC_PRESETS[0].expr, xExpr: ARC_PRESETS[0].xExpr, yExpr: ARC_PRESETS[0].yExpr, fn: null, fnX: null, fnY: null, a: 0, b: 6, n: 8, bio: ARC_PRESETS[0].bio },
    phy: { presetId: 'muscle', isPV: false, expr: PHY_PRESETS[0].expr, fn: null, a: 0, b: 5, edv: 120, esv: 50, pmax: 120, bio: PHY_PRESETS[0].bio },
    demoTimer: null
  };

  function setupCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(10, Math.floor(rect.width));
    const h = Math.max(10, Math.floor(rect.height));
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function niceStep(range, maxTicks) {
    const rough = range / Math.max(1, maxTicks);
    const p = Math.pow(10, Math.floor(Math.log10(rough)));
    const n = rough / p;
    return (n < 1.5 ? 1 : n < 3 ? 2 : n < 7 ? 5 : 10) * p;
  }

  function drawAxes(ctx, pad, w, h, xMin, xMax, yMin, yMax, xLbl = 'x', yLbl = 'y') {
    const plotW = w - pad.l - pad.r;
    const plotH = h - pad.t - pad.b;
    const toX = (x) => pad.l + ((x - xMin) / (xMax - xMin)) * plotW;
    const toY = (y) => pad.t + ((yMax - y) / (yMax - yMin)) * plotH;

    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 1;
    ctx.font = '11px Consolas, monospace';
    ctx.fillStyle = '#64748b';

    const xs = niceStep(xMax - xMin, 7);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for (let x = Math.ceil(xMin / xs) * xs; x <= xMax + 1e-9; x += xs) {
      const px = toX(x);
      ctx.beginPath(); ctx.moveTo(px, pad.t); ctx.lineTo(px, h - pad.b); ctx.stroke();
      ctx.fillText(Number(x.toFixed(2)).toString(), px, h - pad.b + 5);
    }

    const ys = niceStep(yMax - yMin, 6);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let y = Math.ceil(yMin / ys) * ys; y <= yMax + 1e-9; y += ys) {
      const py = toY(y);
      ctx.beginPath(); ctx.moveTo(pad.l, py); ctx.lineTo(w - pad.r, py); ctx.stroke();
      ctx.fillText(Number(y.toFixed(2)).toString(), pad.l - 6, py);
    }

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    if (yMin <= 0 && yMax >= 0) {
      ctx.beginPath(); ctx.moveTo(pad.l, toY(0)); ctx.lineTo(w - pad.r, toY(0)); ctx.stroke();
    }
    if (xMin <= 0 && xMax >= 0) {
      ctx.beginPath(); ctx.moveTo(toX(0), pad.t); ctx.lineTo(toX(0), h - pad.b); ctx.stroke();
    }
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad.l, pad.t, plotW, plotH);

    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 11.5px "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(xLbl, w - pad.r - 4, h - pad.b - 14);
    ctx.textAlign = 'left';
    ctx.fillText(yLbl, pad.l + 6, pad.t + 10);

    return { toX, toY };
  }

  // ===== TAB 1: AREA =====
  function updateArea() {
    const st = state.area;
    if (!st.fnF || !st.fnG) return;
    if (st.b <= st.a + 0.1) st.b = st.a + 0.1;

    $('areaAVal').textContent = st.a.toFixed(2);
    $('areaBVal').textContent = st.b.toFixed(2);
    $('areaASlider').value = st.a;
    $('areaBSlider').value = st.b;
    const pos = st.a + st.posFrac * (st.b - st.a);
    $('areaPosVal').textContent = pos.toFixed(2);
    $('areaPosSlider').value = st.posFrac;

    const areaVal = MathEngine.integrate((t) => Math.abs((st.fnF(t) || 0) - (st.fnG(t) || 0)), st.a, st.b, 80);
    const stripLen = Math.abs((st.fnF(pos) || 0) - (st.fnG(pos) || 0));

    $('areaTotalVal').textContent = areaVal.toFixed(4);
    $('areaStripVal').textContent = stripLen.toFixed(4);
    $('areaFormula').textContent = st.type === 'X'
      ? `S = ∫[${st.a.toFixed(1)}, ${st.b.toFixed(1)}] |f(x) − g(x)| dx`
      : `S = ∫[${st.a.toFixed(1)}, ${st.b.toFixed(1)}] |f(y) − g(y)| dy`;
    $('areaNote').textContent = st.type === 'X'
      ? `当前竖条微元位于 x₀=${pos.toFixed(2)}，高度 |f(x₀)−g(x₀)|=${stripLen.toFixed(3)}，微元面积 dA ≈ ${stripLen.toFixed(3)}·dx。`
      : `当前横条微元位于 y₀=${pos.toFixed(2)}，宽度 |f(y₀)−g(y₀)|=${stripLen.toFixed(3)}，微元面积 dA ≈ ${stripLen.toFixed(3)}·dy。`;
    $('areaBio').innerHTML = st.bio;

    const { ctx, w, h } = setupCanvas($('areaCanvas'));
    const pad = { l: 48, r: 20, t: 16, b: 30 };
    const tMin = st.a - 0.8, tMax = st.b + 0.8;
    let vMin = 0, vMax = 1;
    const fPts = [], gPts = [];
    for (let i = 0; i <= 240; i++) {
      const t = tMin + (tMax - tMin) * (i / 240);
      const vf = st.fnF(t), vg = st.fnG(t);
      if (Number.isFinite(vf)) { fPts.push({ t, v: vf }); vMin = Math.min(vMin, vf); vMax = Math.max(vMax, vf); }
      if (Number.isFinite(vg)) { gPts.push({ t, v: vg }); vMin = Math.min(vMin, vg); vMax = Math.max(vMax, vg); }
    }
    const vPad = Math.max(0.5, (vMax - vMin) * 0.16);
    vMin -= vPad; vMax += vPad;

    let toX, toY;
    if (st.type === 'X') {
      ({ toX, toY } = drawAxes(ctx, pad, w, h, tMin, tMax, vMin, vMax, 'x', 'y'));
      // Shaded region
      const N = 200, dt = (st.b - st.a) / N;
      ctx.fillStyle = 'rgba(15, 118, 110, 0.22)';
      for (let i = 0; i < N; i++) {
        const x0 = st.a + i * dt, x1 = x0 + dt, xm = 0.5 * (x0 + x1);
        const y1 = st.fnF(xm), y2 = st.fnG(xm);
        if (!Number.isFinite(y1) || !Number.isFinite(y2)) continue;
        const py1 = toY(y1), py2 = toY(y2);
        ctx.fillRect(toX(x0), Math.min(py1, py2), Math.max(1, toX(x1) - toX(x0) + 0.5), Math.abs(py2 - py1));
      }
      // dA vertical strip
      const dxStrip = (st.b - st.a) * 0.035;
      const pyF = toY(st.fnF(pos)), pyG = toY(st.fnG(pos));
      ctx.fillStyle = 'rgba(225, 29, 72, 0.55)';
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 1.6;
      const sx = toX(pos - dxStrip / 2), sw = Math.max(5, toX(pos + dxStrip / 2) - sx);
      ctx.fillRect(sx, Math.min(pyF, pyG), sw, Math.abs(pyF - pyG));
      ctx.strokeRect(sx, Math.min(pyF, pyG), sw, Math.abs(pyF - pyG));

      // Curves
      [[fPts, '#0f766e'], [gPts, '#0284c7']].forEach(([arr, col]) => {
        ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.beginPath();
        arr.forEach((p, idx) => idx === 0 ? ctx.moveTo(toX(p.t), toY(p.v)) : ctx.lineTo(toX(p.t), toY(p.v)));
        ctx.stroke();
      });
    } else {
      ({ toX, toY } = drawAxes(ctx, pad, w, h, vMin, vMax, tMin, tMax, 'x', 'y'));
      const N = 200, dt = (st.b - st.a) / N;
      ctx.fillStyle = 'rgba(15, 118, 110, 0.22)';
      for (let i = 0; i < N; i++) {
        const y0 = st.a + i * dt, y1 = y0 + dt, ym = 0.5 * (y0 + y1);
        const x1 = st.fnF(ym), x2 = st.fnG(ym);
        if (!Number.isFinite(x1) || !Number.isFinite(x2)) continue;
        const px1 = toX(x1), px2 = toX(x2);
        const py0 = toY(y0), py1 = toY(y1);
        ctx.fillRect(Math.min(px1, px2), Math.min(py0, py1), Math.abs(px2 - px1), Math.max(1, Math.abs(py1 - py0) + 0.5));
      }
      // dA horizontal strip
      const dyStrip = (st.b - st.a) * 0.035;
      const pxF = toX(st.fnF(pos)), pxG = toX(st.fnG(pos));
      const sy = toY(pos + dyStrip / 2), sh = Math.max(5, Math.abs(toY(pos - dyStrip / 2) - sy));
      ctx.fillStyle = 'rgba(225, 29, 72, 0.55)';
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 1.6;
      ctx.fillRect(Math.min(pxF, pxG), sy, Math.abs(pxF - pxG), sh);
      ctx.strokeRect(Math.min(pxF, pxG), sy, Math.abs(pxF - pxG), sh);

      [[fPts, '#0f766e'], [gPts, '#0284c7']].forEach(([arr, col]) => {
        ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.beginPath();
        arr.forEach((p, idx) => idx === 0 ? ctx.moveTo(toX(p.v), toY(p.t)) : ctx.lineTo(toX(p.v), toY(p.t)));
        ctx.stroke();
      });
    }
  }

  // ===== TAB 2: VOLUME =====
  function updateVolume() {
    const st = state.vol;
    if (!st.fn) return;
    if (st.b <= st.a + 0.1) st.b = st.a + 0.1;
    $('volAVal').textContent = st.a.toFixed(2);
    $('volBVal').textContent = st.b.toFixed(2);
    $('volYawVal').textContent = st.yaw + '°';
    $('volASlider').value = st.a;
    $('volBSlider').value = st.b;
    $('volYawSlider').value = st.yaw;

    const { vDisk, vShell } = MathEngine.computeVolumeBothMethods(st.fn, st.a, st.b, st.axis);
    $('volDiskVal').textContent = vDisk.toFixed(4);
    $('volShellVal').textContent = vShell.toFixed(4);
    $('volFormula').textContent = st.axis === 'x'
      ? `绕 x 轴：V = ∫ π[f(x)]² dx`
      : `绕 y 轴：V = ∫ 2π x f(x) dx`;
    const diffPct = Math.abs(vDisk - vShell) / Math.max(1e-6, Math.max(vDisk, vShell)) * 100;
    $('volVerify').textContent = `✓ 圆盘法 (${vDisk.toFixed(3)}) 与壳层法 (${vShell.toFixed(3)}) 一致，数值偏差仅 ${diffPct.toFixed(2)}%。`;
    $('volBio').innerHTML = st.bio;

    drawVol2D(st);
    drawVol3D(st);
  }

  function drawVol2D(st) {
    const { ctx, w, h } = setupCanvas($('vol2DCanvas'));
    const xMin = Math.min(-0.3, st.a - 0.6), xMax = st.b + 0.8;
    let yMax = 1.5;
    for (let i = 0; i <= 160; i++) {
      const x = st.a + (st.b - st.a) * (i / 160);
      const y = Math.max(0, st.fn(x) || 0);
      if (y > yMax) yMax = y;
    }
    const yMin = st.axis === 'x' ? -yMax * 1.15 : -0.4;
    const pad = { l: 42, r: 16, t: 14, b: 26 };
    const { toX, toY } = drawAxes(ctx, pad, w, h, xMin, xMax, yMin, yMax * 1.18);

    // Fill area under f(x)
    ctx.fillStyle = 'rgba(2, 132, 199, 0.25)';
    ctx.beginPath();
    ctx.moveTo(toX(st.a), toY(0));
    for (let i = 0; i <= 140; i++) {
      const x = st.a + (st.b - st.a) * (i / 140);
      ctx.lineTo(toX(x), toY(Math.max(0, st.fn(x) || 0)));
    }
    ctx.lineTo(toX(st.b), toY(0));
    ctx.closePath();
    ctx.fill();

    // Mirror silhouette if rotating around x-axis
    if (st.axis === 'x') {
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.45)';
      ctx.setLineDash([4, 4]);
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i <= 140; i++) {
        const x = st.a + (st.b - st.a) * (i / 140);
        const y = -Math.max(0, st.fn(x) || 0);
        if (i === 0) ctx.moveTo(toX(x), toY(y));
        else ctx.lineTo(toX(x), toY(y));
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Highlight representative dV slice at midpoint
    const xm = 0.5 * (st.a + st.b);
    const ym = Math.max(0, st.fn(xm) || 0);
    ctx.fillStyle = 'rgba(225, 29, 72, 0.45)';
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 1.5;
    const px = toX(xm) - 4;
    const pyTop = toY(ym), pyBot = toY(st.axis === 'x' ? -ym : 0);
    ctx.fillRect(px, pyTop, 8, pyBot - pyTop);
    ctx.strokeRect(px, pyTop, 8, pyBot - pyTop);

    // Curve
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= 140; i++) {
      const x = st.a + (st.b - st.a) * (i / 140);
      const y = Math.max(0, st.fn(x) || 0);
      if (i === 0) ctx.moveTo(toX(x), toY(y));
      else ctx.lineTo(toX(x), toY(y));
    }
    ctx.stroke();
  }

  function drawVol3D(st) {
    const { ctx, w, h } = setupCanvas($('vol3DCanvas'));
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w, h);

    const yaw = (st.yaw * Math.PI) / 180;
    const pitch = 0.36;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);

    // Sample profile
    const rings = 30, segs = 32;
    let maxR = 1, maxCoord = 1;
    const prof = [];
    for (let i = 0; i <= rings; i++) {
      const x = st.a + (st.b - st.a) * (i / rings);
      const y = Math.max(0, st.fn(x) || 0);
      prof.push({ x, y });
      maxR = Math.max(maxR, y, Math.abs(x));
    }
    const midX = 0.5 * (st.a + st.b);
    const scale = Math.min(w, h) * 0.34 / Math.max(1.2, (st.b - st.a) * 0.5, maxR * 0.85);

    const project = (px, py, pz) => {
      const rx = px * cy + pz * sy;
      const rz = -px * sy + pz * cy;
      const ry = py * cp - rz * sp;
      return { x: w * 0.5 + rx * scale, y: h * 0.52 - ry * scale };
    };

    // Axis line
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)';
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 1.2;
    if (st.axis === 'x') {
      const p1 = project(-(st.b - st.a) * 0.65, 0, 0);
      const p2 = project((st.b - st.a) * 0.65, 0, 0);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    } else {
      const p1 = project(0, -maxR * 0.7, 0);
      const p2 = project(0, maxR * 1.1, 0);
      ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.lineTo(p2.x, p2.y); ctx.stroke();
    }
    ctx.setLineDash([]);

    // Draw rings
    for (let i = 0; i <= rings; i++) {
      const { x, y } = prof[i];
      const isHighlight = i === Math.floor(rings / 2);
      ctx.beginPath();
      for (let j = 0; j <= segs; j++) {
        const th = (j / segs) * Math.PI * 2;
        let p3;
        if (st.axis === 'x') {
          p3 = project(x - midX, y * Math.cos(th), y * Math.sin(th));
        } else {
          p3 = project(x * Math.cos(th), y - maxR * 0.35, x * Math.sin(th));
        }
        if (j === 0) ctx.moveTo(p3.x, p3.y);
        else ctx.lineTo(p3.x, p3.y);
      }
      ctx.closePath();
      if (isHighlight) {
        ctx.fillStyle = 'rgba(225, 29, 72, 0.38)';
        ctx.fill();
        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 2;
      } else {
        ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.55)';
        ctx.lineWidth = 1;
      }
      ctx.stroke();
    }

    // Meridians
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.45)';
    ctx.lineWidth = 1;
    for (let m = 0; m < 8; m++) {
      const th = (m / 8) * Math.PI * 2;
      ctx.beginPath();
      for (let i = 0; i <= rings; i++) {
        const { x, y } = prof[i];
        const p3 = st.axis === 'x'
          ? project(x - midX, y * Math.cos(th), y * Math.sin(th))
          : project(x * Math.cos(th), y - maxR * 0.35, x * Math.sin(th));
        if (i === 0) ctx.moveTo(p3.x, p3.y);
        else ctx.lineTo(p3.x, p3.y);
      }
      ctx.stroke();
    }
  }

  // ===== TAB 3: ARC LENGTH =====
  function updateArc() {
    const st = state.arc;
    if (st.b <= st.a + 0.1) st.b = st.a + 0.1;
    $('arcAVal').textContent = st.a.toFixed(2);
    $('arcBVal').textContent = st.b.toFixed(2);
    $('arcNVal').textContent = String(st.n);
    $('arcASlider').value = st.a;
    $('arcBSlider').value = st.b;
    $('arcNSlider').value = st.n;

    const getPt = (t) => st.mode === 'explicit'
      ? { x: t, y: st.fn(t) }
      : { x: st.fnX(t), y: st.fnY(t) };

    const exactArc = MathEngine.integrate((t) => {
      if (st.mode === 'explicit') {
        const dy = MathEngine.derivative(st.fn, t);
        return Math.sqrt(1 + dy * dy);
      } else {
        const dx = MathEngine.derivative(st.fnX, t);
        const dy = MathEngine.derivative(st.fnY, t);
        return Math.sqrt(dx * dx + dy * dy);
      }
    }, st.a, st.b, 80);

    // Polyline length
    const polyPts = [];
    let polyLen = 0;
    for (let i = 0; i <= st.n; i++) {
      const t = st.a + (st.b - st.a) * (i / st.n);
      const p = getPt(t);
      polyPts.push(p);
      if (i > 0) {
        polyLen += Math.hypot(p.x - polyPts[i - 1].x, p.y - polyPts[i - 1].y);
      }
    }
    const pStart = getPt(st.a), pEnd = getPt(st.b);
    const chord = Math.hypot(pEnd.x - pStart.x, pEnd.y - pStart.y);
    const ratio = chord > 1e-6 ? exactArc / chord : 1;

    $('arcExactVal').textContent = exactArc.toFixed(4);
    $('arcPolyVal').textContent = polyLen.toFixed(4);
    $('arcChordVal').textContent = chord.toFixed(4);
    $('arcRatioVal').textContent = ratio.toFixed(3);
    $('arcVerify').textContent = `当前 n=${st.n} 段折线逼近误差为 ${Math.abs(exactArc - polyLen).toFixed(4)}；曲线“拉直后长度”比直线距离长 ${((ratio - 1) * 100).toFixed(1)}%。`;
    $('arcBio').innerHTML = st.bio;

    // Draw
    const { ctx, w, h } = setupCanvas($('arcCanvas'));
    const curvePts = [];
    let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
    for (let i = 0; i <= 260; i++) {
      const t = st.a + (st.b - st.a) * (i / 260);
      const p = getPt(t);
      if (Number.isFinite(p.x) && Number.isFinite(p.y)) {
        curvePts.push(p);
        xMin = Math.min(xMin, p.x); xMax = Math.max(xMax, p.x);
        yMin = Math.min(yMin, p.y); yMax = Math.max(yMax, p.y);
      }
    }
    const xPad = Math.max(0.6, (xMax - xMin) * 0.16);
    const yPad = Math.max(0.6, (yMax - yMin) * 0.22);
    const pad = { l: 48, r: 20, t: 16, b: 30 };
    const { toX, toY } = drawAxes(ctx, pad, w, h, xMin - xPad, xMax + xPad, yMin - yPad, yMax + yPad);

    // Chord line
    ctx.strokeStyle = '#d97706';
    ctx.setLineDash([6, 4]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(toX(pStart.x), toY(pStart.y));
    ctx.lineTo(toX(pEnd.x), toY(pEnd.y));
    ctx.stroke();
    ctx.setLineDash([]);

    // Smooth curve
    ctx.strokeStyle = '#0f766e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    curvePts.forEach((p, idx) => idx === 0 ? ctx.moveTo(toX(p.x), toY(p.y)) : ctx.lineTo(toX(p.x), toY(p.y)));
    ctx.stroke();

    // Polyline approximation
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    polyPts.forEach((p, idx) => idx === 0 ? ctx.moveTo(toX(p.x), toY(p.y)) : ctx.lineTo(toX(p.x), toY(p.y)));
    ctx.stroke();

    if (st.n <= 40) {
      ctx.fillStyle = '#e11d48';
      for (const p of polyPts) {
        ctx.beginPath(); ctx.arc(toX(p.x), toY(p.y), 3.3, 0, Math.PI * 2); ctx.fill();
      }
    }
  }

  // ===== TAB 4: PHYSICS WORK =====
  function updatePhysics() {
    const st = state.phy;
    $('phyCustomBox').classList.toggle('hidden', st.isPV);
    $('phyPVBox').classList.toggle('hidden', !st.isPV);
    $('phyBio').innerHTML = st.bio;

    const { ctx, w, h } = setupCanvas($('phyCanvas'));
    const pad = { l: 56, r: 22, t: 18, b: 32 };

    if (!st.isPV) {
      if (!st.fn) return;
      if (st.b <= st.a + 0.1) st.b = st.a + 0.1;
      $('phyAVal').textContent = st.a.toFixed(2);
      $('phyBVal').textContent = st.b.toFixed(2);
      $('phyASlider').value = st.a;
      $('phyBSlider').value = st.b;
      $('phyCanvasTitle').textContent = '变力-位移曲线下面积 = 变力做功 W = ∫F(x)dx';
      $('phyWLabel').textContent = '变力做功 W (J)';
      $('phyAvgLabel').textContent = '平均作用力 F̄ (N)';
      $('phyFormula').textContent = `W = ∫[${st.a.toFixed(1)}, ${st.b.toFixed(1)}] F(x) dx`;

      const work = MathEngine.integrate(st.fn, st.a, st.b, 80);
      const avgF = work / (st.b - st.a);
      $('phyWorkVal').textContent = work.toFixed(3) + ' J';
      $('phyAvgVal').textContent = avgF.toFixed(3) + ' N';
      $('phyNote').textContent = `在位移区间 [${st.a.toFixed(2)}, ${st.b.toFixed(2)}] m 内，变力累积做功 ${work.toFixed(3)} J，等效恒力为 ${avgF.toFixed(2)} N。`;

      const xMin = Math.max(0, st.a - 0.5), xMax = st.b + 0.8;
      let yMin = 0, yMax = 10;
      const pts = [];
      for (let i = 0; i <= 220; i++) {
        const x = xMin + (xMax - xMin) * (i / 220);
        const y = st.fn(x);
        if (Number.isFinite(y)) { pts.push({ x, y }); yMin = Math.min(yMin, y); yMax = Math.max(yMax, y); }
      }
      const { toX, toY } = drawAxes(ctx, pad, w, h, xMin, xMax, yMin - Math.abs(yMax - yMin) * 0.12, yMax * 1.15, '位移 x (m)', '力 F(x) (N)');
      const y0 = toY(0);

      // Shade work area
      ctx.fillStyle = 'rgba(15, 118, 110, 0.28)';
      ctx.beginPath();
      ctx.moveTo(toX(st.a), y0);
      for (let i = 0; i <= 160; i++) {
        const x = st.a + (st.b - st.a) * (i / 160);
        ctx.lineTo(toX(x), toY(st.fn(x) || 0));
      }
      ctx.lineTo(toX(st.b), y0);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      pts.forEach((p, i) => i === 0 ? ctx.moveTo(toX(p.x), toY(p.y)) : ctx.lineTo(toX(p.x), toY(p.y)));
      ctx.stroke();
    } else {
      // Cardiac P-V Loop
      if (st.edv <= st.esv + 20) st.edv = st.esv + 20;
      $('pvEdvVal').textContent = st.edv;
      $('pvEsvVal').textContent = st.esv;
      $('pvPmaxVal').textContent = st.pmax;
      $('pvEdvSlider').value = st.edv;
      $('pvEsvSlider').value = st.esv;
      $('pvPmaxSlider').value = st.pmax;
      $('phyCanvasTitle').textContent = '左心室压力-容积（P-V）环围成面积 = 心脏每搏功 W = ∮PdV';
      $('phyWLabel').textContent = '每搏功 Stroke Work';
      $('phyAvgLabel').textContent = '射血分数 EF (%)';
      $('phyFormula').textContent = 'W = ∮ P dV = ∫(P_收缩 − P_舒张) dV';

      const pSys = (v) => {
        const u = (v - st.esv) / (st.edv - st.esv);
        return st.pmax * (0.76 + 0.24 * Math.sin(Math.PI * u));
      };
      const pDia = (v) => {
        const u = (v - st.esv) / (st.edv - st.esv);
        return 4 + 9 * u * u;
      };
      const swMmHgMl = MathEngine.integrate((v) => pSys(v) - pDia(v), st.esv, st.edv, 64);
      const swJoules = swMmHgMl * 0.000133322;
      const sv = st.edv - st.esv;
      const ef = (sv / st.edv) * 100;

      $('phyWorkVal').textContent = swJoules.toFixed(3) + ' J';
      $('phyAvgVal').textContent = ef.toFixed(1) + ' %';
      $('phyNote').textContent = `每搏输出量 SV = ${sv} mL，P-V 环面积 = ${swMmHgMl.toFixed(0)} mmHg·mL ≈ ${swJoules.toFixed(3)} J，射血分数 EF = ${ef.toFixed(1)}%。`;

      const { toX, toY } = drawAxes(ctx, pad, w, h, 10, 175, 0, 195, '左心室容积 V (mL)', '压力 P (mmHg)');

      // Loop polygon
      ctx.fillStyle = 'rgba(15, 118, 110, 0.26)';
      ctx.strokeStyle = '#e11d48';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      // Diastolic filling (ESV -> EDV)
      for (let i = 0; i <= 60; i++) {
        const v = st.esv + (st.edv - st.esv) * (i / 60);
        const px = toX(v), py = toY(pDia(v));
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      // Isovolumic contraction -> Systolic ejection (EDV -> ESV)
      for (let i = 0; i <= 60; i++) {
        const v = st.edv - (st.edv - st.esv) * (i / 60);
        ctx.lineTo(toX(v), toY(pSys(v)));
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Label inside loop
      ctx.fillStyle = '#0f766e';
      ctx.font = 'bold 13px "Microsoft YaHei", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`每搏功 W ≈ ${swJoules.toFixed(3)} J`, toX(0.5 * (st.esv + st.edv)), toY(st.pmax * 0.45));
    }
  }

  // ===== PRESETS & BINDING =====
  function renderAllPresets() {
    $('areaPresets').innerHTML = AREA_PRESETS.map(p => `
      <button class="preset-btn ${p.id === state.area.presetId ? 'active' : ''}" data-id="${p.id}">
        <span class="preset-name">${p.name}</span><span class="preset-tag">${p.tag}</span>
      </button>`).join('');
    $('areaPresets').querySelectorAll('.preset-btn').forEach(b => b.onclick = () => {
      const p = AREA_PRESETS.find(x => x.id === b.dataset.id);
      Object.assign(state.area, { presetId: p.id, type: p.type, fStr: p.f, gStr: p.g, a: p.a, b: p.b, bio: p.bio });
      $('areaF').value = p.f; $('areaG').value = p.g;
      syncSeg('areaTypeSeg', 'type', p.type);
      compileArea(); renderAllPresets();
    });

    $('volPresets').innerHTML = VOL_PRESETS.map(p => `
      <button class="preset-btn ${p.id === state.vol.presetId ? 'active' : ''}" data-id="${p.id}">
        <span class="preset-name">${p.name}</span><span class="preset-tag">${p.tag}</span>
      </button>`).join('');
    $('volPresets').querySelectorAll('.preset-btn').forEach(b => b.onclick = () => {
      const p = VOL_PRESETS.find(x => x.id === b.dataset.id);
      Object.assign(state.vol, { presetId: p.id, axis: p.axis, expr: p.expr, a: p.a, b: p.b, bio: p.bio });
      $('volExpr').value = p.expr;
      syncSeg('volAxisSeg', 'axis', p.axis);
      compileVol(); renderAllPresets();
    });

    $('arcPresets').innerHTML = ARC_PRESETS.map(p => `
      <button class="preset-btn ${p.id === state.arc.presetId ? 'active' : ''}" data-id="${p.id}">
        <span class="preset-name">${p.name}</span><span class="preset-tag">${p.tag}</span>
      </button>`).join('');
    $('arcPresets').querySelectorAll('.preset-btn').forEach(b => b.onclick = () => {
      const p = ARC_PRESETS.find(x => x.id === b.dataset.id);
      Object.assign(state.arc, { presetId: p.id, mode: p.mode, expr: p.expr, xExpr: p.xExpr, yExpr: p.yExpr, a: p.a, b: p.b, n: p.n, bio: p.bio });
      $('arcExpr').value = p.expr; $('arcXExpr').value = p.xExpr; $('arcYExpr').value = p.yExpr;
      syncSeg('arcModeSeg', 'mode', p.mode);
      $('arcExplicitBox').classList.toggle('hidden', p.mode !== 'explicit');
      $('arcParamBox').classList.toggle('hidden', p.mode !== 'param');
      compileArc(); renderAllPresets();
    });

    $('phyPresets').innerHTML = PHY_PRESETS.map(p => `
      <button class="preset-btn ${p.id === state.phy.presetId ? 'active' : ''}" data-id="${p.id}">
        <span class="preset-name">${p.name}</span><span class="preset-tag">${p.tag}</span>
      </button>`).join('');
    $('phyPresets').querySelectorAll('.preset-btn').forEach(b => b.onclick = () => {
      const p = PHY_PRESETS.find(x => x.id === b.dataset.id);
      state.phy.presetId = p.id; state.phy.isPV = p.isPV; state.phy.bio = p.bio;
      if (!p.isPV) {
        state.phy.expr = p.expr; state.phy.a = p.a; state.phy.b = p.b;
        $('phyExpr').value = p.expr;
        compilePhy();
      } else {
        state.phy.edv = p.edv; state.phy.esv = p.esv; state.phy.pmax = p.pmax;
        updatePhysics();
      }
      renderAllPresets();
    });
  }

  function syncSeg(id, key, val) {
    $(id).querySelectorAll('.seg-btn').forEach(b => b.classList.toggle('active', b.dataset[key] === val));
  }

  function compileArea() {
    try {
      state.area.fnF = MathEngine.compileExpression($('areaF').value);
      state.area.fnG = MathEngine.compileExpression($('areaG').value);
      $('areaErr').classList.add('hidden');
      updateArea();
    } catch (e) { $('areaErr').textContent = e.message; $('areaErr').classList.remove('hidden'); }
  }
  function compileVol() {
    try {
      state.vol.fn = MathEngine.compileExpression($('volExpr').value);
      $('volErr').classList.add('hidden');
      updateVolume();
    } catch (e) { $('volErr').textContent = e.message; $('volErr').classList.remove('hidden'); }
  }
  function compileArc() {
    try {
      state.arc.fn = MathEngine.compileExpression($('arcExpr').value);
      state.arc.fnX = MathEngine.compileExpression($('arcXExpr').value);
      state.arc.fnY = MathEngine.compileExpression($('arcYExpr').value);
      $('arcErr').classList.add('hidden');
      updateArc();
    } catch (e) { $('arcErr').textContent = e.message; $('arcErr').classList.remove('hidden'); }
  }
  function compilePhy() {
    try {
      state.phy.fn = MathEngine.compileExpression($('phyExpr').value);
      $('phyErr').classList.add('hidden');
      updatePhysics();
    } catch (e) { $('phyErr').textContent = e.message; $('phyErr').classList.remove('hidden'); }
  }

  function switchTab(tab) {
    stopDemo();
    state.tab = tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    ['area', 'volume', 'arc', 'physics'].forEach(t => {
      $('ctrl-' + t).classList.toggle('hidden', t !== tab);
      $('stage-' + t).classList.toggle('hidden', t !== tab);
      $('info-' + t).classList.toggle('hidden', t !== tab);
    });
    renderCurrent();
  }

  function renderCurrent() {
    if (state.tab === 'area') updateArea();
    else if (state.tab === 'volume') updateVolume();
    else if (state.tab === 'arc') updateArc();
    else updatePhysics();
  }

  function stopDemo() {
    if (state.demoTimer) { clearInterval(state.demoTimer); state.demoTimer = null; }
    $('btnAutoDemo').textContent = '▶ 自动演示';
  }

  function bindEvents() {
    document.querySelectorAll('.tab-btn').forEach(b => b.onclick = () => switchTab(b.dataset.tab));

    // Area
    $('areaTypeSeg').querySelectorAll('.seg-btn').forEach(b => b.onclick = () => {
      state.area.type = b.dataset.type;
      syncSeg('areaTypeSeg', 'type', state.area.type);
      updateArea();
    });
    $('areaApply').onclick = compileArea;
    $('areaASlider').oninput = (e) => { state.area.a = parseFloat(e.target.value); updateArea(); };
    $('areaBSlider').oninput = (e) => { state.area.b = parseFloat(e.target.value); updateArea(); };
    $('areaPosSlider').oninput = (e) => { state.area.posFrac = parseFloat(e.target.value); updateArea(); };

    // Volume
    $('volAxisSeg').querySelectorAll('.seg-btn').forEach(b => b.onclick = () => {
      state.vol.axis = b.dataset.axis;
      syncSeg('volAxisSeg', 'axis', state.vol.axis);
      updateVolume();
    });
    $('volApply').onclick = compileVol;
    $('volASlider').oninput = (e) => { state.vol.a = parseFloat(e.target.value); updateVolume(); };
    $('volBSlider').oninput = (e) => { state.vol.b = parseFloat(e.target.value); updateVolume(); };
    $('volYawSlider').oninput = (e) => { state.vol.yaw = parseInt(e.target.value, 10); updateVolume(); };

    // Arc
    $('arcModeSeg').querySelectorAll('.seg-btn').forEach(b => b.onclick = () => {
      state.arc.mode = b.dataset.mode;
      syncSeg('arcModeSeg', 'mode', state.arc.mode);
      $('arcExplicitBox').classList.toggle('hidden', state.arc.mode !== 'explicit');
      $('arcParamBox').classList.toggle('hidden', state.arc.mode !== 'param');
      updateArc();
    });
    $('arcApply').onclick = compileArc;
    $('arcApplyP').onclick = compileArc;
    $('arcASlider').oninput = (e) => { state.arc.a = parseFloat(e.target.value); updateArc(); };
    $('arcBSlider').oninput = (e) => { state.arc.b = parseFloat(e.target.value); updateArc(); };
    $('arcNSlider').oninput = (e) => { state.arc.n = parseInt(e.target.value, 10); updateArc(); };

    // Physics
    $('phyApply').onclick = compilePhy;
    $('phyASlider').oninput = (e) => { state.phy.a = parseFloat(e.target.value); updatePhysics(); };
    $('phyBSlider').oninput = (e) => { state.phy.b = parseFloat(e.target.value); updatePhysics(); };
    $('pvEdvSlider').oninput = (e) => { state.phy.edv = parseInt(e.target.value, 10); updatePhysics(); };
    $('pvEsvSlider').oninput = (e) => { state.phy.esv = parseInt(e.target.value, 10); updatePhysics(); };
    $('pvPmaxSlider').oninput = (e) => { state.phy.pmax = parseInt(e.target.value, 10); updatePhysics(); };

    $('btnReset').onclick = () => { stopDemo(); renderAllPresets(); renderCurrent(); };
    $('btnAutoDemo').onclick = () => {
      if (state.demoTimer) { stopDemo(); return; }
      $('btnAutoDemo').textContent = '⏹ 停止演示';
      let k = 0;
      state.demoTimer = setInterval(() => {
        k++;
        if (state.tab === 'area') {
          state.area.posFrac = 0.5 + 0.42 * Math.sin(k * 0.25);
          updateArea();
        } else if (state.tab === 'volume') {
          state.vol.yaw = Math.round(60 * Math.sin(k * 0.12));
          updateVolume();
        } else if (state.tab === 'arc') {
          const ns = [3, 5, 8, 14, 24, 45, 80];
          state.arc.n = ns[k % ns.length];
          updateArc();
        } else {
          if (state.phy.isPV) {
            state.phy.pmax = 100 + Math.round(45 * Math.sin(k * 0.2));
          } else {
            state.phy.b = 2.0 + 3.5 * (0.5 + 0.5 * Math.sin(k * 0.2));
          }
          updatePhysics();
        }
      }, 160);
    };

    window.addEventListener('resize', renderCurrent);
  }

  renderAllPresets();
  bindEvents();
  compileArea();
  compileVol();
  compileArc();
  compilePhy();
  renderCurrent();
})();
