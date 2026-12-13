import axios from 'axios'

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
  timeout: 10000,
})

// Map API field names to the shape the UI components use.
const toFood = (f) => ({
  id: f.id, category: f.category, name: f.name, description: f.description,
  price: Number(f.price), image: f.image_display, veg: f.is_veg,
  available: f.is_available, featured: f.is_featured,
})

/** Loads everything the customer menu needs. A 404 means the table QR is invalid. */
export async function loadCustomerData(slug, token) {
  const [table, restaurant, categories, foods] = await Promise.all([
    http.get(`/tables/resolve/${slug}/${token}/`),
    http.get(`/restaurants/${slug}/`),
    http.get('/categories/', { params: { restaurant: slug } }),
    http.get('/foods/', { params: { restaurant: slug } }),
  ])
  const r = restaurant.data
  return {
    table: { number: table.data.table_number, label: table.data.label },
    restaurant: { name: r.name, slug: r.slug, address: r.address, hours: r.opening_hours, intro: r.intro, taxPercent: Number(r.tax_percent) },
    categories: categories.data.map((c) => ({ id: c.id, name: c.name })),
    foods: foods.data.map(toFood),
  }
}

// ---------- Staff (JWT) API ----------
const BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api'
const AUTH_KEY = 'scan2serve_auth'
// Note: tokens in localStorage are readable by any script on the page (XSS). Acceptable for this
// project; a production hardening step would be httpOnly cookies.
export const tokens = {
  get: () => { try { return JSON.parse(localStorage.getItem(AUTH_KEY)) } catch { return null } },
  set: (t) => localStorage.setItem(AUTH_KEY, JSON.stringify(t)),
  clear: () => localStorage.removeItem(AUTH_KEY),
}

const staff = axios.create({ baseURL: BASE, timeout: 10000 })
staff.interceptors.request.use((cfg) => {
  const t = tokens.get()
  if (t) cfg.headers.Authorization = `Bearer ${t.access}`
  return cfg
})
let refreshing = null
staff.interceptors.response.use((r) => r, async (err) => {
  const orig = err.config
  const t = tokens.get()
  if (err.response?.status === 401 && t?.refresh && !orig._retry) {
    orig._retry = true
    refreshing = refreshing || axios.post(`${BASE}/auth/refresh/`, { refresh: t.refresh })
      .then((r) => tokens.set({ ...t, access: r.data.access, refresh: r.data.refresh || t.refresh })).finally(() => { refreshing = null })
    try { await refreshing; return staff(orig) } catch { tokens.clear(); window.dispatchEvent(new Event('auth:expired')) }
  }
  return Promise.reject(err)
})

export async function login(username, password) {
  const { data } = await axios.post(`${BASE}/auth/login/`, { username, password })
  tokens.set({ access: data.access, refresh: data.refresh })
  return staff.get('/auth/profile/').then((r) => r.data)
}
export function logoutApi() {
  const t = tokens.get()  // read before the caller clears it
  return t?.refresh ? axios.post(`${BASE}/auth/logout/`, { refresh: t.refresh }).catch(() => {}) : Promise.resolve()
}
export const getProfile = () => staff.get('/auth/profile/').then((r) => r.data)

export const tablesApi = {
  list: () => staff.get('/tables/').then((r) => r.data),
  create: (number) => staff.post('/tables/', { number }).then((r) => r.data),
  update: (id, body) => staff.patch(`/tables/${id}/`, body).then((r) => r.data),
  regenerate: (id) => staff.post(`/tables/${id}/regenerate-token/`).then((r) => r.data),
  // The QR endpoint needs the auth header, so fetch the PNG as a blob instead of using <img src>.
  qr: (id) => staff.get(`/tables/${id}/qr/`, { responseType: 'blob' }).then((r) => URL.createObjectURL(r.data)),
}

// ---------- Customer orders ----------
export const createOrder = (payload) => http.post('/orders/', payload).then((r) => r.data)
export const trackOrder = (accessToken) => http.get(`/orders/track/${accessToken}/`).then((r) => r.data)

/** Flattens DRF validation errors ({field: [msg]} or nested) into readable lines. */
export function errorMessages(err) {
  if (!err.response) return ["Can't reach the restaurant. Check your connection and try again."]
  if (err.response.status === 429) return ['Too many orders from this device. Please wait a minute.']
  const out = []
  const walk = (v) => {
    if (typeof v === 'string') out.push(v)
    else if (Array.isArray(v)) v.forEach(walk)
    else if (v && typeof v === 'object') Object.values(v).forEach(walk)
  }
  walk(err.response.data)
  return out.length ? out : ['Something went wrong. Please try again.']
}

// ---------- Admin management ----------
const d = (p) => p.then((r) => r.data)
export const adminApi = {
  summary: () => d(staff.get('/dashboard/summary/')),
  daily: () => d(staff.get('/dashboard/orders/')),
  categories: {
    list: () => d(staff.get('/categories/')),
    create: (body) => d(staff.post('/categories/', body)),
    update: (id, body) => d(staff.patch(`/categories/${id}/`, body)),
    remove: (id) => staff.delete(`/categories/${id}/`),
  },
  foods: {
    list: () => d(staff.get('/foods/')),
    save: (id, form) => d(id ? staff.patch(`/foods/${id}/`, form) : staff.post('/foods/', form)),
    patch: (id, body) => d(staff.patch(`/foods/${id}/`, body)),
    remove: (id) => staff.delete(`/foods/${id}/`),
  },
  orders: {
    list: (params) => d(staff.get('/orders/', { params })),
    setStatus: (id, status) => d(staff.patch(`/orders/${id}/status/`, { status })),
  },
}
