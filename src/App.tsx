import {
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react'
import { DEPTH_LEVELS, THEMES, getQuestionsFor, type Depth, type Question, type Theme } from './data/questions'
import { useLocalStorage } from './hooks/useLocalStorage'
import { usePrefersReducedMotion } from './hooks/usePrefersReducedMotion'

const CARD_THRESHOLD = 80
const SAVED_KEY = 'codex_saved_questions'
const PREFERENCES_KEY = 'codex_last_selection'
const ONBOARDING_KEY = 'codex_onboarding_seen'
const THEME_KEY = 'codex_theme_preference'

type ViewMode = 'setup' | 'play' | 'saved'

type Preferences = {
  theme: Theme
  depth: Depth
}

const srOnly = 'sr-only absolute h-px w-px overflow-hidden border-0 p-0'

const shuffle = <T,>(items: T[]): T[] => {
  const shuffled = [...items]
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1))
    ;[shuffled[index], shuffled[randomIndex]] = [shuffled[randomIndex], shuffled[index]]
  }
  return shuffled
}

const vibrate = (duration: number) => {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(duration)
  }
}

function App() {
  const prefersReducedMotion = usePrefersReducedMotion()
  const [mode, setMode] = useState<ViewMode>('setup')
  const [preferences, setPreferences] = useLocalStorage<Preferences>(PREFERENCES_KEY, {
    theme: THEMES[0],
    depth: DEPTH_LEVELS[0],
  })
  const [savedQuestions, setSavedQuestions] = useLocalStorage<Question[]>(SAVED_KEY, [])
  const [hasSeenOnboarding, setHasSeenOnboarding] = useLocalStorage<boolean>(ONBOARDING_KEY, false)
  const systemPrefersDark =
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
  const [theme, setTheme] = useLocalStorage<'light' | 'dark'>(
    THEME_KEY,
    systemPrefersDark ? 'dark' : 'light',
  )
  const [deck, setDeck] = useState<Question[]>([])
  const [currentIndex, setCurrentIndex] = useState(0)
  const [roundCompleted, setRoundCompleted] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [announcement, setAnnouncement] = useState('Willkommen bei CodeX – DeepTalk Swipe Game.')

  const currentQuestion = deck[currentIndex] ?? null
  const totalCards = deck.length

  const startButtonRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (typeof document === 'undefined') {
      return
    }
    const root = document.documentElement
    root.classList.toggle('dark', theme === 'dark')
    root.style.colorScheme = theme === 'dark' ? 'dark' : 'light'
  }, [theme])

  const startGame = () => {
    const questions = shuffle(getQuestionsFor(preferences.theme, preferences.depth))
    setDeck(questions)
    setCurrentIndex(0)
    setRoundCompleted(false)
    setMode('play')
    setShowOnboarding(!hasSeenOnboarding)
    if (!hasSeenOnboarding) {
      // ensure we mark onboarding as seen once the user dismisses it later
    }
  }

  const goToNextQuestion = useCallback(() => {
    setCurrentIndex((index) => {
      const nextIndex = index + 1
      if (nextIndex >= deck.length) {
        setRoundCompleted(true)
        return index
      }
      return nextIndex
    })
  }, [deck.length])

  const handleSkip = useCallback(() => {
    if (!currentQuestion) return
    goToNextQuestion()
  }, [currentQuestion, goToNextQuestion])

  const handleSave = useCallback(() => {
    if (!currentQuestion) return

    setSavedQuestions((previous) => {
      if (previous.some((item) => item.id === currentQuestion.id)) {
        return previous
      }
      return [...previous, currentQuestion]
    })

    if (!prefersReducedMotion) {
      vibrate(10)
    }

    goToNextQuestion()
  }, [currentQuestion, goToNextQuestion, prefersReducedMotion, setSavedQuestions])

  const handleShowSaved = () => setMode('saved')
  const handleBackToSetup = () => {
    setMode('setup')
    setDeck([])
    setCurrentIndex(0)
    setRoundCompleted(false)
  }

  const handleReturnToGame = () => {
    setMode('play')
  }

  const dismissOnboarding = () => {
    setHasSeenOnboarding(true)
    setShowOnboarding(false)
  }

  useEffect(() => {
    if (mode === 'setup' && startButtonRef.current) {
      startButtonRef.current.focus()
    }
  }, [mode])

  useEffect(() => {
    if (mode !== 'play' || totalCards === 0) {
      return
    }

    if (roundCompleted) {
      setAnnouncement('Runde beendet. Du kannst neu starten oder gespeicherte Fragen ansehen.')
      return
    }

    const next = currentIndex + 1
    const questionTheme = currentQuestion?.theme ?? 'Thema'
    setAnnouncement(`Karte ${next} von ${totalCards}. Thema: ${questionTheme}.`)
  }, [mode, totalCards, currentIndex, currentQuestion, roundCompleted])

  useEffect(() => {
    if (mode !== 'play' || showOnboarding || roundCompleted) {
      return
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'k') {
        event.preventDefault()
        handleSkip()
      }

      if (event.key === 'ArrowRight' || event.key.toLowerCase() === 's') {
        event.preventDefault()
        handleSave()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleSave, handleSkip, mode, roundCompleted, showOnboarding])

  const removeSavedQuestion = (id: string) => {
    setSavedQuestions((previous) => previous.filter((question) => question.id !== id))
  }

  const clearSavedQuestions = () => {
    setSavedQuestions([])
  }

  const toggleTheme = () => {
    setTheme((current) => (current === 'dark' ? 'light' : 'dark'))
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto flex min-h-screen max-w-4xl flex-col px-4 pb-14 pt-6 sm:px-6 sm:pb-16 sm:pt-10 lg:px-8">
        <header className="flex flex-wrap items-start justify-between gap-3 pb-6 sm:gap-4 sm:pb-8">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-wide text-primary-600">justinbauer.ch</p>
            <h1 className="text-3xl font-semibold tracking-tight text-slate-900 dark:text-white sm:text-[2.5rem]">
              DeepTalk Swipe Game
            </h1>
            <p className="max-w-xl text-sm text-slate-600 dark:text-slate-300">
              Kuratierte Fragen für Gespräche mit Tiefe – per Swipe, Tastatur oder Touch.
            </p>
          </div>
          <div className="h-10" aria-hidden="true" />
        </header>

        <main className="flex flex-1 flex-col gap-6 pb-20 sm:gap-8">
          <div aria-live="polite" className={srOnly}>
            {announcement}
          </div>

          {mode === 'setup' && (
            <StartScreen
              preferences={preferences}
              savedCount={savedQuestions.length}
              onSelectDepth={(depth) => setPreferences((prev) => ({ ...prev, depth }))}
              onSelectTheme={(theme) => setPreferences((prev) => ({ ...prev, theme }))}
              onStart={startGame}
              startButtonRef={startButtonRef}
            />
          )}

          {mode === 'play' && (
            <GameScreen
              currentQuestion={currentQuestion}
              preferences={preferences}
              currentIndex={currentIndex}
              totalCards={totalCards}
              onSkip={handleSkip}
              onSave={handleSave}
              onRestart={startGame}
              roundCompleted={roundCompleted}
              showOnboarding={showOnboarding}
              dismissOnboarding={dismissOnboarding}
              prefersReducedMotion={prefersReducedMotion}
            />
          )}

          {mode === 'saved' && (
            <SavedScreen
              savedQuestions={savedQuestions}
              onRemove={removeSavedQuestion}
              onClear={clearSavedQuestions}
            />
          )}
        </main>
        <UtilityBar
          mode={mode}
          savedCount={savedQuestions.length}
          onToggleSaved={mode === 'saved' ? handleReturnToGame : handleShowSaved}
          onChangeSelection={handleBackToSetup}
          onToggleTheme={toggleTheme}
          themeIcon={theme === 'dark' ? '☀️' : '🌙'}
          themeLabel={theme === 'dark' ? 'Hellmodus aktivieren' : 'Dunkelmodus aktivieren'}
        />
      </div>
    </div>
  )
}

