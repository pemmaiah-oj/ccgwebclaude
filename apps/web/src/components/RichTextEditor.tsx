'use client';

import { useRef, useState } from 'react';
import {
  useEditor,
  EditorContent,
  type JSONContent,
  ReactNodeViewRenderer,
  NodeViewWrapper,
  type NodeViewProps,
} from '@tiptap/react';
import { Extension } from '@tiptap/core';

import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import TextAlign from '@tiptap/extension-text-align';
import { Table } from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table-row';
import TableCell from '@tiptap/extension-table-cell';
import TableHeader from '@tiptap/extension-table-header';
import Color from '@tiptap/extension-color';
import { TextStyle } from '@tiptap/extension-text-style';

import { uploadMediaImage } from '@/lib/api';

type ImageAlignment = 'left' | 'center' | 'right' | 'wrap-left' | 'wrap-right';

const FontSize = Extension.create({
  name: 'fontSize',
  addGlobalAttributes() {
    return [
      {
        types: ['textStyle'],
        attributes: {
          fontSize: {
            default: null,
            parseHTML: (element) => element.style.fontSize || null,
            renderHTML: (attributes) =>
              attributes.fontSize ? { style: `font-size: ${attributes.fontSize}` } : {},
          },
        },
      },
    ];
  },
});

