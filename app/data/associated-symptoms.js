// Follow-up symptoms asked after a symptom is selected (based on what triage checks for).
// Add an entry keyed by topic id to ask about another symptom.
// `name` is the wording used in the heading: "For your {name}, do you have any of the following?"
export const associatedSymptoms = {
  'eye-or-eyelid-problems': { name: 'eye or eyelid problem', options: [
    'discharge from the eye',
    'yellow eyes',
    'red or bloodshot eyes',
    'loss or changes in vision',
    'floaters or flashes in the eye',
    'blurred vision',
    'swollen eye',
    'sticky, itchy or sore eyelids',
    'a lump on the eyelid',
    'pain in either eye',
    'anything in your eye',
    'pain when you look at a bright light',
    'blood in the white of your eye'
  ] }
}

export const getAssociatedSymptomGroups = (topics) =>
  topics
    .filter(({ id }) => associatedSymptoms[id])
    .map(({ id, title }) => ({ id, title, name: associatedSymptoms[id].name || title.toLowerCase(), options: associatedSymptoms[id].options }))
