// External dependencies
import express from 'express'
import { symptomTopics } from './data/symptom-topics.js'
import { summarizeSymptomDescription } from './data/snomed-symptom-matcher.js'
import { matchEmergencySymptoms } from './data/emergency-symptom-matcher.js'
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

  res.render('prototype-next-step.html', {
    pageName: 'This is a prototype',
    returnUrl: '/triage/check-symptoms',
    returnText: 'Return to this question',
    selectedSymptoms: reportedSymptoms.length > 0 ? reportedSymptoms : selectedSymptoms,
    reportedContext,
    additionalInformation,
    showCheckSymptomsPlaceholders: true
  })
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

  res.render('check-symptoms-question.html', {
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

function renderAfterSelection (res, selectedTopics, backUrl) {
  const conditions = getEmergencyConditions(selectedTopics.map(({ id }) => id))
  res.render(conditions.length ? 'check-its-not-an-emergency.html' : 'check-symptoms-question.html', {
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

  res.render('check-symptoms-question.html', {
    selectedSymptoms: selectedTopics,
    backUrl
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
