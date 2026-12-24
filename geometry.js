// geometry.js —— 纯函数几何引擎（不依赖 DOM）

// 1. 计算两点连线与水平线的夹角（度），防止 dx 过小导致除零或 NaN
export function lineAngleDeg(leftPt, rightPt) {
  const dx = rightPt.x - leftPt.x;
  const dy = rightPt.y - leftPt.y;
  if (Math.abs(dx) < 1e-6) return 90;
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

// 2. 统一计算站立位 3 项对称性估算指标（已按 x 从小到大排好左右）
export function computeStandingMetrics(ls, rs, lh, rh) {
  const shoulderDeg = lineAngleDeg(ls, rs);
  const hipDeg = lineAngleDeg(lh, rh);
  // 成对夹角：肩线与髋线倾角相减，自然抵消未知机身微倾
  const bracedDeg = Math.abs(shoulderDeg - hipDeg);

  const shoulderMidX = (ls.x + rs.x) / 2;
  const hipMidX = (lh.x + rh.x) / 2;
  const shoulderWidth = Math.max(1, Math.hypot(rs.x - ls.x, rs.y - ls.y));
  const trunkShiftPct = (Math.abs(shoulderMidX - hipMidX) / shoulderWidth) * 100;

  return {
    shoulderDeg: Number(Math.abs(shoulderDeg).toFixed(1)),
    hipDeg: Number(Math.abs(hipDeg).toFixed(1)),
    bracedDeg: Number(bracedDeg.toFixed(1)),
    trunkShiftPct: Number(trunkShiftPct.toFixed(1))
  };
}

// 3. 置信度闸门：检查 4 个关键点的最低可见度
export function checkConfidence(points, threshold = 0.5) {
  const minVis = Math.min(...points.map((p) => (typeof p.visibility === 'number' ? p.visibility : 1)));
  return { ok: minVis >= threshold, minVis: Number(minVis.toFixed(2)) };
}