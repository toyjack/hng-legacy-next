import { serializeJsonLd, type JsonLd as Data } from "@/lib/ai/jsonld";

export function JsonLd({ data }: { data: Data }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }} />;
}
