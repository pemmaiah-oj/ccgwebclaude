
import Link from 'next/link';

const statistics = [
  {
    label: 'Website Pages',
    value: 'Ready for CMS',
    description: 'Create and manage college pages',
    icon: '▤',
  },
  {
    label: 'Navigation Menus',
    value: 'API Connected',
    description: 'Manage website navigation',
    icon: '☷',
  },
  {
    label: 'News & Events',
    value: 'Coming Next',
    description: 'Publish college announcements',
    icon: '▣',
  },
  {
    label: 'Media Library',
    value: 'Coming Next',
    description: 'Manage images and documents',
    icon: '▧',
  },
];

export default function AdminDashboard() {
  return (
    <div className="mx-auto max-w-7xl">
      <div className="mb-8">
        <p className="text-sm font-medium text-amber-700">
          ADMINISTRATION OVERVIEW
        </p>

        <h1 className="mt-2 text-3xl font-bold text-slate-900">
          Welcome to the Dashboard
        </h1>

        <p className="mt-2 text-slate-600">
          Manage the Cauvery College website from one central location.
        </p>
      </div>

      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {statistics.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <div className="mb-5 flex size-11 items-center justify-center rounded-lg bg-amber-50 text-2xl text-amber-700">
              {item.icon}
            </div>

            <p className="text-sm font-medium text-slate-500">
              {item.label}
            </p>

            <h2 className="mt-2 text-lg font-bold text-slate-900">
              {item.value}
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              {item.description}
            </p>
          </div>
        ))}
      </div>

      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-xl font-bold text-slate-900">
          Website Management
        </h2>

        <p className="mt-2 text-sm text-slate-600">
          Start managing the public college website.
        </p>

        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Link
            href="/admin/pages"
            className="rounded-lg border border-slate-200 p-5 transition hover:border-amber-500 hover:bg-amber-50"
          >
            <h3 className="font-semibold text-slate-900">
              Manage Website Pages →
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Create, edit and publish website pages.
            </p>
          </Link>

          <Link
            href="/admin/navigation"
            className="rounded-lg border border-slate-200 p-5 transition hover:border-amber-500 hover:bg-amber-50"
          >
            <h3 className="font-semibold text-slate-900">
              Manage Navigation →
            </h3>
            <p className="mt-2 text-sm text-slate-500">
              Configure menus and menu items.
            </p>
          </Link>
        </div>
      </section>

      <section className="mt-8 rounded-xl border border-amber-200 bg-amber-50 p-6">
        <h2 className="font-semibold text-slate-900">
          CMS Development Status
        </h2>
        <p className="mt-2 text-sm text-slate-700">
          The authentication and dashboard foundation is being integrated.
          Page editing, navigation management and publishing interfaces
          will be connected to the backend modules.
        </p>
      </section>
    </div>
  );
}
