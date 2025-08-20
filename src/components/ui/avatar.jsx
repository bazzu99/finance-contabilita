import React from 'react'
export function Avatar({ className='', children }){
  return <div className={`inline-flex items-center justify-center rounded-full bg-slate-200 ${className}`}>{children}</div>
}
export function AvatarImage(props){ return <img {...props} alt={props.alt||''} className="w-full h-full object-cover rounded-full" /> }
export function AvatarFallback({ children }){ return <span>{children}</span> }