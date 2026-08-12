// Draw a single stroke on the canvas (live display — eraser uses transparency)
export function drawStroke(ctx, stroke) {
  if (!stroke.points || stroke.points.length < 2) return;

  ctx.beginPath();
  ctx.moveTo(stroke.points[0].x, stroke.points[0].y);

  for (let i = 1; i < stroke.points.length; i++) {
    ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
  }

  ctx.lineWidth = stroke.width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (stroke.tool === 'eraser') {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.strokeStyle = 'rgba(0,0,0,1)';
  } else {
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = stroke.color;
  }

  ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
}

// Flatten strokes onto a white canvas for clean PNG/PDF export (no transparent eraser marks)
export function createExportCanvas(sourceCanvas, strokes) {
  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = sourceCanvas.width;
  exportCanvas.height = sourceCanvas.height;
  const ctx = exportCanvas.getContext('2d');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

  strokes.forEach((stroke) => {
    if (!stroke.points || stroke.points.length < 2) return;

    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
    for (let i = 1; i < stroke.points.length; i++) {
      ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = stroke.tool === 'eraser' ? '#ffffff' : stroke.color;
    ctx.lineWidth = stroke.width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.stroke();
  });

  return exportCanvas;
}

// Redraw entire canvas from stroke array
export function redrawCanvas(canvas, strokes) {
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  strokes.forEach((stroke) => drawStroke(ctx, stroke));
}

// Generate unique stroke ID
export function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}
