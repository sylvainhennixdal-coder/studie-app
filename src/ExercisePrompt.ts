export function buildExercisePrompt(lessonTitle: string, lessonText: string): string {
  return `Je suis un élève. Crée des exercices de révision à partir UNIQUEMENT du contenu de la leçon ci-dessous.

Règles importantes :
- Utilise uniquement les informations présentes dans la leçon. N'invente aucun fait, aucune donnée, aucune formule absente du texte.
- Si le texte est insuffisant pour un exercice, n'en crée pas et indique-le dans le champ "notes".
- Rédige TOUS les exercices, consignes, options et corrections en NÉERLANDAIS.
- Réponds UNIQUEMENT avec un objet JSON valide, sans texte avant ni après, sans bloc de code markdown.
- Crée le fichier Json pour qu'il puisse exporté et téléchargé.
- Retourne uniquement le JSON, où chaque exercice contient exactement les champs "question", "answer" et "explanation", tous en texte.

Format attendu :
{
  "lesson": "${lessonTitle.replace(/"/g, '\\"')}",
  "notes": "",
  "exercises": [
    {
      "type": "multiple_choice",
      "question": "...",
      "options": ["...", "...", "...", "..."],
      "answer": 0,
      "explanation": "..."
    },
    {
      "type": "true_false",
      "statement": "...",
      "answer": true,
      "explanation": "..."
    },
    {
      "type": "fill_blank",
      "text": "Une phrase avec ___ à compléter.",
      "answer": "mot exact",
      "explanation": "..."
    },
    {
      "type": "ordered_steps",
      "question": "...",
      "steps": ["étape dans le bon ordre", "...", "..."],
      "explanation": "..."
    }
  ]
}

Varie les types d'exercices. "answer" pour multiple_choice est l'index (0 à 3) de la bonne option.

LEÇON (titre : ${lessonTitle}) :
"""
${lessonText}
"""`
}