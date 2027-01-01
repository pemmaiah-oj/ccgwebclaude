
'use client';

import { useRef, useState } from 'react';
import {
  NodeViewWrapper,
  type NodeViewProps,
} from '@tiptap/react';

export default function ResizableImageNodeView({
  node,
  updateAttributes,
  selected,
}: NodeViewProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const startRef = useRef({
    x: 0,
    width: 0,
    height: 0,
  });

  const [resizing, setResizing] = useState(false);
  const [preview, setPreview] = useState<{
    width: number;
    height: number;
  } | null>(null);

  const width = preview?.width ?? node.attrs.width;
  const height = preview?.height ?? node.attrs.height;

  function startResize(event: React.PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();

    const image = imageRef.current;
    if (!image) return;

    const rect = image.getBoundingClientRect();

    startRef.current = {
      x: event.clientX,
      width: rect.width,
      height: rect.height,
    };

    setResizing(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveResize(event: React.PointerEvent<HTMLButtonElement>) {
    if (!resizing) return;

    const delta = event.clientX - startRef.current.x;
    const aspectRatio =
      startRef.current.width / startRef.current.height;

    const maxWidth =
      imageRef.current?.parentElement?.clientWidth ?? 1200;

    const newWidth = Math.max(
      80,
      Math.min(maxWidth, startRef.current.width + delta),
    );

    setPreview({
      width: Math.round(newWidth),
      height: Math.round(newWidth / aspectRatio),
    });
  }

  function finishResize() {
    if (!resizing) return;

    if (preview) {
      updateAttributes({
        width: preview.width,
        height: preview.height,
      });
    }

    setResizing(false);
    setPreview(null);
  }

  return (
    <NodeViewWrapper
      className="relative my-3 inline-block"
      style={{ maxWidth: '100%' }}
    >
      <div
        className={`relative inline-block ${
          selected ? 'ring-2 ring-blue-500' : ''
        }`}
        style={{
          width: width ? `${width}px` : 'auto',
          maxWidth: '100%',
        }}
      >
        <img
          ref={imageRef}
          src={node.attrs.src}
          alt={node.attrs.alt ?? ''}
          title={node.attrs.title ?? ''}
          draggable={false}
          style={{
            display: 'block',
            width: '100%',
            height: height ? `${height}px` : 'auto',
            objectFit: 'contain',
            maxWidth: '100%',
          }}
        />

        {selected && (
          <button
            type="button"
            aria-label="Resize image"
            title="Drag to resize image"
            className="absolute -bottom-2 -right-2 z-20 h-5 w-5 cursor-se-resize rounded-sm border-2 border-white bg-blue-600 shadow"
            onPointerDown={startResize}
            onPointerMove={moveResize}
            onPointerUp={finishResize}
            onPointerCancel={finishResize}
          />
        )}
      </div>
    </NodeViewWrapper>
  );
}
