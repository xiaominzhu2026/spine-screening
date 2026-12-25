// report.js —— 本地合成 2 倍高清医生可读 PNG 报告图（零上传）

export function exportDoctorReportPNG({
  sourceCanvas,      // 当前带标注的画布
  modeLabel,         // '模式 A：站立背面照' 或 '模式 B：亚当斯前屈 90°'
  sourceType,        // 'auto' | 'manual'
  metricsList,       // [{ label: '双肩倾角(估算)', value: '1.8°' }, ...]
  uncertaintyNote,   // '估算不确定度：真人站立约 ±2–3°（平面标定板 ≤ 2°）'
  assessment         // { title, advice }
}) {
  const W = 1200, H = 1680;
  const out = document.createElement('canvas');
  out.width = W; out.height = H;
  const c = out.getContext('2d');

  // 白底 + 顶部青绿色条
  c.fillStyle = '#ffffff'; c.fillRect(0, 0, W, H);
  c.fillStyle = '#0f766e'; c.fillRect(0, 0, W, 18);

  // 标题与元数据
  c.fillStyle = '#0f172a';
  c.font = 'bold 42px system-ui, "PingFang SC", sans-serif';
  c.fillText('AI 脊柱侧弯体态初筛辅助报告', 60, 96);

  const now = new Date().toLocaleString('zh-CN', { hour12: false });
  const srcText = sourceType === 'manual' ? '经手动微调 (manual)' : '自动识别 (auto)';
  c.fillStyle = '#475569';
  c.font = '24px system-ui, "PingFang SC", sans-serif';
  c.fillText(`拍摄模式：${modeLabel}   |   数据来源：${srcText}`, 60, 144);
  c.fillText(`生成时间：${now}   |   隐私声明：照片纯本地处理，未上传服务器`, 60, 180);

  // 嵌入标注画布快照（居中保持比例）
  const imgX = 120, imgY = 215, imgW = 960, imgH = 860;
  c.fillStyle = '#0f172a';
  c.fillRect(imgX, imgY, imgW, imgH);
  const s = Math.min(imgW / sourceCanvas.width, imgH / sourceCanvas.height);
  const dw = sourceCanvas.width * s, dh = sourceCanvas.height * s;
  c.drawImage(sourceCanvas, imgX + (imgW - dw) / 2, imgY + (imgH - dh) / 2, dw, dh);

  // 3 项指标卡片
  const cardY = 1110, cardW = 340, cardH = 128, gap = 30;
  metricsList.forEach((item, i) => {
    const cx = 60 + i * (cardW + gap);
    c.fillStyle = '#f8fafc'; c.fillRect(cx, cardY, cardW, cardH);
    c.strokeStyle = '#cbd5e1'; c.lineWidth = 2; c.strokeRect(cx, cardY, cardW, cardH);
    c.fillStyle = '#475569'; c.font = '22px system-ui, "PingFang SC", sans-serif';
    c.fillText(item.label, cx + 24, cardY + 44);
    c.fillStyle = '#0f766e'; c.font = 'bold 44px system-ui, "PingFang SC", sans-serif';
    c.fillText(item.value, cx + 24, cardY + 102);
  });

  // 诚实不确定度说明
  c.fillStyle = '#334155';
  c.font = '22px system-ui, "PingFang SC", sans-serif';
  c.fillText(`测量精度说明：${uncertaintyNote}`, 60, 1286);

  // 评估建议框（自动换行）
  c.fillStyle = '#f0fdfa'; c.fillRect(60, 1312, W - 120, 178);
  c.fillStyle = '#0f766e'; c.fillRect(60, 1312, 10, 178);
  c.font = 'bold 28px system-ui, "PingFang SC", sans-serif';
  c.fillText(`初筛参考结论：${assessment.title}`, 92, 1358);
  c.fillStyle = '#1e293b'; c.font = '23px system-ui, "PingFang SC", sans-serif';
  wrapText(c, assessment.advice, 92, 1400, W - 180, 34);

  // 底部红色免责声明
  c.fillStyle = '#fef2f2'; c.fillRect(60, 1520, W - 120, 110);
  c.fillStyle = '#dc2626'; c.fillRect(60, 1520, 10, 110);
  c.font = 'bold 24px system-ui, "PingFang SC", sans-serif';
  c.fillText('重要免责声明：本报告仅为照片几何估算与体态初筛辅助，绝非临床医疗诊断！', 92, 1564);
  c.fillStyle = '#7f1d1d'; c.font = '21px system-ui, "PingFang SC", sans-serif';
  c.fillText('本数值不是临床躯干旋转角（ATR）或 X 光 Cobb 角，确诊请前往正规医院脊柱外科或康复科。', 92, 1604);

  // 触发本地下载
  const a = document.createElement('a');
  a.download = `spine-screening-report-${Date.now()}.png`;
  a.href = out.toDataURL('image/png');
  a.click();
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  let line = '', curY = y;
  for (const ch of text) {
    if (ctx.measureText(line + ch).width > maxW) {
      ctx.fillText(line, x, curY);
      line = ch; curY += lineH;
    } else {
      line += ch;
    }
  }
  if (line) ctx.fillText(line, x, curY);
}