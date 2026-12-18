import { saveReport as storageSaveReport, getReportById, restoreReport } from '../services/reportStorage.ts'

export function saveReportToStorage(patient: any, tests: any, printSettings: any): any {
  return storageSaveReport(patient, tests, printSettings)
}

export function loadReportFromStorage(id: string): any {
  return getReportById(id)
}

export function restoreReportToStorage(report: any): any {
  return restoreReport(report)
}