const defaultApiBase = import.meta.env.DEV
  ? "http://localhost:5000"
  : "https://tplauctionbackend.onrender.com"

export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || defaultApiBase).replace(/\/+$/, "")
export const AUCTION_YEAR = 2026

export function backendAssetUrl(path) {
  return /^https?:\/\//i.test(path) ? path : `${API_BASE_URL}/${path.replace(/^\/+/, "")}`
}
