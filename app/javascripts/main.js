const topicSearch = document.querySelector('#topic-search')
const topicResults = document.querySelector('#topic-results')

if (topicSearch instanceof HTMLInputElement && topicResults instanceof HTMLElement) {
  const topicEntries = Array.from(topicResults.querySelectorAll('[data-topic-entry]'))
  const topicGroups = Array.from(topicResults.querySelectorAll('[data-topic-group]'))
  const topicHeading = document.querySelector('#topic-heading')
  const searchStatus = document.querySelector('#topic-search-status')
  const noResults = document.querySelector('#topic-no-results')
  const allTopicsCount = topicEntries.length

  const filterTopics = () => {
    const searchTerm = topicSearch.value.trim().toLocaleLowerCase('en-GB')
    let visibleCount = 0

    topicEntries.forEach((entry) => {
      const matches = entry.textContent?.toLocaleLowerCase('en-GB').includes(searchTerm) ?? false
      entry.hidden = !matches
      if (matches) visibleCount += 1
    })

    topicGroups.forEach((group) => {
      group.hidden = !group.querySelector('[data-topic-entry]:not([hidden])')
    })

    if (topicHeading instanceof HTMLElement) {
      topicHeading.textContent = searchTerm
        ? `Search results (${visibleCount})`
        : `All topics (${allTopicsCount})`
    }

    if (searchStatus instanceof HTMLElement) {
      searchStatus.textContent = searchTerm
        ? `${visibleCount} ${visibleCount === 1 ? 'topic' : 'topics'} found`
        : ''
    }

    if (noResults instanceof HTMLElement) {
      noResults.hidden = visibleCount > 0
    }
  }

  topicSearch.addEventListener('input', filterTopics)
  filterTopics()
}

const symptomSelectionSearchInput = document.querySelector('#symptom-search')
const symptomSelectionSearchForm = document.querySelector('#symptom-selection-form')

if (symptomSelectionSearchInput instanceof HTMLInputElement &&
    symptomSelectionSearchForm instanceof HTMLFormElement) {
  const searchButton = symptomSelectionSearchForm.querySelector('.nhsuk-search-input__button')
  const clearSearchLink = symptomSelectionSearchForm.querySelector('#symptom-selection-clear-search a')
  const groups = Array.from(symptomSelectionSearchForm.querySelectorAll('.symptom-selection-group'))
  const entries = Array.from(symptomSelectionSearchForm.querySelectorAll('.symptom-selection-entry'))
  const heading = symptomSelectionSearchForm.querySelector('#symptom-selection-heading')
  const status = symptomSelectionSearchForm.querySelector('#symptom-selection-search-status')
  const noResults = symptomSelectionSearchForm.querySelector('#symptom-selection-no-results')
  const clearSearchContainer = symptomSelectionSearchForm.querySelector('#symptom-selection-clear-search')
  const topicCount = entries.length
  let submittedQuery = ''

  const updateSearchButton = () => {
    if (!(searchButton instanceof HTMLButtonElement)) return

    const canClear = submittedQuery &&
      symptomSelectionSearchInput.value.trim().toLocaleLowerCase('en-GB') ===
        submittedQuery.toLocaleLowerCase('en-GB')
    const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')

    icon.setAttribute('class', canClear ? 'nhsuk-icon symptom-search-clear-icon' : 'nhsuk-icon nhsuk-icon--search')
    icon.setAttribute('viewBox', '0 0 24 24')
    icon.setAttribute('aria-hidden', 'true')
    icon.setAttribute('focusable', 'false')
    path.setAttribute('d', canClear
      ? 'M18 6 6 18M6 6l12 12'
      : 'm20.7 18.9-4.1-4.1a7 7 0 1 0-1.4 1.4l4 4.1a1 1 0 0 0 1.5 0c.4-.4.4-1 0-1.4ZM6 10.6a5 5 0 1 1 10 0 5 5 0 0 1-10 0Z')
    if (canClear) {
      path.setAttribute('fill', 'none')
      path.setAttribute('stroke', 'currentColor')
      path.setAttribute('stroke-linecap', 'round')
      path.setAttribute('stroke-width', '2')
    }
    icon.append(path)
    searchButton.setAttribute('aria-label', canClear ? 'Clear search' : 'Search symptoms')
    searchButton.replaceChildren(icon)
  }

  const filterSymptoms = () => {
    const searchTerm = submittedQuery.toLocaleLowerCase('en-GB')
    let visibleCount = 0

    entries.forEach((entry) => {
      const matches = !searchTerm ||
        (entry.textContent?.toLocaleLowerCase('en-GB').includes(searchTerm) ?? false)
      entry.hidden = !matches
      if (matches) visibleCount += 1
    })

    groups.forEach((group) => {
      group.hidden = !group.querySelector('.symptom-selection-entry:not([hidden])')
    })

    if (heading instanceof HTMLElement) {
      heading.textContent = searchTerm
        ? `Search results (${visibleCount})`
        : `All symptoms (${topicCount})`
    }

    if (status instanceof HTMLElement) {
      status.textContent = searchTerm
        ? `${visibleCount} ${visibleCount === 1 ? 'symptom' : 'symptoms'} found`
        : ''
    }

    if (noResults instanceof HTMLElement) {
      noResults.hidden = !searchTerm || visibleCount > 0
    }

    if (clearSearchContainer instanceof HTMLElement) {
      clearSearchContainer.hidden = !searchTerm
    }
    updateSearchButton()
  }

  const submitSearch = () => {
    submittedQuery = symptomSelectionSearchInput.value.trim()
    filterSymptoms()
  }

  const clearSearch = () => {
    symptomSelectionSearchInput.value = ''
    submittedQuery = ''
    filterSymptoms()
    symptomSelectionSearchInput.focus()
  }

  symptomSelectionSearchInput.addEventListener('input', updateSearchButton)
  searchButton?.addEventListener('click', () => {
    const currentQuery = symptomSelectionSearchInput.value.trim().toLocaleLowerCase('en-GB')
    if (submittedQuery && currentQuery === submittedQuery.toLocaleLowerCase('en-GB')) {
      clearSearch()
    } else {
      submitSearch()
    }
  })
  symptomSelectionSearchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      submitSearch()
    }
  })
  clearSearchLink?.addEventListener('click', (event) => {
    event.preventDefault()
    clearSearch()
  })

  filterSymptoms()
}

