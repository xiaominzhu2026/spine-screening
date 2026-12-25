// geometry.js —— 纯函数几何引擎与风险分级配置（不依赖 DOM）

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

// 4. 分级阈值集中配置（占位参考值，待第 8 周校医/康复医生评审后定稿）
export const THRESHOLDS = {
  standing: { watchDeg: 2.0, referDeg: 4.0 },
  adams:    { watchDiffPct: 2.5, referDiffPct: 5.0, watchAreaPct: 5.0, referAreaPct: 10.0 }
};

// 5. 生成站立模式分级与发育高峰期提醒文案
export function assessStanding(metrics, isGrowthPeak = false) {
  const keyDeg = Math.max(metrics.bracedDeg, metrics.shoulderDeg);
  let level = 'low';
  let title = '基本对称（低关注）';
  let advice = '当前体态估算基本对称，建议保持端正读写坐姿并每半年复测。';

  if (keyDeg >= THRESHOLDS.standing.referDeg) {
    level = 'high';
    title = '明显不对称（建议复核）';
    advice = '站立照片估算存在较明显不对称，建议调整拍摄水平复测 1 次，并携带本图请校医或骨科/康复科进一步检查。';
  } else if (keyDeg >= THRESHOLDS.standing.watchDeg) {
    level = 'mid';
    title = '轻度不对称（建议关注）';
    advice = '存在轻度体态不对称（可能受站姿或衣物影响），建议端平手机复测并结合“亚当斯前屈”进一步观察。';
  }

  if (isGrowthPeak) {
    advice += ' 【发育高峰期提醒】10–16 岁（尤其是女生）处于侧弯进展高发阶段，建议缩短复测间隔并优先由校医复核。';
  }
  return { level, title, advice };
}

// 6. 生成亚当斯前屈模式分级（严格以百分比 % 报告，绝不写成“度”）
export function assessAdams(adamsMetrics, isGrowthPeak = false) {
  const { heightDiffPct, areaAsymPct } = adamsMetrics;
  let level = 'low';
  let title = '前屈轮廓基本对称';
  let advice = '左右背部上缘轮廓未见明显单侧隆起。';

  if (heightDiffPct >= THRESHOLDS.adams.referDiffPct || areaAsymPct >= THRESHOLDS.adams.referAreaPct) {
    level = 'high';
    title = '明显单侧背部隆起（建议复核）';
    advice = '前屈背部轮廓存在较明显高低差，建议由校医或康复科医生使用躯干旋转测量仪（Scoliometer）复核。';
  } else if (heightDiffPct >= THRESHOLDS.adams.watchDiffPct || areaAsymPct >= THRESHOLDS.adams.watchAreaPct) {
    level = 'mid';
    title = '轻度轮廓不对称（建议关注）';
    advice = '左右轮廓存在轻度高度差，请确认双脚并拢、双臂自然下垂后重拍复测。';
  }

  if (isGrowthPeak) {
    advice += ' 【发育高峰期提醒】10–16 岁处于快速生长期，建议缩短观察周期并优先请校医复核。';
  }
  return { level, title, advice };
}
