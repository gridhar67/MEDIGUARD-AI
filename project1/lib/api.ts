export type User = { user_id: number; email: string; is_active: boolean }
export type LoginResponse = { access_token: string; token_type: string; user_id: number; email: string }
export type Medicine = { id: number; name: string; category: string; unit: string }
export type Hospital = { id: number; name: string; hospital_type: string; district: string; address: string }
export type Inventory = { id: number; hospital: string; medicine: string; quantity: number; daily_consumption: number; minimum_stock: number; expiry_date: string | null }
export type Risk = { inventory_id: number; hospital: string; medicine: string; available_quantity: number; daily_consumption: number; days_remaining: number | null; expected_stockout_date: string | null; supplier_lead_time_days: number; risk_level: string; recommendation: string; expiry_status: string }
export type Analysis = { total_medicines_analysed: number; analysis: Risk[] }
export type Recommendation = { inventory_id: number; hospital: string; medicine: string; current_stock: number; daily_consumption: number; target_stock_30_days: number; recommended_order_quantity: number; days_remaining: number; urgency: string; reason: string; approval_required: boolean }
export type Reorders = { total_reorder_recommendations: number; recommendations: Recommendation[]; message: string }
export type AnalyticsData = { analytics_summary: { total_hospitals: number; total_medicines: number; total_inventory_records: number; critical_stock_items: number; high_risk_items: number; medium_risk_items: number; low_risk_items: number; expired_medicines: number }; hospital_wise_analytics: { hospital_id: number; hospital_name: string; hospital_type: string; district: string; total_inventory_items: number; total_stock_quantity: number; low_stock_items: number }[] }

export const configured = Boolean(process.env.NEXT_PUBLIC_API_URL)
export class ApiError extends Error { constructor(message: string, public status?: number) { super(message) } }
export async function api<T>(path: string, options: { token?: string; method?: 'GET' | 'POST'; body?: unknown } = {}): Promise<T> {
  const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '')
  if (!base) throw new ApiError('Backend URL is not configured. Set NEXT_PUBLIC_API_URL to your FastAPI server.')
  let url: URL
  try { url = new URL(base + path) } catch { throw new ApiError('NEXT_PUBLIC_API_URL must be a valid URL.') }
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname))) throw new ApiError('Use HTTPS for your backend URL (HTTP is allowed only for localhost).')
  let response: Response
  try {
    response = await fetch(url, { method: options.method || 'GET', headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}) }, ...(options.body ? { body: JSON.stringify(options.body) } : {}), cache: 'no-store' })
  } catch { throw new ApiError('Unable to reach the backend. Check its URL, availability and CORS settings.') }
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const detail = data?.detail
    throw new ApiError(typeof detail === 'string' ? detail : Array.isArray(detail) ? detail.map((x: { msg?: string }) => x.msg).join(', ') : `Request failed (${response.status}).`, response.status)
  }
  return data as T
}
