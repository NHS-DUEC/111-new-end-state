const nhsSymptomAdvice = {
  'headache-or-migraine': {
    title: 'Headaches',
    description: 'Find out about possible causes of headaches and when to get medical help.',
    href: 'https://www.nhs.uk/symptoms/headaches/'
  },
  cough: {
    title: 'Cough',
    description: 'Find out about coughs, what you can do to ease them and when to get help.',
    href: 'https://www.nhs.uk/symptoms/cough/'
  },
  'sore-throat': {
    title: 'Sore throat',
    description: 'Find out about sore throats, how to ease discomfort and when to get help.',
    href: 'https://www.nhs.uk/symptoms/sore-throat/'
  },
  'problems-peeing': {
    title: 'Urinary tract infections (UTIs)',
    description: 'Read about urinary tract infection symptoms, treatment and when to get help.',
    href: 'https://www.nhs.uk/conditions/urinary-tract-infections-utis/'
  },
  earache: {
    title: 'Earache',
    description: 'Find out about earache, what you can do to ease it and when to get help.',
    href: 'https://www.nhs.uk/symptoms/earache/'
  },
  'diarrhoea-and-vomiting': {
    title: 'Diarrhoea and vomiting',
    description: 'Find out what to do if you have diarrhoea and vomiting and when to get help.',
    href: 'https://www.nhs.uk/symptoms/diarrhoea-and-vomiting/'
  },
  dizziness: {
    title: 'Dizziness',
    description: 'Find out about dizziness, possible causes and when to get medical help.',
    href: 'https://www.nhs.uk/symptoms/dizziness/'
  },
  'high-temperature-with-no-other-symptoms': {
    title: 'Fever in adults',
    description: 'Find out what to do if you have a high temperature and when to get help.',
    href: 'https://www.nhs.uk/symptoms/fever-in-adults/'
  },
  'cold-or-flu': {
    title: 'Common cold',
    description: 'Find out about cold symptoms, what you can do to feel better and when to get help.',
    href: 'https://www.nhs.uk/conditions/common-cold/'
  },
  tiredness: {
    title: 'Tiredness and fatigue',
    description: 'Find out about tiredness and fatigue and when to contact a GP.',
    href: 'https://www.nhs.uk/symptoms/tiredness-and-fatigue/'
  },
  menopause: {
    title: 'Menopause',
    description: 'Find out about menopause, how to ease symptoms, treatment and when to seek help.',
    href: 'https://www.nhs.uk/conditions/menopause-and-perimenopause/'
  },
  'sleep-problems': {
    title: 'Insomnia',
    description: 'Find out about insomnia, how to improve your sleep and when to get help.',
    href: 'https://www.nhs.uk/conditions/insomnia/'
  }
}

export const getNhsSymptomAdvice = (topicIds) => {
  const uniqueTopicIds = [...new Set(topicIds)]

  return uniqueTopicIds.flatMap((topicId) => {
    const advice = nhsSymptomAdvice[topicId]
    return advice ? [{ topicId, ...advice }] : []
  })
}
