import { useEffect, useRef, useState } from 'react';
import { RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import Modal from './Modal';
import './ImageCropEditor.css';

const DEFAULT_ASPECT_RATIOS = [
  { label: '1:1', value: 1 },
  { label: '4:5', value: 4 / 5 },
  { label: '16:9', value: 16 / 9 },
];
const SUPPORTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const PREVIEW_WIDTH = 600;

export const isSupportedCropImageFile = (file) => {
  if (file.type) return SUPPORTED_IMAGE_TYPES.has(file.type);
  return /\.(jpe?g|png|webp)$/i.test(file.name);
};

export default function ImageCropEditor({
  isOpen,
  file,
  source,
  aspectRatios = DEFAULT_ASPECT_RATIOS,
  onCancel,
  onDone,
  title = 'Adjust image',
  circlePreview = false,
}) {
  const canvasRef = useRef(null);
  const imageRef = useRef(null);
  const dragRef = useRef(null);
  const [aspectRatio, setAspectRatio] = useState(aspectRatios[0]?.value || 1);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [imageReady, setImageReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [objectUrl, setObjectUrl] = useState(null);

  useEffect(() => {
    if (!file) {
      setObjectUrl(source || null);
      return undefined;
    }
    const url = URL.createObjectURL(file);
    setObjectUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file, source]);

  useEffect(() => {
    if (!isOpen || !objectUrl) return undefined;
    let active = true;
    const image = new Image();
    image.onload = () => {
      if (!active) return;
      imageRef.current = image;
      setImageReady(true);
      setError('');
    };
    image.onerror = () => {
      if (!active) return;
      setImageReady(false);
      setError('This image could not be opened. Try another image.');
    };
    image.src = objectUrl;
    return () => {
      active = false;
      imageRef.current = null;
      setImageReady(false);
    };
  }, [isOpen, objectUrl]);

  useEffect(() => {
    if (isOpen) {
      setAspectRatio(aspectRatios[0]?.value || 1);
      setZoom(1);
      setRotation(0);
      setOffset({ x: 0, y: 0 });
      setError('');
    }
  }, [isOpen, file, source, aspectRatios]);

  const previewHeight = Math.round(PREVIEW_WIDTH / aspectRatio);

  useEffect(() => {
    const canvas = canvasRef.current;
    const image = imageRef.current;
    if (!isOpen || !imageReady || !canvas || !image) return;
    const context = canvas.getContext('2d');
    if (!context) {
      setError('Image preview is unavailable in this browser.');
      return;
    }
    canvas.width = PREVIEW_WIDTH;
    canvas.height = previewHeight;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = '#17131c';
    context.fillRect(0, 0, canvas.width, canvas.height);
    const sideways = rotation % 180 !== 0;
    const rotatedWidth = sideways ? image.height : image.width;
    const rotatedHeight = sideways ? image.width : image.height;
    const scale = Math.max(canvas.width / rotatedWidth, canvas.height / rotatedHeight) * zoom;
    const maxX = Math.max(0, (rotatedWidth * scale - canvas.width) / 2);
    const maxY = Math.max(0, (rotatedHeight * scale - canvas.height) / 2);
    const safeOffset = {
      x: Math.max(-maxX, Math.min(maxX, offset.x)),
      y: Math.max(-maxY, Math.min(maxY, offset.y)),
    };
    try {
      context.save();
      context.translate(canvas.width / 2 + safeOffset.x, canvas.height / 2 + safeOffset.y);
      context.rotate((rotation * Math.PI) / 180);
      context.scale(scale, scale);
      context.drawImage(image, -image.width / 2, -image.height / 2);
      context.restore();
    } catch {
      setError('This image cannot be edited here. Please choose a local image file.');
    }
  }, [isOpen, imageReady, aspectRatio, previewHeight, zoom, rotation, offset]);

  const changeAspectRatio = (value) => {
    setAspectRatio(value);
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const reset = () => {
    setZoom(1);
    setRotation(0);
    setOffset({ x: 0, y: 0 });
    setError('');
  };

  const handlePointerDown = (event) => {
    if (!imageReady) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { x: event.clientX, y: event.clientY, offset };
  };

  const handlePointerMove = (event) => {
    if (!dragRef.current || !canvasRef.current) return;
    const bounds = canvasRef.current.getBoundingClientRect();
    const scaleX = PREVIEW_WIDTH / bounds.width;
    const scaleY = previewHeight / bounds.height;
    setOffset({
      x: dragRef.current.offset.x + (event.clientX - dragRef.current.x) * scaleX,
      y: dragRef.current.offset.y + (event.clientY - dragRef.current.y) * scaleY,
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleCancel = () => {
    if (!busy) onCancel();
  };

  const createCrop = async () => {
    const image = imageRef.current;
    if (!image || !imageReady) return;
    setBusy(true);
    setError('');
    try {
      const outputWidth = 900;
      const outputHeight = Math.round(outputWidth / aspectRatio);
      const canvas = document.createElement('canvas');
      canvas.width = outputWidth;
      canvas.height = outputHeight;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Image processing is unavailable in this browser.');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, outputWidth, outputHeight);
      const sideways = rotation % 180 !== 0;
      const rotatedWidth = sideways ? image.height : image.width;
      const rotatedHeight = sideways ? image.width : image.height;
      const scale = Math.max(outputWidth / rotatedWidth, outputHeight / rotatedHeight) * zoom;
      const maxX = Math.max(0, (rotatedWidth * scale - outputWidth) / 2);
      const maxY = Math.max(0, (rotatedHeight * scale - outputHeight) / 2);
      const safeX = Math.max(-maxX, Math.min(maxX, offset.x * (outputWidth / PREVIEW_WIDTH)));
      const safeY = Math.max(-maxY, Math.min(maxY, offset.y * (outputHeight / previewHeight)));
      context.save();
      context.translate(outputWidth / 2 + safeX, outputHeight / 2 + safeY);
      context.rotate((rotation * Math.PI) / 180);
      context.scale(scale, scale);
      context.drawImage(image, -image.width / 2, -image.height / 2);
      context.restore();
      const blob = await new Promise((resolve, reject) => {
        canvas.toBlob((result) => {
          if (result) resolve(result);
          else reject(new Error('Could not generate the cropped image.'));
        }, 'image/jpeg', 0.9);
      });
      await onDone(blob);
    } catch (cropError) {
      setError(cropError.message || 'Could not process this image. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleCancel} title={title} maxWidth="760px">
      <div className="zorevi-crop-editor">
        <div className="zorevi-crop-editor__stage">
          <div className="zorevi-crop-editor__viewport" style={{ aspectRatio }}>
            <canvas
              ref={canvasRef}
              className="zorevi-crop-editor__canvas"
              aria-label="Image crop preview. Drag to reposition."
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              style={{ aspectRatio }}
            />
            <div className="zorevi-crop-editor__grid" aria-hidden="true">
              <i /><i /><i /><i /><i /><i /><i /><i /><i />
            </div>
            {circlePreview && <div className="zorevi-crop-editor__circle" aria-hidden="true" />}
            {!imageReady && !error && <span className="zorevi-crop-editor__loading">Loading image…</span>}
          </div>
          <p className="zorevi-crop-editor__hint">Drag the image to position it inside the crop frame.</p>
        </div>

        <div className="zorevi-crop-editor__tools">
          {aspectRatios.length > 1 && (
            <div className="zorevi-crop-editor__ratios" role="group" aria-label="Crop aspect ratio">
              {aspectRatios.map(({ label, value }) => (
                <button key={label} type="button" className={value === aspectRatio ? 'active' : ''} onClick={() => changeAspectRatio(value)}>
                  {label}
                </button>
              ))}
            </div>
          )}
          <label className="zorevi-crop-editor__zoom">
            <button type="button" aria-label="Zoom out" onClick={() => setZoom((current) => Math.max(1, Number((current - 0.1).toFixed(2))))} disabled={busy || zoom <= 1}>
              <ZoomOut size={18} aria-hidden="true" />
            </button>
            <input aria-label="Zoom image" type="range" min="1" max="3" step="0.01" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} />
            <button type="button" aria-label="Zoom in" onClick={() => setZoom((current) => Math.min(3, Number((current + 0.1).toFixed(2))))} disabled={busy || zoom >= 3}>
              <ZoomIn size={18} aria-hidden="true" />
            </button>
          </label>
          <div className="zorevi-crop-editor__buttons">
            <button type="button" className="zorevi-crop-editor__secondary" onClick={reset} disabled={busy}>
              Reset
            </button>
            <button type="button" className="zorevi-crop-editor__secondary" onClick={() => setRotation((current) => (current + 90) % 360)} disabled={busy || !imageReady}>
              <RotateCw size={16} /> Rotate
            </button>
            <span className="zorevi-crop-editor__button-spacer" />
            <button type="button" className="zorevi-crop-editor__cancel" onClick={handleCancel} disabled={busy}>Cancel</button>
            <button type="button" className="zorevi-crop-editor__done" onClick={createCrop} disabled={busy || !imageReady}>
              {busy ? 'Processing…' : 'Done'}
            </button>
          </div>
          {error && <p className="zorevi-crop-editor__error" role="alert">{error}</p>}
        </div>
      </div>
    </Modal>
  );
}
