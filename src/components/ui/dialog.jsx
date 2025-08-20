import React from 'react'
export function Dialog({ open, onOpenChange, children }){
  if(!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="fixed inset-0 bg-black/40" onClick={()=>onOpenChange?.(false)}></div>
      <div className="relative z-10 w-[92vw] max-w-md">{children}</div>
    </div>
  )
}
export function DialogContent({ children }){
  return <div className="bg-white rounded-2xl shadow-xl p-4">{children}</div>
}
export function DialogHeader({ children }){ return <div className="mb-2">{children}</div> }
export function DialogFooter({ children }){ return <div className="mt-4 flex justify-end gap-2">{children}</div> }
export function DialogTitle(props){ return <h3 {...props} className="text-lg font-semibold">{props.children}</h3> }