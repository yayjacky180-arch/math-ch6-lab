/**
 * Chapter 6 Math Engine: Safe Parser, Gauss-Legendre Quadrature, Numerical Derivative,
 * Disk/Shell Volumes, Explicit & Parametric Arc Length
 */
(function (global) {
  'use strict';

  const ALLOWED_FUNCS = {
    sin: Math.sin, cos: Math.cos, tan: Math.tan,
    asin: Math.asin, acos: Math.acos, atan: Math.atan,
    exp: Math.exp, ln: Math.log, log: Math.log10,
    sqrt: Math.sqrt, abs: Math.abs, pow: Math.pow,
    max: Math.max, min: Math.min
  };

  function compileExpression(exprStr, varName = 'x') {
    if (!exprStr || !exprStr.trim()) throw new Error('表达式不能为空');
    let s = exprStr.trim()
      .replace(/（/g, '(').replace(/）/g, ')')
      .replace(/，/g, ',')
      .replace(/\s+/g, '')
      .replace(/π/g, 'pi')
      .replace(/\^/g, '**');

    s = s.replace(/(\d)(?=[a-zA-Z(])/g, '$1*')
         .replace(/(\))(?=[0-9a-zA-Z(])/g, '$1*')
         .replace(/\b([xyt])(?=\()/g, '$1*');

    const ids = s.match(/[a-zA-Z_][a-zA-Z0-9_]*/g) || [];
    const allowedIds = new Set(['x', 'y', 't', 'pi', 'e', ...Object.keys(ALLOWED_FUNCS)]);
    for (const id of ids) {
      if (!allowedIds.has(id)) throw new Error('不支持的符号: ' + id);
    }

    let js = s.replace(/\bpi\b/g, 'Math.PI').replace(/\be\b/g, 'Math.E');
    for (const fn of Object.keys(ALLOWED_FUNCS)) {
      js = js.replace(new RegExp('\\b' + fn + '\\b', 'g'), 'FUNCS.' + fn);
    }
    js = js.replace(/\b[xyt]\b/g, 'v');

    const rawFn = new Function('v', 'FUNCS', '"use strict"; return (' + js + ');');
    rawFn(1.23, ALLOWED_FUNCS);
    return function (val) {
      try {
        const res = rawFn(val, ALLOWED_FUNCS);
        return Number.isFinite(res) ? res : NaN;
      } catch (e) {
        return NaN;
      }
    };
  }

  const GL_N = [
    -0.9602898564975363, -0.7966664774136267, -0.5255324099163290, -0.1834346424956498,
     0.1834346424956498,  0.5255324099163290,  0.7966664774136267,  0.9602898564975363
  ];
  const GL_W = [
    0.1012285362903763, 0.2223810344533745, 0.3137066458778873, 0.3626837833783620,
    0.3626837833783620, 0.3137066458778873, 0.2223810344533745, 0.1012285362903763
  ];

  function integrate(fn, a, b, panels = 64) {
    if (a === b) return 0;
    const sign = b < a ? -1 : 1;
    const lo = Math.min(a, b), hi = Math.max(a, b);
    const h = (hi - lo) / panels;
    let sum = 0;
    for (let i = 0; i < panels; i++) {
      const mid = lo + (i + 0.5) * h;
      const half = 0.5 * h;
      let loc = 0;
      for (let k = 0; k < 8; k++) {
        const y = fn(mid + half * GL_N[k]);
        if (Number.isFinite(y)) loc += GL_W[k] * y;
      }
      sum += loc * half;
    }
    return sign * sum;
  }

  function derivative(fn, x, h = 1e-4) {
    const f1 = fn(x - 2 * h), f2 = fn(x - h), f3 = fn(x + h), f4 = fn(x + 2 * h);
    if (Number.isFinite(f1) && Number.isFinite(f2) && Number.isFinite(f3) && Number.isFinite(f4)) {
      return (f1 - 8 * f2 + 8 * f3 - f4) / (12 * h);
    }
    const fa = fn(x - h), fb = fn(x + h);
    if (Number.isFinite(fa) && Number.isFinite(fb)) return (fb - fa) / (2 * h);
    return 0;
  }

  // Cross-verification for Volume:
  // Around x-axis: Disk = ∫ π f(x)^2 dx; Shell = ∫_{0}^{yMax} 2π y * L_x(y) dy
  // Around y-axis: Shell = ∫ 2π |x| f(x) dx; Disk = ∫_{0}^{yMax} π (R_out^2 - R_in^2) dy (via horizontal slice measure)
  function computeVolumeBothMethods(fn, a, b, axis) {
    const lo = Math.min(a, b), hi = Math.max(a, b);
    const posF = (x) => Math.max(0, fn(x) || 0);

    // Sample curve to compute horizontal-slice verification
    const Nx = 240, Ny = 160;
    const xs = [], ys = [];
    let yMax = 0;
    for (let i = 0; i <= Nx; i++) {
      const x = lo + (hi - lo) * (i / Nx);
      const y = posF(x);
      xs.push(x);
      ys.push(y);
      if (y > yMax) yMax = y;
    }

    if (axis === 'x') {
      const vDisk = integrate((x) => Math.PI * posF(x) * posF(x), lo, hi, 80);
      // Shell method along y: ∫_0^yMax 2π y * (length of {x in [lo,hi] : f(x) >= y}) dy
      let vShell = 0;
      const dy = yMax / Ny;
      const dx = (hi - lo) / Nx;
      for (let j = 0; j < Ny; j++) {
        const yMid = (j + 0.5) * dy;
        let lenX = 0;
        for (let i = 0; i < Nx; i++) {
          const ym = 0.5 * (ys[i] + ys[i + 1]);
          if (ym >= yMid) lenX += dx;
        }
        vShell += 2 * Math.PI * yMid * lenX * dy;
      }
      return { vDisk, vShell };
    } else {
      const vShell = integrate((x) => 2 * Math.PI * Math.abs(x) * posF(x), lo, hi, 80);
      // Disk/Washer method along y: ∫_0^yMax π * sum(r_out^2 - r_in^2) dy
      let vDisk = 0;
      const dy = yMax / Ny;
      const dx = (hi - lo) / Nx;
      for (let j = 0; j < Ny; j++) {
        const yMid = (j + 0.5) * dy;
        let ringArea = 0;
        for (let i = 0; i < Nx; i++) {
          const ym = 0.5 * (ys[i] + ys[i + 1]);
          if (ym >= yMid) {
            const x0 = Math.abs(xs[i]), x1 = Math.abs(xs[i + 1]);
            ringArea += Math.PI * Math.abs(x1 * x1 - x0 * x0);
          }
        }
        vDisk += ringArea * dy;
      }
      return { vDisk, vShell };
    }
  }

  global.MathEngine = {
    compileExpression,
    integrate,
    derivative,
    computeVolumeBothMethods
  };
})(window);
