import { useEffect, useState } from 'react'
import Header from './components/Header.jsx'
import RequestInputSection from './components/RequestInputSection.jsx'
import ResultsSection from './components/ResultsSection.jsx'
import { TEMPORARY_SAMPLE_REQUEST } from './data/sampleBrief.js'
import {
  analyzeProjectRequest,
  warmBackendHealth,
} from './services/briefApi.js'

const DEFAULT_LOADING_MESSAGE =
  'Analyzing client request and structuring project brief...'

function App() {
  const [requestText, setRequestText] = useState('')
  const [analysisResult, setAnalysisResult] = useState(null)
  const [briefText, setBriefText] = useState('')
  const [checklistItems, setChecklistItems] = useState([])
  const [isLoading, setIsLoading] = useState(false)
  const [loadingMessage, setLoadingMessage] = useState(DEFAULT_LOADING_MESSAGE)
  const [error, setError] = useState(null)

  useEffect(() => {
    warmBackendHealth()
  }, [])

  async function handleAnalyze() {
    setError(null)
    setLoadingMessage(DEFAULT_LOADING_MESSAGE)
    setIsLoading(true)

    try {
      const result = await analyzeProjectRequest(requestText, {
        onStatusChange: (message) => setLoadingMessage(message),
      })
      setAnalysisResult(result)
      setBriefText(result.projectBrief)
      setChecklistItems(result.deliverablesChecklist)
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'An unexpected error occurred while analyzing the request.'
      )
    } finally {
      setIsLoading(false)
      setLoadingMessage(DEFAULT_LOADING_MESSAGE)
    }
  }

  function handleLoadSample() {
    setRequestText(TEMPORARY_SAMPLE_REQUEST)
    setError(null)
  }

  function handleClear() {
    setRequestText('')
    setError(null)
  }

  function handleResetBrief() {
    if (analysisResult) {
      setBriefText(analysisResult.projectBrief)
    }
  }

  function handleToggleChecklistItem(id) {
    setChecklistItems((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    )
  }

  function handleEditChecklistItem(id, nextText) {
    setChecklistItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, text: nextText } : item))
    )
  }

  function handleAddChecklistItem(text) {
    const newItem = {
      id: `del-${Date.now()}`,
      text,
      completed: false,
    }
    setChecklistItems((prev) => [...prev, newItem])
  }

  function handleRemoveChecklistItem(id) {
    setChecklistItems((prev) => prev.filter((item) => item.id !== id))
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <Header hasResults={Boolean(analysisResult)} />

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6">
        <RequestInputSection
          requestText={requestText}
          onChangeRequest={setRequestText}
          onAnalyze={handleAnalyze}
          onLoadSample={handleLoadSample}
          onClear={handleClear}
          isLoading={isLoading}
        />

        <ResultsSection
          analysisResult={analysisResult}
          briefText={briefText}
          checklistItems={checklistItems}
          isLoading={isLoading}
          loadingMessage={loadingMessage}
          error={error}
          onDismissError={() => setError(null)}
          onChangeBrief={setBriefText}
          onResetBrief={handleResetBrief}
          onToggleChecklistItem={handleToggleChecklistItem}
          onEditChecklistItem={handleEditChecklistItem}
          onAddChecklistItem={handleAddChecklistItem}
          onRemoveChecklistItem={handleRemoveChecklistItem}
        />
      </main>
    </div>
  )
}

export default App