const symptomSelectionForm = document.querySelector('#symptom-selection-form')

if (symptomSelectionForm instanceof HTMLFormElement) {
  const symptomCheckboxes = Array.from(
    symptomSelectionForm.querySelectorAll('input[name="_selectedSymptoms"]')
  )
  const selectedSymptomsContent = document.querySelector('#selected-symptoms-content')
  const selectedSymptomsCount = document.querySelector('#selected-symptoms-count')
  const selectedSymptomsList = document.querySelector('#selected-symptoms-list')
  const selectedSymptomsHeading = document.querySelector('#selected-symptoms-heading')
  const emptySelection = selectedSymptomsContent?.querySelector('.selected-symptoms__empty')

  const renderSelectedSymptoms = () => {
    if (!(selectedSymptomsContent instanceof HTMLElement) ||
        !(selectedSymptomsCount instanceof HTMLElement) ||
        !(selectedSymptomsList instanceof HTMLUListElement) ||
        !(emptySelection instanceof HTMLElement)) {
      return
    }

    const selectedCheckboxes = symptomCheckboxes.filter(({ checked }) => checked)
    const selectedCount = selectedCheckboxes.length
    emptySelection.hidden = selectedCount > 0
    selectedSymptomsCount.hidden = selectedCount === 0
    selectedSymptomsCount.textContent =
      `${selectedCount} ${selectedCount === 1 ? 'symptom' : 'symptoms'} selected`
    selectedSymptomsList.replaceChildren()

    selectedCheckboxes.forEach((checkbox) => {
      const card = checkbox.nextElementSibling
      const title = card?.querySelector('.symptom-selection-card__title')?.textContent?.trim()
      if (!title) return

      const item = document.createElement('li')
      const symptomName = document.createElement('span')
      const removeButton = document.createElement('button')
      symptomName.textContent = title
      removeButton.className = 'selected-symptoms__remove'
      removeButton.type = 'button'
      removeButton.textContent = 'Remove'
      removeButton.setAttribute('aria-label', `Remove ${title}`)
      removeButton.addEventListener('click', () => {
        checkbox.checked = false
        renderSelectedSymptoms()
        if (selectedSymptomsHeading instanceof HTMLElement) {
          selectedSymptomsHeading.focus({ preventScroll: true })
        }
      })
      item.append(symptomName, removeButton)
      selectedSymptomsList.append(item)
    })
  }

  symptomCheckboxes.forEach((checkbox) => {
    checkbox.addEventListener('change', renderSelectedSymptoms)
  })

  renderSelectedSymptoms()
}

