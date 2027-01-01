
'use client';

import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '@/lib/api';

type ItemType = 'PAGE' | 'CUSTOM_URL' | 'EXTERNAL_URL';

interface PageRecord {
  id: string;
  title: string;
  slug: string;
  status: string;
}

interface NavigationItem {
  id: string;
  menuId: string;
  parentId: string | null;
  pageId: string | null;
  label: string;
  type: ItemType;
  url: string | null;
  sortOrder: number;
  isVisible: boolean;
  page?: {
    id: string;
    title: string;
    slug: string;
    status: string;
  } | null;
}

interface NavigationMenu {
  id: string;
  name: string;
  location: string;
  isActive: boolean;
  items: NavigationItem[];
}

const emptyItem = {
  label: '',
  type: 'PAGE' as ItemType,
  pageId: '',
  url: '',
  parentId: '',
  sortOrder: 0,
  isVisible: true,
};

export default function NavigationManager() {
  const [menus, setMenus] = useState<NavigationMenu[]>([]);
  const [selectedMenuId, setSelectedMenuId] = useState('');
  const [selectedMenu, setSelectedMenu] =
    useState<NavigationMenu | null>(null);

  const [pages, setPages] = useState<PageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [menuName, setMenuName] = useState('');
  const [menuLocation, setMenuLocation] = useState('');

  const [editingId, setEditingId] = useState('');
  const [itemForm, setItemForm] = useState(emptyItem);
  const [showItemForm, setShowItemForm] = useState(false);

  const loadMenus = useCallback(async () => {
    try {
      const result =
        await apiRequest<NavigationMenu[]>('/navigation/menus');

      setMenus(result);

      if (result.length > 0) {
        const currentId = selectedMenuId || result[0].id;
        const exists = result.some((menu) => menu.id === currentId);
        setSelectedMenuId(exists ? currentId : result[0].id);
      } else {
        setSelectedMenuId('');
        setSelectedMenu(null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load menus.',
      );
    }
  }, [selectedMenuId]);

  const loadMenuDetails = useCallback(async (id: string) => {
    if (!id) return;

    try {
      const result = await apiRequest<NavigationMenu>(
        `/navigation/menus/${id}`,
      );
      setSelectedMenu(result);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load menu.',
      );
    }
  }, []);

  useEffect(() => {
    async function initialize() {
      setLoading(true);
      setError('');

      try {
        const [menuResult, pageResult] = await Promise.all([
          apiRequest<NavigationMenu[]>('/navigation/menus'),
          apiRequest<PageRecord[]>('/pages'),
        ]);

        setMenus(menuResult);
        setPages(pageResult.filter((page) => page.status === 'PUBLISHED'));

        if (menuResult.length > 0) {
          setSelectedMenuId(menuResult[0].id);
          const details = await apiRequest<NavigationMenu>(
            `/navigation/menus/${menuResult[0].id}`,
          );
          setSelectedMenu(details);
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : 'Unable to load navigation data.',
        );
      } finally {
        setLoading(false);
      }
    }

    void initialize();
  }, []);

  useEffect(() => {
    if (selectedMenuId) {
      void loadMenuDetails(selectedMenuId);
    }
  }, [selectedMenuId, loadMenuDetails]);

  async function createMenu(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setMessage('');

    try {
      const created = await apiRequest<NavigationMenu>('/navigation/menus', {
        method: 'POST',
        body: JSON.stringify({
          name: menuName.trim(),
          location: menuLocation.trim().toLowerCase(),
        }),
      });

      setMenuName('');
      setMenuLocation('');
      setMessage('Menu created successfully. Activate it when ready.');

      await loadMenus();
      setSelectedMenuId(created.id);
      await loadMenuDetails(created.id);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to create menu.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function toggleMenu() {
    if (!selectedMenu) return;

    setSaving(true);
    setError('');
    setMessage('');

    try {
      await apiRequest(
        `/navigation/menus/${selectedMenu.id}/active`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            isActive: !selectedMenu.isActive,
          }),
        },
      );

      await loadMenus();
      await loadMenuDetails(selectedMenu.id);
      setMessage('Menu status updated.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to update menu status.',
      );
    } finally {
      setSaving(false);
    }
  }

  function startNewItem() {
    setEditingId('');
    setItemForm({
      ...emptyItem,
      sortOrder: selectedMenu?.items.length ?? 0,
    });
    setShowItemForm(true);
    setMessage('');
    setError('');
  }

  function startEditItem(item: NavigationItem) {
    setEditingId(item.id);
    setItemForm({
      label: item.label,
      type: item.type,
      pageId: item.pageId ?? '',
      url: item.url ?? '',
      parentId: item.parentId ?? '',
      sortOrder: item.sortOrder,
      isVisible: item.isVisible,
    });
    setShowItemForm(true);
    setMessage('');
    setError('');
  }

  async function saveItem(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedMenu) return;

    setSaving(true);
    setError('');
    setMessage('');

    try {
      const payload = {
        menuId: selectedMenu.id,
        label: itemForm.label.trim(),
        type: itemForm.type,
        parentId: itemForm.parentId || null,
        pageId: itemForm.type === 'PAGE' ? itemForm.pageId : null,
        url:
          itemForm.type === 'PAGE'
            ? null
            : itemForm.url.trim(),
        sortOrder: Number(itemForm.sortOrder),
        isVisible: itemForm.isVisible,
      };

      if (payload.type === 'PAGE' && !payload.pageId) {
        throw new Error('Please select a published page.');
      }

      if (payload.type !== 'PAGE' && !payload.url) {
        throw new Error('Please enter a URL.');
      }

      if (editingId) {
        await apiRequest(`/navigation/items/${editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        setMessage('Navigation item updated successfully.');
      } else {
        await apiRequest('/navigation/items', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        setMessage('Navigation item created successfully.');
      }

      setShowItemForm(false);
      setEditingId('');
      setItemForm(emptyItem);
      await loadMenuDetails(selectedMenu.id);
      await loadMenus();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to save navigation item.',
      );
    } finally {
      setSaving(false);
    }
  }

  async function moveItem(item: NavigationItem, direction: -1 | 1) {
    if (!selectedMenu) return;

    const siblings = selectedMenu.items
      .filter((entry) => entry.parentId === item.parentId)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    const currentIndex = siblings.findIndex(
      (entry) => entry.id === item.id,
    );

    const target = siblings[currentIndex + direction];
    if (!target) return;

    setSaving(true);
    setError('');

    try {
      await apiRequest(`/navigation/items/${item.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ sortOrder: target.sortOrder }),
      });

      await apiRequest(`/navigation/items/${target.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ sortOrder: item.sortOrder }),
      });

      await loadMenuDetails(selectedMenu.id);
      setMessage('Display order updated.');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to reorder items.',
      );
    } finally {
      setSaving(false);
    }
  }

  function renderItems(parentId: string | null, depth = 0) {
    if (!selectedMenu) return null;

    const items = selectedMenu.items
      .filter((item) => item.parentId === parentId)
      .sort((a, b) => a.sortOrder - b.sortOrder);

    return items.map((item, index) => (
      <div key={item.id} className="space-y-2">
        <div
          className={`flex flex-col gap-3 rounded-lg border bg-white p-4 sm:flex-row sm:items-center sm:justify-between ${
            depth > 0 ? 'border-l-4 border-l-amber-400' : ''
          }`}
          style={{ marginLeft: depth * 20 }}
        >
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-slate-800">
                {item.label}
              </span>
              <span className="rounded bg-slate-100 px-2 py-1 text-xs">
                {item.type}
              </span>
              {!item.isVisible && (
                <span className="rounded bg-red-100 px-2 py-1 text-xs text-red-700">
                  Hidden
                </span>
              )}
            </div>

            <p className="mt-1 break-all text-xs text-slate-500">
              {item.type === 'PAGE'
                ? `/${item.page?.slug ?? ''}`
                : item.url}
            </p>

            <p className="mt-1 text-xs text-slate-400">
              Order: {item.sortOrder}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={saving || index === 0}
              onClick={() => moveItem(item, -1)}
              className="rounded border px-3 py-2 text-sm disabled:opacity-30"
            >
              ↑
            </button>

            <button
              type="button"
              disabled={saving || index === items.length - 1}
              onClick={() => moveItem(item, 1)}
              className="rounded border px-3 py-2 text-sm disabled:opacity-30"
            >
              ↓
            </button>

            <button
              type="button"
              onClick={() => startEditItem(item)}
              className="rounded-lg border border-amber-500 px-3 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-50"
            >
              Edit
            </button>
          </div>
        </div>

        {renderItems(item.id, depth + 1)}
      </div>
    ));
  }

  if (loading) {
    return (
      <div className="rounded-xl border bg-white p-10 text-center text-slate-500">
        Loading navigation manager...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold text-amber-700">
          WEBSITE MANAGEMENT
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">
          Navigation Menu Manager
        </h1>
        <p className="mt-2 text-slate-500">
          Manage website menus, submenu items and page links.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {message && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {message}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="rounded-xl border bg-white p-5 shadow-sm lg:col-span-1">
          <h2 className="text-lg font-bold text-slate-800">
            Create New Menu
          </h2>

          <form onSubmit={createMenu} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium">
                Menu Name
              </label>
              <input
                required
                maxLength={100}
                value={menuName}
                onChange={(e) => setMenuName(e.target.value)}
                placeholder="Main Website Menu"
                className="w-full rounded-lg border px-3 py-3 outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium">
                Menu Location
              </label>
              <input
                required
                maxLength={100}
                value={menuLocation}
                onChange={(e) => setMenuLocation(e.target.value)}
                placeholder="header"
                className="w-full rounded-lg border px-3 py-3 outline-none focus:border-amber-500"
              />
              <p className="mt-1 text-xs text-slate-500">
                Use a unique identifier, such as header or footer.
              </p>
            </div>

            <button
              disabled={saving}
              className="w-full rounded-lg bg-amber-500 px-4 py-3 font-semibold text-slate-950 hover:bg-amber-600 disabled:opacity-50"
            >
              {saving ? 'Saving...' : '+ Create Menu'}
            </button>
          </form>
        </section>

        <section className="rounded-xl border bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-800">
                Existing Menus
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Select a menu to manage its items.
              </p>
            </div>
            <span className="rounded-full bg-slate-100 px-3 py-1 text-sm">
              {menus.length} menus
            </span>
          </div>

          {menus.length === 0 ? (
            <p className="mt-6 rounded-lg bg-slate-50 p-6 text-center text-slate-500">
              No menus created yet. Create your first menu.
            </p>
          ) : (
            <div className="mt-4 space-y-3">
              {menus.map((menu) => (
                <button
                  type="button"
                  key={menu.id}
                  onClick={() => setSelectedMenuId(menu.id)}
                  className={`flex w-full items-center justify-between rounded-lg border p-4 text-left ${
                    selectedMenuId === menu.id
                      ? 'border-amber-500 bg-amber-50'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <span>
                    <span className="block font-semibold text-slate-800">
                      {menu.name}
                    </span>
                    <span className="mt-1 block text-xs text-slate-500">
                      Location: {menu.location}
                    </span>
                  </span>
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      menu.isActive
                        ? 'bg-green-100 text-green-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {menu.isActive ? 'Active' : 'Inactive'}
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      </div>

      {selectedMenu && (
        <section className="rounded-xl border bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                {selectedMenu.name}
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Location: {selectedMenu.location}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={toggleMenu}
                className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                  selectedMenu.isActive
                    ? 'border border-red-300 text-red-700 hover:bg-red-50'
                    : 'bg-green-600 text-white hover:bg-green-700'
                }`}
              >
                {selectedMenu.isActive ? 'Deactivate Menu' : 'Activate Menu'}
              </button>

              <button
                type="button"
                onClick={startNewItem}
                className="rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-600"
              >
                + Add Menu Item
              </button>
            </div>
          </div>

          {showItemForm && (
            <form
              onSubmit={saveItem}
              className="mt-6 space-y-4 rounded-xl border border-amber-200 bg-amber-50/40 p-5"
            >
              <h3 className="text-lg font-bold text-slate-800">
                {editingId ? 'Edit Menu Item' : 'Add Menu Item'}
              </h3>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Menu Label
                  </label>
                  <input
                    required
                    maxLength={150}
                    value={itemForm.label}
                    onChange={(e) =>
                      setItemForm({ ...itemForm, label: e.target.value })
                    }
                    placeholder="About Us"
                    className="w-full rounded-lg border bg-white px-3 py-3"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Link Type
                  </label>
                  <select
                    value={itemForm.type}
                    onChange={(e) =>
                      setItemForm({
                        ...itemForm,
                        type: e.target.value as ItemType,
                        pageId: '',
                        url: '',
                      })
                    }
                    className="w-full rounded-lg border bg-white px-3 py-3"
                  >
                    <option value="PAGE">Published CMS Page</option>
                    <option value="CUSTOM_URL">Internal URL</option>
                    <option value="EXTERNAL_URL">External URL</option>
                  </select>
                </div>

                {itemForm.type === 'PAGE' ? (
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-sm font-medium">
                      Select Published Page
                    </label>
                    <select
                      required
                      value={itemForm.pageId}
                      onChange={(e) =>
                        setItemForm({
                          ...itemForm,
                          pageId: e.target.value,
                        })
                      }
                      className="w-full rounded-lg border bg-white px-3 py-3"
                    >
                      <option value="">Choose a page</option>
                      {pages.map((page) => (
                        <option key={page.id} value={page.id}>
                          {page.title} (/{page.slug})
                        </option>
                      ))}
                    </select>
                    {pages.length === 0 && (
                      <p className="mt-1 text-xs text-red-600">
                        No published pages available.
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-sm font-medium">
                      {itemForm.type === 'CUSTOM_URL'
                        ? 'Internal URL'
                        : 'External URL'}
                    </label>
                    <input
                      required
                      type="text"
                      value={itemForm.url}
                      onChange={(e) =>
                        setItemForm({
                          ...itemForm,
                          url: e.target.value,
                        })
                      }
                      placeholder={
                        itemForm.type === 'CUSTOM_URL'
                          ? '/admissions'
                          : 'https://example.com'
                      }
                      className="w-full rounded-lg border bg-white px-3 py-3"
                    />
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Parent Menu Item
                  </label>
                  <select
                    value={itemForm.parentId}
                    onChange={(e) =>
                      setItemForm({
                        ...itemForm,
                        parentId: e.target.value,
                      })
                    }
                    className="w-full rounded-lg border bg-white px-3 py-3"
                  >
                    <option value="">Top-level menu item</option>
                    {selectedMenu.items
                      .filter((item) => item.id !== editingId)
                      .map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.label}
                        </option>
                      ))}
                  </select>
                  <p className="mt-1 text-xs text-slate-500">
                    Select an existing item to create a submenu.
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Display Order
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={itemForm.sortOrder}
                    onChange={(e) =>
                      setItemForm({
                        ...itemForm,
                        sortOrder: Number(e.target.value),
                      })
                    }
                    className="w-full rounded-lg border bg-white px-3 py-3"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="flex items-center gap-3 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={itemForm.isVisible}
                      onChange={(e) =>
                        setItemForm({
                          ...itemForm,
                          isVisible: e.target.checked,
                        })
                      }
                      className="size-4"
                    />
                    Visible on the public website
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  disabled={saving}
                  className="rounded-lg bg-amber-500 px-5 py-3 font-semibold text-slate-950 hover:bg-amber-600 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Menu Item'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowItemForm(false);
                    setEditingId('');
                  }}
                  className="rounded-lg border bg-white px-5 py-3 font-semibold text-slate-700"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="mt-6">
            <h3 className="mb-4 font-bold text-slate-800">
              Menu Structure
            </h3>

            {selectedMenu.items.length === 0 ? (
              <div className="rounded-lg bg-slate-50 p-8 text-center text-slate-500">
                No menu items yet. Click Add Menu Item to begin.
              </div>
            ) : (
              <div className="space-y-3">
                {renderItems(null)}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