type UtilityBarProps = {
  mode: ViewMode
  savedCount: number
  onToggleSaved: () => void
  onChangeSelection: () => void
  onToggleTheme: () => void
  themeIcon: string
  themeLabel: string
}

const UtilityBar = ({
  mode,
  savedCount,
  onToggleSaved,
  onChangeSelection,
  onToggleTheme,
  themeIcon,
  themeLabel,
}: UtilityBarProps) => {
  const savedLabel = mode === 'saved' ? 'Zurück zum Spiel' : `Gespeichert (${savedCount})`
  const selectionLabel = mode === 'setup' ? 'Auswahl anpassen' : 'Auswahl ändern'
  const disableSelection = mode === 'setup'

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 flex justify-center px-4 sm:bottom-8">
      <div className="pointer-events-auto flex w-full max-w-xl items-center gap-2 rounded-full border border-slate-200/70 bg-white/90 px-3 py-2 shadow-sm backdrop-blur dark:border-white/10 dark:bg-slate-900/70">
        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-full border border-slate-200 text-lg text-slate-600 transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400/60 dark:border-white/15 dark:text-slate-200 dark:hover:bg-white/10"
          aria-label={themeLabel}
        >
          {themeIcon}
        </button>
        <button
          type="button"
          onClick={onToggleSaved}
          className="flex-1 rounded-full px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-primary-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400/60 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {savedLabel}
        </button>
        <button
          type="button"
          onClick={disableSelection ? undefined : onChangeSelection}
          disabled={disableSelection}
          className={`flex-1 rounded-full px-4 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400/60 ${
            disableSelection
              ? 'cursor-not-allowed text-slate-400 dark:text-slate-500'
              : 'text-primary-600 hover:bg-primary-50 dark:text-primary-300 dark:hover:bg-primary-500/10'
          }`}
        >
          {selectionLabel}
        </button>
      </div>
    </div>
  )
}

