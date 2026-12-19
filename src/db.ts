import Dexie, { type EntityTable } from 'dexie'

export interface Subject {
  id: number
  name: string
  createdAt: number
}

export interface Lesson {
  id: number
  subjectId: number
  title: string
  text: string
  createdAt: number
  updatedAt: number
}

export const db = new Dexie('studie-db') as Dexie & {
  subjects: EntityTable<Subject, 'id'>
  lessons: EntityTable<Lesson, 'id'>
}

db.version(1).stores({
  subjects: '++id, name, createdAt',
})

db.version(2).stores({
  subjects: '++id, name, createdAt',
  lessons: '++id, subjectId, createdAt',
})