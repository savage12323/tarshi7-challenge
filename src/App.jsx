import { useCallback, useEffect, useRef, useState } from 'react'
import { countBlanks, filledSentence, questions } from './data/questions.js'
import { methodOptions, samples } from './data/samples.js'
import { messages, pickMessage } from './data/messages.js'

const TOTAL = questions.length
const SAMPLES_TOTAL = samples.length

function formatDuration(ms) {
  const totalSeconds = Math.floor(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

function HomeButton({ onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="العودة إلى الواجهة الرئيسية"
      title="الرئيسية"
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-[3px] border-ink bg-panel shadow-[2px_3px_0_#181818] transition-transform duration-150 hover:-translate-y-1 active:translate-y-[2px] active:shadow-none"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-6 w-6"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3 10.5 12 3l9 7.5" />
        <path d="M5.5 9.5V20h13V9.5" />
        <path d="M9.5 20v-6h5v6" />
      </svg>
    </button>
  )
}

function Sentence({ question, slots, onRemove, onDropWord, disabled }) {
  let blank = 0
  const parts = question.sentence.split(/(\{\d+\})/g)

  return (
    <p className="text-right text-xl font-bold leading-[2.6] sm:text-3xl">
      {parts.map((part, i) => {
        if (!/^\{\d+\}$/.test(part)) return <span key={i}>{part}</span>
        const slotIndex = blank++
        const value = slots[slotIndex]
        return (
          <button
            key={i}
            type="button"
            disabled={disabled}
            onClick={() => onRemove(slotIndex)}
            onDragOver={(event) => !disabled && event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              const word = event.dataTransfer.getData('text/plain')
              if (word && !disabled) onDropWord(word, slotIndex)
            }}
            aria-label={value ? `إزالة ${value}` : 'فراغ فارغ'}
            className={`slot ${value ? 'bg-orange text-ink' : 'text-ink/40'}`}
          >
            {value ?? '______'}
          </button>
        )
      })}
    </p>
  )
}

export default function App() {
  const [screen, setScreen] = useState('home')
  const [index, setIndex] = useState(0)
  const [score, setScore] = useState(0)
  const [slots, setSlots] = useState([])
  const [feedback, setFeedback] = useState(null)
  const [locked, setLocked] = useState(false)
  const [detectiveIndex, setDetectiveIndex] = useState(0)
  const [detectiveStep, setDetectiveStep] = useState('filter')
  const [detectiveScore, setDetectiveScore] = useState(0)
  const [finalMessage, setFinalMessage] = useState('')
  const [elapsed, setElapsed] = useState(0)
  const timers = useRef([])
  const lastMessage = useRef(null)
  const startAt = useRef(null)
  const tickRef = useRef(null)

  const clearTimers = useCallback(() => {
    timers.current.forEach(clearTimeout)
    timers.current = []
  }, [])

  const stopTimer = useCallback(() => {
    if (tickRef.current) {
      clearInterval(tickRef.current)
      tickRef.current = null
    }
  }, [])

  const startTimer = useCallback(() => {
    stopTimer()
    startAt.current = Date.now()
    setElapsed(0)
    tickRef.current = setInterval(() => {
      if (startAt.current) setElapsed(Date.now() - startAt.current)
    }, 250)
  }, [stopTimer])

  const nextMessage = (list) => {
    const message = pickMessage(list, lastMessage.current)
    lastMessage.current = message
    return message
  }

  const goHome = useCallback(() => {
    clearTimers()
    stopTimer()
    setScreen('home')
    setFeedback(null)
    setLocked(false)
  }, [clearTimers, stopTimer])

  const startGame = useCallback(() => {
    clearTimers()
    startTimer()
    setIndex(0)
    setScore(0)
    setDetectiveIndex(0)
    setDetectiveStep('filter')
    setDetectiveScore(0)
    setFinalMessage('')
    lastMessage.current = null
    setSlots(new Array(countBlanks(questions[0].sentence)).fill(null))
    setFeedback(null)
    setLocked(false)
    setScreen('game')
  }, [clearTimers, startTimer])

  useEffect(() => () => {
    clearTimers()
    stopTimer()
  }, [clearTimers, stopTimer])

  const question = questions[index]
  const blankCount = question ? countBlanks(question.sentence) : 0
  const usedWords = new Set(slots.filter(Boolean))

  const placeWord = (word, targetIndex) => {
    if (locked || feedback) return
    setSlots((prev) => {
      const next = [...prev]
      const existing = next.indexOf(word)
      if (targetIndex === undefined) {
        const free = next.findIndex((value, i) => value === null && i !== existing)
        if (free === -1) return prev
        if (existing !== -1) next[existing] = null
        next[free] = word
      } else {
        if (existing !== -1 && existing !== targetIndex) next[existing] = null
        next[targetIndex] = word
      }
      return next
    })
  }

  const removeWord = (slotIndex) => {
    if (locked || feedback) return
    setSlots((prev) => prev.map((value, i) => (i === slotIndex ? null : value)))
  }

  const scheduleNextSample = (correct) => {
    const timer = setTimeout(() => {
      if (detectiveIndex === SAMPLES_TOTAL - 1) {
        const total = score + detectiveScore + (correct ? 1 : 0)
        const ratio = total / (TOTAL + SAMPLES_TOTAL)
        const list = ratio >= 0.8 ? messages.finalHigh : ratio >= 0.5 ? messages.finalMedium : messages.finalLow
        setFinalMessage(nextMessage(list))
        stopTimer()
        if (startAt.current) setElapsed(Date.now() - startAt.current)
        setScreen('result')
        return
      }
      setDetectiveIndex((value) => value + 1)
      setDetectiveStep('filter')
      setFeedback(null)
      setLocked(false)
    }, correct ? 900 : 1300)
    timers.current.push(timer)
  }

  const answerDetective = (choice) => {
    if (locked || feedback) return
    const sample = samples[detectiveIndex]
    setLocked(true)

    if (detectiveStep === 'filter') {
      if (choice === 'no') {
        setDetectiveStep('method')
        setLocked(false)
        return
      }
      const correct = sample.filtration === true
      setFeedback({ correct, message: correct ? nextMessage(messages.correct) : nextMessage(messages.wrong) })
      if (correct) setDetectiveScore((value) => value + 1)
      scheduleNextSample(correct)
      return
    }

    const correct = sample.method !== null && choice === sample.method
    setFeedback({ correct, message: correct ? nextMessage(messages.correct) : nextMessage(messages.wrong) })
    if (correct) setDetectiveScore((value) => value + 1)
    scheduleNextSample(correct)
  }

  useEffect(() => {
    if (screen !== 'game' || !question || locked || feedback) return
    if (slots.length !== blankCount || slots.some((value) => value === null)) return

    const correct = slots.every((value, i) => value === question.answer[i])
    setLocked(true)
    setFeedback({ correct, message: correct ? nextMessage(messages.correct) : nextMessage(messages.wrong) })
    if (correct) setScore((value) => value + 1)

    const timer = setTimeout(() => {
      if (index === TOTAL - 1) {
        setScreen('detective')
        setDetectiveIndex(0)
        setDetectiveStep('filter')
        setFeedback(null)
        setLocked(false)
        return
      }
      const nextQuestion = questions[index + 1]
      setIndex((value) => value + 1)
      setSlots(new Array(countBlanks(nextQuestion.sentence)).fill(null))
      setFeedback(null)
      setLocked(false)
    }, correct ? 900 : 1300)
    timers.current.push(timer)
  }, [slots, screen, question, locked, feedback, index, blankCount])

  if (screen === 'home') {
    return (
      <div className="flex min-h-screen flex-col items-center px-5 py-6">
        <header className="w-full max-w-2xl">
          <HomeButton onClick={goHome} />
        </header>
        <main className="flex flex-1 flex-col items-center justify-center gap-10 pb-16 text-center">
          <h1 className="sticker-title animate-pop font-display text-5xl leading-[1.25] sm:text-7xl">
            تحدي عملية الترشيح
          </h1>
          <button type="button" onClick={startGame} className="btn animate-fadeUp bg-coral text-white">
            إبداء التحدي
          </button>
        </main>
      </div>
    )
  }

  if (screen === 'result') {
    return (
      <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col gap-6 px-5 py-6">
        <header className="flex items-center justify-between">
          <HomeButton onClick={goHome} />
          <span className="rounded-full border-[2px] border-ink bg-panel px-4 py-1 text-sm font-bold">
            انتهى التحدي
          </span>
        </header>

        <section className="card animate-pop text-center">
          <h2 className="font-display text-3xl">النتيجة</h2>
          <p className="my-4 font-display text-6xl text-green">
            {score + detectiveScore}/{TOTAL + SAMPLES_TOTAL}
          </p>
          <p className="mb-2 animate-pop text-sm font-bold text-ink/70 sm:text-base">
            {finalMessage}
          </p>
          <p className="mb-4 font-bold">الوقت: {formatDuration(elapsed)}</p>

          <div className="border-t-2 border-dashed border-ink/25 pt-5 text-right">
            <h3 className="mb-3 font-bold">الإجابات الصحيحة</h3>
            <ul className="space-y-2">
              {questions.map((item) => (
                <li key={item.id} className="text-sm leading-relaxed sm:text-base">
                  {filledSentence(item)}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="flex flex-wrap justify-center gap-3 pb-6">
          <button type="button" onClick={startGame} className="btn bg-green text-white">
            إعادة التحدي
          </button>
          <button type="button" onClick={goHome} className="btn bg-orange">
            العودة للرئيسية
          </button>
        </div>
      </div>
    )
  }

  if (screen === 'detective') {
    const sample = samples[detectiveIndex]
    return (
      <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col gap-6 px-5 py-6">
        <header className="flex items-center justify-between gap-3">
          <HomeButton onClick={goHome} />
          <div className="flex flex-wrap justify-end gap-2 text-sm font-bold sm:text-base">
            <span className="rounded-full border-[2px] border-ink bg-panel px-3 py-1">
              العينة {detectiveIndex + 1}/{SAMPLES_TOTAL}
            </span>
            <span className="rounded-full border-[2px] border-ink bg-orange px-3 py-1">
              النقاط {detectiveScore}
            </span>
            <span className="rounded-full border-[2px] border-ink bg-panel px-3 py-1">
              الوقت {formatDuration(elapsed)}
            </span>
          </div>
        </header>

        <main key={sample.id} className="card animate-fadeUp flex-1">
          <p className="mb-1 text-sm font-bold text-ink/60">المحقق</p>

          <div className="mb-5 rounded-xl border-[2px] border-ink bg-cream p-4">
            <p className="font-display text-2xl">{sample.name}</p>
            <p className="mt-1 text-sm text-ink/70">{sample.description}</p>
          </div>

          <p className="text-lg font-bold sm:text-xl">
            {detectiveStep === 'filter' ? 'هل ينفع الترشيح لفصل هذه العينة؟' : 'ما الطريقة المناسبة؟'}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            {detectiveStep === 'filter' ? (
              <>
                <button
                  type="button"
                  onClick={() => answerDetective('yes')}
                  disabled={locked || Boolean(feedback)}
                  className="btn bg-green text-white"
                >
                  نعم
                </button>
                <button
                  type="button"
                  onClick={() => answerDetective('no')}
                  disabled={locked || Boolean(feedback)}
                  className="btn bg-coral text-white"
                >
                  لا
                </button>
              </>
            ) : (
              methodOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => answerDetective(option)}
                  disabled={locked || Boolean(feedback)}
                  className="chip"
                >
                  {option}
                </button>
              ))
            )}
          </div>

          {feedback && (
            <div
              className={`mt-6 animate-pop rounded-xl border-[2px] border-ink px-4 py-2 text-center font-bold text-white ${
                feedback.correct ? 'bg-green' : 'bg-coral'
              }`}
            >
              {feedback.message}
            </div>
          )}
        </main>
      </div>
    )
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col gap-6 px-5 py-6">
      <header className="flex items-center justify-between gap-3">
        <HomeButton onClick={goHome} />
        <div className="flex flex-wrap justify-end gap-2 text-sm font-bold sm:text-base">
          <span className="rounded-full border-[2px] border-ink bg-panel px-3 py-1">
            المرحلة {index + 1}/{TOTAL}
          </span>
          <span className="rounded-full border-[2px] border-ink bg-orange px-3 py-1">
            النقاط {score}
          </span>
          <span className="rounded-full border-[2px] border-ink bg-panel px-3 py-1">
            الوقت {formatDuration(elapsed)}
          </span>
        </div>
      </header>

      <main key={question.id} className="card animate-fadeUp flex-1">
        <p className="mb-1 text-sm font-bold text-ink/60">أكمل التعريف</p>
        <Sentence
          question={question}
          slots={slots}
          onRemove={removeWord}
          onDropWord={placeWord}
          disabled={locked || Boolean(feedback)}
        />

        <div className="mt-8 flex flex-wrap gap-3" aria-label="الكلمات المتاحة">
          {question.options.map((word) => (
            <button
              key={word}
              type="button"
              draggable={!locked && !feedback}
              onDragStart={(event) => event.dataTransfer.setData('text/plain', word)}
              onClick={() => placeWord(word)}
              className={`chip ${usedWords.has(word) ? 'opacity-40' : ''}`}
            >
              {word}
            </button>
          ))}
        </div>

        {feedback && (
          <div
            className={`mt-6 animate-pop rounded-xl border-[2px] border-ink px-4 py-2 text-center font-bold text-white ${
              feedback.correct ? 'bg-green' : 'bg-coral'
            }`}
          >
            {feedback.message}
          </div>
        )}
      </main>
    </div>
  )
}
