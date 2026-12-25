// adams.js —— 亚当斯前屈 90° 背部轮廓提取引擎（纯本地像素计算）

function median5(arr, i) {
  const win = [];
  for (let k = -2; k <= 2; k++) {
    const idx = Math.min(arr.length - 1, Math.max(0, i + k));
    win.push(arr[idx]);
  }
  win.sort((a, b) => a - b);
  return win[2];
}

/**
 * 从当前画布提取俯身背部上缘轮廓
 * @param {CanvasRenderingContext2D} ctx
 * @param {{dx:number, dy:number, dw:number, dh:number}} box 实际图像区域
 * @param {number} colorThresh 背景色差阈值（默认 35，界面滑块 15–80 可调）
 * @param {number} midOffsetPx 中轴线左右微调像素（默认 0）
 */
export function extractAdamsContour(ctx, box, colorThresh = 35, midOffsetPx = 0) {
  const x0 = Math.round(box.dx), y0 = Math.round(box.dy);
  const w = Math.round(box.dw),  h = Math.round(box.dh);
  const imgData = ctx.getImageData(x0, y0, w, h).data;

  // 1. 采样图像顶部 8% 墙面区域平均 RGB 作为背景基准
  const bgRows = Math.max(6, Math.round(h * 0.08));
  let sr = 0, sg = 0, sb = 0, cnt = 0;
  for (let y = 0; y < bgRows; y++) {
    for (let x = Math.round(w * 0.1); x < Math.round(w * 0.9); x += 2) {
      const idx = (y * w + x) * 4;
      sr += imgData[idx]; sg += imgData[idx + 1]; sb += imgData[idx + 2];
      cnt++;
    }
  }
  const bgR = sr / cnt, bgG = sg / cnt, bgB = sb / cnt;

  // 2. 逐列自上而下扫描，要求连续 6 像素与背景色差 >= colorThresh（抗噪点）
  const rawTopY = new Array(w).fill(-1);
  const scanStartY = Math.round(h * 0.10);
  const scanEndY = Math.round(h * 0.85);

  for (let x = 0; x < w; x++) {
    let run = 0;
    for (let y = scanStartY; y < scanEndY; y++) {
      const idx = (y * w + x) * 4;
      const dist = Math.hypot(imgData[idx] - bgR, imgData[idx + 1] - bgG, imgData[idx + 2] - bgB);
      if (dist >= colorThresh) {
        run++;
        if (run >= 6) { rawTopY[x] = y - 5; break; }
      } else {
        run = 0;
      }
    }
  }

  // 3. 保留最宽主连通段（过滤画面边缘杂物）
  let bestStart = -1, bestEnd = -1, curStart = -1;
  for (let x = 0; x < w; x++) {
    if (rawTopY[x] !== -1) {
      if (curStart === -1) curStart = x;
      if (x - curStart > bestEnd - bestStart) { bestStart = curStart; bestEnd = x; }
    } else {
      curStart = -1;
    }
  }
  if (bestEnd - bestStart < w * 0.25) {
    return { ok: false, reason: '未能清晰分离背部与背景墙，请调低/调高“色差阈值”滑块或更换纯色墙面。' };
  }

  // 4. 对主连通段做 5 点滑动中值滤波，得到平滑背部上缘曲线
  const segment = rawTopY.slice(bestStart, bestEnd + 1);
  const smooth = segment.map((_, i) => median5(segment, i));
  const backWidth = bestEnd - bestStart + 1;
  const midLocal = Math.round(backWidth / 2 + midOffsetPx);
  const baseLineY = Math.max(...smooth); // 以背部最下沿作为面积积分参考基线

  // 5. 分别统计左半区与右半区的最高点（y 越小越高）和隆起面积
  let leftMinY = Infinity, rightMinY = Infinity;
  let leftArea = 0, rightArea = 0;
  const points = [];

  for (let i = 0; i < smooth.length; i++) {
    const py = y0 + smooth[i];
    const px = x0 + bestStart + i;
    const isLeft = i < midLocal;
    points.push({ x: px, y: py, side: isLeft ? 'left' : 'right' });

    const hAboveBase = Math.max(0, baseLineY - smooth[i]);
    if (isLeft) {
      if (smooth[i] < leftMinY) leftMinY = smooth[i];
      leftArea += hAboveBase;
    } else {
      if (smooth[i] < rightMinY) rightMinY = smooth[i];
      rightArea += hAboveBase;
    }
  }

  const heightDiffPct = Number(((Math.abs(leftMinY - rightMinY) / backWidth) * 100).toFixed(1));
  const totalArea = Math.max(1, leftArea + rightArea);
  const areaAsymPct = Number(((Math.abs(leftArea - rightArea) / totalArea) * 100).toFixed(1));
  const higherSide = leftMinY < rightMinY ? '左侧偏高' : (rightMinY < leftMinY ? '右侧偏高' : '左右基本等高');

  return {
    ok: true,
    points,
    midX: x0 + bestStart + midLocal,
    backWidth,
    heightDiffPct,
    areaAsymPct,
    higherSide
  };
}