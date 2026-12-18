import { useEffect, useState } from 'react'
import { cn } from '../../utils/classNames.ts'

interface DeleteConfirmToastProps {
  isVisible: boolean
  onConfirm: () => void
  onCancel: () => void
  message?: string
}

export function DeleteConfirmToast({ isVisible, onConfirm, onCancel, message }: DeleteConfirmToastProps) {
  const [isVisibleState, setIsVisibleState] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  useEffect(() => {
    if (isVisible) {
      setIsVisibleState(true)
    }
  }, [isVisible])

  const handleConfirm = async () => {
    setIsProcessing(true)
    await onConfirm()
    setIsProcessing(false)
    handleClose()
  }

  const handleClose = () => {
    setIsVisibleState(false)
    setTimeout(() => {
      onCancel()
    }, 200)
  }

  if (!isVisibleState) return null

  return (
    <div className="fixed bottom-4 left-4 z-50 animate-in fade-in slide-in-from-bottom-5 duration-200">
      <div className={cn(
        'rounded-lg border border-red-200 bg-white p-4 shadow-lg',
        'flex items-center gap-3',
        'backdrop-blur-sm'
      )}>        <div className="flex-1">
          <p className="text-sm font-medium text-slate-900">
            {message || 'Delete this report?'}
          </p>
          <p className="text-xs text-slate-600 mt-1">
            This action cannot be undone.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleClose}
            disabled={isProcessing}
            className="px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-700 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleConfirm}
            disabled={isProcessing}
            className="px-3 py-1.5 text-xs font-medium bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors disabled:opacity-50"
          >
            {isProcessing ? 'Deleting...' : 'Delete'}
          </button>
        </div>
      </div>
    </div>
  )
}