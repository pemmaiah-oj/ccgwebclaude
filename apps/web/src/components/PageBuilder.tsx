
'use client';

import { useRef, useState } from 'react';
import type { JSONContent } from '@tiptap/react';

import RichTextEditor from '@/components/RichTextEditor';
import { uploadMediaImage } from '@/lib/api';

export type BuilderBlockType =
  | 'hero'
  | 'rich-text'
  | 'image'
  | 'columns'
  | 'gallery'
  | 'cards'
  | 'statistics'
  | 'cta'
  | 'divider';

export interface BuilderBlock {
  id: string;
  type: BuilderBlockType;
  data: Record<string, unknown>;
}

export interface PageBuilderContent {
  type: 'page-builder';
  version: 1;
  blocks: BuilderBlock[];
}

interface PageBuilderProps {
  value: PageBuilderContent;
  onChange: (value: PageBuilderContent) => void;
}

const emptyRichText: JSONContent = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
};

function createId() {
  return `block-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createBlock(type: BuilderBlockType): BuilderBlock {
  const defaults: Record<BuilderBlockType, Record<string, unknown>> = {
    hero: {
      heading: 'Welcome to Cauvery College',
      subtitle: 'Empowering students through quality education.',
      buttonText: 'Explore More',
      buttonUrl: '/about',
      imageUrl: '',
      alignment: 'center',
    },
    'rich-text': {
      content: emptyRichText,
    },
    image: {
      imageUrl: '',
      alt: '',
      caption: '',
      alignment: 'center',
    },
    columns: {
      columns: [
        { heading: 'Column One', text: 'Enter your content here.' },
        { heading: 'Column Two', text: 'Enter your content here.' },
      ],
    },
    gallery: {
      images: [],
    },
    cards: {
      heading: 'Our Programmes',
      cards: [
        { title: 'BCA', description: 'Bachelor of Computer Applications' },
        { title: 'BSc Computer Science', description: 'Explore computer science.' },
      ],
    },
    statistics: {
      items: [
        { number: '17 Acres', label: 'Campus' },
        { number: '55000+', label: 'Library Books' },
        { number: '3', label: 'Computer Labs' },
      ],
    },
    cta: {
      heading: 'Admissions Open',
      description: 'Take the next step towards your future.',
      buttonText: 'Apply Now',
      buttonUrl: '/admissions',
    },
    divider: {},
  };

  return {
    id: createId(),
    type,
    data: defaults[type],
  };
}

export default function PageBuilder({
  value,
  onChange,
}: PageBuilderProps) {
  const [uploadingId, setUploadingId] = useState('');
  const [uploadError, setUploadError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetRef = useRef<{
    blockId: string;
    field: string;
    arrayField?: string;
    index?: number;
  } | null>(null);

  function updateBlocks(blocks: BuilderBlock[]) {
    onChange({
      type: 'page-builder',
      version: 1,
      blocks,
    });
  }

  function updateBlock(
    blockId: string,
    updates: Record<string, unknown>,
  ) {
    updateBlocks(
      value.blocks.map((block) =>
        block.id === blockId
          ? { ...block, data: { ...block.data, ...updates } }
          : block,
      ),
    );
  }

  function addBlock(type: BuilderBlockType) {
    updateBlocks([...value.blocks, createBlock(type)]);
  }

  function removeBlock(blockId: string) {
    updateBlocks(value.blocks.filter((block) => block.id !== blockId));
  }

  function moveBlock(blockId: string, direction: -1 | 1) {
    const blocks = [...value.blocks];
    const index = blocks.findIndex((block) => block.id === blockId);
    const nextIndex = index + direction;

    if (index < 0 || nextIndex < 0 || nextIndex >= blocks.length) {
      return;
    }

    [blocks[index], blocks[nextIndex]] = [
      blocks[nextIndex],
      blocks[index],
    ];

    updateBlocks(blocks);
  }

  function openImagePicker(blockId: string, field = 'imageUrl') {
    setUploadError('');
    uploadTargetRef.current = { blockId, field };
    fileInputRef.current?.click();
  }

  async function handleImageUpload(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    const target = uploadTargetRef.current;

    if (!file || !target) return;

    const allowedTypes = [
      'image/jpeg',
      'image/png',
      'image/webp',
      'image/gif',
    ];

    if (!allowedTypes.includes(file.type)) {
      setUploadError('Select a JPEG, PNG, WEBP or GIF image.');
      event.target.value = '';
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Image size must not exceed 5 MB.');
      event.target.value = '';
      return;
    }

    setUploadingId(target.blockId);
    setUploadError('');

    try {
      const result = await uploadMediaImage(file);

      if (target.arrayField && target.index !== undefined) {
        const block = value.blocks.find(
          (item) => item.id === target.blockId,
        );

        if (block) {
          updateArrayItem(
            block,
            target.arrayField,
            target.index,
            { [target.field]: result.image.url },
          );
        }
      } else {
        updateBlock(target.blockId, {
          [target.field]: result.image.url,
        });
      }
    } catch (error) {
      setUploadError(
        error instanceof Error
          ? error.message
          : 'Image upload failed.',
      );
    } finally {
      setUploadingId('');
      uploadTargetRef.current = null;
      event.target.value = '';
    }
  }

  function updateArrayItem(
    block: BuilderBlock,
    field: string,
    index: number,
    updates: Record<string, unknown>,
  ) {
    const current = Array.isArray(block.data[field])
      ? [...(block.data[field] as Record<string, unknown>[])]
      : [];

    current[index] = { ...current[index], ...updates };

    updateBlock(block.id, { [field]: current });
  }

  function addArrayItem(
    block: BuilderBlock,
    field: string,
    item: Record<string, unknown>,
  ) {
    const current = Array.isArray(block.data[field])
      ? [...(block.data[field] as Record<string, unknown>[])]
      : [];

    updateBlock(block.id, { [field]: [...current, item] });
  }

  function removeArrayItem(
    block: BuilderBlock,
    field: string,
    index: number,
  ) {
    const current = Array.isArray(block.data[field])
      ? [...(block.data[field] as unknown[])]
      : [];

    current.splice(index, 1);
    updateBlock(block.id, { [field]: current });
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500';

  const buttonClass =
    'rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium hover:bg-slate-50';

  function textInput(
    label: string,
    value: unknown,
    onValueChange: (value: string) => void,
    placeholder = '',
  ) {
    return (
      <label className="block space-y-1">
        <span className="text-sm font-semibold text-slate-700">
          {label}
        </span>
        <input
          className={inputClass}
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onValueChange(event.target.value)}
          placeholder={placeholder}
        />
      </label>
    );
  }

  function textArea(
    label: string,
    value: unknown,
    onValueChange: (value: string) => void,
  ) {
    return (
      <label className="block space-y-1">
        <span className="text-sm font-semibold text-slate-700">
          {label}
        </span>
        <textarea
          className={inputClass}
          rows={3}
          value={typeof value === 'string' ? value : ''}
          onChange={(event) => onValueChange(event.target.value)}
        />
      </label>
    );
  }

  function imageField(
    block: BuilderBlock,
    field = 'imageUrl',
    label = 'Image',
  ) {
    const url =
      typeof block.data[field] === 'string'
        ? (block.data[field] as string)
        : '';

    return (
      <div className="space-y-2">
        <label className="block text-sm font-semibold text-slate-700">
          {label}
        </label>

        {url && (
          <img
            src={url}
            alt="Selected upload"
            className="max-h-48 w-full rounded-lg border border-slate-200 object-contain"
          />
        )}

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={buttonClass}
            disabled={uploadingId === block.id}
            onClick={() => openImagePicker(block.id, field)}
          >
            {uploadingId === block.id
              ? 'Uploading...'
              : 'Upload Image'}
          </button>

          {url && (
            <button
              type="button"
              className={buttonClass}
              onClick={() => updateBlock(block.id, { [field]: '' })}
            >
              Remove Image
            </button>
          )}
        </div>
      </div>
    );
  }

  function renderBlockEditor(block: BuilderBlock) {
    const data = block.data;

    switch (block.type) {
      case 'hero':
        return (
          <div className="space-y-4">
            {textInput('Heading', data.heading, (v) =>
              updateBlock(block.id, { heading: v }),
            )}
            {textArea('Subtitle', data.subtitle, (v) =>
              updateBlock(block.id, { subtitle: v }),
            )}
            {imageField(block)}
            {textInput('Button Text', data.buttonText, (v) =>
              updateBlock(block.id, { buttonText: v }),
            )}
            {textInput('Button URL', data.buttonUrl, (v) =>
              updateBlock(block.id, { buttonUrl: v }),
            )}
            <label className="block space-y-1">
              <span className="text-sm font-semibold text-slate-700">
                Text Alignment
              </span>
              <select
                className={inputClass}
                value={String(data.alignment ?? 'center')}
                onChange={(e) =>
                  updateBlock(block.id, { alignment: e.target.value })
                }
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </label>
          </div>
        );

      case 'rich-text': {
        const richContent =
          data.content &&
          typeof data.content === 'object' &&
          (data.content as JSONContent).type === 'doc'
            ? (data.content as JSONContent)
            : emptyRichText;

        return (
          <RichTextEditor
            key={block.id}
            value={richContent}
            onChange={(content) =>
              updateBlock(block.id, { content })
            }
          />
        );
      }

      case 'image':
        return (
          <div className="space-y-4">
            {imageField(block)}
            {textInput('Alternative Text', data.alt, (v) =>
              updateBlock(block.id, { alt: v }),
            )}
            {textInput('Caption', data.caption, (v) =>
              updateBlock(block.id, { caption: v }),
            )}
            <label className="block space-y-1">
              <span className="text-sm font-semibold text-slate-700">
                Alignment
              </span>
              <select
                className={inputClass}
                value={String(data.alignment ?? 'center')}
                onChange={(e) =>
                  updateBlock(block.id, { alignment: e.target.value })
                }
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </label>
          </div>
        );

      case 'columns': {
        const columns = Array.isArray(data.columns)
          ? (data.columns as Record<string, unknown>[])
          : [];

        return (
          <div className="space-y-4">
            <label className="block space-y-1">
              <span className="text-sm font-semibold text-slate-700">
                Number of Columns
              </span>
              <select
                className={inputClass}
                value={String(columns.length)}
                onChange={(e) => {
                  const count = Number(e.target.value);
                  const next = Array.from({ length: count }, (_, i) =>
                    columns[i] ?? {
                      heading: `Column ${i + 1}`,
                      text: 'Enter your content here.',
                    },
                  );
                  updateBlock(block.id, { columns: next });
                }}
              >
                <option value="2">Two Columns</option>
                <option value="3">Three Columns</option>
              </select>
            </label>

            {columns.map((column, index) => (
              <div
                key={index}
                className="space-y-3 rounded-lg border border-slate-200 p-3"
              >
                <h4 className="font-semibold text-slate-800">
                  Column {index + 1}
                </h4>
                {textInput('Heading', column.heading, (v) =>
                  updateArrayItem(block, 'columns', index, { heading: v }),
                )}
                {textArea('Text', column.text, (v) =>
                  updateArrayItem(block, 'columns', index, { text: v }),
                )}
              </div>
            ))}
          </div>
        );
      }

      case 'gallery': {
        const images = Array.isArray(data.images)
          ? (data.images as Record<string, unknown>[])
          : [];

        return (
          <div className="space-y-3">
            {images.map((image, index) => (
              <div
                key={index}
                className="flex items-center gap-3 rounded-lg border border-slate-200 p-2"
              >
                <img
                  src={String(image.url ?? '')}
                  alt=""
                  className="h-16 w-20 rounded object-cover"
                />
                <span className="min-w-0 flex-1 truncate text-sm">
                  {String(image.caption ?? `Gallery image ${index + 1}`)}
                </span>
                <button
                  type="button"
                  className={buttonClass}
                  disabled={uploadingId === block.id}
                  onClick={() => {
                    setUploadError('');
                    uploadTargetRef.current = {
                      blockId: block.id,
                      field: 'url',
                      arrayField: 'images',
                      index,
                    };
                    fileInputRef.current?.click();
                  }}
                >
                  {uploadingId === block.id
                    ? 'Uploading...'
                    : 'Upload from Computer'}
                </button>
                <button
                  type="button"
                  className="text-sm font-semibold text-red-600"
                  onClick={() => removeArrayItem(block, 'images', index)}
                >
                  Remove
                </button>
              </div>
            ))}

            <button
              type="button"
              className={buttonClass}
              onClick={() =>
                addArrayItem(block, 'images', {
                  url: '',
                  caption: '',
                })
              }
            >
              + Add Gallery Image
            </button>

            {images.map((image, index) => (
              <div key={`edit-${index}`} className="space-y-2 rounded-lg bg-slate-50 p-3">
                {textInput('Image URL', image.url, (v) =>
                  updateArrayItem(block, 'images', index, { url: v }),
                )}
                {textInput('Caption', image.caption, (v) =>
                  updateArrayItem(block, 'images', index, { caption: v }),
                )}
              </div>
            ))}
          </div>
        );
      }

      case 'cards': {
        const cards = Array.isArray(data.cards)
          ? (data.cards as Record<string, unknown>[])
          : [];

        return (
          <div className="space-y-4">
            {textInput('Section Heading', data.heading, (v) =>
              updateBlock(block.id, { heading: v }),
            )}

            {cards.map((card, index) => (
              <div
                key={index}
                className="space-y-3 rounded-lg border border-slate-200 p-3"
              >
                <h4 className="font-semibold">Card {index + 1}</h4>
                {textInput('Title', card.title, (v) =>
                  updateArrayItem(block, 'cards', index, { title: v }),
                )}
                {textArea('Description', card.description, (v) =>
                  updateArrayItem(block, 'cards', index, {
                    description: v,
                  }),
                )}
                <button
                  type="button"
                  className="text-sm font-semibold text-red-600"
                  onClick={() => removeArrayItem(block, 'cards', index)}
                >
                  Remove Card
                </button>
              </div>
            ))}

            <button
              type="button"
              className={buttonClass}
              onClick={() =>
                addArrayItem(block, 'cards', {
                  title: 'New Card',
                  description: 'Enter description.',
                })
              }
            >
              + Add Card
            </button>
          </div>
        );
      }

      case 'statistics': {
        const items = Array.isArray(data.items)
          ? (data.items as Record<string, unknown>[])
          : [];

        return (
          <div className="space-y-3">
            {items.map((item, index) => (
              <div
                key={index}
                className="space-y-2 rounded-lg border border-slate-200 p-3"
              >
                {textInput('Number / Value', item.number, (v) =>
                  updateArrayItem(block, 'items', index, { number: v }),
                )}
                {textInput('Label', item.label, (v) =>
                  updateArrayItem(block, 'items', index, { label: v }),
                )}
                <button
                  type="button"
                  className="text-sm font-semibold text-red-600"
                  onClick={() => removeArrayItem(block, 'items', index)}
                >
                  Remove
                </button>
              </div>
            ))}

            <button
              type="button"
              className={buttonClass}
              onClick={() =>
                addArrayItem(block, 'items', {
                  number: '100+',
                  label: 'New Statistic',
                })
              }
            >
              + Add Statistic
            </button>
          </div>
        );
      }

      case 'cta':
        return (
          <div className="space-y-4">
            {textInput('Heading', data.heading, (v) =>
              updateBlock(block.id, { heading: v }),
            )}
            {textArea('Description', data.description, (v) =>
              updateBlock(block.id, { description: v }),
            )}
            {textInput('Button Text', data.buttonText, (v) =>
              updateBlock(block.id, { buttonText: v }),
            )}
            {textInput('Button URL', data.buttonUrl, (v) =>
              updateBlock(block.id, { buttonUrl: v }),
            )}
          </div>
        );

      case 'divider':
        return (
          <p className="text-sm text-slate-500">
            A horizontal divider will be displayed between page sections.
          </p>
        );

      default:
        return null;
    }
  }

  const blockLabels: { type: BuilderBlockType; label: string }[] = [
    { type: 'hero', label: 'Hero Banner' },
    { type: 'rich-text', label: 'Rich Text' },
    { type: 'image', label: 'Image' },
    { type: 'columns', label: 'Columns' },
    { type: 'gallery', label: 'Image Gallery' },
    { type: 'cards', label: 'Information Cards' },
    { type: 'statistics', label: 'Statistics' },
    { type: 'cta', label: 'Call to Action' },
    { type: 'divider', label: 'Divider' },
  ];

  return (
    <div className="space-y-5">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={handleImageUpload}
      />

      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
        <h3 className="font-bold text-slate-900">Add Content Block</h3>
        <p className="mt-1 text-sm text-slate-500">
          Select a section to add to your page.
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          {blockLabels.map((item) => (
            <button
              key={item.type}
              type="button"
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-700 hover:border-amber-500 hover:bg-amber-50"
              onClick={() => addBlock(item.type)}
            >
              + {item.label}
            </button>
          ))}
        </div>
      </div>

      {uploadError && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {uploadError}
        </div>
      )}

      {value.blocks.length === 0 && (
        <div className="rounded-xl border-2 border-dashed border-slate-300 p-10 text-center">
          <p className="font-semibold text-slate-700">
            Your page is empty.
          </p>
          <p className="mt-1 text-sm text-slate-500">
            Add your first content block using the buttons above.
          </p>
        </div>
      )}

      {value.blocks.map((block, index) => (
        <section
          key={block.id}
          className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                Block {index + 1}
              </span>
              <h3 className="font-bold text-slate-900">
                {blockLabels.find((item) => item.type === block.type)?.label}
              </h3>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={buttonClass}
                disabled={index === 0}
                onClick={() => moveBlock(block.id, -1)}
              >
                ↑ Move Up
              </button>
              <button
                type="button"
                className={buttonClass}
                disabled={index === value.blocks.length - 1}
                onClick={() => moveBlock(block.id, 1)}
              >
                ↓ Move Down
              </button>
              <button
                type="button"
                className="rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                onClick={() => removeBlock(block.id)}
              >
                Remove
              </button>
            </div>
          </div>

          <div className="space-y-4 p-4">
            {renderBlockEditor(block)}
          </div>
        </section>
      ))}
    </div>
  );
}
