import { useState } from 'react'
import type { SavedReportRecord } from '../../types/report.types.ts'
import { Button } from '../ui/Button.tsx'
import { cn } from '../../utils/classNames.ts'
import { Trash2, Archive, CheckCircle } from 'lucide-react'

interface ReportCardProps {
  report: SavedReportRecord
  onLoad: (report: SavedReportRecord) => void
  onDuplicate: (report: SavedReportRecord) => void
  onDelete: (id: string) => void
  onDeleteComplete?: () => void
}

export function ReportCard({ report, onLoad, onDuplicate, onDelete, onDeleteComplete }: ReportCardProps) {
  const [isDeleting, setIsDeleting] = useState(false)
  const [isHovering, setIsHovering] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const testNames = report.tests.map(t => {
    const template = t.templateId
    return template
  })

  const formatDate = (dateString: string) => {
    const date = new Date(dateString)
    const today = new Date()
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    if (date.toDateString() === today.toDateString()) {
      return 'Today'
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday'
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined })
    }
  }

  const handleDeleteClick = (e: React.MouseEvent) => {
    e.stopPropagation()
    if (isDeleting) {
      setShowConfirm(true)
    } else {
      setIsDeleting(true)
      setTimeout(() => setShowConfirm(true), 500)
    }
  }

  const confirmDelete = () => {
    onDelete(report.id)
    setShowConfirm(false)
    setIsDeleting(false)
    onDeleteComplete?.()
  }

  const cancelDelete = () => {
    setShowConfirm(false)
    setIsDeleting(false)
  }

  return (
    <div
      className={cn(
        'group relative rounded-lg border border-slate-200 bg-white p-4 transition-all',
        'hover:border-teal-200 hover:bg-teal-50 hover:shadow-sm',
        isDeleting && 'border-red-300 bg-red-50'
      )}
      onClick={() => onLoad(report)}
      onMouseEnter={() => setIsHovering(true)}
      onMouseLeave={() => setIsHovering(false)}
    >
      <div className="flex items-start justify-between">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-semibold text-slate-900">
              {report.patient.labNo || `Report ${report.id.slice(-6)}`}
            </h3>
            <span className="text-xs text-slate-500">({formatDate(report.createdAt)})</span>
          </div>

          <p className="text-sm text-slate-600">
            {report.patient.name || 'Unnamed Patient'}
            <span className="mx-1 text-slate-400">•</span>
            <span className="text-slate-500">{report.patient.age} {report.patient.ageUnit} / {report.patient.gender}</span>
          </p>

          <p className="text-xs text-slate-500 mt-1">
            Ref by: {report.patient.referredBy}
          </p>
        </div>

        <div className="flex flex-wrap gap-1 ml-4 max-w-[200px]">
          {testNames.slice(0, 3).map((testName, idx) => (
            <span key={idx} className="inline-flex items-center rounded-full bg-teal-50 px-2 py-1 text-xs font-medium text-teal-700">
              {testName}
            </span>
          ))}
          {testNames.length > 3 && (
            <span className="inline-flex items-center rounded-full bg-slate-50 px-2 py-1 text-xs text-slate-600">
              +{testNames.length - 3} more
            </span>
          )}
        </div>
      </div>

      <div className="mt-3 flex items-center justify-between">
        <span className="text-xs text-slate-500">
          {report.tests.length} {report.tests.length === 1 ? 'test' : 'tests'}
        </span>

        <div className={cn(
          'flex items-center gap-2 opacity-0 transition-opacity',
          (isHovering || isDeleting) && 'opacity-100'
        )}>          <Button
            variant="outline"
            size="sm"
            onClick={(e) => {
              e.stopPropagation()
              onDuplicate(report)
            }}
            className="h-7 px-2 text-xs"
          >
            <Archive className="mr-1 h-3 w-3" />
            Duplicate
          </Button>
          <button
            onClick={handleDeleteClick}
            className={cn(
              'h-7 w-7 rounded-md transition-colors',
              showConfirm
                ? 'bg-red-100 text-red-600 hover:bg-red-200'
                : isDeleting
                ? 'bg-red-50 text-red-500'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
            )}
          >
            {showConfirm ? (
              <div className="flex items-center gap-1">
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    confirmDelete()
                  }}
                  className="px-1 text-xs font-medium text-red-600 hover:text-red-700"
                >
                  Yes
                </button>
                <span className="text-slate-400">|</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation()
                    cancelDelete()
                  }}
                  className="px-1 text-xs font-medium text-slate-600 hover:text-slate-700"
                >
                  No
                </button>
              </div>
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>

      {isDeleting && !showConfirm && (
        <div className="absolute inset-0 rounded-lg bg-red-50/50 flex items-center justify-center">
          <div className="text-xs text-red-600 font-medium">Delete? (Hold)
          </div>
        </div>
      )}
    </div>
  )
}