import React from 'react'
import Label from '../form/Label'
import Input from '../form/input/InputField'
import Button from '../ui/button/Button'

export interface RefugeeFormProps {
  fields: string[]
  values: Record<string, any>
  onChange: (field: string, value: any) => void
  onSubmit: (e: React.FormEvent) => void
  submitting: boolean
  error?: string | null
  success?: string | null
  submitLabel: string
  cancelLabel?: string
  onCancel?: () => void
  twoColumns?: boolean
  description?: string
}

export const RefugeeForm: React.FC<RefugeeFormProps> = ({
  fields,
  values,
  onChange,
  onSubmit,
  submitting,
  error,
  success,
  submitLabel,
  cancelLabel = 'Annuler',
  onCancel,
  twoColumns = true,
  description
}) => {
  const gridCls = twoColumns ? 'grid grid-cols-1 md:grid-cols-2 gap-5' : 'flex flex-col gap-5'
  return (
    <form onSubmit={onSubmit} className={gridCls}>
      {description && (
        <div className="md:col-span-2 -mt-1 text-theme-xs text-gray-500 dark:text-gray-400">{description}</div>
      )}
      {fields.map(f => (
        <div key={f} className="flex flex-col gap-1">
          <Label className="capitalize">{f}</Label>
          <Input value={values[f] || ''} onChange={e => onChange(f, e.target.value)} placeholder={f} />
        </div>
      ))}
      <div className="md:col-span-2 flex flex-col gap-2 mt-2">
        {error && <div className="text-theme-xs text-error-500">{error}</div>}
        {success && <div className="text-theme-xs text-success-600">{success}</div>}
        <div className="flex justify-end gap-3 pt-2">
          {onCancel && <Button type="button" variant="outline" size="sm" onClick={onCancel} disabled={submitting}>{cancelLabel}</Button>}
          <Button type="submit" size="sm" disabled={submitting}>{submitting ? 'Veuillez patienter...' : submitLabel}</Button>
        </div>
      </div>
    </form>
  )
}

export default RefugeeForm