type StartScreenProps = {
  preferences: Preferences
  onSelectTheme: (theme: Theme) => void
  onSelectDepth: (depth: Depth) => void
  onStart: () => void
  savedCount: number
  startButtonRef: RefObject<HTMLButtonElement>
}

const StartScreen = ({
  preferences,
  onSelectTheme,
  onSelectDepth,
  onStart,
  savedCount,
  startButtonRef,
}: StartScreenProps) => {
  return (
    <section className="mx-auto w-full max-w-3xl rounded-2xl border border-slate-200/60 bg-white p-8 shadow-sm dark:border-white/10 dark:bg-slate-900/50">
      <div className="flex flex-col gap-7">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">Runde konfigurieren</h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
            Wähle Thema und Tiefe, um sofort in eine neue Konversation zu starten.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <Fieldset label="Thema wählen">
            <div className="grid gap-3">
              {THEMES.map((theme) => (
                <ToggleButton
                  key={theme}
                  isActive={preferences.theme === theme}
                  label={theme}
                  onClick={() => onSelectTheme(theme)}
                  description={getThemeDescription(theme)}
                />
              ))}
            </div>
          </Fieldset>

          <Fieldset label="Tiefe wählen">
            <div className="grid gap-3">
              {DEPTH_LEVELS.map((depth) => (
                <ToggleButton
                  key={depth}
                  isActive={preferences.depth === depth}
                  label={depth}
                  onClick={() => onSelectDepth(depth)}
                  description={getDepthDescription(depth)}
                />
              ))}
            </div>
          </Fieldset>
        </div>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Shortcuts: ← Überspringen, → Speichern, K = Skip, S = Save. Gespeicherte Fragen: {savedCount}.
          </p>
          <button
            type="button"
            ref={startButtonRef}
            onClick={onStart}
            className="w-full rounded-full bg-primary-600 px-7 py-3 text-base font-semibold text-white transition-colors hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400/60 sm:w-auto"
          >
            Runde starten
          </button>
        </div>
      </div>
    </section>
  )
}

type FieldsetProps = {
  label: string
  children: React.ReactNode
}

const Fieldset = ({ label, children }: FieldsetProps) => (
  <fieldset className="rounded-xl border border-slate-200/70 p-5 dark:border-white/10">
    <legend className="px-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-300">
      {label}
    </legend>
    {children}
  </fieldset>
)

type ToggleButtonProps = {
  label: string
  description: string
  isActive: boolean
  onClick: () => void
}

