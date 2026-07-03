import { TagEntity } from '../../tags/entities/tag.entity'

export class ReferenceLinkEntity {
  id: string
  entryId: string
  url: string
  label: string | null
}

export class EntryTagEntity {
  entryId: string
  tagId: string
  tag: TagEntity
}

export class EntryEntity {
  id: string
  userId: string
  title: string
  content: string
  problemFaced: string | null
  solution: string | null
  durationMinutes: number
  studiedAt: Date
  deletedAt: Date | null
  createdAt: Date
  updatedAt: Date
  entryTags: EntryTagEntity[]
  referenceLinks: ReferenceLinkEntity[]
}
