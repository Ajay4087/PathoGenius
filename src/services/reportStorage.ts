import type { SavedReportRecord } from '../types/report.types.ts'
import { toSavedReport } from '../utils/reportIO.ts'

const STORAGE_KEY = 'pathogenius-reports'

function generateId(): string {
  return `report_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`
}

function todayIso(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

export function getAllReports(): SavedReportRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const reports = JSON.parse(raw) as SavedReportRecord[]
    return reports.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  } catch (error) {
    console.error('Error reading reports from localStorage:', error)
    return []
  }
}

export function saveReport(patient: any, tests: any, printSettings: any, updateExisting?: SavedReportRecord): SavedReportRecord {
  try {
    const saved = toSavedReport(patient, tests, printSettings)
    const now = new Date().toISOString()

    let existingReports = getAllReports()

    if (updateExisting) {
      existingReports = existingReports.filter(r => r.id !== updateExisting.id)
    }

    const reportRecord: SavedReportRecord = {
      ...saved,
      id: updateExisting?.id ?? generateId(),
      createdAt: updateExisting?.createdAt ?? now,
      updatedAt: now,
    }

    existingReports.push(reportRecord)
    existingReports.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())

    localStorage.setItem(STORAGE_KEY, JSON.stringify(existingReports))

    return reportRecord
  } catch (error) {
    console.error('Error saving report to localStorage:', error)
    throw error
  }
}

export function getReportById(id: string): SavedReportRecord | null {
  try {
    const reports = getAllReports()
    return reports.find(r => r.id === id) || null
  } catch (error) {
    console.error('Error getting report by ID:', error)
    return null
  }
}

export function deleteReport(id: string): boolean {
  try {
    let reports = getAllReports()
    reports = reports.filter(r => r.id !== id)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports))
    return true
  } catch (error) {
    console.error('Error deleting report:', error)
    return false
  }
}

export function bulkDeleteReports(ids: string[]): boolean {
  try {
    let reports = getAllReports()
    reports = reports.filter(r => !ids.includes(r.id))
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reports))
    return true
  } catch (error) {
    console.error('Error bulk deleting reports:', error)
    return false
  }
}

export function restoreReport(report: SavedReportRecord): SavedReportRecord {
  const existing = getReportById(report.id)
  if (existing) {
    return saveReport(report.patient, report.tests, report.printSettings, existing)
  }
  return saveReport(report.patient, report.tests, report.printSettings)
}

export function exportAllReports(): string {
  const reports = getAllReports()
  return JSON.stringify(reports, null, 2)
}

export function importReports(json: string): boolean {
  try {
    const reports = JSON.parse(json) as SavedReportRecord[]
    if (!Array.isArray(reports)) return false

    const validatedReports = reports.filter(r =>
      r.id && r.createdAt && r.updatedAt && r.patient && r.tests && r.printSettings
    )

    localStorage.setItem(STORAGE_KEY, JSON.stringify(validatedReports))
    return true
  } catch (error) {
    console.error('Error importing reports:', error)
    return false
  }
}

export function clearAllReports(): boolean {
  try {
    localStorage.removeItem(STORAGE_KEY)
    return true
  } catch (error) {
    console.error('Error clearing reports:', error)
    return false
  }
}