const symptomSummaryForm = document.querySelector('#symptom-summary-form')

if (symptomSummaryForm instanceof HTMLFormElement) {
  const symptomRows = Array.from(symptomSummaryForm.querySelectorAll('[data-summary-symptom]'))
  const emptySummaryMessage = symptomSummaryForm.querySelector('#symptom-summary-empty')
  const matchedTopicRows = Array.from(document.querySelectorAll('[data-matched-topic]'))

  symptomRows.forEach((row) => {
    const removeButton = row.querySelector('[data-remove-summary-symptom]')
    if (!(removeButton instanceof HTMLButtonElement)) return

    removeButton.addEventListener('click', () => {
      const symptomText = row.querySelector('span')?.textContent?.trim() || 'Symptom'
      const topicId = row.getAttribute('data-topic-id')
      row.hidden = true
      row.querySelector('input')?.setAttribute('disabled', '')

      if (topicId) {
        const topicStillSelected = symptomRows.some((symptomRow) =>
          symptomRow !== row &&
          !symptomRow.hidden &&
          symptomRow.getAttribute('data-topic-id') === topicId
        )
        if (!topicStillSelected) {
          matchedTopicRows
            .filter((topicRow) => topicRow.getAttribute('data-matched-topic') === topicId)
            .forEach((topicRow) => { topicRow.hidden = true })
        }
      }

      const hasVisibleSymptoms = symptomRows.some((symptomRow) => !symptomRow.hidden)
      if (emptySummaryMessage instanceof HTMLElement) {
        emptySummaryMessage.hidden = hasVisibleSymptoms
        if (!hasVisibleSymptoms) emptySummaryMessage.textContent = 'No symptoms in your summary.'
      }

      removeButton.setAttribute('aria-label', `${symptomText} removed`)
    })
  })
}

const symptomSearchForm = document.querySelector('#symptom-search-form')
const symptomSearchData = document.querySelector('#symptom-search-data')

