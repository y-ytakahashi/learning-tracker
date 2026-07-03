import { EntryEntity } from './entry.entity'

export class PaginatedEntriesEntity {
  items: EntryEntity[]
  total: number
  page: number
  limit: number
  totalPages: number
}
