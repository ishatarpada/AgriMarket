import { useEffect, useId, useRef } from 'react'

export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onClose,
}) {
  const dialogRef = useRef(null)
  const titleId = useId()

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      dialog.showModal()
    } else if (!open && dialog.open) {
      dialog.close()
    }
  }, [open])

  const handleClose = () => {
    const dialog = dialogRef.current
    if (!dialog) return
    const result = dialog.returnValue
    dialog.returnValue = ''
    if (result === 'confirm') {
      onConfirm?.()
    }
    onClose?.()
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      className="m-auto w-full max-w-md rounded-2xl border border-[#E7E0D3] bg-[#FAF7F2] p-6 shadow-2xl"
    >
      <h1 id={titleId} className="font-display text-xl font-bold text-[#153326]">
        {title}
      </h1>
      <p className="mt-2 text-sm text-[#4B554E]">{message}</p>
      <form method="dialog" className="mt-6 flex justify-end gap-3">
        <button
          type="submit"
          value="cancel"
          autoFocus
          className="rounded-full border border-[#DFD6C7] bg-white px-4 py-2 text-sm font-medium text-[#344038] hover:bg-[#EFE9DD]"
        >
          {cancelLabel}
        </button>
        <button
          type="submit"
          value="confirm"
          className={`rounded-full px-5 py-2 text-sm font-semibold text-white ${
            destructive
              ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
              : 'bg-[#153326] hover:bg-[#1F4D3A]'
          }`}
        >
          {confirmLabel}
        </button>
      </form>
    </dialog>
  )
}
