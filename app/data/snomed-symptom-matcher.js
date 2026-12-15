import snomedMappings from './snomed-sg-matches.json' with { type: 'json' }
import { symptomTopics } from './symptom-topics.js'

const ignoredWords = new Set([
  'a', 'an', 'and', 'at', 'by', 'for', 'from', 'in', 'of', 'on', 'or', 'the',
  'to', 'with', 'without', 'finding', 'disorder', 'situation', 'event',
  'procedure', 'person', 'qualifier', 'value', 'problem', 'symptom', 'i',
  'me', 'my', 'we', 'our', 'you', 'your', 'have', 'has', 'had', 'am', 'is',
  'are', 'was', 'were', 'been', 'be', 'it', 'there'
])

const ambiguousWords = new Set(['pain', 'injury', 'swelling', 'discomfort'])

const wordEquivalents = {
  abdomen: 'abdominal',
  belly: 'abdominal',
  stomach: 'abdominal',
  tummy: 'abdominal',
  ache: 'pain',
  aches: 'pain',
  hurt: 'pain',
  hurts: 'pain',
  painful: 'pain',
  ankles: 'ankle',
  feet: 'foot',
  arms: 'arm',
  legs: 'leg',
  pregnant: 'pregnancy',
  expecting: 'pregnancy',
  breathless: 'breathing',
  breathlessness: 'breathing',
  wheezing: 'wheeze',
  vomit: 'vomiting',
  vomits: 'vomiting',
  sick: 'vomiting',
  diarrhoea: 'diarrhea',
  diarrhoeal: 'diarrhea',
  cuts: 'cut',
  bruises: 'bruise'
}

const mainProblemAliases = {
  '128069005': ['stomach injury', 'tummy injury', 'belly injury'],
  '21522001': ['stomach pain', 'tummy pain', 'belly pain'],
  '419518009': ['ankle injury', 'foot injury', 'ankle', 'foot'],
  '47933007': ['foot pain', 'ankle pain'],
  '127278005': ['arm injury', 'upper limb injury', 'hand injury', 'wrist injury', 'arm'],
  '127279002': ['leg injury', 'lower limb injury', 'leg pain'],
  '282749008': ['head injury', 'face injury', 'neck injury'],
  '282766005': ['lower back pain', 'back injury', 'back pain'],
  '230145002': ['shortness of breath', 'breathlessness', 'breathless', 'wheezing'],
  '300359004': ['being sick', 'vomiting'],
  '62315008': ['diarrhoea', 'loose stools'],
  '249519007': ['diarrhoea and vomiting', 'stomach bug'],
  '1075011000000102': ['unable to get up', 'stuck on the floor', 'cannot get up from the floor'],
  '289530006': ['vaginal bleeding'],
  '247355005': ['side pain']
}

const findingAliases = {
  '77386006': ['pregnant', 'expecting'],
  '321000161101': ['open wound', 'cut', 'wound'],
  '425426005': ['no wound', 'no open wound', 'without an open wound', 'without a wound'],
  '102528008': ['over 65', 'older than 65', 'aged over 65'],
  '429715006': ['over 20 weeks pregnant', 'more than 20 weeks pregnant', 'after 20 weeks'],
  '428566005': ['under 20 weeks pregnant', 'less than 20 weeks pregnant', 'before 20 weeks'],
  '12063002': ['rectal bleeding', 'blood from the rectum', 'blood in stool']
}

const symptomAliasesByTopic = {
  'ankle-or-foot-injury': [
    { term: 'Ankle or foot injury', phrases: ['ankle injury', 'foot injury', 'sprained ankle'] }
  ],
  'ankle-or-foot-injury-with-a-cut-or-wound': [
    { term: 'Ankle or foot injury with a cut or wound', phrases: ['ankle injury with a cut', 'foot injury with a cut', 'cut on my ankle', 'cut on my foot'] }
  ],
  'earache': [
    { term: 'Tinnitus', phrases: ['tinnitus', 'ringing in the ear', 'ringing in my ear', 'ringing in my ears'] },
    { term: 'Earache', phrases: ['ear pain', 'pain in my ear', 'pain in my ears'] }
  ],
  'headache-or-migraine': [
    { term: 'Headache', phrases: ['head ache'] },
    { term: 'Migraine', phrases: ['migraine attack'] }
  ],
  'dizziness': [
    { term: 'Dizziness', phrases: ['dizzy', 'lightheaded', 'light headed', 'vertigo'] }
  ],
  'eye-or-eyelid-problems': [
    { term: 'Eye or eyelid problems', phrases: ['flashes', 'flashing lights', 'floaters'] }
  ],
  'high-temperature-with-no-other-symptoms': [
    { term: 'High temperature', phrases: ['fever', 'high fever', 'high temperature'] }
  ],
  'sleep-problems': [
    { term: 'Sleep problems', phrases: ['difficulty sleeping', 'trouble sleeping', 'insomnia', 'getting to sleep', 'staying asleep'] }
  ],
  'stomach-ache-or-pain': [
    { term: 'Stomach pain', phrases: ['tummy pain', 'abdominal pain', 'stomach ache', 'tummy ache'] }
  ]
}

