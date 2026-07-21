'use client'

interface RadioGroupProps<T extends string> {
  label: string
  options: { value: T; label: string }[]
  value: T | null
  onChange: (value: T) => void
  required?: boolean
}

export function RadioGroup<T extends string>({ label, options, value, onChange, required }: RadioGroupProps<T>) {
  return (
    <div>
      <label style={{ fontSize: 12, fontFamily: 'var(--font-mono)', color: 'var(--text-muted)', letterSpacing: '0.06em', display: 'block', marginBottom: 8 }}>
        {label} {required && <span style={{ color: 'var(--red)' }}>*</span>}
      </label>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
        {options.map((opt) => {
          const isSelected = value === opt.value
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => onChange(opt.value)}
              style={{
                padding: '9px 14px', borderRadius: 8, fontSize: 14, fontWeight: 600, cursor: 'pointer',
                border: `1.5px solid ${isSelected ? 'var(--blue)' : 'var(--border)'}`,
                background: isSelected ? 'var(--blue)' : 'var(--surface)',
                color: isSelected ? 'white' : 'var(--text-3)',
                transition: 'all 0.12s',
              }}
            >
              {opt.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
