export interface PersonaSummary {
  slug: string;
  hasPersona: boolean;
  data: any;
  ideasCount: number;
  booksCount: number;
}

export interface CollectionsResponse {
  personas: PersonaSummary[];
}

export interface IdeaItem {
  file: string;
  data: any;
  content: string;
}

export interface BookSummary {
  slug: string;
  data: any;
  hasPdf: boolean;
  hasEpub: boolean;
  hasCovers: boolean;
}

export interface CollectionResponse {
  slug: string;
  persona: { data: any; content: string } | null;
  ideas: IdeaItem[];
  books: BookSummary[];
}

export interface BookResponse {
  slug: string;
  personaSlug: string;
  book: { data: any; content: string; wordCount: number } | null;
  kdp: { data: any; content: string } | null;
  paths: {
    bookMd: string;
    pdf: string | null;
    epub: string | null;
    kindleHtml: string | null;
    kindlePng: string | null;
    paperbackHtml: string | null;
    paperbackPng: string | null;
    paperbackPdf: string | null;
  };
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${res.statusText}`);
  return (await res.json()) as T;
}

export const api = {
  collections: () => fetchJson<CollectionsResponse>("/api/collections"),
  collection: (slug: string) =>
    fetchJson<CollectionResponse>(`/api/collections/${encodeURIComponent(slug)}`),
  book: (slug: string, bookSlug: string) =>
    fetchJson<BookResponse>(
      `/api/collections/${encodeURIComponent(slug)}/books/${encodeURIComponent(bookSlug)}`,
    ),
  fileUrl: (slug: string, bookSlug: string, rel: string) =>
    `/api/file?path=${encodeURIComponent(`${slug}/books/${bookSlug}/${rel}`)}`,
};