function ResizableImageView({
  node,
  updateAttributes,
  selected,
  editor,
  getPos,
}: NodeViewProps) {
  const imageRef = useRef<HTMLImageElement>(null);
  const startRef = useRef({ x: 0, width: 0, ratio: 1 });
  const [previewWidth, setPreviewWidth] = useState<number | null>(null);

  const alignment = (node.attrs.align || 'center') as ImageAlignment;
  const storedWidth = typeof node.attrs.width === 'number' ? node.attrs.width : null;
  const storedHeight = typeof node.attrs.height === 'number' ? node.attrs.height : null;
  const displayWidth = previewWidth ?? storedWidth;

  function selectImage() {
    const position = getPos();
    if (typeof position === 'number') editor.commands.setNodeSelection(position);
  }

  function startResize(event: React.PointerEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    selectImage();

    const image = imageRef.current;
    if (!image) return;

    const rect = image.getBoundingClientRect();
    startRef.current = {
      x: event.clientX,
      width: rect.width,
      ratio: rect.width / Math.max(rect.height, 1),
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveResize(event: React.PointerEvent<HTMLButtonElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const parentWidth = imageRef.current?.parentElement?.parentElement?.clientWidth ?? 1200;
    const nextWidth = Math.max(
      80,
      Math.min(parentWidth, startRef.current.width + event.clientX - startRef.current.x),
    );
    setPreviewWidth(Math.round(nextWidth));
  }

  function finishResize(event: React.PointerEvent<HTMLButtonElement>) {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;

    if (previewWidth !== null) {
      updateAttributes({
        width: previewWidth,
        height: Math.round(previewWidth / startRef.current.ratio),
      });
    }

    setPreviewWidth(null);
    event.currentTarget.releasePointerCapture(event.pointerId);
  }

  const floatMode = alignment === 'wrap-left' || alignment === 'wrap-right';
  const wrapperStyle: React.CSSProperties = {
    display: 'block',
    width: displayWidth ? `${displayWidth}px` : 'fit-content',
    maxWidth: '100%',
    textAlign: 'left',
    float: alignment === 'wrap-left' ? 'left' : alignment === 'wrap-right' ? 'right' : 'none',
    margin:
      alignment === 'left' ? '12px auto 12px 0'
      : alignment === 'right' ? '12px 0 12px auto'
      : alignment === 'center' ? '12px auto'
      : alignment === 'wrap-left' ? '8px 18px 12px 0'
      : '8px 0 12px 18px',
    clear: floatMode ? 'none' : 'both',
  };

  return (
    <NodeViewWrapper
      as="div"
      className={`relative ${selected ? 'z-10' : ''}`}
      style={wrapperStyle}
      data-image-align={alignment}
    >
      <span className="relative inline-block max-w-full align-top">
        <img
          ref={imageRef}
          src={node.attrs.src}
          alt={node.attrs.alt ?? ''}
          title={node.attrs.title ?? ''}
          draggable={false}
          onClick={selectImage}
          onMouseDown={(event) => event.stopPropagation()}
          style={{
            display: 'block',
            width: displayWidth ? `${displayWidth}px` : 'auto',
            height: previewWidth
              ? `${Math.round(previewWidth / startRef.current.ratio)}px`
              : storedHeight
                ? `${storedHeight}px`
                : 'auto',
            maxWidth: '100%',
            objectFit: 'contain',
            cursor: 'pointer',
            outline: selected ? '2px solid #2563eb' : 'none',
            outlineOffset: '3px',
          }}
        />
        {selected && (
          <>
            <span className="pointer-events-none absolute -top-7 left-0 rounded bg-blue-600 px-2 py-1 text-[11px] text-white">
              Selected image
            </span>
            <button
              type="button"
              aria-label="Resize image"
              title="Drag to resize"
              className="absolute -bottom-2 -right-2 z-20 h-5 w-5 touch-none cursor-se-resize rounded-sm border-2 border-white bg-blue-600 shadow"
              onPointerDown={startResize}
              onPointerMove={moveResize}
              onPointerUp={finishResize}
              onPointerCancel={finishResize}
            />
          </>
        )}
      </span>
    </NodeViewWrapper>
  );
}

interface RichTextEditorProps {
  value?: JSONContent;
  onChange: (content: JSONContent) => void;
}

export default function RichTextEditor({ value, onChange }: RichTextEditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadPositionRef = useRef<number | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [tableRows, setTableRows] = useState('3');
  const [tableCols, setTableCols] = useState('3');

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        defaultProtocol: 'https',
      }),
      Image.extend({
        addAttributes() {
          return {
            ...this.parent?.(),
            width: {
              default: null,
              parseHTML: (element) => {
                const raw = element.getAttribute('width') || element.style.width;
                const parsed = raw ? Number.parseInt(raw, 10) : null;
                return Number.isFinite(parsed) ? parsed : null;
              },
              renderHTML: (attributes) => attributes.width ? { width: attributes.width } : {},
            },
            height: {
              default: null,
              parseHTML: (element) => {
                const raw = element.getAttribute('height') || element.style.height;
                const parsed = raw ? Number.parseInt(raw, 10) : null;
                return Number.isFinite(parsed) ? parsed : null;
              },
              renderHTML: (attributes) => attributes.height ? { height: attributes.height } : {},
            },
            align: {
              default: 'center',
              parseHTML: (element) =>
                element.getAttribute('data-align') ||
                element.parentElement?.getAttribute('data-image-align') ||
                'center',
              renderHTML: (attributes) => ({ 'data-align': attributes.align }),
            },
          };
        },
        addNodeView() {
          return ReactNodeViewRenderer(ResizableImageView);
        },
      }).configure({ allowBase64: false }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      TextStyle,
      FontSize,
      Color,
      Table.configure({
        resizable: true,
        lastColumnResizable: true,
        allowTableNodeSelection: true,
      }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content: value ?? { type: 'doc', content: [{ type: 'paragraph' }] },
    onUpdate: ({ editor: currentEditor }) => onChange(currentEditor.getJSON()),
    editorProps: {
      attributes: {
        class:
          'prose prose-slate max-w-none min-h-[380px] px-5 py-4 focus:outline-none [&_table]:w-full [&_table]:border-collapse [&_td]:min-w-[80px] [&_td]:border [&_td]:border-slate-400 [&_td]:p-2 [&_th]:min-w-[80px] [&_th]:border [&_th]:border-slate-400 [&_th]:bg-slate-100 [&_th]:p-2 [&_img]:max-w-full',
      },
    },
  });

  if (!editor) {
    return (
      <div className="min-h-[380px] rounded-lg border border-slate-300 p-5 text-slate-400">
        Loading editor...
      </div>
    );
  }

  const activeEditor = editor;
  const toolButton =
    'rounded border border-slate-300 bg-white px-3 py-2 text-sm font-semibold hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-40';
  const activeButton = 'border-amber-500 bg-amber-100 text-amber-900';
  const isImageSelected = activeEditor.isActive('image');
  const isTableSelected = activeEditor.isActive('table');

  function run(command: () => boolean) {
    command();
  }

  function addLink() {
    const previousUrl = activeEditor.getAttributes('link').href ?? '';
    const url = window.prompt('Enter link URL:', previousUrl);
    if (url === null) return;

    if (!url.trim()) {
      activeEditor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }

    activeEditor.chain().focus().extendMarkRange('link').setLink({ href: url.trim() }).run();
  }

  function openImagePicker() {
    setUploadError('');
    uploadPositionRef.current = activeEditor.state.selection.from;
    fileInputRef.current?.click();
  }

  async function handleImageUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (!allowedTypes.includes(file.type)) {
      setUploadError('Please select a JPEG, PNG, WEBP or GIF image.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Image size must not exceed 5 MB.');
      event.target.value = '';
      return;
    }

    setUploading(true);
    setUploadError('');
    try {
      const result = await uploadMediaImage(file);
      const position = uploadPositionRef.current ?? activeEditor.state.selection.from;
      activeEditor
        .chain()
        .focus()
        .setTextSelection(position)
        .setImage({ src: result.image.url, alt: file.name, title: file.name })
        .run();
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'Image upload failed.');
    } finally {
      setUploading(false);
      event.target.value = '';
      uploadPositionRef.current = null;
    }
  }

  function alignText(alignment: 'left' | 'center' | 'right' | 'justify') {
    if (isImageSelected) return;
    activeEditor.chain().focus().setTextAlign(alignment).run();
  }

  function alignImage(alignment: ImageAlignment) {
    if (!isImageSelected) return;
    activeEditor.chain().focus().updateAttributes('image', { align: alignment }).run();
  }

  function insertTable() {
    const rows = Math.max(1, Math.min(20, Number(tableRows) || 3));
    const cols = Math.max(1, Math.min(12, Number(tableCols) || 3));
    activeEditor.chain().focus().insertTable({ rows, cols, withHeaderRow: true }).run();
  }

  function setFontSize(size: string) {
    if (size) activeEditor.chain().focus().setMark('textStyle', { fontSize: size }).run();
    else activeEditor.chain().focus().setMark('textStyle', { fontSize: null }).removeEmptyTextStyle().run();
  }

  const tableAction = (label: string, action: () => boolean, title?: string) => (
    <button
      key={label}
      type="button"
      className={toolButton}
      title={title ?? label}
      disabled={!isTableSelected}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => run(action)}
    >
      {label}
    </button>
  );

  return (
    <div className="overflow-hidden rounded-lg border border-slate-300 bg-white">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-slate-50 p-3">
        <button type="button" className={toolButton} title="Undo" disabled={!activeEditor.can().undo()}
          onMouseDown={(e) => e.preventDefault()} onClick={() => activeEditor.chain().focus().undo().run()}>
          Undo
        </button>
        <button type="button" className={toolButton} title="Redo" disabled={!activeEditor.can().redo()}
          onMouseDown={(e) => e.preventDefault()} onClick={() => activeEditor.chain().focus().redo().run()}>
          Redo
        </button>

        <select aria-label="Text style" className="rounded border border-slate-300 bg-white px-2 py-2 text-sm"
          value={activeEditor.isActive('heading', { level: 1 }) ? 'h1'
            : activeEditor.isActive('heading', { level: 2 }) ? 'h2'
            : activeEditor.isActive('heading', { level: 3 }) ? 'h3' : 'paragraph'}
          onChange={(e) => {
            const selected = e.target.value;
            if (selected === 'paragraph') activeEditor.chain().focus().setParagraph().run();
            else activeEditor.chain().focus().toggleHeading({ level: Number(selected.slice(1)) as 1 | 2 | 3 }).run();
          }}>
          <option value="paragraph">Paragraph</option><option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option><option value="h3">Heading 3</option>
        </select>

        {[
          { label: 'B', title: 'Bold', active: activeEditor.isActive('bold'), action: () => activeEditor.chain().focus().toggleBold().run(), extra: 'font-bold' },
          { label: 'I', title: 'Italic', active: activeEditor.isActive('italic'), action: () => activeEditor.chain().focus().toggleItalic().run(), extra: 'italic' },
          { label: 'U', title: 'Underline', active: activeEditor.isActive('underline'), action: () => activeEditor.chain().focus().toggleUnderline().run(), extra: 'underline' },
          { label: 'S', title: 'Strikethrough', active: activeEditor.isActive('strike'), action: () => activeEditor.chain().focus().toggleStrike().run(), extra: 'line-through' },
        ].map((item) => (
          <button key={item.title} type="button" title={item.title}
            className={`${toolButton} ${item.extra} ${item.active ? activeButton : ''}`}
            onMouseDown={(e) => e.preventDefault()} onClick={item.action}>{item.label}</button>
        ))}

        <select aria-label="Font size" defaultValue="" className="rounded border border-slate-300 bg-white px-2 py-2 text-sm"
          onChange={(e) => setFontSize(e.target.value)}>
          <option value="">Font size</option><option value="12px">12</option><option value="14px">14</option>
          <option value="16px">16</option><option value="18px">18</option><option value="20px">20</option>
          <option value="24px">24</option><option value="28px">28</option><option value="32px">32</option>
          <option value="36px">36</option>
        </select>

        <label className={`${toolButton} flex cursor-pointer items-center gap-2`} onMouseDown={(e) => e.preventDefault()}>
          Text colour <input type="color" aria-label="Text colour" className="h-5 w-6 cursor-pointer"
            onChange={(e) => activeEditor.chain().focus().setColor(e.target.value).run()} />
        </label>

        <button type="button" className={toolButton} title="Clear text formatting"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => activeEditor.chain().focus().unsetAllMarks().clearNodes().run()}>Clear format</button>

        <span className="mx-1 h-7 border-l border-slate-300" />

        {(['left', 'center', 'right', 'justify'] as const).map((alignment) => (
          <button key={alignment} type="button" className={`${toolButton} ${activeEditor.isActive({ textAlign: alignment }) ? activeButton : ''}`}
            title={`Align text ${alignment}`} onMouseDown={(e) => e.preventDefault()}
            onClick={() => alignText(alignment)}>{alignment[0].toUpperCase() + alignment.slice(1)}</button>
        ))}

        <button type="button" className={`${toolButton} ${activeEditor.isActive('bulletList') ? activeButton : ''}`}
          onMouseDown={(e) => e.preventDefault()} onClick={() => activeEditor.chain().focus().toggleBulletList().run()}>• Bullets</button>
        <button type="button" className={`${toolButton} ${activeEditor.isActive('orderedList') ? activeButton : ''}`}
          onMouseDown={(e) => e.preventDefault()} onClick={() => activeEditor.chain().focus().toggleOrderedList().run()}>1. Numbered</button>
        <button type="button" className={`${toolButton} ${activeEditor.isActive('blockquote') ? activeButton : ''}`}
          onMouseDown={(e) => e.preventDefault()} onClick={() => activeEditor.chain().focus().toggleBlockquote().run()}>Quote</button>
        <button type="button" className={`${toolButton} ${activeEditor.isActive('codeBlock') ? activeButton : ''}`}
          onMouseDown={(e) => e.preventDefault()} onClick={() => activeEditor.chain().focus().toggleCodeBlock().run()}>Code block</button>
        <button type="button" className={toolButton} onMouseDown={(e) => e.preventDefault()}
          onClick={() => activeEditor.chain().focus().setHorizontalRule().run()}>Horizontal line</button>
        <button type="button" className={toolButton} onMouseDown={(e) => e.preventDefault()}
          onClick={() => activeEditor.chain().focus().setHardBreak().run()}>Line break</button>
        <button type="button" className={toolButton} title="Insert or edit hyperlink"
          onMouseDown={(e) => e.preventDefault()} onClick={addLink}>Link</button>

        <span className="mx-1 h-7 border-l border-slate-300" />

        <button type="button" className={toolButton} disabled={uploading}
          onMouseDown={(e) => e.preventDefault()} onClick={openImagePicker}>
          {uploading ? 'Uploading...' : 'Upload image'}
        </button>
        <input ref={fileInputRef} type="file" accept="image/jpeg,image/png,image/webp,image/gif"
          className="hidden" onChange={handleImageUpload} />

        <div className="flex flex-wrap items-center gap-1 rounded border border-blue-200 bg-blue-50 p-1">
          <span className="px-1 text-xs font-semibold text-blue-900">Image</span>
          {([
            ['Left', 'left'], ['Centre', 'center'], ['Right', 'right'],
            ['Text wraps left', 'wrap-left'], ['Text wraps right', 'wrap-right'],
          ] as [string, ImageAlignment][]).map(([label, alignment]) => (
            <button key={alignment} type="button" disabled={!isImageSelected}
              className={`${toolButton} px-2 py-1 text-xs ${isImageSelected && activeEditor.getAttributes('image').align === alignment ? activeButton : ''}`}
              title={label} onMouseDown={(e) => e.preventDefault()}
              onClick={() => alignImage(alignment)}>{label}</button>
          ))}
          <button type="button" className={`${toolButton} px-2 py-1 text-xs`} disabled={!isImageSelected}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => {
              const alt = window.prompt('Image alternative text:', activeEditor.getAttributes('image').alt ?? '');
              if (alt !== null) activeEditor.chain().focus().updateAttributes('image', { alt }).run();
            }}>Alt text</button>
          <button type="button" className={`${toolButton} px-2 py-1 text-xs`} disabled={!isImageSelected}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => activeEditor.chain().focus().updateAttributes('image', { width: null, height: null }).run()}>
            Reset size
          </button>
        </div>

        <span className="mx-1 h-7 border-l border-slate-300" />

        <div className="flex flex-wrap items-center gap-1 rounded border border-emerald-200 bg-emerald-50 p-1">
          <span className="px-1 text-xs font-semibold text-emerald-900">Table</span>
          <input aria-label="Table rows" type="number" min="1" max="20" value={tableRows}
            onChange={(e) => setTableRows(e.target.value)} className="w-14 rounded border px-2 py-1 text-xs" />
          <span className="text-xs">rows</span>
          <input aria-label="Table columns" type="number" min="1" max="12" value={tableCols}
            onChange={(e) => setTableCols(e.target.value)} className="w-14 rounded border px-2 py-1 text-xs" />
          <span className="text-xs">cols</span>
          <button type="button" className={`${toolButton} px-2 py-1 text-xs`}
            onMouseDown={(e) => e.preventDefault()} onClick={insertTable}>Insert</button>
          {tableAction('+ Row above', () => activeEditor.chain().focus().addRowBefore().run())}
          {tableAction('+ Row below', () => activeEditor.chain().focus().addRowAfter().run())}
          {tableAction('− Row', () => activeEditor.chain().focus().deleteRow().run())}
          {tableAction('+ Col left', () => activeEditor.chain().focus().addColumnBefore().run())}
          {tableAction('+ Col right', () => activeEditor.chain().focus().addColumnAfter().run())}
          {tableAction('− Col', () => activeEditor.chain().focus().deleteColumn().run())}
          {tableAction('Header row', () => activeEditor.chain().focus().toggleHeaderRow().run())}
          {tableAction('Header col', () => activeEditor.chain().focus().toggleHeaderColumn().run())}
          {tableAction('Header cell', () => activeEditor.chain().focus().toggleHeaderCell().run())}
          {tableAction('Merge cells', () => activeEditor.chain().focus().mergeCells().run())}
          {tableAction('Split cell', () => activeEditor.chain().focus().splitCell().run())}
          {tableAction('Delete table', () => activeEditor.chain().focus().deleteTable().run())}
        </div>
      </div>

      {uploading && <div className="border-b border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-800">
        Uploading image to Cloudinary. Please wait...
      </div>}
      {uploadError && <div role="alert" className="border-b border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
        {uploadError}
      </div>}

      <EditorContent editor={activeEditor} />

      <div className="border-t border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-500">
        Rich Text Editor · Cauvery College CMS · Images, text formatting and table editing
      </div>
    </div>
  );
}