const genericSymptomWords = new Set([
  'a', 'an', 'and', 'or', 'the', 'in', 'of', 'to', 'with', 'without', 'your',
  'you', 'problem', 'problems', 'symptom', 'symptoms', 'injury', 'injuries',
  'pain', 'ache', 'aches', 'other', 'any', 'something', 'body', 'health',
  'pregnant', 'pregnancy', 'expecting', 'week', 'weeks', 'age', 'aged',
  'day', 'days', 'hour', 'hours', 'month', 'months', 'fall'
])

const bodyPartWords = new Set([
  'ankle', 'arm', 'back', 'chest', 'ear', 'elbow', 'eye', 'face', 'feet',
  'finger', 'foot', 'hand', 'head', 'hip', 'jaw', 'knee', 'leg', 'neck',
  'nose', 'shoulder', 'throat', 'toe', 'tooth', 'wrist'
])

const normalizeText = (value) => value
  .toLocaleLowerCase('en-GB')
  .normalize('NFD')
  .replace(/\p{Diacritic}/gu, '')
  .replace(/[^a-z0-9]+/g, ' ')
  .trim()

const normalizeWord = (word) => {
  const equivalent = wordEquivalents[word] || word
  if (equivalent.endsWith('ies') && equivalent.length > 4) {
    return `${equivalent.slice(0, -3)}y`
  }
  if (equivalent.endsWith('s') && !equivalent.endsWith('ss') && equivalent.length > 4) {
    return equivalent.slice(0, -1)
  }
  return equivalent
}

const tokenize = (value) => normalizeText(value)
  .split(/\s+/)
  .filter((word) => word && !ignoredWords.has(word))
  .map(normalizeWord)

const symptomCandidates = symptomTopics.flatMap((topic) => {
  const titleParts = topic.title.split(/\s+or\s+/i)
  const separateLabels = titleParts.every((part) =>
    tokenize(part).every((word) => !bodyPartWords.has(word))
  )
  const aliases = symptomAliasesByTopic[topic.id] || []
  const candidates = [
    ...titleParts.map((part) => ({
      term: separateLabels ? part.trim() : topic.title,
      phrases: [part],
      priority: 0
    })),
    ...aliases.map((alias) => ({ ...alias, priority: 1 }))
  ]

  const titleCandidates = candidates.flatMap(({ term, phrases, priority }) => {
    const variants = new Set([term, ...phrases])
    return [...variants].flatMap((phrase) => {
      const words = tokenize(phrase)
      const canonicalWords = phrase.match(/[\p{L}\p{N}]+/gu)
        ?.filter((word) => !ignoredWords.has(normalizeWord(normalizeText(word))))
        .filter((word) => !genericSymptomWords.has(normalizeWord(normalizeText(word))))
        .map((word) => word.toLocaleLowerCase('en-GB')) || []
      const specificWords = words.filter((word) => !genericSymptomWords.has(word))
      if (specificWords.length === 0 || (words.length === 1 && specificWords[0].length < 4)) {
        return []
      }

      return [{
        term,
        words,
        canonicalWords,
        specificWordCount: specificWords.length,
        priority,
        topicId: topic.id,
        topicTitle: topic.title
      }]
    })
  })

  return titleCandidates
})

const editDistance = (first, second) => {
  const previous = Array.from({ length: second.length + 1 }, (_, index) => index)

  for (let firstIndex = 1; firstIndex <= first.length; firstIndex += 1) {
    let diagonal = previous[0]
    previous[0] = firstIndex
    for (let secondIndex = 1; secondIndex <= second.length; secondIndex += 1) {
      const above = previous[secondIndex]
      previous[secondIndex] = Math.min(
        previous[secondIndex] + 1,
        previous[secondIndex - 1] + 1,
        diagonal + (first[firstIndex - 1] === second[secondIndex - 1] ? 0 : 1)
      )
      diagonal = above
    }
  }

  return previous[second.length]
}

const wordsMatch = (first, second) => {
  if (first === second) return true
  const longestWordLength = Math.max(first.length, second.length)
  if (longestWordLength < 5) return false

  const maxErrors = longestWordLength >= 9 ? 2 : 1
  return editDistance(first, second) <= maxErrors
}

