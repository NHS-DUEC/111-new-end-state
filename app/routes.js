// External dependencies
import express from 'express'
import { symptomTopics } from './data/symptom-topics.js'
import { summarizeSymptomDescription } from './data/snomed-symptom-matcher.js'
import { matchEmergencySymptoms } from './data/emergency-symptom-matcher.js'
import { interpretAnswers } from './data/interpret-answers.js'
import { getAssociatedSymptomGroups } from './data/associated-symptoms.js'
import { getNextStepOptions } from './data/triage-routing.js'
import { buildEyeOutcome, eyeQuestions, nextEyeStep } from './data/eye-triage.js'
import { nextSleepStep, sleepQuestions } from './data/sleep-triage.js'
import { getNhsSymptomAdvice } from './data/nhs-symptom-advice.js'
import { emergencyConditions, getEmergencyConditions } from './data/emergency-check-topics.js'

const router = express.Router()

const symptomSearchPaths = {
  current: '/triage/select-symptoms',
  saved: '/triage/select-symptoms-v1'
}

const serializeSymptomTopics = () => JSON.stringify(symptomTopics).replace(/[<>&]/g, (character) => ({
  '<': '\\u003c',
  '>': '\\u003e',
  '&': '\\u0026'
})[character])

const getDescribeSymptomsReturnUrl = (req) => {
  const referer = req.get('referer')
  if (!referer) return '/'

  const refererUrl = new URL(referer, `${req.protocol}://${req.get('host')}`)

  return refererUrl.pathname === '/triage/search-symptoms'
    ? '/triage/search-symptoms'
    : '/'
}

const renderSymptomTopics = (req, res, view, pagePath, additionalData = {}) => {
  const searchTerm = typeof req.query.q === 'string' ? req.query.q.trim() : ''
  const normalizedSearchTerm = searchTerm.toLocaleLowerCase('en-GB')
  const topicGroups = symptomTopics.reduce((groups, topic) => {
    const letter = topic.title.charAt(0).toUpperCase()
    let group = groups.at(-1)

    if (!group || group.letter !== letter) {
      group = { letter, topics: [], visible: false }
      groups.push(group)
    }

    const visible = `${topic.title} ${topic.description.join(' ')}`
      .toLocaleLowerCase('en-GB')
      .includes(normalizedSearchTerm)
    group.visible ||= visible
    group.topics.push({
      ...topic,
      visible,
      href: `/triage/symptom-topic?topic=${encodeURIComponent(topic.id)}&returnTo=${encodeURIComponent(pagePath)}`
    })

    return groups
  }, [])
  const resultCount = topicGroups.reduce((count, group) =>
    count + group.topics.filter(({ visible }) => visible).length, 0)

  res.render(view, {
    pagePath,
    searchTerm,
    topicCount: symptomTopics.length,
    topicGroups,
    resultCount,
    ...additionalData
  })
}

// Add your routes here - above the export default line
router.get('/new-homepage', (req, res) => {
  res.render('new-homepage.html')
})

router.get('/new-homepage-cards', (req, res) => {
  res.render('new-homepage-cards.html')
})

router.get('/triage/describe-symptoms', (req, res) => {
  res.render('describe-symptoms.html', {
    backUrl: getDescribeSymptomsReturnUrl(req)
  })
})

router.get('/triage/describe-symptoms-v1', (req, res) => {
  res.render('describe-symptoms.html', {
    summaryAction: '/triage/symptom-summary-v1',
    backUrl: '/'
  })
})

router.get('/triage/check-its-not-an-emergency', (req, res) => {
  res.render('check-its-not-an-emergency.html', {
    emergencyConditions: Object.values(emergencyConditions)
  })
})

router.get('/triage/check-symptoms', (req, res) => {
  res.render('check-symptoms-question.html')
})