const ToggleButton = ({ label, description, isActive, onClick }: ToggleButtonProps) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex w-full flex-col items-start rounded-xl border px-5 py-3 text-left transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400/60 ${
      isActive
        ? 'border-primary-500 bg-primary-50 text-primary-700 dark:border-primary-500/70 dark:bg-primary-500/10 dark:text-primary-200'
        : 'border-slate-200 bg-white text-slate-700 hover:border-primary-200 hover:bg-slate-100 dark:border-white/10 dark:bg-slate-900/40 dark:text-slate-200 dark:hover:border-primary-500/30 dark:hover:bg-slate-900/30'
    }`}
    aria-pressed={isActive}
  >
    <span className="text-sm font-semibold">{label}</span>
    <span className="text-xs text-slate-500 dark:text-slate-300">{description}</span>
  </button>
)

type GameScreenProps = {
  currentQuestion: Question | null
  preferences: Preferences
  currentIndex: number
  totalCards: number
  onSkip: () => void
  onSave: () => void
  onRestart: () => void
  roundCompleted: boolean
  showOnboarding: boolean
  dismissOnboarding: () => void
  prefersReducedMotion: boolean
}

const GameScreen = ({
  currentQuestion,
  preferences,
  currentIndex,
  totalCards,
  onSkip,
  onSave,
  onRestart,
  roundCompleted,
  showOnboarding,
  dismissOnboarding,
  prefersReducedMotion,
}: GameScreenProps) => {
  const progressPercentage = totalCards ? Math.round(((currentIndex + 1) / totalCards) * 100) : 0

  if (roundCompleted) {
    return (
      <section className="mx-auto flex w-full max-w-2xl flex-col items-center gap-6 rounded-2xl border border-slate-200/70 bg-white p-7 text-center shadow-sm dark:border-white/10 dark:bg-slate-900/60">
        <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">Runde abgeschlossen</h2>
        <p className="max-w-md text-sm text-slate-600 dark:text-slate-300">
          Du hast alle Fragen für <strong>{preferences.theme}</strong> auf <strong>{preferences.depth}</strong> durchgespielt. Starte direkt eine neue Runde oder schau dir deine gespeicherten Impulse an.
        </p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onRestart}
            className="rounded-full bg-primary-600 px-6 py-3 text-sm font-medium text-white transition hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400/60"
          >
            Noch einmal spielen
          </button>
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="rounded-full border border-slate-300 px-6 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400/60 dark:border-white/20 dark:text-slate-200 dark:hover:bg-white/10"
          >
            Nach oben
          </button>
        </div>
      </section>
    )
  }

  if (!currentQuestion) {
    return (
      <section className="mx-auto flex w-full max-w-2xl flex-col items-center gap-5 rounded-2xl border border-dashed border-slate-300 p-10 text-center dark:border-slate-600/70">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Bereit für Deep Talk?</h2>
        <p className="max-w-md text-sm text-slate-600 dark:text-slate-300">
          Starte eine Runde, um Fragen zu sehen. Du kannst jederzeit Thema und Tiefe anpassen.
        </p>
      </section>
    )
  }

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-6">
      <div className="flex items-center justify-between text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
        <span>
          {preferences.theme} · {preferences.depth}
        </span>
        <div className="flex items-center gap-2">
          <span>
            Karte {currentIndex + 1} / {totalCards}
          </span>
          <div className="h-1.5 w-32 rounded-full bg-slate-200 dark:bg-slate-700">
            <div
              className="h-full rounded-full bg-primary-500 transition-all"
              style={{ width: `${progressPercentage}%` }}
              role="progressbar"
              aria-valuenow={currentIndex + 1}
              aria-valuemin={1}
              aria-valuemax={totalCards}
            />
          </div>
        </div>
      </div>

      <SwipeCard
        key={currentQuestion.id}
        question={currentQuestion}
        onSkip={onSkip}
        onSave={onSave}
        prefersReducedMotion={prefersReducedMotion}
        interactive={!showOnboarding}
      />

      <div className="grid gap-3.5 sm:grid-cols-2">
        <button
          type="button"
          onClick={onSkip}
          className="flex items-center justify-center gap-2 rounded-full border border-slate-300 px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400/60 dark:border-white/20 dark:text-slate-200 dark:hover:bg-white/10"
        >
          ⬅️ Überspringen
        </button>
        <button
          type="button"
          onClick={onSave}
          className="flex items-center justify-center gap-2 rounded-full bg-primary-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400/60"
        >
          💾 Speichern
        </button>
      </div>

      <p className="text-center text-xs text-slate-500 dark:text-slate-400">
        Touch: Swipe links zum Überspringen, rechts zum Speichern. Tastatur: ←/K = Skip, →/S = Save.
      </p>

      {showOnboarding && (
        <OnboardingOverlay onDismiss={dismissOnboarding} />
      )}
    </section>
  )
}

type SwipeCardProps = {
  question: Question
  onSkip: () => void
  onSave: () => void
  interactive: boolean
  prefersReducedMotion: boolean
}

const SwipeCard = ({ question, onSkip, onSave, interactive, prefersReducedMotion }: SwipeCardProps) => {
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [isDragging, setIsDragging] = useState(false)
  const dragStartRef = useRef<{ x: number; y: number } | null>(null)
  const pointerIdRef = useRef<number | null>(null)

  useEffect(() => {
    setOffset({ x: 0, y: 0 })
    setIsDragging(false)
  }, [question.id])

  const reset = () => {
    setOffset({ x: 0, y: 0 })
    setIsDragging(false)
  }

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive) return
    pointerIdRef.current = event.pointerId
    dragStartRef.current = { x: event.clientX, y: event.clientY }
    setIsDragging(true)
    event.currentTarget.setPointerCapture(event.pointerId)
  }

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!interactive) return
    if (pointerIdRef.current !== event.pointerId || !dragStartRef.current) return

    const deltaX = event.clientX - dragStartRef.current.x
    const deltaY = event.clientY - dragStartRef.current.y
    setOffset({ x: deltaX, y: deltaY })
  }

  const handlePointerEnd = (event: ReactPointerEvent<Element>) => {
    if (pointerIdRef.current !== event.pointerId) return

    if ('releasePointerCapture' in event.currentTarget) {
      ;(event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId)
    }

    if (Math.abs(offset.x) >= CARD_THRESHOLD) {
      if (offset.x > 0) {
        onSave()
      } else {
        onSkip()
      }
      pointerIdRef.current = null
      dragStartRef.current = null
      reset()
      return
    }

    pointerIdRef.current = null
    dragStartRef.current = null
    reset()
  }

  const transform = `translate3d(${offset.x}px, ${offset.y}px, 0) rotate(${offset.x / 18}deg)`

  return (
    <article
      role="group"
      aria-roledescription="Karte"
      aria-label={`Frage: ${question.text}`}
      className={`relative select-none rounded-2xl border border-slate-200/70 bg-white p-8 text-left shadow-sm transition will-change-transform dark:border-white/10 dark:bg-slate-900/60 ${
        interactive ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
      } ${!prefersReducedMotion ? 'transition-transform duration-200 ease-out' : ''}`}
      style={{ transform, touchAction: 'pan-y' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerLeave={(event) => {
        if (pointerIdRef.current !== null) {
          handlePointerEnd(event)
        }
      }}
      onPointerCancel={handlePointerEnd}
    >
      <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-primary-500/10 px-4 py-1 text-xs font-medium uppercase tracking-wide text-primary-600 dark:text-primary-300">
        {question.theme}
        <span className="inline-flex h-2 w-2 rounded-full bg-primary-500" aria-hidden="true" />
        {question.depth}
      </p>
      <p className="text-balance text-xl font-semibold leading-snug text-slate-900 dark:text-white">
        {question.text}
      </p>
      <p className="mt-5 text-xs text-slate-500 dark:text-slate-400">
        Swipe rechts zum Speichern · links zum Überspringen
      </p>
      {!interactive && (
        <div className="absolute inset-0 rounded-2xl bg-white/60 backdrop-blur-sm dark:bg-slate-900/60" aria-hidden="true" />
      )}
      {isDragging && !prefersReducedMotion && (
        <div className="pointer-events-none absolute inset-0 rounded-2xl border border-primary-500/20" aria-hidden="true" />
      )}
    </article>
  )
}

type OnboardingOverlayProps = {
  onDismiss: () => void
}

const OnboardingOverlay = ({ onDismiss }: OnboardingOverlayProps) => {
  const buttonRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    buttonRef.current?.focus()
  }, [])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-10 flex items-center justify-center bg-slate-900/60 px-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-white p-7 text-center shadow-lg dark:bg-slate-900">
        <h2 id="onboarding-title" className="text-2xl font-semibold text-slate-900 dark:text-white">
          Willkommen bei justinbauer.ch
        </h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Swipe links, um eine Frage zu überspringen, oder rechts, um sie zu speichern. Nutze die Buttons oder die Tastatur-Shortcuts für vollständige Barrierefreiheit.
        </p>
        <ul className="mt-5 space-y-2.5 text-left text-sm text-slate-600 dark:text-slate-300">
          <li>· ← / K überspringt die aktuelle Karte</li>
          <li>· → / S speichert eine Karte in deiner Sammlung</li>
          <li>· Gespeicherte Fragen bleiben lokal auf deinem Gerät</li>
        </ul>
        <button
          type="button"
          ref={buttonRef}
          onClick={onDismiss}
          className="mt-7 w-full rounded-full bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-700 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary-500/40"
        >
          Los geht&apos;s
        </button>
      </div>
    </div>
  )
}

type SavedScreenProps = {
  savedQuestions: Question[]
  onRemove: (id: string) => void
  onClear: () => void
}

const SavedScreen = ({ savedQuestions, onRemove, onClear }: SavedScreenProps) => {
  if (savedQuestions.length === 0) {
    return (
      <section className="mx-auto w-full max-w-3xl rounded-2xl border border-dashed border-slate-300/80 p-8 text-center dark:border-slate-600/70">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">Noch keine Favoriten</h2>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Speichere Fragen während einer Runde, um sie hier gesammelt zu sehen und später erneut zu nutzen.
        </p>
      </section>
    )
  }

  return (
    <section className="mx-auto flex w-full max-w-3xl flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
          Gespeicherte Fragen ({savedQuestions.length})
        </h2>
        <button
          type="button"
          onClick={onClear}
          className="rounded-full border border-slate-300 px-5 py-2 text-xs font-semibold uppercase tracking-wide text-slate-500 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-400/60 dark:border-white/15 dark:text-slate-300 dark:hover:bg-white/10"
        >
          Liste leeren
        </button>
      </div>
      <ul className="space-y-3.5">
        {savedQuestions.map((question) => (
          <li
            key={question.id}
            className="flex flex-col gap-3.5 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-slate-900/60"
          >
            <div className="flex items-center justify-between text-xs uppercase tracking-wide text-primary-600 dark:text-primary-300">
              <span>{question.theme}</span>
              <span>{question.depth}</span>
            </div>
            <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{question.text}</p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onRemove(question.id)}
                className="rounded-full border border-rose-400 px-5 py-2 text-xs font-semibold text-rose-500 transition hover:bg-rose-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400/40 dark:border-rose-300/60 dark:text-rose-300 dark:hover:bg-rose-300/10"
              >
                Entfernen
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}

const getThemeDescription = (theme: Theme) => {
  switch (theme) {
    case 'Beziehungen':
      return 'Für Paare und enge Verbindungen'
    case 'Selbstreflexion':
      return 'Fragen für persönliches Wachstum'
    case 'Freundschaft':
      return 'Impulse für Freundeskreise'
    case 'Arbeit & Team':
      return 'Icebreaker für Teams & Retros'
    case 'Lebensziele':
      return 'Visionen, Entscheidungen, Zukunft'
    default:
      return 'Kuratiertes Gesprächsthema'
  }
}

const getDepthDescription = (depth: Depth) => {
  switch (depth) {
    case 'Leicht':
      return 'Locker, zum Ankommen'
    case 'Mittel':
      return 'Mehr Tiefe & Reflexion'
    case 'Tief':
      return 'Intensiv & verletzlich'
    default:
      return 'Fragentiefe'
  }
}

export default App
