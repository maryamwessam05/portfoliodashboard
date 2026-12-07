import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'

const subscribers = new Map()
let channel = null

function ensureChannel() {
  if (channel) return
  channel = supabase.channel('dashboard-live')
  const tables = [
    'projects', 'project_categories', 'project_images', 'project_tools', 'categories', 'tools',
    'testimonials', 'contact_messages', 'activity_log', 'site_settings', 'posts', 'services', 'content',
  ]
  tables.forEach((table) =>
    channel.on('postgres_changes', { event: '*', schema: 'public', table }, () =>
      subscribers.get(table)?.forEach((fn) => fn()),
    ),
  )
  channel.subscribe()
}

export function useLive(loader, tables, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: null })
  const loaderRef = useRef(loader)
  loaderRef.current = loader

  const reload = useCallback(() => {
    return loaderRef.current()
      .then((data) => setState({ data, loading: false, error: null }))
      .catch((error) => {
        console.error(error)
        setState((s) => ({ ...s, loading: false, error }))
      })
  }, [])

  useEffect(() => {
    setState((s) => ({ ...s, loading: true }))
    reload()
    ensureChannel()
    let t = null
    const fn = () => {
      clearTimeout(t)
      t = setTimeout(reload, 200)
    }
    tables.forEach((tb) => {
      if (!subscribers.has(tb)) subscribers.set(tb, new Set())
      subscribers.get(tb).add(fn)
    })
    return () => {
      clearTimeout(t)
      tables.forEach((tb) => subscribers.get(tb)?.delete(fn))
    }
  }, deps)

  return { ...state, reload }
}
