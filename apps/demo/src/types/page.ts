/** One page of a paginated list. */
export interface Page<T> {
  items: T[];
  /** Total number of items on the server, when it is known. */
  total?: number;
  /** Page number, from 1. */
  page: number;
  /** Page size asked for. */
  limit: number;
}