if (symptomSearchForm instanceof HTMLFormElement &&
    symptomSearchData instanceof HTMLScriptElement) {
  const searchInput = symptomSearchForm.querySelector('#symptom-search')
  const searchButton = symptomSearchForm.querySelector('.nhsuk-search-input__button')
  const resultsContainer = symptomSearchForm.querySelector('#symptom-search-results')
  const selectedSymptomsContent = symptomSearchForm.querySelector('#selected-symptoms-content')
  const selectedSymptomsCount = symptomSearchForm.querySelector('#selected-symptoms-count')
  const selectedSymptomsList = symptomSearchForm.querySelector('#selected-symptoms-list')
  const emptySelection = symptomSearchForm.querySelector('.selected-symptoms__empty')
  const hiddenInputsContainer = symptomSearchForm.querySelector('#selected-symptom-inputs')
  const resultCount = symptomSearchForm.querySelector('#symptom-search-result-count')
  const noResults = symptomSearchForm.querySelector('#symptom-search-no-results')
  const searchStatus = symptomSearchForm.querySelector('#symptom-search-status')
  const clearSearchLink = symptomSearchForm.querySelector('#symptom-search-clear-link a')
  const topics = JSON.parse(symptomSearchData.textContent || '[]')

  if (searchInput instanceof HTMLInputElement &&
      searchButton instanceof HTMLButtonElement &&
      resultsContainer instanceof HTMLElement &&
      selectedSymptomsContent instanceof HTMLElement &&
      selectedSymptomsCount instanceof HTMLElement &&
      selectedSymptomsList instanceof HTMLUListElement &&
      emptySelection instanceof HTMLElement &&
      hiddenInputsContainer instanceof HTMLElement &&
      resultCount instanceof HTMLElement &&
      noResults instanceof HTMLElement &&
      searchStatus instanceof HTMLElement &&
      clearSearchLink instanceof HTMLAnchorElement) {
    const selectedTopics = new Map()
    let submittedQuery = ''

    const updateSearchButton = () => {
      const canClear = submittedQuery &&
        searchInput.value.trim().toLocaleLowerCase('en-GB') ===
        submittedQuery.toLocaleLowerCase('en-GB')
      const icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')

      icon.setAttribute('class', canClear ? 'nhsuk-icon symptom-search-clear-icon' : 'nhsuk-icon nhsuk-icon--search')
      icon.setAttribute('viewBox', '0 0 24 24')
      icon.setAttribute('aria-hidden', 'true')
      icon.setAttribute('focusable', 'false')
      path.setAttribute('d', canClear
        ? 'M18 6 6 18M6 6l12 12'
        : 'm20.7 18.9-4.1-4.1a7 7 0 1 0-1.4 1.4l4 4.1a1 1 0 0 0 1.5 0c.4-.4.4-1 0-1.4ZM6 10.6a5 5 0 1 1 10 0 5 5 0 0 1-10 0Z')
      if (canClear) {
        path.setAttribute('fill', 'none')
        path.setAttribute('stroke', 'currentColor')
        path.setAttribute('stroke-linecap', 'round')
        path.setAttribute('stroke-width', '2')
      }
      icon.append(path)
      searchButton.setAttribute('aria-label', canClear ? 'Clear search' : 'Search symptoms')
      searchButton.replaceChildren(icon)
    }

    const renderSelectedSymptoms = () => {
      emptySelection.hidden = selectedTopics.size > 0
      selectedSymptomsCount.hidden = selectedTopics.size === 0
      selectedSymptomsCount.textContent =
        `${selectedTopics.size} ${selectedTopics.size === 1 ? 'symptom' : 'symptoms'} selected`
      selectedSymptomsList.replaceChildren()
      hiddenInputsContainer.replaceChildren()

      selectedTopics.forEach((topic) => {
        const item = document.createElement('li')
        const symptomName = document.createElement('span')
        const removeButton = document.createElement('button')
        const hiddenInput = document.createElement('input')
        symptomName.textContent = topic.title
        removeButton.className = 'selected-symptoms__remove'
        removeButton.type = 'button'
        removeButton.textContent = 'Remove'
        removeButton.setAttribute('aria-label', `Remove ${topic.title}`)
        removeButton.addEventListener('click', () => {
          selectedTopics.delete(topic.id)
          renderSelectedSymptoms()
          renderSearchResults()
          selectedSymptomsContent.focus({ preventScroll: true })
        })
        hiddenInput.type = 'hidden'
        hiddenInput.name = '_selectedSymptoms'
        hiddenInput.value = topic.id
        item.append(symptomName, removeButton)
        selectedSymptomsList.append(item)
        hiddenInputsContainer.append(hiddenInput)
      })
    }

    const createTopicCard = (topic) => {
      const wrapper = document.createElement('div')
      const input = document.createElement('input')
      const label = document.createElement('label')
      const content = document.createElement('span')
      const title = document.createElement('span')
      const action = document.createElement('span')
      const selectText = document.createElement('span')
      const selectedText = document.createElement('span')

      wrapper.className = 'symptom-selection-entry'
      input.className = 'nhsuk-u-visually-hidden symptom-selection-entry__input'
      input.type = 'checkbox'
      input.id = `search-symptom-${topic.id}`
      input.checked = selectedTopics.has(topic.id)
      input.addEventListener('change', () => {
        if (input.checked) {
          selectedTopics.set(topic.id, topic)
        } else {
          selectedTopics.delete(topic.id)
        }
        renderSelectedSymptoms()
      })

      label.className = 'symptom-selection-card'
      label.htmlFor = input.id
      content.className = 'symptom-selection-card__content'
      title.className = 'symptom-selection-card__title'
      title.textContent = topic.title
      content.append(title)
      topic.description.forEach((description) => {
        const text = document.createElement('span')
        text.className = 'symptom-selection-card__description'
        text.textContent = description
        content.append(text)
      })
      action.className = 'symptom-selection-card__action'
      action.setAttribute('aria-hidden', 'true')
      selectText.className = 'symptom-selection-card__select'
      selectText.textContent = 'Select this symptom'
      selectedText.className = 'symptom-selection-card__selected'
      selectedText.textContent = 'Selected symptom'
      action.append(selectText, selectedText)
      label.append(content, action)
      wrapper.append(input, label)

      return wrapper
    }

    const renderSearchResults = () => {
      const query = submittedQuery.toLocaleLowerCase('en-GB')
      const searchTerms = query.split(/\s+/).filter(Boolean)
      const matches = query
        ? topics.filter((topic) =>
          searchTerms.every((term) =>
            `${topic.title} ${topic.description.join(' ')}`
              .toLocaleLowerCase('en-GB')
              .includes(term)))
        : []

      resultsContainer.replaceChildren(...matches.map(createTopicCard))
      resultCount.hidden = query.length === 0
      resultCount.textContent = `${matches.length} ${matches.length === 1 ? 'symptom' : 'symptoms'} found`
      noResults.hidden = query.length === 0 || matches.length > 0
      searchStatus.textContent = query
        ? `${matches.length} ${matches.length === 1 ? 'symptom' : 'symptoms'} found`
        : ''
      clearSearchLink.parentElement.hidden = query.length === 0
      updateSearchButton()
    }

    const submitSearch = () => {
      submittedQuery = searchInput.value.trim()
      renderSearchResults()
    }

    const clearSearch = () => {
      searchInput.value = ''
      submittedQuery = ''
      renderSearchResults()
      searchInput.focus()
    }

    searchInput.addEventListener('input', updateSearchButton)
    searchButton.addEventListener('click', () => {
      const currentQuery = searchInput.value.trim().toLocaleLowerCase('en-GB')
      if (submittedQuery && currentQuery === submittedQuery.toLocaleLowerCase('en-GB')) {
        clearSearch()
      } else {
        submitSearch()
      }
    })
    searchInput.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        event.preventDefault()
        submitSearch()
      }
    })
    clearSearchLink.addEventListener('click', (event) => {
      event.preventDefault()
      clearSearch()
    })

    renderSelectedSymptoms()
    renderSearchResults()
  }
}

