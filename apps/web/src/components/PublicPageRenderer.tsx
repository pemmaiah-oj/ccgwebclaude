
import type { ReactNode } from 'react';
import type { JSONContent } from '@tiptap/react';

import type {
  BuilderBlock,
  PageBuilderContent,
} from '@/components/PageBuilder';

type Data = Record<string, unknown>;

function getText(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function getItems(value: unknown): Data[] {
  return Array.isArray(value)
    ? value.filter(
        (item): item is Data =>
          Boolean(item) && typeof item === 'object',
      )
    : [];
}

function getAlignment(value: unknown) {
  const alignment = getText(value, 'center');

  if (alignment === 'left') return 'text-left';
  if (alignment === 'right') return 'text-right';

  return 'text-center';
}

function RichTextNode({
  node,
}: {
  node: JSONContent;
}) {
  const children = (node.content ?? []).map((child, index) => (
    <RichTextNode key={`${child.type ?? 'node'}-${index}`} node={child} />
  ));

  if (node.type === 'text') {
    let result: ReactNode = node.text ?? '';

    for (const mark of node.marks ?? []) {
      const attrs = mark.attrs ?? {};

      switch (mark.type) {
        case 'bold':
          result = <strong>{result}</strong>;
          break;

        case 'italic':
          result = <em>{result}</em>;
          break;

        case 'underline':
          result = <u>{result}</u>;
          break;

        case 'strike':
          result = <s>{result}</s>;
          break;

        case 'code':
          result = (
            <code className="rounded bg-slate-100 px-1 py-0.5 text-sm">
              {result}
            </code>
          );
          break;

        case 'link': {
          const href = getText(attrs.href);

          result = (
            <a
              href={href || '#'}
              target={attrs.target === '_blank' ? '_blank' : undefined}
              rel={attrs.target === '_blank' ? 'noopener noreferrer' : undefined}
              className="text-amber-700 underline underline-offset-2"
            >
              {result}
            </a>
          );
          break;
        }

        case 'textStyle': {
          const color = getText(attrs.color);

          if (color) {
            result = <span style={{ color }}>{result}</span>;
          }
          break;
        }
      }
    }

    return <>{result}</>;
  }

  const attrs = node.attrs ?? {};
  const alignment = getText(attrs.textAlign);

  const alignmentClass =
    alignment === 'center'
      ? 'text-center'
      : alignment === 'right'
        ? 'text-right'
        : alignment === 'justify'
          ? 'text-justify'
          : 'text-left';

  switch (node.type) {
    case 'doc':
      return <>{children}</>;

    case 'paragraph':
      return (
        <p className={`mb-4 leading-8 ${alignmentClass}`}>
          {children}
        </p>
      );

    case 'heading': {
      const level = Number(attrs.level ?? 2);

      if (level === 1) {
        return (
          <h1 className="mb-5 font-serif text-3xl font-bold sm:text-4xl">
            {children}
          </h1>
        );
      }

      if (level === 2) {
        return (
          <h2 className="mb-4 mt-8 font-serif text-2xl font-bold sm:text-3xl">
            {children}
          </h2>
        );
      }

      if (level === 3) {
        return (
          <h3 className="mb-3 mt-6 font-serif text-xl font-bold">
            {children}
          </h3>
        );
      }

      return (
        <h4 className="mb-3 mt-5 text-lg font-bold">
          {children}
        </h4>
      );
    }

    case 'bulletList':
      return (
        <ul className="mb-5 list-disc space-y-2 pl-7">
          {children}
        </ul>
      );

    case 'orderedList':
      return (
        <ol className="mb-5 list-decimal space-y-2 pl-7">
          {children}
        </ol>
      );

    case 'listItem':
      return <li className="leading-7">{children}</li>;

    case 'blockquote':
      return (
        <blockquote className="my-6 border-l-4 border-amber-500 bg-slate-50 py-3 pl-5 italic text-slate-700">
          {children}
        </blockquote>
      );

    case 'horizontalRule':
      return <hr className="my-8 border-slate-200" />;

    case 'hardBreak':
      return <br />;

    case 'image': {
      const src = getText(attrs.src);
      const alt = getText(attrs.alt);

      if (!src) return null;

      return (
        <figure className="my-6">
          <img
            src={src}
            alt={alt}
            className="mx-auto max-h-[600px] w-full rounded-xl object-contain"
          />
          {attrs.title && (
            <figcaption className="mt-2 text-center text-sm text-slate-500">
              {getText(attrs.title)}
            </figcaption>
          )}
        </figure>
      );
    }

    case 'table':
      return (
        <div className="my-6 overflow-x-auto">
          <table className="w-full border-collapse border border-slate-300 text-left">
            <tbody>{children}</tbody>
          </table>
        </div>
      );

    case 'tableRow':
      return <tr>{children}</tr>;

    case 'tableHeader':
      return (
        <th className="border border-slate-300 bg-slate-100 px-4 py-3 font-bold">
          {children}
        </th>
      );

    case 'tableCell':
      return (
        <td className="border border-slate-300 px-4 py-3">
          {children}
        </td>
      );

    case 'codeBlock':
      return (
        <pre className="my-5 overflow-x-auto rounded-lg bg-slate-900 p-5 text-sm text-white">
          <code>{children}</code>
        </pre>
      );

    default:
      return <>{children}</>;
  }
}

function RichTextBlock({ content }: { content: unknown }) {
  if (
    !content ||
    typeof content !== 'object' ||
    (content as JSONContent).type !== 'doc'
  ) {
    return null;
  }

  const doc = content as JSONContent;

  return (
    <div className="prose prose-slate max-w-none">
      <RichTextNode node={doc} />
    </div>
  );
}

function HeroBlock({ data }: { data: Data }) {
  const heading = getText(data.heading);
  const subtitle = getText(data.subtitle);
  const imageUrl = getText(data.imageUrl);
  const buttonText = getText(data.buttonText);
  const buttonUrl = getText(data.buttonUrl, '#');
  const alignment = getAlignment(data.alignment);

  return (
    <section
      className="relative flex min-h-[420px] items-center overflow-hidden bg-gradient-to-br from-slate-900 via-slate-800 to-amber-950 py-20 text-white sm:min-h-[500px]"
      style={
        imageUrl
          ? {
              backgroundImage: `linear-gradient(rgba(10,20,35,.72), rgba(10,20,35,.72)), url("${imageUrl}")`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
            }
          : undefined
      }
    >
      <div className="wrap relative z-10 w-full">
        <div className={`max-w-3xl ${alignment}`}>
          {heading && (
            <h1 className="font-serif text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
              {heading}
            </h1>
          )}

          {subtitle && (
            <p className="mt-6 text-lg leading-8 text-white/85 sm:text-xl">
              {subtitle}
            </p>
          )}

          {buttonText && (
            <a
              href={buttonUrl}
              className="btn mt-8 inline-block bg-gold text-navy"
            >
              {buttonText}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

function ImageBlock({ data }: { data: Data }) {
  const imageUrl = getText(data.imageUrl);

  if (!imageUrl) return null;

  const alignment = getText(data.alignment, 'center');

  return (
    <section className="wrap py-10">
      <figure
        className={`${
          alignment === 'left'
            ? 'mr-auto'
            : alignment === 'right'
              ? 'ml-auto'
              : 'mx-auto'
        } max-w-5xl`}
      >
        <img
          src={imageUrl}
          alt={getText(data.alt)}
          className="max-h-[650px] w-full rounded-xl object-contain"
        />

        {getText(data.caption) && (
          <figcaption className="mt-3 text-center text-sm text-slate-500">
            {getText(data.caption)}
          </figcaption>
        )}
      </figure>
    </section>
  );
}

function ColumnsBlock({ data }: { data: Data }) {
  const columns = getItems(data.columns);

  if (columns.length === 0) return null;

  return (
    <section className="wrap py-12">
      <div
        className={`grid gap-6 ${
          columns.length === 3
            ? 'md:grid-cols-3'
            : 'md:grid-cols-2'
        }`}
      >
        {columns.map((column, index) => (
          <article
            key={index}
            className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm"
          >
            <h2 className="mb-3 font-serif text-xl font-bold text-navy">
              {getText(column.heading)}
            </h2>

            <p className="whitespace-pre-line leading-7 text-slate-600">
              {getText(column.text)}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}

function GalleryBlock({ data }: { data: Data }) {
  const images = getItems(data.images).filter(
    (image) => getText(image.url),
  );

  if (images.length === 0) return null;

  return (
    <section className="wrap py-12">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {images.map((image, index) => (
          <figure key={index} className="overflow-hidden rounded-xl bg-white shadow-sm">
            <img
              src={getText(image.url)}
              alt={getText(image.caption, `Gallery image ${index + 1}`)}
              className="h-64 w-full object-cover transition duration-300 hover:scale-105"
            />

            {getText(image.caption) && (
              <figcaption className="p-3 text-sm text-slate-600">
                {getText(image.caption)}
              </figcaption>
            )}
          </figure>
        ))}
      </div>
    </section>
  );
}

function CardsBlock({ data }: { data: Data }) {
  const cards = getItems(data.cards);

  if (cards.length === 0) return null;

  return (
    <section className="bg-slate-50 py-16 sm:py-20">
      <div className="wrap">
        {getText(data.heading) && (
          <h2 className="mb-10 border-l-4 border-gold pl-4 font-serif text-3xl text-navy">
            {getText(data.heading)}
          </h2>
        )}

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map((card, index) => (
            <article
              key={index}
              className="rounded-xl border border-slate-200 bg-white p-7 shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <h3 className="mb-3 font-serif text-xl font-bold text-navy">
                {getText(card.title)}
              </h3>

              <p className="leading-7 text-slate-600">
                {getText(card.description)}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function StatisticsBlock({ data }: { data: Data }) {
  const items = getItems(data.items);

  if (items.length === 0) return null;

  return (
    <section className="bg-navy py-14 text-white">
      <div className="wrap grid grid-cols-2 gap-8 md:grid-cols-3 lg:grid-cols-4">
        {items.map((item, index) => (
          <div key={index} className="text-center">
            <div className="font-serif text-3xl font-bold text-gold sm:text-4xl">
              {getText(item.number)}
            </div>

            <div className="mt-2 text-sm text-white/80 sm:text-base">
              {getText(item.label)}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function CtaBlock({ data }: { data: Data }) {
  const heading = getText(data.heading);
  const description = getText(data.description);
  const buttonText = getText(data.buttonText);
  const buttonUrl = getText(data.buttonUrl, '/');

  return (
    <section className="bg-gradient-to-r from-navy to-slate-800 py-16 text-white">
      <div className="wrap text-center">
        {heading && (
          <h2 className="font-serif text-3xl font-bold sm:text-4xl">
            {heading}
          </h2>
        )}

        {description && (
          <p className="mx-auto mt-4 max-w-2xl leading-7 text-white/80">
            {description}
          </p>
        )}

        {buttonText && (
          <a
            href={buttonUrl}
            className="btn mt-7 inline-block bg-gold text-navy"
          >
            {buttonText}
          </a>
        )}
      </div>
    </section>
  );
}

function DividerBlock() {
  return (
    <div className="wrap py-5">
      <hr className="border-slate-200" />
    </div>
  );
}

function RenderBlock({ block }: { block: BuilderBlock }) {
  switch (block.type) {
    case 'hero':
      return <HeroBlock data={block.data} />;

    case 'rich-text':
      return (
        <section className="wrap py-12">
          <RichTextBlock content={block.data.content} />
        </section>
      );

    case 'image':
      return <ImageBlock data={block.data} />;

    case 'columns':
      return <ColumnsBlock data={block.data} />;

    case 'gallery':
      return <GalleryBlock data={block.data} />;

    case 'cards':
      return <CardsBlock data={block.data} />;

    case 'statistics':
      return <StatisticsBlock data={block.data} />;

    case 'cta':
      return <CtaBlock data={block.data} />;

    case 'divider':
      return <DividerBlock />;

    default:
      return null;
  }
}

export default function PublicPageRenderer({
  content,
}: {
  content: PageBuilderContent | JSONContent;
}) {
  if (
    content &&
    typeof content === 'object' &&
    'type' in content &&
    content.type === 'page-builder'
  ) {
    const builderContent = content as PageBuilderContent;

    return (
      <main>
        {builderContent.blocks.map((block) => (
          <RenderBlock key={block.id} block={block} />
        ))}
      </main>
    );
  }

  return (
    <main className="wrap py-12">
      <RichTextBlock content={content} />
    </main>
  );
}
