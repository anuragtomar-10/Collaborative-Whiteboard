import { useRef, useEffect, useCallback, useState } from 'react';
import { drawStroke, redrawCanvas, generateId } from '../utils/canvas';

export default function Canvas({
  strokes,
  setStrokes,
  tool,
  color,
  strokeWidth,
  onDrawStroke,
  onCursorMove,
  userId,
  userName,
}) {
  const canvasRef = useRef(null);
  const isDrawing = useRef(false);
  const currentStroke = useRef(null);
  const containerRef = useRef(null);
  const [eraserPos, setEraserPos] = useState(null);

  const strokesRef = useRef(strokes);
  strokesRef.current = strokes;

  // Resize canvas to fill container (only on mount + window resize)
  const resizeCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    canvas.width = rect.width;
    canvas.height = rect.height;
    redrawCanvas(canvas, strokesRef.current);
  }, []);

  useEffect(() => {
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, [resizeCanvas]);

  // Redraw when strokes change (undo/redo/load/remote draw)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas) redrawCanvas(canvas, strokes);
  }, [strokes]);

  const getPos = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return { x: clientX - rect.left, y: clientY - rect.top };
  };

  const startDraw = (e) => {
    e.preventDefault();
    isDrawing.current = true;
    const pos = getPos(e);

    currentStroke.current = {
      id: generateId(),
      points: [pos],
      color,
      width: strokeWidth,
      tool,
      userId,
      userName,
    };
  };

  const draw = (e) => {
    const pos = getPos(e);

    if (tool === 'eraser') setEraserPos(pos);
    onCursorMove?.(pos.x, pos.y);

    if (!isDrawing.current || !currentStroke.current) return;
    e.preventDefault();

    currentStroke.current.points.push(pos);

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const points = currentStroke.current.points;
    const prev = points[points.length - 2];

    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pos.x, pos.y);
    ctx.strokeStyle = tool === 'eraser' ? 'rgba(0,0,0,1)' : color;
    ctx.lineWidth = strokeWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  };

  const endDraw = () => {
    if (!isDrawing.current || !currentStroke.current) return;
    isDrawing.current = false;

    const stroke = currentStroke.current;
    currentStroke.current = null;

    if (stroke.points.length < 2) return;

    setStrokes((prev) => [...prev, stroke]);
    onDrawStroke?.(stroke);
  };

  const handleMouseMove = (e) => {
    if (tool === 'eraser') setEraserPos(getPos(e));
    draw(e);
  };

  const handleMouseLeave = () => {
    setEraserPos(null);
    endDraw();
  };

  return (
    <div ref={containerRef} className="absolute inset-0 bg-white overflow-hidden">
      <canvas
        ref={canvasRef}
        className={`absolute inset-0 touch-none ${
          tool === 'eraser' ? 'cursor-none' : 'cursor-crosshair'
        }`}
        onMouseDown={startDraw}
        onMouseMove={handleMouseMove}
        onMouseUp={endDraw}
        onMouseLeave={handleMouseLeave}
        onTouchStart={startDraw}
        onTouchMove={draw}
        onTouchEnd={endDraw}
      />

      {/* Eraser circle pointer */}
      {tool === 'eraser' && eraserPos && (
        <div
          className="absolute pointer-events-none border-2 border-gray-400 rounded-full bg-gray-200/30 z-10"
          style={{
            width: strokeWidth,
            height: strokeWidth,
            left: eraserPos.x - strokeWidth / 2,
            top: eraserPos.y - strokeWidth / 2,
          }}
        />
      )}
    </div>
  );
}