const findSymptomMentions = (description) => {
  const rawWords = [...description.matchAll(/[\p{L}\p{N}]+/gu)].map((match) => ({
    text: match[0],
    start: match.index,
    end: match.index + match[0].length,
    word: normalizeWord(normalizeText(match[0]))
  }))
  const inputWords = rawWords
    .map((rawWord, rawIndex) => ({ ...rawWord, rawIndex }))
    .filter(({ word }) => word && !ignoredWords.has(word))
  const matches = []
  const negatedWound = hasNegatedWound(description)

  symptomCandidates.forEach((candidate) => {
    const { term, words, canonicalWords, specificWordCount, priority, topicId, topicTitle } = candidate
    if (negatedWound && words.some((word) => word === 'wound' || word === 'cut')) {
      return
    }

    const spanLength = words.length
    for (let start = 0; start <= inputWords.length - spanLength; start += 1) {
      const inputSpan = inputWords.slice(start, start + spanLength)
      const matchedWordIndexes = words
        .map((word, index) => ({ word, index }))
        .filter(({ word }) => !genericSymptomWords.has(word))
      const matchedWords = matchedWordIndexes.map(({ word }) => word)
      if (matchedWords.length === 0) continue

      const aligned = words.every((word, index) =>
        inputSpan[index] && wordsMatch(word, inputSpan[index].word)
      )
      if (aligned) {
        const matchedInputWords = matchedWordIndexes
          .map(({ index }, matchedIndex) => ({
            ...inputSpan[index],
            canonicalWord: canonicalWords[matchedIndex] || matchedWords[matchedIndex]
          }))
          .sort((left, right) => left.rawIndex - right.rawIndex)
        matches.push({
          term,
          start: inputSpan[0].rawIndex,
          end: inputSpan.at(-1).rawIndex + 1,
          rawStart: inputSpan[0].start,
          rawEnd: inputSpan.at(-1).end,
          specificWordCount,
          priority,
          topicId,
          topicTitle,
          matchedInputWords
        })
      }
    }
  })

  const selectedMatches = []
  matches
    .sort((left, right) =>
      left.start - right.start ||
      right.priority - left.priority ||
      right.specificWordCount - left.specificWordCount ||
      (right.end - right.start) - (left.end - left.start) ||
      left.term.localeCompare(right.term, 'en-GB'))
    .forEach((match) => {
      const overlaps = selectedMatches.some((selected) =>
        match.start < selected.end && selected.start < match.end
      )
      if (!overlaps && !selectedMatches.some(({ term }) => term === match.term)) {
        selectedMatches.push(match)
      }
    })

  return selectedMatches.sort((left, right) => left.start - right.start)
    .map(({ topicId, topicTitle, matchedInputWords, rawStart, rawEnd }) => {
      let text = description.slice(rawStart, rawEnd)

      matchedInputWords.slice().reverse().forEach((word) => {
        if (word.word === normalizeWord(word.canonicalWord)) return
        const replacementStart = word.start - rawStart
        const replacementEnd = word.end - rawStart
        text = `${text.slice(0, replacementStart)}${word.canonicalWord}${text.slice(replacementEnd)}`
      })

      const displayText = text.charAt(0).toLocaleUpperCase('en-GB') + text.slice(1)
      return {
        text: displayText,
        topic: { id: topicId, title: topicTitle }
      }
    })
}

const phraseScore = (queryWords, candidateWords) => {
  if (candidateWords.length === 0) return 0

  const query = ` ${queryWords.join(' ')} `
  const candidate = ` ${candidateWords.join(' ')} `
  if (query.includes(candidate)) return 100 + candidateWords.length

  const allWordsMatch = candidateWords.every((word) =>
    queryWords.some((queryWord) => wordsMatch(word, queryWord))
  )
  return allWordsMatch ? 20 + candidateWords.length : 0
}

const getConceptScore = (queryWords, concept, aliases = []) => {
  const sourceTerm = concept.term.replace(/\s*\([^)]*\)\s*$/, '')
  const phrases = [sourceTerm, ...aliases]
  return Math.max(...phrases.map((phrase) => phraseScore(queryWords, tokenize(phrase))))
}

const hasNegatedWound = (description) =>
  /\b(?:no|without|not)\s+(?:an?\s+)?(?:open\s+)?wound\b/.test(normalizeText(description))