const setUpVoiceInput = (descriptionField, voiceInputButton, voiceInputStatus, voiceInputIndicator) => {
if (descriptionField instanceof HTMLTextAreaElement &&
    voiceInputButton instanceof HTMLButtonElement &&
    voiceInputStatus instanceof HTMLElement &&
    voiceInputIndicator instanceof HTMLElement) {
  const getDeviceDictationInstructions = () => {
    if (/Macintosh|Mac OS X/.test(navigator.userAgent)) {
      return 'Press the microphone key or press Fn twice to dictate. If Dictation is off, enable it in System Settings > Keyboard > Dictation.'
    }
    if (/Windows/.test(navigator.userAgent)) {
      return 'Press Windows key + H to start voice typing. Your device may ask you to enable microphone access.'
    }
    if (/Android|iPhone|iPad/.test(navigator.userAgent)) {
      return 'Open your device keyboard and tap its microphone button to dictate into this field.'
    }
    return "Use your device's dictation shortcut or microphone button while this text field is selected."
  }

  const prepareDeviceDictation = (message) => {
    descriptionField.focus()
    voiceInputButton.setAttribute('aria-label', 'Use device dictation')
    voiceInputStatus.textContent = `${message} ${getDeviceDictationInstructions()}`
  }

  const SpeechRecognition =
    window.SpeechRecognition || window.webkitSpeechRecognition

  if (SpeechRecognition) {
    const recognition = new SpeechRecognition()
    let useDeviceDictation = false
    let dictationStart = 0
    let dictationEnd = 0
    let hasRecognizedText = false
    let speechActivityTimeout
    recognition.lang = 'en-GB'
    recognition.continuous = false
    recognition.interimResults = true
    voiceInputButton.hidden = false

    voiceInputButton.addEventListener('click', () => {
      if (useDeviceDictation) {
        prepareDeviceDictation('Use your device dictation to add text to this field.')
        return
      }

      if (voiceInputButton.dataset.listening === 'true') {
        recognition.stop()
        return
      }

      dictationStart = descriptionField.selectionStart
      dictationEnd = descriptionField.selectionEnd
      hasRecognizedText = false
      voiceInputButton.setAttribute('aria-label', 'Stop voice input')
      voiceInputStatus.textContent = 'Starting voice input...'
      try {
        recognition.start()
      } catch {
        voiceInputButton.setAttribute('aria-label', 'Start voice input')
        voiceInputStatus.textContent =
          'Voice input could not start. Check your microphone permission and try again.'
      }
    })

    recognition.addEventListener('start', () => {
      voiceInputButton.dataset.listening = 'true'
      voiceInputButton.setAttribute('aria-label', 'Stop voice input')
      voiceInputIndicator.hidden = false
      voiceInputIndicator.classList.remove('is-active')
      voiceInputStatus.textContent = ''
    })

    recognition.addEventListener('result', (event) => {
      const interimSpeechDetected = Array.from(event.results)
        .some((result) => !result.isFinal && result[0].transcript.trim())

      window.clearTimeout(speechActivityTimeout)
      voiceInputIndicator.classList.toggle('is-active', interimSpeechDetected)
      if (interimSpeechDetected) {
        speechActivityTimeout = window.setTimeout(() => {
          voiceInputIndicator.classList.remove('is-active')
        }, 600)
      }

      const transcript = Array.from(event.results)
        .map((result) => result[0].transcript.trim())
        .filter(Boolean)
        .join(' ')

      if (transcript) {
        const before = descriptionField.value.slice(0, dictationStart)
        const after = descriptionField.value.slice(dictationEnd)
        const separator = before && !/\s$/.test(before) ? ' ' : ''
        descriptionField.value = `${before}${separator}${transcript}${after}`
        const cursorPosition = before.length + separator.length + transcript.length
        dictationEnd = cursorPosition
        descriptionField.setSelectionRange(cursorPosition, cursorPosition)
        descriptionField.dispatchEvent(new Event('input', { bubbles: true }))
        hasRecognizedText = true
        voiceInputStatus.textContent = event.results[event.results.length - 1].isFinal
          ? 'Voice input added to your description.'
          : ''
      }
    })

    recognition.addEventListener('error', (event) => {
      window.clearTimeout(speechActivityTimeout)
      voiceInputIndicator.classList.remove('is-active')
      const messages = {
        'not-allowed': 'Microphone access is blocked in your browser.',
        'service-not-allowed': 'Voice input is not available in this browser.',
        'no-speech': 'No speech was heard. Try again when you are ready.',
        'audio-capture': 'A microphone could not be found. Check your microphone and try again.',
        network: 'Voice input could not connect. Check your connection and try again.'
      }

      if (event.error === 'not-allowed' || event.error === 'network') {
        useDeviceDictation = true
        const guidance = event.error === 'not-allowed'
          ? 'You can allow microphone access in browser settings or use device dictation.'
          : 'Use device dictation instead.'
        prepareDeviceDictation(`${messages[event.error]} ${guidance}`)
      } else {
        voiceInputStatus.textContent =
          messages[event.error] || 'Voice input stopped. You can try again or type your answer.'
      }
    })

    recognition.addEventListener('end', () => {
      window.clearTimeout(speechActivityTimeout)
      voiceInputIndicator.classList.remove('is-active')
      delete voiceInputButton.dataset.listening
      voiceInputIndicator.hidden = true
      voiceInputButton.setAttribute(
        'aria-label',
        useDeviceDictation ? 'Use device dictation' : 'Start voice input'
      )
      if (voiceInputStatus.textContent === 'Starting voice input...') {
        voiceInputStatus.textContent = hasRecognizedText
          ? 'Voice input added to your description.'
          : ''
      }
      if (useDeviceDictation) descriptionField.focus()
    })
  } else {
    voiceInputButton.hidden = false
    voiceInputButton.addEventListener('click', () => {
      prepareDeviceDictation('Use your device dictation to add text to this field.')
    })

    voiceInputStatus.textContent =
      "This browser does not support built-in voice input. Use your device's dictation instead."
  }
}
}

document.querySelectorAll('.symptom-description-field').forEach((field) => {
  setUpVoiceInput(
    field.querySelector('textarea'),
    field.querySelector('.symptom-description-voice'),
    field.querySelector('.voice-input-status') || field.nextElementSibling,
    field.querySelector('.symptom-description-listening')
  )
})

const legacyVoiceField = document.querySelector('#symptom-description')
if (legacyVoiceField && !legacyVoiceField.closest('.symptom-description-field')) {
  setUpVoiceInput(
    legacyVoiceField,
    document.querySelector('#voice-input-button'),
    document.querySelector('#voice-input-status'),
    document.querySelector('#voice-input-indicator')
  )
}
