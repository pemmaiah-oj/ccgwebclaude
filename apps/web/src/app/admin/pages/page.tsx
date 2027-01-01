
'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { apiRequest } from '@/lib/api';

interface PageRecord {
  id: string;
  title: string;
  slug: string;
  status: string;
  updatedAt: string;
  createdAt: string;
  _count?: {
    revisions: number;
  };
}

export default function PagesManagement() {
  const [pages, setPages] = useState<PageRecord[]>([]);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function loadPages() {
      try {
        setLoading(true);
        const result = await apiRequest<PageRecord[]>('/pages');
        setPages(result);
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load pages.',
        );
      } finally {
        setLoading(false);
      }
    }

    loadPages();
  }, []);

  const filteredPages = useMemo(() => {
    return pages.filter((page) => {
      const matchesSearch =
        page.title.toLowerCase().includes(search.toLowerCase()) ||
        page.slug.toLowerCase().includes(search.toLowerCase());

      const matchesStatus =
        status === 'ALL' || page.status === status;

      return matchesSearch && matchesStatus;
    });
  }, [pages, search, status]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-amber-700">
            WEBSITE MANAGEMENT
          </p>
          <h1 className="mt-1 text-3xl font-bold text-slate-900">
            Website Pages
          </h1>
          <p className="mt-2 text-slate-500">
            Create, edit and manage pages of Cauvery College website.
          </p>
        </div>

        <Link
          href="/admin/pages/new"
          className="inline-flex items-center justify-center rounded-lg bg-amber-500 px-5 py-3 font-semibold text-slate-950 hover:bg-amber-600"
        >
          + Create New Page
        </Link>
      </div>

      {/* PAGE STATISTICS */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Total Pages</p>
          <p className="mt-2 text-3xl font-bold">{pages.length}</p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Published Pages</p>
          <p className="mt-2 text-3xl font-bold text-green-700">
            {pages.filter((p) => p.status === 'PUBLISHED').length}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">Draft Pages</p>
          <p className="mt-2 text-3xl font-bold text-amber-700">
            {pages.filter((p) => p.status === 'DRAFT').length}
          </p>
        </div>
      </div>

      {/* PAGE TABLE */}
      <div className="rounded-xl border bg-white p-5 shadow-sm">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            placeholder="Search pages by title or slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-amber-500"
          />

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-lg border border-slate-300 px-4 py-3"
          >
            <option value="ALL">All Status</option>
            <option value="PUBLISHED">Published</option>
            <option value="DRAFT">Draft</option>
          </select>
        </div>

        {loading ? (
          <p className="py-10 text-center text-slate-500">
            Loading website pages...
          </p>
        ) : error ? (
          <div className="rounded-lg bg-red-50 p-4 text-red-700">
            {error}
          </div>
        ) : filteredPages.length === 0 ? (
          <div className="py-12 text-center">
            <h3 className="text-lg font-semibold text-slate-800">
              No pages found
            </h3>
            <p className="mt-2 text-slate-500">
              No pages match your search or status filter.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[750px] text-left">
              <thead>
                <tr className="border-b bg-slate-50 text-sm text-slate-500">
                  <th className="px-4 py-4">Page Title</th>
                  <th className="px-4 py-4">URL Slug</th>
                  <th className="px-4 py-4">Status</th>
                  <th className="px-4 py-4">Revisions</th>
                  <th className="px-4 py-4">Last Updated</th>
                  <th className="px-4 py-4">Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredPages.map((page) => (
                  <tr
                    key={page.id}
                    className="border-b last:border-0 hover:bg-slate-50"
                  >
                    <td className="px-4 py-4 font-semibold text-slate-800">
                      {page.title}
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-500">
                      /{page.slug}
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          page.status === 'PUBLISHED'
                            ? 'bg-green-100 text-green-700'
                            : 'bg-amber-100 text-amber-700'
                        }`}
                      >
                        {page.status}
                      </span>
                    </td>

                    <td className="px-4 py-4 text-slate-600">
                      {page._count?.revisions ?? 0}
                    </td>

                    <td className="px-4 py-4 text-sm text-slate-500">
                      {new Date(page.updatedAt).toLocaleDateString()}
                    </td>

                    <td className="px-4 py-4">
                      <Link
                        href={`/admin/pages/${page.id}/edit`}
                        className="inline-flex rounded-lg border border-amber-500 px-4 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-50"
                      >
                        Edit
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