const getFindingScore = (description, queryWords, finding) => {
  if (finding.code === '425426005') {
    return hasNegatedWound(description) ? 110 : 0
  }

  if (finding.code === '321000161101' && hasNegatedWound(description)) {
    return 0
  }

  if (finding.code === '429715006' && /\b(?:2[1-9]|[3-9]\d|1\d{2})\s*(?:weeks?|wks?)\b/.test(normalizeText(description))) {
    return 110
  }

  if (finding.code === '428566005' && /\b(?:[1-9]|1\d)\s*(?:weeks?|wks?)\b/.test(normalizeText(description))) {
    return 110
  }

  if (finding.code === '102528008' && /\b(?:over|older than|aged?)\s*(?:the age of\s*)?(?:65|6[6-9]|[7-9]\d|1\d{2})\b/.test(normalizeText(description))) {
    return 110
  }

  return getConceptScore(queryWords, finding, findingAliases[finding.code] || [])
}

export const matchSnomedDescription = (description) => {
  const queryWords = tokenize(description)
  if (queryWords.length === 0 || queryWords.every((word) => ambiguousWords.has(word))) {
    return { mainProblems: [], significantFindings: [] }
  }

  const scoredMainProblems = snomedMappings
    .map((mainProblem) => ({
      ...mainProblem,
      score: hasNegatedWound(description) && /\bwound\b/i.test(mainProblem.term)
        ? 0
        : getConceptScore(queryWords, mainProblem, mainProblemAliases[mainProblem.code] || [])
    }))
    .filter(({ score }) => score > 0)
    .sort((left, right) => right.score - left.score || left.term.localeCompare(right.term, 'en-GB'))
  const exactMainProblems = scoredMainProblems.filter(({ score }) => score >= 100)
  const mainProblems = (exactMainProblems.length > 0 ? exactMainProblems : scoredMainProblems)
    .slice(0, 5)

  const relatedFindings = new Map()
  mainProblems.forEach((mainProblem) => {
    mainProblem.significantFindings.forEach((finding) => {
      const score = getFindingScore(description, queryWords, finding)
      if (score > 0) {
        const previous = relatedFindings.get(finding.code)
        if (!previous || previous.score < score) {
          relatedFindings.set(finding.code, { ...finding, score })
        }
      }
    })
  })

  return {
    mainProblems: mainProblems.map(({ code, term }) => ({ code, term })),
    significantFindings: [...relatedFindings.values()]
      .sort((left, right) => right.score - left.score || left.term.localeCompare(right.term, 'en-GB'))
      .map(({ code, term }) => ({ code, term }))
  }
}

const getContextDetails = (description) => {
  const context = []
  const normalizedDescription = normalizeText(description)
  const pregnancyWeeks = normalizedDescription.match(/\b(\d{1,3})\s*(?:weeks?|wks?)\b/)
  const age = normalizedDescription.match(/\b(?:aged?|age)\s*(\d{1,3})\b|\b(\d{1,3})\s+years?\s+old\b/)
  const duration = description.match(/\b(?:for|since)\s+(?:the\s+)?(?:past\s+|last\s+|about\s+|around\s+)?(?:\d+\s+(?:hours?|days?|weeks?|months?)|yesterday|today|this morning|last night)\b/i)
  const injuryContext = description.match(/\b(?:after|during)\s+(?:a|an|the)?\s*(?:fall|slip|trip|accident|injury|impact)\b/i)
  const onset = description.match(/\b(?:started|began|came on)\s+(?:suddenly|gradually|(?:this|last)\s+(?:morning|afternoon|evening|night)|yesterday|today)\b/i)

  if (pregnancyWeeks && /\b(?:pregnant|pregnancy|expecting)\b/.test(normalizedDescription)) {
    context.push(`${pregnancyWeeks[1]} weeks pregnant`)
  }

  const ageValue = age?.[1] || age?.[2]
  if (ageValue) {
    context.push(`Age ${ageValue}`)
  }

  if (duration) {
    context.push(`Duration reported: ${duration[0].trim()}`)
  }

  if (injuryContext) {
    context.push(`Context reported: ${injuryContext[0].trim()}`)
  }

  if (onset) {
    context.push(`Onset reported: ${onset[0].trim()}`)
  }

  return [...new Set(context)]
}

export const summarizeSymptomDescription = (description) => {
  const matches = matchSnomedDescription(description)
  const extractedSymptoms = findSymptomMentions(description)
  const contextDetails = getContextDetails(description)

  return {
    symptoms: extractedSymptoms.length > 0
      ? extractedSymptoms
      : [{ text: description.trim(), topic: undefined }],
    matchedTopics: [...new Map(extractedSymptoms.map(({ topic }) => [topic.id, topic])).values()],
    context: contextDetails.length > 0 ? contextDetails.join('; ') : undefined,
    matches
  }
}
