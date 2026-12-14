/** Helpers for the Solr query syntax of `/search.json`. */

/** Characters with a meaning in the Solr query syntax. */
const SOLR_SPECIAL = /[+\-&|!(){}[\]^"~*?:\\/]/g;

/**
 * Escapes user text for a Solr query: special characters get a backslash, and the words AND, OR
 * and NOT are lowercased so they stay words. Whitespace is collapsed.
 */
export function escapeSolrText(text: string): string {
  return text
    .trim()
    .split(/\s+/)
    .filter((word) => word !== '')
    .map((word) =>
      /^(AND|OR|NOT)$/.test(word)
        ? word.toLowerCase()
        : word.replace(SOLR_SPECIAL, (char) => `\\${char}`),
    )
    .join(' ');
}

/** A quoted Solr phrase: `"science fiction"`. Quotes and backslashes inside are escaped. */
export function solrPhrase(text: string): string {
  return `"${text.trim().replace(/["\\]/g, (char) => `\\${char}`)}"`;
}
