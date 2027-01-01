
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import type { JSONContent } from '@tiptap/react';

import { apiRequest } from '@/lib/api';
import RichTextEditor from '@/components/RichTextEditor';
import PageBuilder, {
  type PageBuilderContent,
} from '@/components/PageBuilder';

interface ExistingPage {
  id: string;
  title: string;
  slug: string;
}

type EditorMode = 'rich-text' | 'visual-builder';

const EMPTY_CONTENT: JSONContent = {
  type: 'doc',
  content: [{ type: 'paragraph' }],
};

const EMPTY_BUILDER_CONTENT: PageBuilderContent = {
  type: 'page-builder',
  version: 1,
  blocks: [],
};

export default function NewPage() {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [content, setContent] = useState<JSONContent>(EMPTY_CONTENT);
  const [builderContent, setBuilderContent] =
    useState<PageBuilderContent>(EMPTY_BUILDER_CONTENT);

  const [editorMode, setEditorMode] = useState<EditorMode>('rich-text');

  const [parentId, setParentId] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [seoKeywords, setSeoKeywords] = useState('');

  const [pages, setPages] = useState<ExistingPage[]>([]);
  const [slugEdited, setSlugEdited] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadPages() {
      try {
        const result = await apiRequest<ExistingPage[]>('/pages');
        setPages(result);
      } catch {
        // Parent page selection remains optional.
      }
    }

    loadPages();
  }, []);

  function generateSlug(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function handleTitleChange(value: string) {
    setTitle(value);

    if (!slugEdited) {
      setSlug(generateSlug(value));
    }
  }

  function hasRichTextContent(value: JSONContent): boolean {
    return Boolean(
      value.content?.some((node) => {
        if (node.type === 'paragraph' || node.type === 'heading') {
          return node.content?.some(
            (item) => item.type === 'text' && item.text?.trim(),
          );
        }

        return node.type !== 'paragraph';
      }),
    );
  }

  async function handleSave() {
    setError('');

    if (!title.trim()) {
      setError('Please enter a page title.');
      return;
    }

    if (!slug.trim()) {
      setError('Please enter a URL slug.');
      return;
    }

    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
      setError(
        'Slug must contain lowercase letters, numbers and hyphens only.',
      );
      return;
    }

    if (editorMode === 'rich-text' && !hasRichTextContent(content)) {
      setError('Please enter page content.');
      return;
    }

    if (
      editorMode === 'visual-builder' &&
      builderContent.blocks.length === 0
    ) {
      setError('Please add at least one content block.');
      return;
    }

    const pageContent =
      editorMode === 'rich-text' ? content : builderContent;

    setSaving(true);

    try {
      await apiRequest('/pages', {
        method: 'POST',
        body: JSON.stringify({
          title: title.trim(),
          slug: slug.trim(),
          content: pageContent,
          parentId: parentId || null,
          seoTitle: seoTitle.trim() || null,
          seoDescription: seoDescription.trim() || null,
          seoKeywords: seoKeywords
            .split(',')
            .map((keyword) => keyword.trim())
            .filter(Boolean),
        }),
      });

      router.push('/admin/pages');
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to create page. Please try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-amber-700">
            WEBSITE MANAGEMENT
          </p>

          <h1 className="mt-1 text-3xl font-bold text-slate-900">
            Create New Page
          </h1>

          <p className="mt-2 text-slate-500">
            Add a new page to the Cauvery College website.
          </p>
        </div>

        <Link
          href="/admin/pages"
          className="rounded-lg border border-slate-300 bg-white px-5 py-3 font-medium text-slate-700 hover:bg-slate-50"
        >
          ← Back to Pages
        </Link>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="space-y-6">
          <section>
            <h2 className="text-lg font-bold text-slate-900">
              Basic Information
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Enter the page title and website address.
            </p>

            <div className="mt-5 grid gap-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Page Title *
                </label>

                <input
                  value={title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="Example: About Cauvery College"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  URL Slug *
                </label>

                <div className="flex overflow-hidden rounded-lg border border-slate-300">
                  <span className="bg-slate-50 px-3 py-3 text-sm text-slate-500">
                    /
                  </span>

                  <input
                    value={slug}
                    onChange={(e) => {
                      setSlug(generateSlug(e.target.value));
                      setSlugEdited(true);
                    }}
                    placeholder="about-cauvery-college"
                    className="min-w-0 flex-1 px-3 py-3 outline-none"
                  />
                </div>

                <p className="mt-1 text-xs text-slate-500">
                  Use lowercase letters, numbers and hyphens.
                </p>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Parent Page
                </label>

                <select
                  value={parentId}
                  onChange={(e) => setParentId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3"
                >
                  <option value="">None (Top-level page)</option>

                  {pages.map((page) => (
                    <option key={page.id} value={page.id}>
                      {page.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </section>

          <div className="border-t border-slate-200" />

          <section>
            <h2 className="text-lg font-bold text-slate-900">
              Page Content
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Choose how you want to create and arrange your page content.
            </p>

            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setEditorMode('rich-text')}
                className={`rounded-xl border-2 p-4 text-left transition ${
                  editorMode === 'rich-text'
                    ? 'border-amber-500 bg-amber-50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <span className="block font-bold text-slate-900">
                  Rich Text Editor
                </span>
                <span className="mt-1 block text-sm text-slate-500">
                  Create content using headings, formatting, images and tables.
                </span>
                {editorMode === 'rich-text' && (
                  <span className="mt-3 inline-block text-xs font-bold text-amber-700">
                    SELECTED
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setEditorMode('visual-builder')}
                className={`rounded-xl border-2 p-4 text-left transition ${
                  editorMode === 'visual-builder'
                    ? 'border-amber-500 bg-amber-50'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <span className="block font-bold text-slate-900">
                  Visual Page Builder
                </span>
                <span className="mt-1 block text-sm text-slate-500">
                  Build pages using banners, columns, galleries, cards and sections.
                </span>
                {editorMode === 'visual-builder' && (
                  <span className="mt-3 inline-block text-xs font-bold text-amber-700">
                    SELECTED
                  </span>
                )}
              </button>
            </div>

            <div className="mt-5">
              {editorMode === 'rich-text' ? (
                <RichTextEditor
                  key="new-rich-text"
                  value={content}
                  onChange={setContent}
                />
              ) : (
                <PageBuilder
                  value={builderContent}
                  onChange={setBuilderContent}
                />
              )}
            </div>
          </section>

          <div className="border-t border-slate-200" />

          <section>
            <h2 className="text-lg font-bold text-slate-900">
              Search Engine Optimisation (SEO)
            </h2>

            <p className="mt-1 text-sm text-slate-500">
              Add information to help search engines understand your page.
            </p>

            <div className="mt-5 space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  SEO Title
                </label>

                <input
                  value={seoTitle}
                  onChange={(e) => setSeoTitle(e.target.value)}
                  placeholder="SEO title"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  SEO Description
                </label>

                <textarea
                  value={seoDescription}
                  onChange={(e) => setSeoDescription(e.target.value)}
                  rows={3}
                  placeholder="Brief description of this page..."
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  SEO Keywords
                </label>

                <input
                  value={seoKeywords}
                  onChange={(e) => setSeoKeywords(e.target.value)}
                  placeholder="college, Gonikoppal, Kodagu, admissions"
                  className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-amber-500"
                />

                <p className="mt-1 text-xs text-slate-500">
                  Separate keywords using commas.
                </p>
              </div>
            </div>
          </section>

          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:justify-end">
            <Link
              href="/admin/pages"
              className="rounded-lg border border-slate-300 px-6 py-3 text-center font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </Link>

            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="rounded-lg bg-amber-500 px-7 py-3 font-semibold text-slate-950 hover:bg-amber-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save as Draft'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
