import React from 'react'
export function Label({ className='', children }){
  return <label className={`block text-sm text-slate-600 mb-1 ${className}`}>{children}</label>
}