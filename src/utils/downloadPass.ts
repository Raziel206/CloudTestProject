import QRCode from 'qrcode';
import type { EventInfo } from '../config/env';
import type { RegistrationRecord } from '../types';
import { encodeQrPayload, formatDateTime, getInitials } from './pass';

function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number
) {
  let out = text;
  while (ctx.measureText(out).width > maxWidth && out.length > 3) {
    out = `${out.slice(0, -4)}...`;
  }
  ctx.fillText(out, x, y);
}

export async function downloadDigitalPassPng(
  record: RegistrationRecord,
  event: EventInfo
): Promise<void> {
  const width = 920;
  const height = 1220;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not initialize canvas.');

  ctx.fillStyle = '#F8F9FA';
  ctx.fillRect(0, 0, width, height);

  const cardX = 48;
  const cardY = 48;
  const cardW = width - 96;
  const cardH = height - 96;

  ctx.save();
  ctx.shadowColor = 'rgba(60, 64, 67, 0.14)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 10;
  roundedRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.restore();

  ctx.lineWidth = 2;
  ctx.strokeStyle = '#DADCE0';
  roundedRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.stroke();

  ctx.save();
  roundedRect(ctx, cardX, cardY, cardW, cardH, 32);
  ctx.clip();
  ['#4285F4', '#EA4335', '#FBBC04', '#34A853'].forEach((color, idx) => {
    const segW = cardW / 4;
    ctx.fillStyle = color;
    ctx.fillRect(cardX + idx * segW, cardY, segW + 2, 12);
  });
  ctx.restore();

  ctx.fillStyle = '#1A73E8';
  ctx.font = '700 24px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  ctx.fillText(event.clubName.toUpperCase(), cardX + 48, cardY + 72);

  if (event.name) {
    ctx.fillStyle = '#202124';
    ctx.font = '800 38px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    fitText(ctx, event.name, cardX + 48, cardY + 124, cardW - 96);
  }

  ctx.fillStyle = '#5F6368';
  ctx.font = '500 22px "Inter", "Segoe UI", sans-serif';
  fitText(ctx, `${event.date}  •  ${event.venue}`, cardX + 48, cardY + 164, cardW - 96);

  const checkedIn = record.status === 'Checked In';
  const badgeText = checkedIn ? '● CHECKED IN' : '● REGISTERED';
  ctx.font = '700 22px "Inter", "Segoe UI", sans-serif';
  const badgeW = ctx.measureText(badgeText).width + 48;
  roundedRect(ctx, cardX + 48, cardY + 196, badgeW, 46, 23);
  ctx.fillStyle = checkedIn ? '#E6F4EA' : '#E8F0FE';
  ctx.fill();
  ctx.fillStyle = checkedIn ? '#137333' : '#1967D2';
  ctx.fillText(badgeText, cardX + 72, cardY + 227);

  ctx.strokeStyle = '#E8EAED';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cardX + 48, cardY + 272);
  ctx.lineTo(cardX + cardW - 48, cardY + 272);
  ctx.stroke();

  const avatarX = cardX + 94;
  const avatarY = cardY + 344;
  ctx.fillStyle = '#E8F0FE';
  ctx.beginPath();
  ctx.arc(avatarX, avatarY, 44, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#1A73E8';
  ctx.font = '700 30px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  const initials = getInitials(record.name);
  ctx.fillText(initials, avatarX - ctx.measureText(initials).width / 2, avatarY + 11);

  ctx.fillStyle = '#202124';
  ctx.font = '700 34px "Plus Jakarta Sans", "Segoe UI", sans-serif';
  fitText(ctx, record.name, cardX + 164, cardY + 336, cardW - 212);

  ctx.fillStyle = '#5F6368';
  ctx.font = '500 22px "Inter", "Segoe UI", sans-serif';
  fitText(ctx, record.email, cardX + 164, cardY + 372, cardW - 212);

  const fields: Array<[string, string]> = [
    ['ROLL NUMBER', record.rollNumber],
    ['PASS ID', record.passId],
    ['BRANCH / DEPT', record.branch],
    ['ACADEMIC YEAR', record.year],
  ];

  const boxW = (cardW - 120) / 2;
  const boxH = 108;
  fields.forEach(([label, value], i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const bx = cardX + 48 + col * (boxW + 24);
    const by = cardY + 420 + row * (boxH + 20);

    roundedRect(ctx, bx, by, boxW, boxH, 18);
    ctx.fillStyle = '#F8F9FA';
    ctx.fill();
    ctx.strokeStyle = '#E8EAED';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#5F6368';
    ctx.font = '700 17px "Inter", "Segoe UI", sans-serif';
    ctx.fillText(label, bx + 22, by + 36);

    ctx.fillStyle = '#202124';
    ctx.font =
      label === 'ROLL NUMBER' || label === 'PASS ID'
        ? '600 26px "JetBrains Mono", monospace'
        : '600 24px "Inter", "Segoe UI", sans-serif';
    fitText(ctx, value, bx + 22, by + 78, boxW - 44);
  });

  const qrSize = 310;
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, encodeQrPayload(record), {
    width: qrSize,
    margin: 2,
    color: { dark: '#202124', light: '#FFFFFF' },
    errorCorrectionLevel: 'M',
  });

  const qrBoxY = cardY + 694;
  roundedRect(ctx, (width - 370) / 2, qrBoxY, 370, 356, 24);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.strokeStyle = '#DADCE0';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.drawImage(qrCanvas, (width - qrSize) / 2, qrBoxY + 22, qrSize, qrSize);

  ctx.fillStyle = '#5F6368';
  ctx.font = '500 18px "Inter", "Segoe UI", sans-serif';
  const hint = `Present QR pass at entry • Registered ${formatDateTime(record.createdAt)}`;
  ctx.fillText(hint, (width - ctx.measureText(hint).width) / 2, cardY + cardH - 36);

  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not export pass image.');

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${record.passId}-digital-pass.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
