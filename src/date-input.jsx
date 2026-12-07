import { useState } from "react"

export function DateInput({ value, defaultValue = "", onChange, ...props }) {
  const [currentDate, setCurrentDate] = useState(defaultValue)
  const date = value ?? currentDate

  return (
    <input
      {...props}
      type="date"
      className="date-input"
      data-empty={date === ""}
      value={date}
      onChange={(event) => {
        if (value === undefined) setCurrentDate(event.target.value)
        onChange?.(event)
      }}
    />
  )
}
