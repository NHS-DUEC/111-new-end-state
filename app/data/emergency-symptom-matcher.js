const emergencyPatterns = [
  {
    name: 'possible heart attack',
    patterns: [
      /\bchest\s+(?:pain|pressure|heaviness|tightness|squeezing)\b/,
      /\b(?:pain|pressure|heaviness|tightness|squeezing)\s+(?:across|in|around)\s+(?:the\s+)?chest\b/,
      /\bcrushing\s+(?:chest\s+)?pain\b/
    ]
  },
  {
    name: 'possible stroke',
    patterns: [
      /\b(?:face|facial)\s+(?:droop(?:ing)?|dropp?ing)\b/,
      /\b(?:one|left|right)\s+side\s+of\s+(?:the\s+)?face\s+(?:is\s+)?droop(?:ing)?\b/,
      /\b(?:cannot|can not|cant|can't|unable to)\s+(?:hold|keep|raise)\s+(?:both\s+)?arms?\s+(?:up|raised)\b/,
      /\b(?:difficulty|trouble)\s+speaking\b/,
      /\bslurred\s+speech\b/
    ]
  },
  {
    name: 'sudden confusion',
    patterns: [
      /\b(?:sudden(?:ly)?\s+)?confusion\b/,
      /\b(?:suddenly\s+)?confused\b/,
      /\b(?:cannot|can not|cant|can't|unable to)\s+(?:be\s+)?sure\s+of\s+(?:my|their|his|her|your|own)\s+(?:name|age)\b/,
      /\b(?:do not|don't|dont|cannot|can not|cant|can't)\s+know\s+(?:my|their|his|her|your|own)\s+(?:name|age)\b/,
      /\bdo not know (?:who|where) (?:i|they) (?:am|are)\b/
    ]
  },
  {
    name: 'suicide attempt or self-harm',
    patterns: [
      /\b(?:suicide attempt|attempted suicide|tried to kill myself|tried to end my life)\b/,
      /\b(?:self[- ]harm(?:ed|ing)?|hurt myself on purpose|injured myself on purpose|cut myself|overdose(?:d)? on purpose)\b/,
      /\b(?:took|swallowed|injected)\s+(?:an?\s+)?(?:overdose|too many|something)\s+(?:to|so i could)\s+(?:hurt|harm|kill)\s+myself\b/,
      /\b(?:took|swallowed|injected)\s+(?:an?\s+)?overdose\b/
    ]
  },
  {
    name: 'choking or severe breathing difficulty',
    patterns: [
      /\bchoking\b/,
      /\bgasping\s+for\s+breath\b/,
      /\bsevere\s+(?:difficulty|trouble)\s+breathing\b/,
      /\b(?:cannot|can not|cant|can't|unable to)\s+(?:get|speak)\s+(?:any\s+)?words?\s+out\b/,
      /\btoo\s+breathless\s+to\s+(?:speak|talk)\b/
    ]
  },
  {
    name: 'heavy bleeding',
    patterns: [
      /\b(?:heavy|severe|uncontrolled|uncontrollable)\s+bleeding\b/,
      /\bbleeding\s+(?:is\s+)?(?:spraying|pouring|gushing|won't stop|will not stop|uncontrollable)\b/,
      /\b(?:spraying|pouring|gushing)\s+blood\b/,
      /\bbleeding.{0,30}\b(?:puddle|pool)\b/,
      /\b(?:puddle|pool)\s+of\s+blood\b/
    ]
  },
  {
    name: 'severe injury after a serious accident',
    patterns: [
      /\b(?:serious|major|severe)\s+(?:road\s+)?accident\b/,
      /\b(?:severe|serious|major)\s+injur(?:y|ies)\b/,
      /\b(?:seriously|severely)\s+injured\b/,
      /\b(?:serious|major)\s+(?:car|road|vehicle)\s+crash\b/
    ]
  },
  {
    name: 'seizure or unconsciousness',
    patterns: [
      /\bseizure\b/,
      /\b(?:had|having|has had|suffered|suffering)\s+(?:a\s+)?fit\b/,
      /\bfit\s+(?:seizure|with shaking)\b/,
      /\b(?:shaking|jerking)\s+(?:because|due)\s+to\s+(?:a\s+)?(?:seizure|fit)\b/,
      /\b(?:cannot|can not|cant|can't|unable to)\s+be\s+woken\b/,
      /\bunconscious\b/
    ]
  },
  {
    name: 'severe allergic reaction',
    patterns: [
      /\b(?:anaphylaxis|anaphylactic)\b/,
      /\b(?:(?:sudden(?:ly)?|rapid(?:ly)?)\s+){1,2}swelling\s+(?:of\s+)?(?:the\s+)?(?:lips?|mouth|throat|tongue)\b/,
      /\bswelling\s+(?:of\s+)?(?:the\s+)?(?:lips?|mouth|throat|tongue).{0,30}\b(?:sudden|rapid)\b/,
      /\b(?:severe|serious)\s+allergic\s+reaction\b/
    ]
  },
  {
    name: 'labour or childbirth',
    patterns: [
      /\b(?:my\s+)?waters\s+(?:have\s+)?broken\b/,
      /\b(?:waters|water)\s+breaking\b/,
      /\b(?:intense|strong|frequent|regular)\s+contractions\b/,
      /\bcontractions\b.{0,30}\b(?:more frequent|closer together|intense|strong)\b/,
      /\b(?:baby|the baby)\s+(?:is\s+)?coming\b/,
      /\b(?:just|recently)\s+(?:gave birth|given birth|had the baby)\b/,
      /\bjust born\b/
    ]
  }
]

const isNegated = (text, matchStart, matchEnd) => {
  const before = text.slice(Math.max(0, matchStart - 45), matchStart)
  const after = text.slice(matchEnd, Math.min(text.length, matchEnd + 30))
  const negationBefore = /\b(?:no|not|never|without|deny|denies|denied|don't|dont|doesn't|doesnt|isn't|isnt|aren't|arent|wasn't|wasnt|weren't|werent)\b(?:\s+\w+){0,3}\s*$/.test(before)
  const negationAfter = /^\s*(?:(?:is|are|was|were)\s+)?(?:not|absent|ruled out|has resolved|have resolved)\b/.test(after)

  return negationBefore || negationAfter
}

export const matchEmergencySymptoms = (description) => {
  const normalizedDescription = description
    .toLocaleLowerCase('en-GB')
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[^a-z0-9']+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  return emergencyPatterns
    .filter(({ patterns }) => patterns.some((pattern) => {
      const globalPattern = new RegExp(pattern.source, `${pattern.flags}g`)
      for (const match of normalizedDescription.matchAll(globalPattern)) {
        if (!isNegated(normalizedDescription, match.index, match.index + match[0].length)) {
          return true
        }
      }
      return false
    }))
    .map(({ name }) => name)
}
