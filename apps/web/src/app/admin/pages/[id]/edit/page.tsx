
'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import type { JSONContent } from '@tiptap/react';

import { apiRequest } from '@/lib/api';
import RichTextEditor from '@/components/RichTextEditor';
import PageBuilder, {
  type PageBuilderContent,
} from '@/components/PageBuilder';

interface PageRecord {
  id: string;
  title: string;
  slug: string;
  content: JSONContent | PageBuilderContent;
  parentId: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  seoKeywords: string[];
  status: string;
  revisions?: {
    id: string;
    number: number;
  }[];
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

function isBuilderContent(
  content: unknown,
): content is PageBuilderContent {
  if (!content || typeof content !== 'object') return false;

  const candidate = content as Record<string, unknown>;

  return (
    candidate.type === 'page-builder' &&
    Array.isArray(candidate.blocks)
  );
}

export default function EditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const pageId = params.id;

  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');

  const [content, setContent] =
    useState<JSONContent>(EMPTY_CONTENT);

  const [builderContent, setBuilderContent] =
    useState<PageBuilderContent>(EMPTY_BUILDER_CONTENT);

  const [editorMode, setEditorMode] =
    useState<EditorMode>('rich-text');

  const [parentId, setParentId] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [seoDescription, setSeoDescription] = useState('');
  const [seoKeywords, setSeoKeywords] = useState('');
  const [pageStatus, setPageStatus] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;

    async function loadPage() {
      try {
        setLoading(true);
        setError('');

        const page = await apiRequest<PageRecord>(
          `/pages/${pageId}`,
        );

        if (!active) return;

        setTitle(page.title ?? '');
        setSlug(page.slug ?? '');

        if (isBuilderContent(page.content)) {
          setEditorMode('visual-builder');
          setBuilderContent(page.content);
          setContent(EMPTY_CONTENT);
        } else {
          setEditorMode('rich-text');
          setContent(
            page.content?.type === 'doc'
              ? page.content
              : EMPTY_CONTENT,
          );
          setBuilderContent(EMPTY_BUILDER_CONTENT);
        }

        setParentId(page.parentId ?? '');
        setSeoTitle(page.seoTitle ?? '');
        setSeoDescription(page.seoDescription ?? '');
        setSeoKeywords((page.seoKeywords ?? []).join(', '));
        setPageStatus(page.status ?? '');
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to load page.',
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    if (pageId) loadPage();

    return () => {
      active = false;
    };
  }, [pageId]);

  function generateSlug(value: string) {
    return value
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  }

