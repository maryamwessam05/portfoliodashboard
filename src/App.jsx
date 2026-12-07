import { useEffect, useState } from 'react'
import { createBrowserRouter, RouterProvider, useParams } from 'react-router-dom'
import { supabase } from './lib/supabase'
import Shell from './components/Shell'
import { ToastProvider } from './components/ui'
import Login from './pages/Login'
import Overview from './pages/Overview'
import Projects from './pages/Projects'
import ProjectEditor from './pages/ProjectEditor'
import Categories from './pages/Categories'
import Messages from './pages/Messages'
import Placeholder from './pages/Placeholder'
import Tools from './pages/Tools'
import Services from './pages/Services'
import Journal, { PostEditor } from './pages/Journal'
import Testimonials from './pages/Testimonials'
import Settings from './pages/Settings'
import Activity from './pages/Activity'
import './styles/sizing.css'

function AuthGate() {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => data.subscription.unsubscribe()
  }, [])

  if (session === undefined) return <div className="loading-line">Loading…</div>
  if (!session) return <Login />
  return (
    <ToastProvider>
      <Shell user={session.user} />
    </ToastProvider>
  )
}

function EditRoute() {
  const { id } = useParams()
  return <ProjectEditor key={id} />
}

function PostRoute() {
  const { id } = useParams()
  return <PostEditor key={id} />
}

const router = createBrowserRouter([
  {
    element: <AuthGate />,
    children: [
      { index: true, element: <Overview /> },
      { path: 'projects', element: <Projects /> },
      { path: 'projects/new', element: <ProjectEditor key="new" /> },
      { path: 'projects/:id', element: <EditRoute /> },
      { path: 'categories', element: <Categories /> },
      { path: 'messages', element: <Messages /> },
      { path: 'tools', element: <Tools /> },
      { path: 'services', element: <Services /> },
      { path: 'journal', element: <Journal /> },
      { path: 'journal/new', element: <PostEditor key="new" /> },
      { path: 'journal/:id', element: <PostRoute /> },
      { path: 'testimonials', element: <Testimonials /> },
      { path: 'settings', element: <Settings /> },
      { path: 'activity', element: <Activity /> },
      { path: '*', element: <Placeholder title="Not found" missing /> },
    ],
  },
])

export default function App() {
  return <RouterProvider router={router} />
}

