// Prototype triage for the "sleep problems and menopause" scenario. Answers are carried in a JSON `_state` field.
export const sleepQuestions = {
  age: {
    type: 'age',
    text: 'How old are you?'
  },
  menopause: {
    type: 'checkboxes',
    text: 'Have you noticed any of these symptoms recently?',
    hint: 'Select all that apply.',
    options: ['Hot flushes', 'Night sweats', 'Changes to my periods', 'Vaginal dryness', 'Problems concentrating or “brain fog”'],
    noneOption: 'None of these'
  },
  duration: {
    type: 'radios',
    text: 'How long have you been feeling anxious or low?',
    options: ['Less than 2 weeks', '2 to 6 weeks', 'More than 6 weeks', 'I’m not sure']
  },
  activities: {
    type: 'radios',
    text: 'Has your mood affected your daily activities?',
    options: [
      'I can carry on with my usual activities',
      'Some days are more difficult, but I’m still managing work, study or daily tasks',
      'I’m finding it hard to concentrate or keep up with some daily activities',
      'I’m struggling to manage work, study, caring responsibilities or daily activities',
      'I’m unable to do most of my usual activities'
    ]
  },
  interest: {
    type: 'radios',
    text: 'Have you lost interest in things you usually enjoy?',
    options: ['Yes', 'No']
  },
  selfharm: {
    type: 'radios',
    text: 'Have you had any thoughts of harming yourself?',
    options: ['Yes', 'No']
  }
}

const order = ['age', 'menopause', 'menopause-info', 'duration', 'activities', 'interest', 'selfharm', 'outcome']

export const nextSleepStep = (step, answers) => {
  const next = order[order.indexOf(step) + 1]
  if (next === 'menopause-info' && !(answers.menopause || []).includes('None of these')) return 'duration'
  return next
}
