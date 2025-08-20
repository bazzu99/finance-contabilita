import React, { useMemo } from 'react'

const flatten = (children, out=[]) => {
  React.Children.forEach(children, (child) => {
    if(!child) return
    if (child.type && child.type.__isSelectItem) {
      out.push({ value: child.props.value, label: child.props.children })
    } else if (child.props && child.props.children) {
      flatten(child.props.children, out)
    }
  })
  return out
}

export function Select({ value, onValueChange, children }){
  const items = useMemo(()=> flatten(children), [children])
  return <div data-role="select">{React.Children.map(children, (c)=>c && React.cloneElement(c, { __items: items, value, onValueChange }))}</div>
}

export function SelectTrigger({ className='', __items=[], value, onValueChange }){
  return (
    <select className={`border rounded-lg px-3 h-10 w-full ${className}`} value={value} onChange={(e)=>onValueChange?.(e.target.value)}>
      {__items.map((it, i) => <option key={i} value={it.value}>{typeof it.label === 'string' ? it.label : (it.value || '')}</option>)}
    </select>
  )
}

export function SelectValue(){ return null }
export function SelectContent({ children }){ return <>{children}</> }
export function SelectGroup({ children }){ return <>{children}</> }
export function SelectItem(props){ return null }
SelectItem.__isSelectItem = true