  function validatePage() {
    if (!title.trim() || !slug.trim()) {
      throw new Error('Page title and URL slug are required.');
    }

    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug.trim())) {
      throw new Error(
        'Invalid URL slug. Use lowercase letters, numbers and hyphens only.',
      );
    }

    if (
      editorMode === 'visual-builder' &&
      builderContent.blocks.length === 0
    ) {
      throw new Error('Please add at least one content block.');
    }
  }

  async function savePageData() {
    validatePage();

    const pageContent =
      editorMode === 'visual-builder'
        ? builderContent
        : content;

    await apiRequest(`/pages/${pageId}`, {
      method: 'PATCH',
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
  }

  async function handleSave(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setError('');
    setSuccess('');

    try {
      setSaving(true);

      await savePageData();

      setSuccess('Page saved successfully as draft content.');
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to save page.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish() {
    setError('');
    setSuccess('');

    if (
      !window.confirm(
        'Are you sure you want to publish this page? The latest saved content will become publicly visible.',
      )
    ) {
      return;
    }

    try {
      setPublishing(true);

      // First save the latest editor content.
      await savePageData();

      // Fetch the page again to retrieve its latest revision.
      const updatedPage = await apiRequest<PageRecord>(
        `/pages/${pageId}`,
      );

      const latestRevision = updatedPage.revisions?.[0];

      if (!latestRevision?.id) {
        throw new Error(
          'Latest revision ID was not returned by the API. Please check the backend page-detail response.',
        );
      }

      // Publish the latest revision.
      await apiRequest(`/pages/${pageId}/publish`, {
        method: 'POST',
        body: JSON.stringify({
          revisionId: latestRevision.id,
        }),
      });

      setPageStatus('PUBLISHED');
      setSuccess(
        'Page published successfully! It is now available for public viewing.',
      );

      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Unable to publish page.',
      );
    } finally {
      setPublishing(false);
    }
  }

  if (loading) {
    return (
      <div className="rounded-xl border bg-white p-10 text-center text-slate-500">
        Loading page details...
      </div>
    );
  }

  if (error && !title) {
    return (
      <div className="space-y-4">
        <div className="rounded-lg bg-red-50 p-4 text-red-700">
          {error}
        </div>

        <Link
          href="/admin/pages"
          className="inline-block rounded-lg border px-4 py-2 text-slate-700 hover:bg-slate-50"
        >
          Back to Website Pages
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <Link
          href="/admin/pages"
          className="text-sm font-medium text-amber-700 hover:underline"
        >
          ← Back to Website Pages
        </Link>

        <p className="mt-4 text-sm font-medium text-amber-700">
          WEBSITE MANAGEMENT
        </p>

        <div className="mt-1 flex flex-wrap items-center gap-3">
          <h1 className="text-3xl font-bold text-slate-900">
            Edit Website Page
          </h1>

          {pageStatus && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                pageStatus === 'PUBLISHED'
                  ? 'bg-green-100 text-green-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {pageStatus}
            </span>
          )}
        </div>

        <p className="mt-2 text-slate-500">
          Update, save and publish your website page.
        </p>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-4 text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-lg bg-green-50 p-4 text-green-700">
          {success}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-semibold text-slate-900">
            Page Information
          </h2>

          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Page Title *
              </label>

              <input
                type="text"
                required
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value);
                  setSlug(generateSlug(event.target.value));
                }}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                URL Slug *
              </label>

              <div className="flex items-center overflow-hidden rounded-lg border border-slate-300">
                <span className="bg-slate-50 px-3 py-3 text-slate-500">
                  /
                </span>

                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(event) =>
                    setSlug(generateSlug(event.target.value))
                  }
                  className="w-full px-3 py-3 outline-none"
                />
              </div>

              <p className="mt-1 text-xs text-slate-500">
                Use lowercase letters, numbers and hyphens.
              </p>
            </div>
          </div>
        </div>

        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-2 text-xl font-semibold text-slate-900">
            Page Content
          </h2>

          <p className="mb-5 text-sm text-slate-500">
            Select the editing mode for this page.
          </p>

          <div className="mb-5 grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setEditorMode('rich-text')}
              className={`rounded-xl border-2 p-4 text-left ${
                editorMode === 'rich-text'
                  ? 'border-amber-500 bg-amber-50'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <span className="block font-bold text-slate-900">
                Rich Text Editor
              </span>

              <span className="mt-1 block text-sm text-slate-500">
                Headings, formatting, images and tables.
              </span>

              {editorMode === 'rich-text' && (
                <span className="mt-2 inline-block text-xs font-bold text-amber-700">
                  SELECTED
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setEditorMode('visual-builder')}
              className={`rounded-xl border-2 p-4 text-left ${
                editorMode === 'visual-builder'
                  ? 'border-amber-500 bg-amber-50'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <span className="block font-bold text-slate-900">
                Visual Page Builder
              </span>

              <span className="mt-1 block text-sm text-slate-500">
                Banners, columns, galleries, cards and sections.
              </span>

              {editorMode === 'visual-builder' && (
                <span className="mt-2 inline-block text-xs font-bold text-amber-700">
                  SELECTED
                </span>
              )}
            </button>
          </div>

          <div>
            {editorMode === 'rich-text' ? (
              <RichTextEditor
                key={`${pageId}-rich-text`}
                value={content}
                onChange={setContent}
              />
            ) : (
              <PageBuilder
                key={`${pageId}-visual-builder`}
                value={builderContent}
                onChange={setBuilderContent}
              />
            )}
          </div>

          <p className="mt-3 text-xs text-slate-500">
            Switching modes does not automatically convert content.
            The selected mode's content will be saved when you save
            or publish the page.
          </p>
        </div>

        <div className="rounded-xl border bg-white p-6 shadow-sm">
          <h2 className="mb-5 text-xl font-semibold text-slate-900">
            SEO Settings
          </h2>

          <div className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                SEO Title
              </label>

              <input
                type="text"
                value={seoTitle}
                onChange={(event) => setSeoTitle(event.target.value)}
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-amber-500"
                placeholder="Enter SEO title"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                SEO Description
              </label>

              <textarea
                rows={3}
                value={seoDescription}
                onChange={(event) =>
                  setSeoDescription(event.target.value)
                }
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-amber-500"
                placeholder="Describe this page for search engines"
              />
            </div>

            <div>
              <label className="mb-2 block text-sm font-medium text-slate-700">
                SEO Keywords
              </label>

              <input
                type="text"
                value={seoKeywords}
                onChange={(event) =>
                  setSeoKeywords(event.target.value)
                }
                className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-amber-500"
                placeholder="college, Cauvery College, Gonikoppal"
              />

              <p className="mt-1 text-xs text-slate-500">
                Separate keywords with commas.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-3">
          <Link
            href="/admin/pages"
            className="rounded-lg border border-slate-300 px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>

          <button
            type="submit"
            disabled={saving || publishing}
            className="rounded-lg border border-slate-300 bg-white px-6 py-3 font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>

          <button
            type="button"
            onClick={handlePublish}
            disabled={saving || publishing}
            className="rounded-lg bg-green-600 px-6 py-3 font-semibold text-white hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {publishing ? 'Publishing...' : 'Publish Page'}
          </button>
        </div>
      </form>
    </div>
  );
}
