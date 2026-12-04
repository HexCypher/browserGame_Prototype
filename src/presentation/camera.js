/** Camera is presentation data; the simulation never knows about viewport dimensions. */
export function createCamera(position, viewport) {
  return {
    x: position.x,
    y: position.y,
    width: viewport.width,
    height: viewport.height,
    zoom: viewport.zoom ?? 1,
  };
}

export function worldToScreen(camera, point) {
  return {
    x: (point.x - camera.x) * camera.zoom + camera.width / 2,
    y: (point.y - camera.y) * camera.zoom + camera.height / 2,
  };
}

export function screenToWorld(camera, point) {
  return {
    x: (point.x - camera.width / 2) / camera.zoom + camera.x,
    y: (point.y - camera.height / 2) / camera.zoom + camera.y,
  };
}
