import Dexie, { type EntityTable } from 'dexie'

export interface Subject {
  id: number
  name: string
  createdAt: number
}

export const db = new Dexie('studie-db') as Dexie & {
  subjects: EntityTable<Subject, 'id'>
}

db.version(1).stores({
  subjects: '++id, name, createdAt',
})