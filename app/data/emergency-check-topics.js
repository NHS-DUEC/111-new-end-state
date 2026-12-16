// Conditions shown on the "Call 999 now" check page.
export const emergencyConditions = {
  heartAttack: { title: 'signs of a heart attack', text: 'chest pain, pressure, heaviness, tightness or squeezing across the chest' },
  stroke: { title: 'signs of a stroke', text: 'face dropping on one side, cannot hold both arms up, difficulty speaking' },
  confusion: { title: 'sudden confusion (delirium)', text: 'cannot be sure of own name or age' },
  suicide: { title: 'suicide attempt', text: 'by taking something or self-harming' },
  choking: { title: 'choking or gasping for breath', text: 'severe difficulty breathing, not being able to get words out' },
  bleeding: { title: 'heavy bleeding', text: 'spraying, pouring or enough to make a puddle' },
  injury: { title: 'severe injuries', text: 'after a serious accident' },
  seizure: { title: 'seizure (fit)', text: 'shaking or jerking because of a fit, or unconscious (cannot be woken up)' },
  anaphylaxis: { title: 'severe allergic reaction (anaphylaxis)', text: 'sudden, rapid swelling of the lips, mouth, throat or tongue' },
  labour: { title: 'labour or childbirth', text: 'waters breaking, more frequent intense cramps (contractions), baby coming, or just born' }
}

// Selected topic -> conditions that are relevant. Topics not listed skip the check page.
export const emergencyTopicConditions = {
  'chest-pain': ['heartAttack', 'choking'],
  palpitations: ['heartAttack'],
  'cold-arm-or-arm-changing-colour': ['heartAttack', 'stroke'],
  dizziness: ['stroke', 'confusion', 'seizure'],
  'behaving-strangely': ['confusion', 'stroke', 'suicide'],
  'headache-or-migraine': ['stroke', 'confusion', 'seizure'],
  'falling-fainting-or-passing-out': ['seizure', 'stroke', 'heartAttack'],
  'trembling-or-shaking': ['seizure', 'stroke'],
  'drink-and-drug-problems': ['confusion', 'seizure', 'suicide'],
  'drunk-too-much-alcohol': ['confusion', 'seizure'],
  'diabetic-blood-sugar-problems': ['confusion', 'seizure'],
  heatstroke: ['confusion', 'seizure'],
  'swallowed-or-used-something-to-harm-yourself': ['suicide'],
  'accidentally-taking-something-harmful': ['suicide', 'confusion', 'choking'],
  'stress-depression-or-anxiety': ['suicide'],
  'breathing-problems': ['choking', 'heartAttack', 'anaphylaxis'],
  'swallowed-or-breathed-in-an-object': ['choking'],
  'difficulty-swallowing': ['choking', 'anaphylaxis', 'stroke'],
  'bleeding-from-the-bottom': ['bleeding'],
  'bleeding-from-the-vagina': ['bleeding', 'labour'],
  'coughing-or-vomiting-up-blood': ['bleeding'],
  nosebleed: ['bleeding'],
  'nosebleed-after-an-injury': ['bleeding', 'injury'],
  'head-face-or-neck-injury': ['injury', 'bleeding'],
  'head-face-or-neck-injury-with-a-cut-or-wound': ['injury', 'bleeding'],
  'chest-or-upper-back-injury': ['injury', 'choking'],
  'chest-or-upper-back-injury-with-a-cut-or-wound': ['injury', 'bleeding'],
  'stomach-or-side-injury': ['injury', 'bleeding'],
  'stomach-or-side-injury-with-a-cut-or-wound': ['injury', 'bleeding'],
  'lower-back-injury': ['injury'],
  'lower-back-injury-with-a-cut-or-wound': ['injury', 'bleeding'],
  'burns-from-heat': ['injury'],
  'chemical-burns': ['injury'],
  'eye-injury': ['injury'],
  'eye-injury-with-a-cut': ['injury', 'bleeding'],
  'bites-or-stings': ['anaphylaxis'],
  'swollen-or-painful-face-or-neck': ['anaphylaxis', 'choking'],
  'cannot-feel-baby-move-as-much': ['labour']
}

export function getEmergencyConditions (topicIds) {
  const keys = Object.keys(emergencyConditions)
  const relevant = new Set(topicIds.flatMap((id) => emergencyTopicConditions[id] || []))
  return keys.filter((key) => relevant.has(key)).map((key) => emergencyConditions[key])
}
