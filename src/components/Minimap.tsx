import React, { useEffect, useRef } from 'react';
import { MinimapBlip, WORLD_BLOCKS_X, WORLD_BLOCKS_Z } from '../voxel/constants';

interface MinimapProps {
  heroX: number;
  heroZ: number;
  heroYaw: number;
  camAzimuth: number;
  blips: MinimapBlip[];
  minimapVersion: number;
  getPixels: () => Uint8ClampedArray | null;
  stageLabel: string;
}

const RES = 56;
const SIZE = 136;

export const Minimap: React.FC<MinimapProps> = ({
  heroX,
  heroZ,
  heroYaw,
  camAzimuth,
  blips,
  minimapVersion,
  getPixels,
  stageLabel,
}) => {
  const terrainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Cache offscreen 56×56 terrain pixel buffer when world geometry actually changes
  useEffect(() => {
    const pixels = getPixels();
    if (!pixels) return;
    if (!terrainCanvasRef.current) {
      terrainCanvasRef.current = document.createElement('canvas');
      terrainCanvasRef.current.width = RES;
      terrainCanvasRef.current.height = RES;
    }
    const tCtx = terrainCanvasRef.current.getContext('2d');
    if (!tCtx) return;
    const img = tCtx.createImageData(RES, RES);
    img.data.set(pixels);
    tCtx.putImageData(img, 0, 0);
  }, [minimapVersion, getPixels]);

  // Draw overlay frame with crisp pixel terrain & entity blips
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, SIZE, SIZE);
    ctx.imageSmoothingEnabled = false;

    if (terrainCanvasRef.current) {
      ctx.drawImage(terrainCanvasRef.current, 0, 0, SIZE, SIZE);
    } else {
      ctx.fillStyle = '#18181b';
      ctx.fillRect(0, 0, SIZE, SIZE);
    }

    // Subtle dark vignette frame
    const grad = ctx.createRadialGradient(SIZE / 2, SIZE / 2, SIZE * 0.32, SIZE / 2, SIZE / 2, SIZE * 0.72);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, 'rgba(0,0,0,0.48)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, SIZE, SIZE);

    const sx = SIZE / WORLD_BLOCKS_X;
    const sz = SIZE / WORLD_BLOCKS_Z;

    // Draw world blips
    for (const b of blips) {
      const px = b.x * sx;
      const py = b.z * sz;
      if (b.kind === 'chest') {
        ctx.fillStyle = '#fde047';
        ctx.fillRect(px - 3, py - 3, 6, 6);
        ctx.strokeStyle = '#713f12';
        ctx.lineWidth = 1;
        ctx.strokeRect(px - 3, py - 3, 6, 6);
      } else if (b.kind === 'chestOpen') {
        ctx.fillStyle = 'rgba(250, 204, 21, 0.35)';
        ctx.fillRect(px - 2, py - 2, 4, 4);
      } else if (b.kind === 'anvil') {
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'portal' || b.kind === 'portalLocked') {
        ctx.strokeStyle = b.kind === 'portal' ? '#d8b4fe' : '#78716c';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, 4.6, 0, Math.PI * 2);
        ctx.stroke();
        if (b.kind === 'portal') {
          ctx.fillStyle = '#9333ea';
          ctx.fill();
        }
      } else if (b.kind === 'loot') {
        ctx.fillStyle = b.color ?? '#34d399';
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.PI / 4);
        ctx.fillRect(-2.5, -2.5, 5, 5);
        ctx.restore();
      } else if (b.kind === 'enemy') {
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(px, py, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'boss') {
        ctx.fillStyle = '#ff2e4c';
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(px, py, 5.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // Draw soft camera-forward view cone from hero so rotated camera stays readable
    const hx = heroX * sx;
    const hz = heroZ * sz;
    const camFwdAngle = Math.atan2(-Math.cos(camAzimuth), -Math.sin(camAzimuth));
    ctx.save();
    ctx.fillStyle = 'rgba(254, 240, 138, 0.14)';
    ctx.beginPath();
    ctx.moveTo(hx, hz);
    ctx.arc(hx, hz, 22, camFwdAngle - 0.45, camFwdAngle + 0.45);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Draw Hero Directional Chevron
    ctx.save();
    ctx.translate(hx, hz);
    // In world space, yaw=0 points toward +Z (down on minimap), yaw=+PI/2 points +X (right)
    ctx.rotate(-heroYaw);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 5.8);
    ctx.lineTo(-4.2, -3.6);
    ctx.lineTo(0, -1.6);
    ctx.lineTo(4.2, -3.6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }, [heroX, heroZ, heroYaw, camAzimuth, blips, minimapVersion]);

  return (
    <div className="dungeon-panel pointer-events-auto overflow-hidden rounded-xl p-1.5">
      <div className="relative h-[136px] w-[136px] overflow-hidden rounded-lg border border-amber-400/35">
        <canvas ref={canvasRef} width={SIZE} height={SIZE} className="block h-full w-full" />
        <span className="font-mono-tech pointer-events-none absolute left-1/2 top-0.5 -translate-x-1/2 rounded bg-black/60 px-1 text-[8px] font-bold text-amber-200">
          N
        </span>
      </div>
      <div className="mt-1 flex items-center justify-between px-1 text-[9px] text-stone-400">
        <span className="font-semibold text-amber-200/90 truncate">{stageLabel}</span>
        <span className="flex items-center gap-1.5 shrink-0">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-red-500" title="Enemies" />
          <span className="inline-block h-1.5 w-1.5 bg-yellow-300" title="Chests" />
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-purple-400" title="Portal" />
        </span>
      </div>
    </div>
  );
};
