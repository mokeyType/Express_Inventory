import { Calendar } from 'lucide-react'
import {
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui'
import { DATE_PRESETS, toLocalDateString } from './analyticsUtils'

/**
 * Compact global sales date range selector supporting presets and validated custom dates.
 */
function DateRangeFilter({
  preset,
  startDate,
  endDate,
  rangeError,
  onPresetChange,
  onCustomDateChange,
}) {
  const today = toLocalDateString(new Date())

  return (
    <div className="flex flex-col gap-2 sm:items-end">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={preset} onValueChange={onPresetChange}>
          <SelectTrigger aria-label="Date range" className="w-full sm:w-[168px]">
            <div className="flex items-center gap-2 truncate">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <SelectValue />
            </div>
          </SelectTrigger>
          <SelectContent>
            {DATE_PRESETS.map((option) => (
              <SelectItem key={option.id} value={option.id}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {preset === 'custom' && (
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="date"
              size="md"
              value={startDate}
              max={endDate || today}
              onChange={(event) => onCustomDateChange('startDate', event.target.value)}
              aria-label="Start date"
              className="w-[148px] tabular-nums"
            />
            <span className="text-[12px] text-muted-foreground">to</span>
            <Input
              type="date"
              size="md"
              value={endDate}
              min={startDate || undefined}
              max={today}
              onChange={(event) => onCustomDateChange('endDate', event.target.value)}
              aria-label="End date"
              className="w-[148px] tabular-nums"
            />
          </div>
        )}
      </div>

      {rangeError && (
        <p role="alert" className="text-[12px] text-error">
          {rangeError}
        </p>
      )}
    </div>
  )
}

export default DateRangeFilter
