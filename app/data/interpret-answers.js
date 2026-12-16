import { summarizeSymptomDescription } from './snomed-symptom-matcher.js'

// Rule-based interpretation of the three free-text answers (prototype only).
const symptomRules = [
  { label: 'Sleep problems', topicId: 'sleep-problems', pattern: /\b(struggl\w* to sleep|trouble sleeping|difficulty sleeping|can'?t sleep|cannot sleep|not sleeping|waking up|wake up|insomnia|sleep problems?)\b/i },
  { label: 'Low mood', topicId: 'stress-depression-or-anxiety', pattern: /\b(low mood|feeling low|feel low|depressed|depression)\b/i },
  { label: 'Anxiety', topicId: 'stress-depression-or-anxiety', pattern: /\b(anxious|anxiety|panic attacks?)\b/i }
]

const topicLabels = { menopause: 'the menopause' }

const conditionFiller = /^(ltcs?|long[- ]term (health )?conditions?|i (have|had|am|suffer from|live with)|i've (got|had)|i have got|my|diagnosed with|=|:|-)\s*/i

const parseConditions = (text) => {
  if (!text.trim() || isNegative(text)) return []
  let cleaned = text.trim()
  let previous
  do {
    previous = cleaned
    cleaned = cleaned.replace(conditionFiller, '')
  } while (cleaned !== previous)
  return [...new Set(
    cleaned
      .split(/,|;|\n|&|\band\b/i)
      .map((item) => item.replace(conditionFiller, '').replace(/[.!]+$/, '').trim().toLowerCase())
      .filter((item) => item && !isNegative(item))
  )]
}

const additionalRules = [
  { statement: 'No known cause for the problem', pattern: /\b(not sure what (caused|cause|brought)|no idea what (caused|cause)|(don'?t|do not) know what (caused|cause)|unknown cause|no (obvious|known) cause)\b/i },
  { statement: 'Worsening symptoms', pattern: /\b(getting worse|got worse|gotten worse|become worse|becoming worse|worsening|worse and worse)\b/i }
]

const isNegative = (text) =>
  /^\s*(no|none|nope|nothing|n\/a|na|no ltc|no long[- ]term (health )?conditions?)\W*$/i.test(text)

const interpretIntent = (text, topics) => {
  const speculative = /\b(wonder\w*|might|could|maybe|whether|if it|is it|related|linked|connected)\b/i
  const related = topics.find(({ id }) => topicLabels[id] && speculative.test(text))
  return related
    ? `You want to understand if your symptoms are related to ${topicLabels[related.id]}.`
    : ''
}

export const interpretAnswers = ({ description = '', longTermConditions = '', additionalInformation = '' }) => {
  const texts = [description, additionalInformation].filter(Boolean)
  const symptoms = new Map()
  const positions = new Map()
  const topicIds = new Set()
  const joined = texts.join(' ')
  const note = (label, regex) => {
    const index = joined.search(regex)
    const key = label.toLowerCase()
    positions.set(key, Math.min(positions.get(key) ?? Infinity, index === -1 ? Infinity : index))
  }

  for (const text of texts) {
    for (const { text: label, topic } of summarizeSymptomDescription(text).symptoms) {
      if (topic) {
        symptoms.set(label.toLowerCase(), label)
        note(label, new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'))
        topicIds.add(topic.id)
      }
    }
    for (const rule of symptomRules) {
      if (rule.pattern.test(text)) {
        symptoms.set(rule.label.toLowerCase(), rule.label)
        note(rule.label, rule.pattern)
        topicIds.add(rule.topicId)
      }
    }
  }

  const additionalStatements = additionalRules
    .filter(({ pattern }) => pattern.test(additionalInformation))
    .map(({ statement }) => statement)
  const intent = interpretIntent(joined, texts.flatMap((text) => summarizeSymptomDescription(text).matchedTopics))
  if (intent) additionalStatements.push(intent)

  const extraSymptomsFound = additionalInformation && summarizeSymptomDescription(additionalInformation).symptoms.some(({ topic }) => topic) ||
    symptomRules.some(({ pattern }) => pattern.test(additionalInformation))
  if (additionalInformation.trim() && additionalStatements.length === 0 && !extraSymptomsFound && !isNegative(additionalInformation)) {
    additionalStatements.push(additionalInformation.trim())
  }

  return {
    symptoms: [...symptoms.entries()]
      .sort(([a], [b]) => positions.get(a) - positions.get(b))
      .map(([, label]) => label),
    topicIds: [...topicIds],
    longTermConditions: parseConditions(longTermConditions),
    additionalStatements
  }
}
