import FormField from './FormField'
import { inputClass } from './inputClass'

// options: array of [value, label] pairs, e.g. Object.entries(SOME_MAP)
export default function SelectField({ label, value, options, onChange, hint }) {
  return (
    <FormField label={label} hint={hint}>
      <select value={value} onChange={(event) => onChange(event.target.value)} className={inputClass(false)}>
        {options.map(([optionValue, optionLabel]) => (
          <option key={optionValue} value={optionValue}>{optionLabel}</option>
        ))}
      </select>
    </FormField>
  )
}
