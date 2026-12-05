import { useRef } from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { Input } from "@/components/ui/input"

const DIGIT_COUNT = 6
const DIGIT_KEYS = Array.from(
  { length: DIGIT_COUNT },
  (_, i) => i,
) as readonly number[]

const otpVariants = cva("grid grid-cols-6 items-center gap-1.5", {
  variants: {
    size: {
      default: "w-full max-w-64",
      lg: "w-full max-w-[22rem] sm:gap-2",
    },
  },
  defaultVariants: {
    size: "default",
  },
})

const digitVariants = cva("min-w-0 w-full px-0 text-center", {
  variants: {
    size: {
      default: "h-10",
      lg: "h-12 md:h-16",
    },
  },
  defaultVariants: {
    size: "default",
  },
})

type OtpInputProps = {
  value: string
  onChange: (value: string) => void
  onComplete?: (value: string) => void
  error?: boolean
  autoFocus?: boolean
  disabled?: boolean
  className?: string
} & VariantProps<typeof otpVariants>

export default function OtpInput({
  value,
  onChange,
  onComplete,
  error,
  autoFocus,
  disabled,
  size,
  className,
}: OtpInputProps) {
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])
  const digits = Array.from({ length: DIGIT_COUNT }, (_, i) => value[i] ?? "")

  const setDigit = (index: number, digit: string) => {
    const next = [...digits]
    next[index] = digit
    const joined = next.join("")
    onChange(joined)
    return joined
  }

  const handleChange = (index: number, inputValue: string) => {
    if (!/^\d?$/.test(inputValue)) return

    const joined = setDigit(index, inputValue)

    if (inputValue && index < DIGIT_COUNT - 1) {
      inputRefs.current[index + 1]?.focus()
    } else if (inputValue && index === DIGIT_COUNT - 1) {
      onComplete?.(joined)
    }
  }

  const handlePaste = (
    e: React.ClipboardEvent<HTMLInputElement>,
    index: number,
  ) => {
    e.preventDefault()
    const pasteData = e.clipboardData.getData("text").replace(/\D/g, "")
    if (!pasteData) return

    const next = [...digits]
    let cursor = index

    for (let i = 0; i < pasteData.length && cursor < DIGIT_COUNT; i++) {
      next[cursor] = pasteData[i]
      cursor++
    }

    const joined = next.join("")
    onChange(joined)

    if (cursor >= DIGIT_COUNT) {
      onComplete?.(joined)
    } else {
      inputRefs.current[cursor]?.focus()
    }
  }

  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    index: number,
  ) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  return (
    <div
      role="group"
      aria-label="六位验证码"
      className={otpVariants({ size, className })}
    >
      {DIGIT_KEYS.map((i) => (
        <Input
          key={i}
          ref={(el) => {
            inputRefs.current[i] = el
          }}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="one-time-code"
          autoFocus={autoFocus && i === 0}
          maxLength={1}
          aria-label={`第 ${i + 1} 位验证码`}
          aria-invalid={error ? "true" : "false"}
          variant={error ? "destructive" : "default"}
          fieldSize={size === "lg" ? "xl" : "default"}
          className={digitVariants({ size })}
          value={digits[i]}
          disabled={disabled}
          onChange={(e) => handleChange(i, e.target.value)}
          onPaste={(e) => handlePaste(e, i)}
          onKeyDown={(e) => handleKeyDown(e, i)}
        />
      ))}
    </div>
  )
}
