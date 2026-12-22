export interface ExerciseItem {
  question: string
  answer: string
  explanation: string
}

export interface ExerciseFile {
  exercises: ExerciseItem[]
}

// Messages d'erreur en français (accepté pour l'élève bilingue)
export function parseExerciseFile(raw: string): ExerciseFile {
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    throw new Error('Le texte collé n’est pas un JSON valide.')
  }

  if (
    typeof data !== 'object' ||
    data === null ||
    !Array.isArray((data as ExerciseFile).exercises)
  ) {
    throw new Error('Le JSON doit contenir une liste "exercises".')
  }

  const exercises = (data as ExerciseFile).exercises.map((ex, i) => {
    const item = ex as Partial<ExerciseItem>
    if (
      typeof item.question !== 'string' ||
      typeof item.answer !== 'string' ||
      typeof item.explanation !== 'string'
    ) {
      throw new Error(
        `L’exercice ${i + 1} doit avoir "question", "answer" et "explanation" (textes).`,
      )
    }
    return {
      question: item.question,
      answer: item.answer,
      explanation: item.explanation,
    }
  })

  return { exercises }
}