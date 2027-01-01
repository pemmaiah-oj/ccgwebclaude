
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { Header } from '@/components/Header';
import PublicPageRenderer from '@/components/PublicPageRenderer';

export const instant = false;

interface PublicPageData {
  id: string;
  slug: string;
  title: string;
  content: Record<string, unknown>;
  seoTitle: string | null;
  seoDescription: string | null;
  seoKeywords: string[];
  publishedAt: string | null;
}

async function getPublicPage(
  slug: string,
): Promise<PublicPageData | null> {
  const apiUrl =
    process.env.NEXT_PUBLIC_API_URL ??
    'http://localhost:4000/api/v1';

  try {
    const response = await fetch(
      `${apiUrl}/public/pages/${encodeURIComponent(slug)}`,
      {
        cache: 'no-store',
      },
    );

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as PublicPageData;
  } catch (error) {
    console.error('Failed to fetch public page:', error);
    return null;
  }
}

interface PageProps {
  params: Promise<{
    slug: string;
  }>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = await getPublicPage(slug);

  if (!page) {
    return {
      title: 'Page Not Found | Cauvery College',
    };
  }

  return {
    title: page.seoTitle || page.title,
    description:
      page.seoDescription ||
      `Learn more about ${page.title} at Cauvery College, Gonikoppal.`,
    keywords: page.seoKeywords,
  };
}

export default async function PublicWebsitePage({
  params,
}: PageProps) {
  const { slug } = await params;
  const page = await getPublicPage(slug);

  if (!page) {
    notFound();
  }

  return (
    <>
      <Header />

      <main>
        <PublicPageRenderer
          content={page.content as never}
        />
      </main>

      <footer className="bg-navy py-8 text-center text-sm text-white/75">
        <div className="wrap">
          <p>
            © {new Date().getFullYear()} Cauvery College,
            Gonikoppal.
          </p>

          <p className="mt-2">
            Re-accredited by NAAC | Affiliated to Kodagu University
          </p>
        </div>
      </footer>
    </>
  );
}
