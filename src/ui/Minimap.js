import * as THREE from 'three';

const _forward = new THREE.Vector3();

export class Minimap {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.size = canvas.width;
    this.half = this.size / 2;
    this.radarRadius = this.half - 8;
  }

  render({ arena, player, entities, planktonManager, camera }) {
    const ctx = this.ctx;
    const size = this.size;
    const half = this.half;
    const r = this.radarRadius;
    const scale = r / arena.radius;

    ctx.clearRect(0, 0, size, size);

    ctx.save();
    ctx.beginPath();
    ctx.arc(half, half, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(3, 18, 36, 0.78)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(56, 239, 255, 0.5)';
    ctx.stroke();
    ctx.clip();

    // Crosshairs
    ctx.strokeStyle = 'rgba(139, 233, 255, 0.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(half, half - r);
    ctx.lineTo(half, half + r);
    ctx.moveTo(half - r, half);
    ctx.lineTo(half + r, half);
    ctx.stroke();

    // Shrinking safe zone circle
    const safeR = Math.max(2, arena.safeRadius * scale);
    ctx.beginPath();
    ctx.arc(half, half, safeR, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(100, 255, 218, 0.75)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 3]);
    ctx.stroke();
    ctx.setLineDash([]);

    // Solid obstacles
    ctx.fillStyle = 'rgba(100, 140, 170, 0.45)';
    for (let i = 0; i < arena.colliders.length; i += 1) {
      const col = arena.colliders[i];
      const cx = half + col.center.x * scale;
      const cz = half + col.center.z * scale;
      ctx.beginPath();
      ctx.arc(cx, cz, Math.max(2, col.radius * scale), 0, Math.PI * 2);
      ctx.fill();
    }

    // Dense corpse clusters
    const corpses = planktonManager.corpsePool;
    ctx.fillStyle = 'rgba(255, 179, 71, 0.75)';
    for (let i = 0; i < corpses.length; i += 2) {
      const orb = corpses[i];
      if (!orb.active) continue;
      const ox = half + orb.position.x * scale;
      const oz = half + orb.position.z * scale;
      ctx.fillRect(ox - 1.5, oz - 1.5, 3, 3);
    }

    // Radar boost: 5 nearest alive enemies with elevation markers
    if (player && player.alive && player.activeBoosts.radarRemaining > 0) {
      const enemies = [];
      for (let i = 0; i < entities.length; i += 1) {
        const other = entities[i];
        if (!other.alive || other.isPlayer) continue;
        enemies.push({ entity: other, distSq: player.position.distanceToSquared(other.position) });
      }
      enemies.sort((a, b) => a.distSq - b.distSq);
      const nearest = enemies.slice(0, 5);

      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      nearest.forEach(({ entity }) => {
        const ex = half + entity.position.x * scale;
        const ez = half + entity.position.z * scale;
        const dy = entity.position.y - player.position.y;
        ctx.fillStyle = '#facc15';
        if (dy > 4) {
          ctx.fillText('▲', ex, ez);
        } else if (dy < -4) {
          ctx.fillText('▼', ex, ez);
        } else {
          ctx.beginPath();
          ctx.arc(ex, ez, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      });
    }

    // Player directional arrow
    if (player && player.alive) {
      const px = half + player.position.x * scale;
      const pz = half + player.position.z * scale;
      camera.getWorldDirection(_forward);
      const angle = Math.atan2(_forward.z, _forward.x);

      ctx.save();
      ctx.translate(px, pz);
      ctx.rotate(angle);
      ctx.beginPath();
      ctx.moveTo(6, 0);
      ctx.lineTo(-4, -4);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-4, 4);
      ctx.closePath();
      ctx.fillStyle = '#00f0ff';
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
}
