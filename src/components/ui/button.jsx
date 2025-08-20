import React from 'react'
const variants = {
  default: 'bg-indigo-600 hover:bg-indigo-700 text-white',
  secondary: 'bg-slate-100 hover:bg-slate-200 text-slate-900',
  outline: 'border border-slate-300 hover:bg-slate-50',
  destructive: 'bg-rose-600 hover:bg-rose-700 text-white',
  ghost: 'text-slate-700 hover:bg-slate-100',
}
const sizes = { sm: 'h-8 px-3 text-sm', md: 'h-10 px-4', lg: 'h-12 px-5' }
export function Button({ variant='default', size='md', className='', ...props }){
  return <button {...props} className={`rounded-lg ${variants[variant]||variants.default} ${sizes[size]||sizes.md} ${className}`}/>
}