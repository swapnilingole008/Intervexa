import { useEffect, useState } from 'react'
import WelcomeBanner from '../components/WelcomeBanner.jsx'
import ReadinessCard from '../components/ReadinessCard.jsx'
import StatCard from '../components/StatCard.jsx'
import PerformanceChart from '../components/PerformanceChart.jsx'
import RecommendedPractice from '../components/RecommendedPractice.jsx'
import AIAssistant from '../components/AIAssistant.jsx'
import RecentActivity from '../components/RecentActivity.jsx'
import { api } from '../data/api.js'

export default function Dashboard() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    api
      .getDashboard()
      .then((res) => setData(res))
      .catch((err) => setError(err.message || 'Failed to load dashboard data'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-purple-500 border-t-transparent" />
          <p className="text-xs text-slate-400">Loading your dashboard from backend...</p>
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="card mx-auto mt-10 max-w-lg rounded-3xl p-6 text-center">
        <p className="text-sm font-bold text-rose-400">{error || 'Unable to load dashboard'}</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 gap-5 pb-8 lg:grid-cols-12">
      {/* Hero Section: Welcome Banner (9 cols) + Readiness Score Gauge (3 cols) */}
      <div className="lg:col-span-8 xl:col-span-9">
        <WelcomeBanner readinessScore={data.readinessScore} readinessDelta={data.readinessDelta} />
      </div>
      <div className="lg:col-span-4 xl:col-span-3">
        <ReadinessCard score={data.readinessScore} delta={data.readinessDelta} />
      </div>

      {/* Stats Cards Row: 4 equal responsive cards */}
      <div className="lg:col-span-12">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {(data.stats || []).map((s, i) => (
            <StatCard key={s.label} stat={s} index={i} />
          ))}
        </div>
      </div>

      {/* Bottom Main Content & AI Assistant */}
      <div className="flex flex-col gap-5 lg:col-span-12 xl:col-span-9">
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          <div className="md:col-span-7">
            <PerformanceChart performanceData={data.performanceData} skills={data.skills} />
          </div>
          <div className="md:col-span-5">
            <RecommendedPractice item={data.recommendedPractice} />
          </div>
        </div>

        <div className="w-full">
          <RecentActivity activities={data.recentActivities || []} />
        </div>
      </div>

      {/* AI Interview Coach / Assistant Column (Sticky so only chat scrolls internally) */}
      <div className="lg:col-span-12 xl:col-span-3 xl:sticky xl:top-20 xl:self-start">
        <AIAssistant suggestions={data.assistantSuggestions || []} />
      </div>
    </div>
  )
}
