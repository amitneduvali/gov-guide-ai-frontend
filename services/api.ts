import { getScopedItem, getCurrentUserId, scopedKey, STORAGE_KEYS, onUserLogout } from '@/lib/userStorage';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000/api';

// Simple in-memory cache for API responses
const apiCache: Record<string, { data: any; expiry: number }> = {};
const CACHE_TTL_MS = 1000 * 60 * 5; // 5 minutes
let lastWarmupAt = 0;
const WARMUP_COOLDOWN_MS = 60_000; // 1 minute

function getCached(key: string) {
  const cached = apiCache[key];
  if (cached && cached.expiry > Date.now()) {
    return cached.data;
  }
  return null;
}

function setCache(key: string, data: any, ttl = CACHE_TTL_MS) {
  apiCache[key] = {
    data,
    expiry: Date.now() + ttl
  };
}

export interface ChatResponse {
  status: string;
  data: {
    response: string;
    profile?: any;
    metadata?: any;
    speech?: {
      text: string;
      audio_url?: string | null;
      status?: string;
    };
  };
}

export const apiService = {
  /**
   * Sends a lightweight background ping to wake a sleeping backend instance (e.g. Render free tier).
   * Throttled so it runs at most once per minute and never throws.
   */
  warmupBackend() {
    if (typeof window === 'undefined') return;
    const now = Date.now();
    if (now - lastWarmupAt < WARMUP_COOLDOWN_MS) return;
    lastWarmupAt = now;
    try {
      const healthUrl = API_BASE_URL.replace(/\/api\/?$/, '/');
      fetch(healthUrl, { method: 'GET', mode: 'no-cors' }).catch(() => {});
    } catch {
      // Ignore background warmup failures
    }
  },

  /**
   * Sends a message to the AI Chatbot backend
   * @param message The user's input message
   * @returns The AI generated response
   */
  async sendMessage(message: string, metadata?: any, signal?: AbortSignal) {
    try {
      let sessionId = 'anonymous_default';
      if (typeof window !== 'undefined') {
        let storedSession = localStorage.getItem(scopedKey(STORAGE_KEYS.session));
        if (!storedSession) {
          storedSession = typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : Math.random().toString(36).substring(2) + Date.now().toString(36);
          localStorage.setItem(scopedKey(STORAGE_KEYS.session), storedSession);
        }
        sessionId = storedSession;
      }

      // Check if JWT token is present, and add Auth header if logged in
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      const token = this.getToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      // Get user profile from localStorage if available
      let userProfile: Record<string, any> | null = null;

      if (typeof window !== 'undefined') {
        const storedProfile = getScopedItem(STORAGE_KEYS.profile);

        if (storedProfile) {
          try {
            const parsed = JSON.parse(storedProfile);

            // Ensure parsed data is actually an object
            const rawProfile =
              parsed && typeof parsed === "object" && !Array.isArray(parsed)
                ? parsed
                : {};

            userProfile = {};

            const keyMap: Record<string, string> = {
              age: "age",
              gender: "gender",
              state: "state",
              occupation: "occupation",
              income: "income",
              category: "category",
              education: "education_level",
            };

            for (const [key, val] of Object.entries(rawProfile)) {
              if (
                val !== undefined &&
                val !== null &&
                String(val).trim() !== "" &&
                String(val).trim().toUpperCase() !== "N/A"
              ) {
                const backendKey = keyMap[key] || key;
                userProfile[backendKey] = val;
              }
            }

            // Don't send an empty object
            if (Object.keys(userProfile).length === 0) {
              userProfile = null;
            }
          } catch (err) {
            console.error("Failed to parse stored profile:", err);
            userProfile = null;
          }
        }
      }
      const payload: Record<string, any> = {
        message,
        session_id: sessionId,
      };

      if (metadata) {
        payload.metadata = metadata;
        if (metadata.language) {
          payload.language = metadata.language;
        }
        if (metadata.is_voice !== undefined) {
          payload.is_voice = metadata.is_voice;
        }
      }

      if (userProfile) {
        payload.profile = userProfile;
      }

      const chatUrl = `${API_BASE_URL}/chat/`;
      console.log('[API Service] Chat request URL:', chatUrl);
      console.log('[API Service] Full request payload:', payload);

      const response = await fetch(chatUrl, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
        signal,
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const result: ChatResponse = await response.json();

      if (result.status === 'success' && result.data && result.data.response) {
        return result.data;
      } else {
        throw new Error('Invalid response format from server');
      }
    } catch (error) {
      // Don't log or rethrow AbortError as a real error — the caller handles it.
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw error;
      }
      console.error('Error sending message:', error);
      throw error; // Rethrow to let the UI handle the error state
    }
  },

  async sendVoiceMessage(transcript: string, synthesizeSpeech = false) {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      const token = this.getToken();
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const response = await fetch(`${API_BASE_URL}/chat/voice`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          transcript,
          synthesize_speech: synthesizeSpeech,
        }),
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const result: ChatResponse = await response.json();
      if (result.status === 'success' && result.data && result.data.response) {
        return result.data;
      }
      throw new Error('Invalid response format from server');
    } catch (error) {
      console.error('Error sending voice message:', error);
      throw error;
    }
  },

  /**
   * Retrieves the stored chat history for the logged-in user
   */
  async getChatHistory() {
    try {
      const token = this.getToken();
      if (!token) {
        return [];
      }

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
      };

      const response = await fetch(`${API_BASE_URL}/chat/history`, {
        method: 'GET',
        headers: headers,
      });

      if (response.status === 401) {
        console.warn('Unauthorized request to getChatHistory - user might not be logged in or token expired');
        if (typeof window !== 'undefined') {
          onUserLogout();
          localStorage.removeItem('token');
          localStorage.removeItem('user');
          window.dispatchEvent(new Event('authUpdated'));
        }
        return [];
      }

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const result = await response.json();
      return result.data || result;
    } catch (error) {
      console.error('Error fetching chat history:', error);
      return [];
    }
  },

  async deleteChatSession(sessionId: string) {
    const token = this.getToken();
    if (!token) {
      console.warn('deleteChatSession skipped because user is not authenticated');
      return false;
    }

    const deleteUrl = `${API_BASE_URL}/chat/history/${encodeURIComponent(sessionId)}`;
    console.log('[API Service] Delete chat request URL:', deleteUrl);

    try {
      const response = await fetch(deleteUrl, {
        method: 'DELETE',
        mode: 'cors',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (!response.ok) {
        const text = await response.text();
        console.error('deleteChatSession failed:', response.status, text);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error deleting chat session:', error);
      return false;
    }
  },

  async generateTitle(query: string) {
    try {
      const response = await fetch(`${API_BASE_URL}/chat/title`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.getToken()}`
        },
        body: JSON.stringify({ query })
      });
      if (!response.ok) return "New Chat";
      const result = await response.json();
      return result.data?.title || "New Chat";
    } catch (error) {
      console.error('Error generating title:', error);
      return "New Chat";
    }
  },

  /**
   * Retrieves the stored JWT token
   */
  getToken() {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('token');
    }
    return null;
  },

  /**
   * Logs in a user
   */
  async login(email: string, password: string, remember_me: boolean = false) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password, remember_me }),
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Login failed');
    }
    return result;
  },

  /**
   * Logs in or registers a user via Google Auth
   */
  async googleLogin(email: string, name: string, uid: string, idToken?: string) {
    const payload: Record<string, any> = { email, name, uid };
    if (idToken) {
      payload.idToken = idToken;
    }
    const response = await fetch(`${API_BASE_URL}/auth/google`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Google authentication failed');
    }
    return result;
  },

  /**
   * Signs up a new user
   */
  async signup(name: string, email: string, password: string) {
    const response = await fetch(`${API_BASE_URL}/auth/signup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, email, password }),
    });

    const result = await response.json();
    if (!response.ok) {
      throw new Error(result.error || 'Signup failed');
    }
    return result;
  },

  /**
   * Retrieves aggregated statistics from the backend
   */
  async getStats() {
    const cacheKey = 'stats';
    const cached = getCached(cacheKey);
    if (cached) return cached;

    try {
      const response = await fetch(`${API_BASE_URL}/stats/`);
      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }
      const result = await response.json();
      if (result.status === 'success' && result.data) {
        setCache(cacheKey, result.data);
        return result.data;
      }
      throw new Error('Invalid response format');
    } catch (error) {
      console.error('Error fetching stats:', error);
      return null;
    }
  },

  /**
   * Logs a search event to the backend
   */
  async logSearch(query: string, category: string = "All") {
    try {
      let sessionId = 'anonymous_default';
      if (typeof window !== 'undefined') {
        const storedSession = localStorage.getItem(scopedKey(STORAGE_KEYS.session));
        if (storedSession) sessionId = storedSession;
      }
      
      const payload = {
        query,
        category,
        recommendation_type: "search",
        session_id: sessionId,
      };

      const response = await fetch(`${API_BASE_URL}/stats/search`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.getToken() ? { 'Authorization': `Bearer ${this.getToken()}` } : {})
        },
        body: JSON.stringify(payload),
      });
      return response.ok;
    } catch (error) {
      console.error('Error logging search:', error);
      return false;
    }
  },

  async submitFeedback(data: {
    query: string;
    response: string;
    rating: number;
    reason?: string;
    comment?: string;
    provider: string;
    language: string;
    voice: boolean;
  }) {
    let sessionId = 'anonymous_default';
    if (typeof window !== 'undefined') {
      const storedSession = localStorage.getItem(scopedKey(STORAGE_KEYS.session));
      if (storedSession) sessionId = storedSession;
    }

    const payload = {
      ...data,
      session_id: sessionId,
    };

    const response = await fetch(`${API_BASE_URL}/feedback/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(this.getToken() ? { 'Authorization': `Bearer ${this.getToken()}` } : {})
      },
      body: JSON.stringify(payload),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message || 'Failed to submit feedback');
    return result;
  },

  async getAdminOverview() {
    const cacheKey = 'admin_overview';
    const cached = getCached(cacheKey);
    if (cached) return cached;

    const response = await fetch(`${API_BASE_URL}/admin/overview`, {
      headers: { 'Authorization': `Bearer ${this.getToken()}` }
    });
    if (!response.ok) throw new Error('Unauthorized');
    const data = (await response.json()).data;
    setCache(cacheKey, data, 1000 * 60); // 1 min cache for admin
    return data;
  },

  async getAdminAIUsage() {
    const response = await fetch(`${API_BASE_URL}/admin/ai-usage`, {
      headers: { 'Authorization': `Bearer ${this.getToken()}` }
    });
    if (!response.ok) throw new Error('Unauthorized');
    return (await response.json()).data;
  },

  async getAdminSearchAnalytics() {
    const response = await fetch(`${API_BASE_URL}/admin/search-analytics`, {
      headers: { 'Authorization': `Bearer ${this.getToken()}` }
    });
    if (!response.ok) throw new Error('Unauthorized');
    return (await response.json()).data;
  },

  async getAdminUsers() {
    const response = await fetch(`${API_BASE_URL}/admin/users`, {
      headers: { 'Authorization': `Bearer ${this.getToken()}` }
    });
    if (!response.ok) {
      console.error("getAdminUsers failed with status", response.status);
      throw new Error(`Error ${response.status}`);
    }
    return (await response.json()).data;
  },

  async getAdminFeedback() {
    const response = await fetch(`${API_BASE_URL}/admin/feedback`, {
      headers: { 'Authorization': `Bearer ${this.getToken()}` }
    });
    if (!response.ok) throw new Error('Unauthorized');
    return (await response.json()).data;
  },

  async getFeatures() {
    const cacheKey = 'features';
    const cached = getCached(cacheKey);
    if (cached) return cached;

    try {
      const response = await fetch(`${API_BASE_URL}/admin/config/features`);
      if (!response.ok) return {};
      const data = (await response.json()).data || {};
      setCache(cacheKey, data);
      return data;
    } catch (error) {
      console.warn("Failed to fetch features from backend:", error);
      return {};
    }
  },

  async updateFeatures(features: Record<string, boolean>) {
    const cacheKey = 'features';
    const response = await fetch(`${API_BASE_URL}/admin/config/features`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.getToken()}`
      },
      body: JSON.stringify(features)
    });
    if (!response.ok) throw new Error('Failed to update features');
    const result = await response.json();
    
    // Invalidate or update cache
    setCache(cacheKey, features);
    return result;
  }
};
