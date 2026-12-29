import DateRangeFilter from './DateRangeFilter'

/**
 * Compact overview page header with title, supporting description, and date range selector.
 */
function DashboardHeader({
  preset,
  startDate,
  endDate,
  rangeError,
  onPresetChange,
  onCustomDateChange,
}) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
      <div className="flex flex-col gap-0.5">
        <h1 className="ei-page-heading">Overview</h1>
        <p className="text-[14px] text-muted-foreground">
          Here&apos;s how your business is performing.
        </p>
      </div>

      <DateRangeFilter
        preset={preset}
        startDate={startDate}
        endDate={endDate}
        rangeError={rangeError}
        onPresetChange={onPresetChange}
        onCustomDateChange={onCustomDateChange}
      />
    </div>
  )
}

export default DashboardHeader
