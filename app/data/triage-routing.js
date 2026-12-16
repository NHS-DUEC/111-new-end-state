import { emergencyTopicConditions } from './emergency-check-topics.js'
import { getNhsSymptomAdvice } from './nhs-symptom-advice.js'

// Prototype rule: a person is offered both NHS website advice and 111 online triage only when
// every selected topic has NHS website advice and none clearly needs assessment by a healthcare professional.
const needsTriageTitlePattern = /\b(injury|injuries|cut or wound|wound|burns?|bleeding|bites?|swallowed|poison)\b/i

// Low mood and anxiety picked up from free text should not on their own decide the route.
// Risk wording is still caught by the free-text 999 check.
const neutralTopicIds = new Set(['stress-depression-or-anxiety'])

export const clearlyNeedsTriage = (topic) =>
  Boolean(emergencyTopicConditions[topic.id]) || needsTriageTitlePattern.test(topic.title)

export const getNextStepOptions = (topics) => {
  const routingTopics = topics.filter(({ id }) => !neutralTopicIds.has(id))
  const topicIds = routingTopics.map(({ id }) => id)
  const adviceCards = getNhsSymptomAdvice(topicIds)
  const everyTopicHasAdvice = routingTopics.length > 0 &&
    routingTopics.every(({ id }) => getNhsSymptomAdvice([id]).length > 0)
  const offerBoth = everyTopicHasAdvice && !routingTopics.some(clearlyNeedsTriage)

  return { offerBoth, adviceCards }
}
