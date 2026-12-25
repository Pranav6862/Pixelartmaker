// Structured data for a single tool page: what the page is, and where it sits.
// Additive only -- nothing here changes what a visitor sees.
export default function ToolSchema({
  name,
  path,
  description,
}: {
  name: string;
  path: string;
  description?: string;
}) {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");
  const url = siteUrl ? `${siteUrl}${path}` : path;
  const application = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name,
    url,
    ...(description ? { description } : {}),
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Any modern web browser",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    ...(siteUrl ? { isPartOf: { "@type": "WebSite", name: "Pixel Art Maker", url: siteUrl } } : {}),
  };
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", ...(siteUrl ? { item: `${siteUrl}/` } : {}) },
      { "@type": "ListItem", position: 2, name, item: url },
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(application) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbs) }} />
    </>
  );
}
