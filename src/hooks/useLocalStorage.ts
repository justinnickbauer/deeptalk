import { useEffect, useState } from 'react'

export const useLocalStorage = <T,>(
  key: string,
  defaultValue: T,
): [T, (value: T | ((current: T) => T)) => void] => {
  const [storedValue, setStoredValue] = useState<T>(() => {
    if (typeof window === 'undefined') {
      return defaultValue
    }

    try {
      const item = window.localStorage.getItem(key)
      if (!item) return defaultValue
      return JSON.parse(item) as T
    } catch (error) {
      console.error('Failed to read localStorage key', key, error)
      return defaultValue
    }
  })

  useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue))
    } catch (error) {
      console.error('Failed to write localStorage key', key, error)
    }
  }, [key, storedValue])

  const setValue = (value: T | ((current: T) => T)) => {
    setStoredValue((current) =>
      typeof value === 'function' ? (value as (current: T) => T)(current) : value,
    )
  }

  return [storedValue, setValue]
}