router.post('/triage/check-symptoms/next', (req, res) => {
  const action = req.body?._checkSymptomsAction

  if (action !== 'continue' && action !== 'skip') {
    return res.status(400).render('check-symptoms-question.html')
  }

  const submittedIds = req.body?._selectedSymptoms
  const selectedIds = Array.isArray(submittedIds)
    ? submittedIds.filter((id) => typeof id === 'string')
    : typeof submittedIds === 'string'
      ? [submittedIds]
      : []
  const selectedSymptoms = symptomTopics
    .filter(({ id }) => selectedIds.includes(id))
    .map(({ title }) => title)
  const submittedReportedSymptoms = req.body?._reportedSymptoms
  const reportedSymptoms = Array.isArray(submittedReportedSymptoms)
    ? submittedReportedSymptoms.filter((symptom) => typeof symptom === 'string')
    : typeof submittedReportedSymptoms === 'string'
      ? [submittedReportedSymptoms]
      : []
  const reportedContext = typeof req.body?._reportedContext === 'string'
    ? req.body._reportedContext
    : ''
  const additionalInformation = action === 'continue' &&
    typeof req.body?._additionalInformation === 'string'
    ? req.body._additionalInformation.trim()
    : ''

  const longTermConditions = typeof req.body?._longTermConditions === 'string'
    ? req.body._longTermConditions.trim()
    : ''

  if (matchEmergencySymptoms(additionalInformation).length > 0) {
    return res.render('call-999-now.html')
  }

  const interpreted = interpretAnswers({
    description: typeof req.body?._description === 'string' ? req.body._description : '',
    longTermConditions,
    additionalInformation
  })
  const associatedSymptoms = (Array.isArray(req.body?._associatedSymptoms)
    ? req.body._associatedSymptoms
    : [req.body?._associatedSymptoms]).filter((item) => typeof item === 'string' && item)
  const baseSymptoms = req.body?._flow === 'describe' && reportedSymptoms.length > 0
    ? []
    : selectedSymptoms
  const symptomTitles = [...new Map(
    [...baseSymptoms, ...associatedSymptoms, ...interpreted.symptoms]
      .map((title) => [title.toLowerCase(), title])
  ).values()]

  return res.render('check-symptoms-confirm.html', {
    associatedSymptoms,
    statements: interpreted.additionalStatements,
    selectedIds: [...new Set([...selectedIds, ...interpreted.topicIds])],
    reportedSymptoms: symptomTitles.length > 0 ? symptomTitles : reportedSymptoms,
    reportedContext,
    symptomTitles: symptomTitles.length > 0 ? symptomTitles : reportedSymptoms,
    longTermConditions: interpreted.longTermConditions,
    additionalStatements: interpreted.additionalStatements,
    restartUrl: ['/triage/search-symptoms', symptomSearchPaths.current, '/triage/describe-symptoms'].includes(req.body?._backUrl)
      ? req.body._backUrl
      : '/triage/describe-symptoms'
  })
})

const toStringArray = (value) => Array.isArray(value)
  ? value.filter((item) => typeof item === 'string' && item)
  : typeof value === 'string' && value ? [value] : []

router.post('/triage/check-symptoms/confirm', (req, res) => {
  const topicIds = toStringArray(req.body?._selectedSymptoms)
  const topics = symptomTopics.filter(({ id }) => topicIds.includes(id))
  const longTermConditions = toStringArray(req.body?._longTermConditions)
  const { offerBoth, adviceCards } = getNextStepOptions(topics)
  const triageState = {
    topicIds,
    ltc: longTermConditions,
    associated: toStringArray(req.body?._associatedSymptoms),
    statements: toStringArray(req.body?._statements),
    symptoms: toStringArray(req.body?._reportedSymptoms),
    restartUrl: toStringArray(req.body?._restartUrl)[0] || '/triage/describe-symptoms',
    answers: {}
  }
  const query = new URLSearchParams([
    ...longTermConditions.map((condition) => ['ltc', condition]),
    ['state', JSON.stringify(triageState)]
  ]).toString()

  if (offerBoth) {
    return res.render('what-to-do-next.html', {
      adviceCards,
      triageUrl: '/triage/check-symptoms/start?' + query
    })
  }

  res.render('check-symptoms-start.html', { longTermConditions, stateJson: JSON.stringify(triageState) })
})

router.get('/triage/check-symptoms/start', (req, res) => {
  res.render('check-symptoms-start.html', {
    longTermConditions: toStringArray(req.query.ltc),
    stateJson: typeof req.query.state === 'string' ? req.query.state : ''
  })
})

