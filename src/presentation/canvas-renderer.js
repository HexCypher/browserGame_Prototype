import { createCamera, screenToWorld } from './camera.js';

/** Owns canvas resources only. It reads state; it never advances or mutates it. */
export function createRenderer(canvas) {
  const context = canvas.getContext('2d', { alpha: false });
  if (!context) throw new Error('This browser could not create a 2D canvas.');
  let width = 1, height = 1, ratio = 1;
  function resize() {
    const bounds = canvas.getBoundingClientRect();
    width = Math.max(1, bounds.width); height = Math.max(1, bounds.height);
    ratio = Math.min(window.devicePixelRatio || 1, 2);
    const pixelWidth = Math.round(width * ratio), pixelHeight = Math.round(height * ratio);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) { canvas.width = pixelWidth; canvas.height = pixelHeight; }
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas); window.addEventListener('resize', resize); resize();
  return {
    render(state, world, alpha = 1) {
      // DPR can change when a browser window moves between displays.
      if (Math.min(window.devicePixelRatio || 1, 2) !== ratio) resize();
      const p = state.player;
      const position = { x: p.previousX + (p.x - p.previousX) * alpha, y: p.previousY + (p.y - p.previousY) * alpha };
      const camera = createCamera(position, { width, height, zoom: width < 600 ? 0.8 : 1 });
      const topLeft = screenToWorld(camera, { x: 0, y: 0 });
      const bottomRight = screenToWorld(camera, { x: width, y: height });
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.fillStyle = '#11191f'; context.fillRect(0, 0, width, height);
      context.save();
      context.translate(width / 2, height / 2); context.scale(camera.zoom, camera.zoom); context.translate(-position.x, -position.y);
      const size = world.tileSize;
      for (let row = Math.max(0, Math.floor(topLeft.y / size)); row < Math.min(world.rows, Math.ceil(bottomRight.y / size)); row++) {
        for (let column = Math.max(0, Math.floor(topLeft.x / size)); column < Math.min(world.columns, Math.ceil(bottomRight.x / size)); column++) {
          const x = column * size, y = row * size, solid = world.tiles[row * world.columns + column] === 1;
          context.fillStyle = (row + column) % 2 ? '#1b292f' : '#1d2c32'; context.fillRect(x, y, size, size);
          context.strokeStyle = '#27393e'; context.lineWidth = 0.5; context.strokeRect(x, y, size, size);
          if (solid) {
            context.fillStyle = '#101c22'; context.fillRect(x + 5, y + 8, size - 8, size - 8);
            context.fillStyle = '#43555b'; context.fillRect(x + 4, y + 4, size - 8, size - 8);
            context.fillStyle = '#677c7d'; context.fillRect(x + 4, y + 4, size - 8, 3);
          } else if (column % 4 === 0 && row % 4 === 0) {
            context.fillStyle = '#486165'; context.fillRect(x - 1, y - 1, 3, 3);
          }
        }
      }
      const spawnX = (world.spawn.column + 0.5) * size, spawnY = (world.spawn.row + 0.5) * size;
      context.strokeStyle = '#77cbb868'; context.lineWidth = 1;
      context.beginPath(); context.arc(spawnX, spawnY, size * 1.4, 0, Math.PI * 2); context.stroke();
      context.beginPath(); context.moveTo(spawnX - 8, spawnY); context.lineTo(spawnX + 8, spawnY);
      context.moveTo(spawnX, spawnY - 8); context.lineTo(spawnX, spawnY + 8); context.stroke();
      context.fillStyle = '#0d181daa'; context.beginPath(); context.ellipse(position.x, position.y + 12, 13, 5, 0, 0, Math.PI * 2); context.fill();
      context.fillStyle = '#b9eedb'; context.strokeStyle = '#7bc8b4'; context.lineWidth = 3;
      context.beginPath(); context.arc(position.x, position.y, p.radius, 0, Math.PI * 2); context.fill(); context.stroke();
      context.fillStyle = '#294a4a'; context.beginPath(); context.arc(position.x, position.y, 3, 0, Math.PI * 2); context.fill();
      context.restore();
    },
    dispose() { observer.disconnect(); window.removeEventListener('resize', resize); },
  };
}
