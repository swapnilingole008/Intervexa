// Spring Boot REST API Client for Intervexa AI
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'
const TOKEN_KEY = 'iv_auth_token'

export const getAuthToken = () => localStorage.getItem(TOKEN_KEY)
export const setAuthToken = (token) => {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

const req = async (path, opts = {}) => {
  const token = getAuthToken()
  const headers = {
    ...(opts.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(opts.headers || {}),
  }

  const res = await fetch(`${BASE}${path}`, {
    ...opts,
    headers,
  })

  if (!res.ok) {
    let message = `Request failed with status ${res.status}`
    let errData = {}
    try {
      errData = await res.json()
      message = errData.message || errData.error || message
    } catch {
      // ignore non-JSON body
    }
    // Only clear JWT on genuine expired/missing session 401s — NOT on wrong current password or wrong OTP!
    if (res.status === 401 && /authentication required|invalid.*token|expired.*token/i.test(message)) {
      setAuthToken(null)
    }
    const err = new Error(message)
    err.status = res.status
    err.code = errData.code
    err.data = errData
    throw err
  }

  const text = await res.text()
  return text ? JSON.parse(text) : null
}

export const api = {
  // Public Landing
  getPublicLanding: () => req('/public/landing'),

  // Auth & SMTP OTP
  signup: (payload) => req('/auth/signup', { method: 'POST', body: JSON.stringify(payload) }),
  verifySignupOtp: (payload) => req('/auth/verify-signup-otp', { method: 'POST', body: JSON.stringify(payload) }),
  resendOtp: (payload) => req('/auth/resend-otp', { method: 'POST', body: JSON.stringify(payload) }),
  signin: (payload) => req('/auth/signin', { method: 'POST', body: JSON.stringify(payload) }),
  sendLoginOtp: (payload) => req('/auth/login-otp/send', { method: 'POST', body: JSON.stringify(payload) }),
  verifyLoginOtp: (payload) => req('/auth/login-otp/verify', { method: 'POST', body: JSON.stringify(payload) }),
  forgotPassword: (payload) => req('/auth/forgot-password', { method: 'POST', body: JSON.stringify(payload) }),
  sendForgotPasswordOtp: (email) => req('/auth/forgot-password/send-otp', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPasswordWithOtp: (payload) => req('/auth/forgot-password/reset', { method: 'POST', body: JSON.stringify(payload) }),
  signout: () => req('/auth/signout', { method: 'POST' }),
  me: () => req('/auth/me'),

  // Dashboard & Notifications & Copilot
  getDashboard: () => req('/dashboard'),
  markAllNotificationsRead: () => req('/notifications/read-all', { method: 'POST' }),
  askAssistant: (message) => req('/assistant', { method: 'POST', body: JSON.stringify({ message }) }),

  // Mock Interviews & Resume & Companies
  getCompanies: () => req('/companies'),
  getCompanyPrep: (company) => req(`/companies/${encodeURIComponent(company)}/prep`),
  uploadResume: (file) => {
    const f = new FormData()
    f.append('file', file)
    return req('/resume', { method: 'POST', body: f })
  },
  startInterview: (cfg) => req('/interviews/start', { method: 'POST', body: JSON.stringify(cfg) }),
  getInterviewSession: (sessionId) => req(`/interviews/${sessionId}`),
  submitInterviewAnswer: (sessionId, payload) =>
    req(`/interviews/${sessionId}/answer`, { method: 'POST', body: JSON.stringify(payload) }),
  sendLiveInterviewTurn: (sessionId, payload) =>
    req(`/interviews/${sessionId}/chat`, { method: 'POST', body: JSON.stringify(payload) }),
  completeInterviewSession: (sessionId) =>
    req(`/interviews/${sessionId}/complete`, { method: 'POST' }),
  getInterviewReport: (sessionId) => req(`/interviews/${sessionId}/report`),
  getInterviewHistory: () => req('/interviews/history'),

  // Coding Practice
  getCodingMeta: () => req('/coding/meta'),
  getCodingProblems: ({
    search = '',
    difficulty = 'All',
    topic = 'All',
    company = 'All',
    status = 'All',
    bookmarksOnly = false,
    sortBy = 'id',
    sortOrder = 'asc',
    page = 1,
    pageSize = 10,
  } = {}) =>
    req(
      `/coding/problems?search=${encodeURIComponent(search)}&difficulty=${encodeURIComponent(
        difficulty
      )}&topic=${encodeURIComponent(topic)}&company=${encodeURIComponent(
        company
      )}&status=${encodeURIComponent(status)}&bookmarksOnly=${bookmarksOnly}&sortBy=${encodeURIComponent(
        sortBy
      )}&sortOrder=${encodeURIComponent(sortOrder)}&page=${page}&size=${pageSize}&pageSize=${pageSize}`
    ),
  getCodingProblemById: (id) => req(`/coding/problems/${id}`),
  toggleProblemBookmark: (id) => req(`/coding/problems/${id}/bookmark`, { method: 'POST' }),
  saveProblemCode: (id, language, code) =>
    req(`/coding/problems/${id}/code`, { method: 'PUT', body: JSON.stringify({ language, code }) }),
  runCode: (payload) => req('/coding/run', { method: 'POST', body: JSON.stringify(payload) }),
  submitCode: (payload) => req('/coding/submit', { method: 'POST', body: JSON.stringify(payload) }),
  getCodingSubmissions: () => req('/coding/submissions'),
  getDailyChallenge: () => req('/coding/daily'),
  getCodingStatistics: () => req('/coding/statistics'),
  getTopicProgress: () => req('/coding/topics'),
  getCodingRecommendations: () => req('/coding/recommendations'),
  getCodingAiActions: () => req('/coding/assistant/actions'),
  askCodingAssistant: (payload) =>
    req('/coding/assistant', { method: 'POST', body: JSON.stringify(payload) }),

  // Contests
  getContests: () => req('/contests'),
  registerContest: (slug) => req(`/contests/${encodeURIComponent(slug)}/register`, { method: 'POST' }),
  getContestLeaderboard: () => req('/contests/leaderboard'),

  // Profile & Account Settings
  getProfile: (year = 2026) => req(`/profile?year=${year}`),
  updateProfile: (profile) => req('/profile', { method: 'PUT', body: JSON.stringify(profile) }),
  getContributionHeatmap: (year = 2026) => req(`/profile/heatmap?year=${year}`),
  verifyCurrentPassword: (currentPassword) =>
    req('/profile/verify-password', { method: 'POST', body: JSON.stringify({ currentPassword }) }),
  changePassword: (payload) =>
    req('/profile/change-password', { method: 'POST', body: JSON.stringify(payload) }),

  // Performance Analytics
  getPerformance: () => req('/performance'),

  // Learning Path
  getLearningPath: () => req('/learning-path'),
  enrollTrack: (slug) => req(`/learning-path/tracks/${encodeURIComponent(slug)}/enroll`, { method: 'POST' }),
  toggleMilestone: (id) => req(`/learning-path/milestones/${id}/toggle`, { method: 'PATCH' }),
}
