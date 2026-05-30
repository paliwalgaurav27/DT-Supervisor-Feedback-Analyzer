import { useState } from 'react'
import './App.css'

function App() {
  const [transcript, setTranscript] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [analysisData, setAnalysisData] = useState(null)
  const [error, setError] = useState(null)

  const charCount = transcript.length
  const isDisabled = transcript.trim().length === 0 || isLoading

  const handleAnalyze = async () => {
    setIsLoading(true)
    setError(null)
    setAnalysisData(null)

    try {
      const response = await fetch('http://localhost:5000/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ transcript }),
      })

      const result = await response.json()

      if (result.success) {
        setAnalysisData(result.data)
      } else {
        setError(result.error || 'Analysis failed')
      }
    } catch (err) {
      setError('Failed to connect to the server. Please ensure the backend is running.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="app">
      <header className="header">
        <h1 className="header-title">DT Supervisor Feedback Analyzer</h1>
        <p className="header-description">
          Analyze supervisor feedback transcripts to extract insights and patterns
        </p>
      </header>

      <main className="main">
        <section className="input-section">
          <div className="textarea-wrapper">
            <textarea
              className="transcript-input"
              placeholder="Paste your supervisor feedback transcript here..."
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
            />
            <div className="char-counter">
              {charCount} characters
            </div>
          </div>

          <button
            className="analyze-button"
            onClick={handleAnalyze}
            disabled={isDisabled}
          >
            {isLoading ? 'Analyzing transcript...' : 'Analyze Transcript'}
          </button>
        </section>

        <section className="results-section">
          {isLoading && (
            <div className="loading-placeholder">
              <div className="skeleton-card skeleton-card-1"></div>
              <div className="skeleton-card skeleton-card-2"></div>
              <div className="skeleton-card skeleton-card-3"></div>
            </div>
          )}

          {error && (
            <div className="error-card">
              <div className="error-icon">⚠️</div>
              <p className="error-message">{error}</p>
            </div>
          )}

          {!isLoading && !error && !analysisData && (
            <div className="results-placeholder">
              <div className="placeholder-icon">📊</div>
              <p className="placeholder-message">
                Analysis results will appear here
              </p>
            </div>
          )}

          {!isLoading && !error && analysisData && (
            <div className="analysis-results">
              <div className="result-section">
                <h2 className="section-title">Score Assessment</h2>
                <div className="score-card">
                  <div className="score-value">{analysisData.score.value}</div>
                  <div className="score-label">{analysisData.score.label}</div>
                  <div className="score-band">{analysisData.score.band}</div>
                  <p className="score-justification">{analysisData.score.justification}</p>
                  <div className="score-confidence">Confidence: {analysisData.score.confidence}</div>
                </div>
              </div>

              {analysisData.evidence && analysisData.evidence.length > 0 && (
                <div className="result-section">
                  <h2 className="section-title">Evidence</h2>
                  <div className="evidence-list">
                    {analysisData.evidence.map((item, index) => (
                      <div key={index} className="evidence-item">
                        <div className="evidence-quote">"{item.quote}"</div>
                        <div className="evidence-meta">
                          <span className={`signal-badge ${item.signal}`}>{item.signal}</span>
                          <span className="dimension-badge">{item.dimension}</span>
                        </div>
                        <p className="evidence-interpretation">{item.interpretation}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {analysisData.kpiMapping && analysisData.kpiMapping.length > 0 && (
                <div className="result-section">
                  <h2 className="section-title">KPI Mapping</h2>
                  <div className="kpi-list">
                    {analysisData.kpiMapping.map((item, index) => (
                      <div key={index} className="kpi-item">
                        <div className="kpi-name">{item.kpi}</div>
                        <p className="kpi-evidence">{item.evidence}</p>
                        <span className={`kpi-type ${item.systemOrPersonal}`}>{item.systemOrPersonal}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {analysisData.gaps && analysisData.gaps.length > 0 && (
                <div className="result-section">
                  <h2 className="section-title">Gap Analysis</h2>
                  <div className="gaps-list">
                    {analysisData.gaps.map((item, index) => (
                      <div key={index} className="gap-item">
                        <div className="gap-dimension">{item.dimension}</div>
                        <p className="gap-detail">{item.detail}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {analysisData.followUpQuestions && analysisData.followUpQuestions.length > 0 && (
                <div className="result-section">
                  <h2 className="section-title">Follow-up Questions</h2>
                  <div className="questions-list">
                    {analysisData.followUpQuestions.map((item, index) => (
                      <div key={index} className="question-item">
                        <p className="question-text">{item.question}</p>
                        <div className="question-meta">
                          <span className="target-gap">Target: {item.targetGap}</span>
                          <span className="looking-for">Looking for: {item.lookingFor}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

export default App
