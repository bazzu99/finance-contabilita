import React from 'react'
export function Input(props){
  const { className = '', ...rest } = props
  return <input {...rest} className={`border rounded-lg px-3 h-10 w-full focus:outline-none focus:ring focus:ring-indigo-200 ${className}`} />
}