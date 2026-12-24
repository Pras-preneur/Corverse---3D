import { useState } from 'react'

export default function Quiz({ questions, onAnswer }) {
  const [chosen, setChosen] = useState({})

  const choose = (index, option) => {
    setChosen((c) => ({ ...c, [index]: option }))
    onAnswer(index, option === questions[index].answer)
  }

  return (
    <div className="mt-4 space-y-4">
      <h3 className="font-bold">Quick quiz</h3>
      {questions.map((item, index) => {
        const picked = chosen[index]
        const right = picked === item.answer
        return (
          <fieldset key={item.question}>
            <legend className="mb-2 text-sm">{item.question}</legend>
            <div className="flex flex-wrap gap-2">
              {item.options.map((option, i) => (
                <button
                  key={option}
                  className={`btn ${picked === i ? 'animate-pop' : ''} ${picked === i ? (right ? 'border-done text-done' : 'border-ready text-ready') : ''}`}
                  onClick={() => choose(index, i)}
                  aria-pressed={picked === i}
                >
                  {option}
                </button>
              ))}
            </div>
            <p className={`mt-2 text-sm ${right ? 'text-done' : 'text-ready'}`} aria-live="polite">
              {picked !== undefined && (right ? `✓ Correct. ${item.why}` : '✗ Not quite. Try again.')}
            </p>
          </fieldset>
        )
      })}
    </div>
  )
}