const parseTriageState = (value) => {
  try {
    const parsed = JSON.parse(value)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

const exposeTriageContext = (req, res, next) => {
  const state = parseTriageState(req.body?._state)
  res.locals.triageSymptoms = Array.isArray(state.symptoms) ? state.symptoms : []
  res.locals.triageRestartUrl = typeof state.restartUrl === 'string' ? state.restartUrl : '/triage/describe-symptoms'
  next()
}

const renderEyeStep = (res, state, step, extra = {}) => {
  const stateJson = JSON.stringify(state)
  if (step === 'outcome') {
    return res.render('eye-triage-outcome.html', { paragraphs: buildEyeOutcome(state), stateJson })
  }
  if (step === 'injury-detail') {
    return res.render('eye-triage-detail.html', { stateJson })
  }
  res.render('eye-triage-question.html', { question: eyeQuestions[step], step, stateJson, ...extra })
}

const renderSleepStep = (res, state, step, extra = {}) => {
  const stateJson = JSON.stringify(state)
  if (step === 'menopause-info') return res.render('sleep-triage-info.html', { stateJson })
  if (step === 'outcome') return res.render('sleep-triage-outcome.html', { stateJson })
  res.render('sleep-triage-question.html', { question: sleepQuestions[step], step, stateJson, ...extra })
}

router.post('/triage/check-symptoms/start/next', exposeTriageContext, (req, res) => {
  const state = parseTriageState(req.body?._state)
  if ((state.topicIds || []).includes('eye-or-eyelid-problems')) {
    return renderEyeStep(res, { ...state, answers: {} }, 'injury')
  }

  if ((state.topicIds || []).includes('sleep-problems')) {
    return renderSleepStep(res, { ...state, answers: {} }, 'age')
  }

  res.render('prototype-next-step.html', {
    pageName: 'This is a prototype',
    returnUrl: '/triage/describe-symptoms',
    returnText: 'Start again'
  })
})

router.post('/triage/check-symptoms/results/next', (req, res) => {
  res.render('prototype-next-step.html', {
    pageName: 'This is a prototype',
    returnUrl: '/triage/describe-symptoms',
    returnText: 'Start again',
    showCheckSymptomsPlaceholders: true
  })
})

router.post('/triage/eye', exposeTriageContext, (req, res) => {
  const state = parseTriageState(req.body?._state)
  const step = typeof req.body?._step === 'string' ? req.body._step : 'injury'
  const answers = { ...(state.answers || {}) }

  if (step === 'injury-detail') {
    const text = typeof req.body?._answer === 'string' ? req.body._answer.trim() : ''
    if (req.body?._action !== 'skip' && text) {
      if (matchEmergencySymptoms(text).length > 0) return res.render('call-999-now.html')
      answers.injuryDetail = text
    }
    return renderEyeStep(res, { ...state, answers }, nextEyeStep(step))
  }

  const question = eyeQuestions[step]
  const answer = req.body?._answer
  if (!question) return res.redirect('/triage/check-symptoms/start')
  if (typeof answer !== 'string' || !question.options.includes(answer)) {
    return res.status(400).render('eye-triage-question.html', {
      question, step, stateJson: JSON.stringify(state), answerError: true
    })
  }

  answers[step] = answer
  renderEyeStep(res, { ...state, answers }, nextEyeStep(step, answer))
})

router.post('/triage/sleep', exposeTriageContext, (req, res) => {
  const state = parseTriageState(req.body?._state)
  const step = typeof req.body?._step === 'string' ? req.body._step : 'age'
  const answers = { ...(state.answers || {}) }

  if (step === 'menopause-info') return renderSleepStep(res, state, nextSleepStep(step, answers))

  const question = sleepQuestions[step]
  if (!question) return res.redirect('/triage/check-symptoms/start')
  const raw = req.body?._answer
  let answer
  let error = ''

  if (question.type === 'age') {
    const age = typeof raw === 'string' ? raw.trim() : ''
    if (!/^\d{1,3}$/.test(age) || Number(age) > 120) error = 'Enter your age in years, for example 55'
    answer = age
  } else if (question.type === 'checkboxes') {
    const chosen = (Array.isArray(raw) ? raw : raw ? [raw] : []).filter((item) => question.options.includes(item) || item === question.noneOption)
    if (chosen.length === 0) error = 'Select a symptom or “None of these”'
    answer = chosen.includes(question.noneOption) ? [question.noneOption] : chosen
  } else {
    if (typeof raw !== 'string' || !question.options.includes(raw)) error = 'Select an answer'
    answer = raw
  }

  if (error) {
    return res.status(400).render('sleep-triage-question.html', { question, step, stateJson: JSON.stringify(state), error, value: raw })
  }

  answers[step] = answer
  if (step === 'selfharm' && answer === 'Yes') return res.render('call-999-now.html')
  renderSleepStep(res, { ...state, answers }, nextSleepStep(step, answers))
})

router.get('/triage/sleep/advice', (req, res) => {
  res.render('sleep-triage-advice.html')
})

router.get('/triage/sleep/advice/send', (req, res) => {
  res.render('sleep-triage-advice-send.html')
})

router.post('/triage/sleep/advice/send', (req, res) => {
  const method = req.body?.method
  const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : ''
  const email = typeof req.body?.email === 'string' ? req.body.email.trim() : ''
  const page = 'sleep-triage-advice-send.html'

  if (method !== 'phone' && method !== 'email') {
    return res.status(400).render(page, { error: 'Select how you want to receive the links' })
  }
  if (method === 'phone' && !/^\+?[\d\s()-]{10,15}$/.test(phone)) {
    return res.status(400).render(page, { method, phone, email, error: 'Enter a mobile phone number, like 07700 900 982' })
  }
  if (method === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).render(page, { method, phone, email, error: 'Enter an email address in the correct format, like name@example.com' })
  }
  res.render(page, { sent: true, destination: method === 'phone' ? phone : email })
})

router.post('/triage/sleep/services', (req, res) => {
  res.render('sleep-triage-services.html')
})

router.post('/triage/eye/services', (req, res) => {
  res.render('eye-triage-services.html')
})

router.get('/triage/who-needs-help', (req, res) => {
  res.render('who-needs-help.html')
})

router.post('/triage/who-needs-help', (req, res) => {
  const whoNeedsHelp = req.body?._whoNeedsHelp

  if (whoNeedsHelp !== 'me' && whoNeedsHelp !== 'someone-else') {
    return res.status(400).render('who-needs-help.html', { selectionError: true })
  }

  res.redirect('/triage/search-symptoms')
})

const renderSymptomSummary = (req, res, view) => {
  const description = req.body?._symptomDescription
  const summaryAction = view === 'symptom-summary-v1.html'
    ? '/triage/symptom-summary-v1'
    : '/triage/symptom-summary'

  if (typeof description !== 'string' || description.trim().length === 0) {
    return res.status(400).render('describe-symptoms.html', {
      descriptionError: true,
      description,
      summaryAction,
      backUrl: getDescribeSymptomsReturnUrl(req)
    })
  }

  const emergencyMatches = matchEmergencySymptoms(description)
  if (emergencyMatches.length > 0) {
    return res.render('call-999-now.html')
  }

  const summary = summarizeSymptomDescription(description)
  const contextRows = summary.context
    ? [{
      key: { text: 'Context' },
      value: { text: summary.context }
    }]
    : []

  const viewData = {
    description,
    symptomSummary: summary,
    contextRows,
    helpWithText: summary.symptoms.map(({ text }) => text).join(' and '),
    matchedTopics: summary.matchedTopics,
    matchedMainProblems: summary.matches.mainProblems,
    matchedSignificantFindings: summary.matches.significantFindings
  }

  if (view === 'symptom-summary-v2.html') {
    return res.render('check-symptoms-long-term-conditions.html', {
      ...viewData,
      selectedSymptoms: summary.matchedTopics,
      reportedSymptoms: summary.symptoms.map(({ text }) => text),
      reportedContext: summary.context || '',
      flow: 'describe',
      description,
      backUrl: '/triage/describe-symptoms'
    })
  }

  res.render(view, viewData)
}

router.post(['/triage/describe-symptoms', '/triage/symptom-summary'], (req, res) => {
  renderSymptomSummary(req, res, 'symptom-summary-v2.html')
})

router.post('/triage/symptom-summary-v1', (req, res) => {
  renderSymptomSummary(req, res, 'symptom-summary-v1.html')
})

router.post('/triage/symptom-summary/next', (req, res) => {
  const submittedTopicIds = req.body?._matchedTopics
  const topicIds = Array.isArray(submittedTopicIds)
    ? submittedTopicIds.filter((topicId) => typeof topicId === 'string')
    : typeof submittedTopicIds === 'string'
      ? [submittedTopicIds]
      : []

  const submittedSymptoms = req.body?._reportedSymptoms
  const reportedSymptoms = Array.isArray(submittedSymptoms)
    ? submittedSymptoms.filter((symptom) => typeof symptom === 'string')
    : typeof submittedSymptoms === 'string'
      ? [submittedSymptoms]
      : []

  res.render('check-symptoms-results.html', {
    adviceCards: getNhsSymptomAdvice(topicIds),
    matchedTopics: symptomTopics.filter(({ id }) => topicIds.includes(id)),
    reportedSymptoms,
    symptomRows: reportedSymptoms.map((symptom) => ({
      key: { text: 'Symptom' },
      value: { text: symptom }
    })),
    reportedContext: typeof req.body?._reportedContext === 'string'
      ? req.body._reportedContext
      : ''
  })
})

router.post('/triage/symptom-summary/next-cards', (req, res) => {
  const submittedTopicIds = req.body?._matchedTopics
  const topicIds = Array.isArray(submittedTopicIds)
    ? submittedTopicIds.filter((topicId) => typeof topicId === 'string')
    : typeof submittedTopicIds === 'string'
      ? [submittedTopicIds]
      : []

  res.render('what-to-do-next.html', {
    adviceCards: getNhsSymptomAdvice(topicIds)
  })
})

router.post('/triage/check-symptoms/long-term-conditions/next', (req, res) => {
  const toArray = (value) => Array.isArray(value)
    ? value.filter((item) => typeof item === 'string')
    : typeof value === 'string' ? [value] : []
  const topicIds = toArray(req.body?._selectedSymptoms)
  const longTermConditions = req.body?._skip !== 'skip' &&
    typeof req.body?._longTermConditions === 'string'
    ? req.body._longTermConditions.trim()
    : ''

  if (matchEmergencySymptoms(longTermConditions).length > 0) {
    return res.render('call-999-now.html')
  }

  res.render('check-symptoms-question.html', {
    selectedSymptoms: symptomTopics.filter(({ id }) => topicIds.includes(id)),
    reportedSymptoms: toArray(req.body?._reportedSymptoms),
    reportedContext: typeof req.body?._reportedContext === 'string' ? req.body._reportedContext : '',
    longTermConditions,
    associatedSymptoms: toArray(req.body?._associatedSymptoms),
    description: typeof req.body?._description === 'string' ? req.body._description : '',
    flow: req.body?._flow === 'describe' ? 'describe' : '',
    backUrl: typeof req.body?._backUrl === 'string' ? req.body._backUrl : ''
  })
})

router.get('/triage/check-symptoms/long-term-conditions', (req, res) => {
  res.render('check-symptoms-long-term-conditions.html')
})

router.post('/triage/check-symptoms/question', (req, res) => {
  const submittedTopicIds = req.body?._matchedTopics
  const topicIds = Array.isArray(submittedTopicIds)
    ? submittedTopicIds.filter((topicId) => typeof topicId === 'string')
    : typeof submittedTopicIds === 'string'
      ? [submittedTopicIds]
      : []
  const submittedSymptoms = req.body?._reportedSymptoms
  const reportedSymptoms = Array.isArray(submittedSymptoms)
    ? submittedSymptoms.filter((symptom) => typeof symptom === 'string')
    : typeof submittedSymptoms === 'string'
      ? [submittedSymptoms]
      : []

  res.render('check-symptoms-long-term-conditions.html', {
    selectedSymptoms: symptomTopics.filter(({ id }) => topicIds.includes(id)),
    reportedSymptoms,
    reportedContext: typeof req.body?._reportedContext === 'string'
      ? req.body._reportedContext
      : '',
    backUrl: '/triage/describe-symptoms'
  })
})

router.post('/triage/symptom-summary-v1/next', (req, res) => {
  res.render('prototype-next-step.html', {
    pageName: 'This is a prototype',
    returnUrl: '/triage/describe-symptoms-v1',
    returnText: 'Return to explain your problem'
  })
})

function renderAfterEmergencyCheck (res, selectedTopics, backUrl) {
  const associatedGroups = getAssociatedSymptomGroups(selectedTopics)
  res.render(associatedGroups.length ? 'check-symptoms-associated.html' : 'check-symptoms-long-term-conditions.html', {
    selectedSymptoms: selectedTopics,
    group: associatedGroups[0],
    groupIndex: 0,
    backUrl
  })
}

function renderAfterSelection (res, selectedTopics, backUrl) {
  const conditions = getEmergencyConditions(selectedTopics.map(({ id }) => id))
  if (!conditions.length) {
    return renderAfterEmergencyCheck(res, selectedTopics, backUrl)
  }
  res.render('check-its-not-an-emergency.html', {
    selectedSymptoms: selectedTopics,
    emergencyConditions: conditions,
    backUrl
  })
}

router.get('/triage/select-symptoms', (req, res) => {
  renderSymptomTopics(req, res, 'select-symptoms.html', symptomSearchPaths.current)
})

router.get('/triage/search-symptoms', (req, res) => {
  res.render('search-symptoms.html', {
    topicsJson: serializeSymptomTopics()
  })
})

router.post('/triage/search-symptoms', (req, res) => {
  const submittedIds = req.body?._selectedSymptoms
  const selectedIds = Array.isArray(submittedIds)
    ? submittedIds.filter((id) => typeof id === 'string')
    : typeof submittedIds === 'string'
      ? [submittedIds]
      : []
  const selectedTopics = symptomTopics.filter(({ id }) => selectedIds.includes(id))

  if (selectedTopics.length === 0) {
    return res.status(400).render('search-symptoms.html', {
      selectionError: true,
      topicsJson: serializeSymptomTopics()
    })
  }

  renderAfterSelection(res, selectedTopics, '/triage/search-symptoms')
})

router.get('/triage/select-symptoms-v1', (req, res) => {
  renderSymptomTopics(req, res, 'select-symptoms-v1.html', symptomSearchPaths.saved)
})

router.post('/triage/select-symptoms', (req, res) => {
  const submittedIds = req.body?._selectedSymptoms
  const selectedIds = Array.isArray(submittedIds)
    ? submittedIds.filter((id) => typeof id === 'string')
    : typeof submittedIds === 'string'
      ? [submittedIds]
      : []
  const selectedTopics = symptomTopics.filter(({ id }) => selectedIds.includes(id))

  if (selectedTopics.length === 0) {
    return renderSymptomTopics(
      req,
      res.status(400),
      'select-symptoms.html',
      symptomSearchPaths.current,
      { selectionError: true }
    )
  }

  renderAfterSelection(res, selectedTopics, symptomSearchPaths.current)
})

router.post('/triage/check-its-not-an-emergency/next', (req, res) => {
  const submittedIds = req.body?._selectedSymptoms
  const selectedIds = Array.isArray(submittedIds)
    ? submittedIds.filter((id) => typeof id === 'string')
    : typeof submittedIds === 'string'
      ? [submittedIds]
      : []
  const selectedTopics = symptomTopics.filter(({ id }) => selectedIds.includes(id))
  const backUrl = ['/triage/search-symptoms', symptomSearchPaths.current].includes(req.body?._backUrl)
    ? req.body._backUrl
    : symptomSearchPaths.current

  renderAfterEmergencyCheck(res, selectedTopics, backUrl)
})

router.post('/triage/check-symptoms/associated/next', (req, res) => {
  const toArray = (value) => Array.isArray(value)
    ? value.filter((item) => typeof item === 'string')
    : typeof value === 'string' ? [value] : []
  const topicIds = toArray(req.body?._selectedSymptoms)
  const selectedTopics = symptomTopics.filter(({ id }) => topicIds.includes(id))
  const groups = getAssociatedSymptomGroups(selectedTopics)
  const groupIndex = Number.parseInt(req.body?._groupIndex, 10) || 0
  const currentGroup = groups[groupIndex]
  const previous = toArray(req.body?._associatedSymptoms)
  const answered = toArray(req.body?._newAssociated)
  const added = answered.includes('none') || !currentGroup
    ? []
    : answered.filter((option) => currentGroup.options.includes(option))
  const associatedSymptoms = [...new Set([...previous, ...added])]
  const backUrl = ['/triage/search-symptoms', symptomSearchPaths.current].includes(req.body?._backUrl)
    ? req.body._backUrl
    : symptomSearchPaths.current

  if (groups[groupIndex + 1]) {
    return res.render('check-symptoms-associated.html', {
      selectedSymptoms: selectedTopics,
      group: groups[groupIndex + 1],
      groupIndex: groupIndex + 1,
      associatedSymptoms,
      backUrl
    })
  }

  res.render('check-symptoms-long-term-conditions.html', {
    selectedSymptoms: selectedTopics,
    associatedSymptoms,
    backUrl,
    backLinkHref: groups.length ? 'javascript:history.back()' : ''
  })
})

router.get('/triage/symptom-topic', (req, res) => {
  const topicId = typeof req.query.topic === 'string' ? req.query.topic : ''
  const topic = symptomTopics.find(({ id }) => id === topicId)
  const returnTo = typeof req.query.returnTo === 'string' &&
    Object.values(symptomSearchPaths).includes(req.query.returnTo)
    ? req.query.returnTo
    : symptomSearchPaths.current

  if (!topic) {
    return res.status(404).render('prototype-next-step.html', {
      pageName: 'Topic not found'
    })
  }

  res.render('prototype-next-step.html', {
    pageName: topic.title,
    returnUrl: returnTo,
    returnText: 'Return to symptom search'
  })
})

router.get('/guided-entry/medicines-help', (req, res) => {
  res.render('medicine-help-next-step.html')
})

export default router
