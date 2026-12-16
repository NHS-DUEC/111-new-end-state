// Prototype triage for "Eye or eyelid problems". Answers are carried between pages in a JSON `_state` field.
export const eyeQuestions = {
  injury: {
    text: 'Have you recently injured your eye or had anything get into it?',
    options: ['Yes', 'No', 'I’m not sure']
  },
  eyes: {
    text: 'Is the problem affecting one eye or both eyes?',
    options: ['One eye', 'Both eyes']
  },
  duration: {
    text: 'How long have you had the symptoms?',
    options: ['Less than 24 hours', '1 to 3 days', '4 to 7 days', 'More than a week', 'I’m not sure']
  },
  lenses: {
    text: 'Do you wear contact lenses?',
    explanation: 'Eye problems can sometimes be more serious in people who wear contact lenses.',
    options: ['Yes', 'No']
  }
}

export const eyeOrder = ['injury', 'eyes', 'duration', 'lenses']

export const nextEyeStep = (step, answer) => {
  if (step === 'injury' && answer === 'I’m not sure') return 'injury-detail'
  if (step === 'injury-detail') return 'eyes'
  const index = eyeOrder.indexOf(step)
  return index === -1 || index === eyeOrder.length - 1 ? 'outcome' : eyeOrder[index + 1]
}

const symptomPhrases = {
  'discharge from the eye': 'producing discharge',
  'red or bloodshot eyes': 'red',
  'yellow eyes': 'yellow',
  'swollen eye': 'swollen',
  'blurred vision': 'causing blurred vision',
  'loss or changes in vision': 'causing changes in your vision',
  'floaters or flashes in the eye': 'causing floaters or flashes',
  'pain in either eye': 'painful',
  'sticky, itchy or sore eyelids': 'causing sticky, itchy or sore eyelids',
  'a lump on the eyelid': 'causing a lump on the eyelid',
  'anything in your eye': 'feeling like something is in it',
  'pain when you look at a bright light': 'painful in bright light',
  'blood in the white of your eye': 'showing blood in the white of the eye'
}

const joinList = (items) => items.length < 2
  ? items.join('')
  : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`

const durationPhrases = {
  'Less than 24 hours': 'in the last 24 hours',
  '1 to 3 days': 'over the last few days',
  '4 to 7 days': 'over the last week',
  'More than a week': 'over more than a week'
}

export const buildEyeOutcome = (state) => {
  const answers = state.answers || {}
  const associated = state.associated || []
  const statements = state.statements || []
  const bothEyes = answers.eyes === 'Both eyes'
  const paragraphs = []

  const phrases = associated.map((symptom) => symptomPhrases[symptom] || symptom)
  if (statements.includes('Worsening symptoms')) {
    phrases.push(`getting worse${durationPhrases[answers.duration] ? ` ${durationPhrases[answers.duration]}` : ''}`)
  }
  if (phrases.length > 0) {
    paragraphs.push(`You’ve told us that ${bothEyes ? 'both of your eyes are' : 'one of your eyes is'} ${joinList(phrases)}.`)
  }

  const detail = (answers.injuryDetail || '').toLowerCase()
  if (/\b(dust|dusty|sanding|sawdust)\b/.test(detail)) {
    paragraphs.push('You also mentioned that your symptoms started after spending time in dusty conditions.')
  } else if (answers.injury === 'Yes') {
    paragraphs.push('You also told us you recently injured your eye or had something get into it.')
  }

  const conditions = (state.ltc || []).map((condition) => condition.toLowerCase())
  if (conditions.some((condition) => condition.includes('diabetes'))) {
    paragraphs.push('Because you have diabetes, it’s important to have eye problems assessed in person. Some eye conditions can be more serious in people with diabetes and may need prompt treatment.')
  }

  if (answers.lenses === 'Yes') {
    paragraphs.push('You wear contact lenses, so take them out until your eye has been checked.')
  }

  return paragraphs
}
