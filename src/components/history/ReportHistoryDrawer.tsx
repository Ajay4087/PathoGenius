import { useState, useMemo, useEffect } from 'react'
import type { SavedReportRecord } from '../../types/report.types.ts'
import { ReportCard } from './ReportCard.tsx'
import { getAllReports, saveReport, deleteReport, bulkDeleteReports, restoreReport, exportAllReports, importReports } from '../../services/reportStorage.ts'
import { Button } from '../ui/Button.tsx'
import { Input } from '../ui/Input.tsx'
import { X, Search, Archive, Plus, Trash2, Download, Upload, Calendar, ChevronDown, ChevronUp } from 'lucide-react'
import { cn } from '../../utils/classNames.ts'

interface ReportHistoryDrawerProps {
  isOpen: boolean
  onClose: () => void
  onLoadReport: (report: SavedReportRecord) => void
}

export function ReportHistoryDrawer({ isOpen, onClose, onLoadReport }: ReportHistoryDrawerProps) {
  const [reports, setReports] = useState<SavedReportRecord[]>([])
  const [filteredReports, setFilteredReports] = useState<SavedReportRecord[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDateFilter, setSelectedDateFilter] = useState<'all' | 'today' | 'yesterday' | 'week' | 'month' | 'custom'>('all')
  const [customDateRange, setCustomDateRange] = useState<{ from: string; to: string }>({ from: '', to: '' })
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'labNo'>('newest')
  const [selectedReports, setSelectedReports] = useState<Set<string>>(new Set())
  const [isExporting, setIsExporting] = useState(false)
  const [showImportToast, setShowImportToast] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  useEffect(() => {
    if (isOpen) {
      loadReports()
    }
  }, [isOpen])

  useEffect(() => {
    filterAndSortReports()
  }, [reports, searchQuery, selectedDateFilter, customDateRange, sortBy])

  const loadReports = () => {
    try {
      const allReports = getAllReports()
      setReports(allReports)
    } catch (error) {
      console.error('Error loading reports:', error)
    }
  }

  const filterAndSortReports = () => {
    let filtered = [...reports]

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(report =>
        report.patient.name.toLowerCase().includes(query) ||
        report.patient.labNo.toLowerCase().includes(query) ||
        report.patient.referredBy.toLowerCase().includes(query) ||
        report.tests.some(test => {
          const templateId = test.templateId
          return templateId.toLowerCase().includes(query)
        })
      )
    }

    if (selectedDateFilter !== 'all') {
      const today = new Date()
      today.setHours(0, 0, 0, 0)

      const yesterday = new Date(today)
      yesterday.setDate(yesterday.getDate() - 1)

      const weekAgo = new Date(today)
      weekAgo.setDate(weekAgo.getDate() - 7)

      const monthAgo = new Date(today)
      monthAgo.setMonth(monthAgo.getMonth() - 1)

      filtered = filtered.filter(report => {
        const reportDate = new Date(report.createdAt)

        switch (selectedDateFilter) {
          case 'today':
            return reportDate >= today
          case 'yesterday':
            return reportDate >= yesterday && reportDate < today
          case 'week':
            return reportDate >= weekAgo
          case 'month':
            return reportDate >= monthAgo
          case 'custom':
            if (customDateRange.from && customDateRange.to) {
              const fromDate = new Date(customDateRange.from)
              const toDate = new Date(customDateRange.to)
              toDate.setHours(23, 59, 59, 999)
              return reportDate >= fromDate && reportDate <= toDate
            }
            return true
          default:
            return true
        }
      })
    }

    filtered.sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        case 'labNo':
          return (a.patient.labNo || '').localeCompare(b.patient.labNo || '')
        case 'newest':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      }
    })

    setFilteredReports(filtered)
    setSelectedReports(new Set())
  }

  const handleSaveReport = (patient: any, tests: any, printSettings: any, updateExisting?: SavedReportRecord) => {
    try {
      setIsProcessing(true)
      const saved = saveReport(patient, tests, printSettings, updateExisting)
      loadReports()
    } finally {
      setIsProcessing(false)
    }
  }

  const handleLoadReport = (report: SavedReportRecord) => {
    onLoadReport(report)
    onClose()
  }

  const handleDuplicateReport = (report: SavedReportRecord) => {
    const duplicated = {
      ...report,
      id: undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      patient: {
        ...report.patient,
        date: new Date().toISOString().split('T')[0]
      }
    }

    handleSaveReport(duplicated.patient, duplicated.tests, duplicated.printSettings)
  }

  const handleDeleteReport = async (id: string) => {
    const success = deleteReport(id)
    if (success) {
      setReports(prev => prev.filter(r => r.id !== id))
      setSelectedReports(prev => {
        const next = new Set(prev)
        next.delete(id)
        return next
      })
    }
  }

  const handleBulkDelete = async () => {
    const ids = Array.from(selectedReports)
    const success = bulkDeleteReports(ids)
    if (success) {
      setReports(prev => prev.filter(r => !ids.includes(r.id)))
      setSelectedReports(new Set())
    }
  }

  const handleExport = async () => {
    try {
      setIsExporting(true)
      const json = exportAllReports()
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `pathogenius-reports-backup-${new Date().toISOString().split('T')[0]}.json`
      link.click()
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Error exporting reports:', error)
    } finally {
      setIsExporting(false)
    }
  }

  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      const text = await file.text()
      const success = importReports(text)
      if (success) {
        loadReports()
        setShowImportToast(true)
        setTimeout(() => setShowImportToast(false), 3000)
      }
    } catch (error) {
      console.error('Error importing reports:', error)
    }

    event.target.value = ''
  }

  const handleSelectAll = () => {
    if (selectedReports.size === filteredReports.length) {
      setSelectedReports(new Set())
    } else {
      setSelectedReports(new Set(filteredReports.map(r => r.id)))
    }
  }

  const handleSelectReport = (id: string, checked: boolean) => {
    setSelectedReports(prev => {
      const next = new Set(prev)
      if (checked) {
        next.add(id)
      } else {
        next.delete(id)
      }
      return next
    })
  }

  const dateFilterOptions = [
    { value: 'all', label: 'All' },
    { value: 'today', label: 'Today' },
    { value: 'yesterday', label: 'Yesterday' },
    { value: 'week', label: 'Last 7 Days' },
    { value: 'month', label: 'This Month' },
  ]

  return (
    <div className={cn(
      'fixed inset-0 z-50 transform transition-transform duration-300 ease-in-out',
      isOpen ? 'translate-x-0' : '-translate-x-full'
    )}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div className="absolute left-0 top-0 h-full w-full max-w-2xl bg-white shadow-xl">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div classn>:
              <h2 className="text-xl font-semibold text-slate-900">Saved Reports</h2>
              <p className="text-sm text-slate-600 mt-1">Manage your lab reports and patient records</p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={handleExport}
                disabled={isExporting || reports.length === 0}
                className="h-8 px-3"
              >
                <Download className="mr-1 h-3 w-3" />
                {isExporting ? 'Exporting...' : 'Export'}
              </Button>
              <label className="relative">
                <input
                  type="file"
                  accept=".json"
                  onChange={handleImport}
                  className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                  disabled={isProcessing}
                />
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isProcessing}
                  className="h-8 px-3"
                >
                  <Upload className="mr-1 h-3 w-3" />
                  Import
                </Button>
              </label>
              <Button
                variant="outline"
                size="sm"
                onClick={onClose}
                className="h-8 w-8 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="border-b border-slate-200 bg-slate-50 px-6 py-4 space-y-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <Input
                placeholder="Search by patient name, lab # or doctor..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1">
                <Calendar className="h-4 w-4 text-slate-500" />
                <span className="text-sm font-medium text-slate-700">Date Filter:</span>
              </div>
              {dateFilterOptions.map(option => (
                <button
                  key={option.value}
                  onClick={() => setSelectedDateFilter(option.value as typeof selectedDateFilter)}
                  className={cn(
                    'px-3 py-1 text-sm rounded-full transition-colors',
                    selectedDateFilter === option.value
                      ? 'bg-teal-100 text-teal-700 font-medium'
                      : 'bg-white text-slate-600 hover:bg-slate-100'
                  )}
                >
                  {option.label}
                </button>
              ))}

              {selectedDateFilter === 'custom' && (
                <div className="flex items-center gap-2 ml-2">
                  <Input
                    type="date"
                    value={customDateRange.from}
                    onChange={(e) => setCustomDateRange(prev => ({ ...prev, from: e.target.value }))}
                    className="h-8 w-36"
                  />
                  <span className="text-slate-500">to</span>
                  <Input
                    type="date"
                    value={customDateRange.to}
                    onChange={(e) => setCustomDateRange(prev => ({ ...prev, to: e.target.value }))}
                    className="h-8 w-36"
                  />
                </div>
              )}

              <div className="flex items-center gap-2 ml-auto">
                <span className="text-sm text-slate-600">Sort by:</span>
                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                    className="appearance-none rounded-md border border-slate-300 bg-white px-3 py-1 text-sm focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500"
                  >
                    <option value="newest">Newest First</option>
                    <option value="oldest">Oldest First</option>
                    <option value="labNo">Lab #</option>
                  </select>
                  <ChevronDown className="absolute right-2 top-1/2 h-3 w-3 -translate-y-1/2 text-slate-400" />
                </div>
              </div>
            </div>

            {selectedReports.size > 0 && (
              <div className="flex items-center justify-between rounded-lg bg-teal-50 px-4 py-2">
                <span className="text-sm font-medium text-teal-700">
                  {selectedReports.size} {selectedReports.size === 1 ? 'report' : 'reports'} selected
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleBulkDelete}
                  className="h-7 px-3 text-red-600 hover:bg-red-50 hover:text-red-700"
                >
                  <Trash2 className="mr-1 h-3 w-3" />
                  Delete Selected
                </Button>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto px-6 py-4">
            {filteredReports.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <Archive className="h-12 w-12 text-slate-400 mb-4" />
                <h3 className="text-lg font-medium text-slate-900 mb-2">No Saved Reports Found</h3>
                <p className="text-slate-600 max-w-sm">
                  {searchQuery || selectedDateFilter !== 'all' || customDateRange.from
                    ? "No reports match your current filters. Try adjusting your search or date range."
                    : "You haven't saved any reports yet. Click the 'Save Report' button to start creating and saving your first report."}
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {selectedReports.size > 0 && filteredReports.length > 1 && (
                  <div className="sticky top-0 z-10 flex items-center rounded-md bg-white/80 px-3 py-2 backdrop-blur-sm">
                    <input
                      type="checkbox"
                      id="select-all"
                      checked={selectedReports.size === filteredReports.length && filteredReports.length > 0}
                      onChange={() => handleSelectAll()}
                      className="mr-2 h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500"
                    />
                    <label htmlFor="select-all" className="text-sm font-medium text-slate-700">
                      Select All ({filteredReports.length} reports)
                    </label>
                  </div>
                )}

                {filteredReports.map(report => (
                  <div key={report.id} className="relative">
                    <ReportCard
                      report={report}
                      onLoad={handleLoadReport}
                      onDuplicate={handleDuplicateReport}
                      onDelete={handleDeleteReport}
                      onDeleteComplete={() => {}}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>

          {showImportToast && (
            <div className="absolute bottom-4 right-4 rounded-lg border border-green-200 bg-green-50 px-4 py-3 shadow-lg">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                <span className="text-sm font-medium text-green-800">Reports imported successfully</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}