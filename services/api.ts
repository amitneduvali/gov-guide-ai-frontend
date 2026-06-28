import { getScopedItem, getCurrentUserId, STORAGE_KEYS } from '@/lib/userStorage';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000/api';

function scopedKey(baseKey: string): string {
  const uid = typeof window !== 'undefined' ? getCurrentUserId() : 'anonymous';
  return `${baseKey}__${uid}`;
}

export interface ChatResponse {
  status: string;
  data: {
    response: string;
    profile?: any;
    speech?: {
      text: string;
      audio_url?: string | null;
      status?: string;
    };
  };
}

export const apiService = {
  /**
   * Sends a message to the AI Chatbot backend
   * @param message The user's input message
   * @returns The AI generated response
   */
  async sendMessage(message: string) {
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
      let userProfile: any = null;
      if (typeof window !== 'undefined') {
        const storedProfile = getScopedItem(STORAGE_KEYS.profile);
        if (storedProfile) {
          try {
            const rawProfile = JSON.parse(storedProfile);
            userProfile = {};
            const keyMap: Record<string, string> = {
              "age": "age",
              "gender": "gender",
              "state": "state",
              "occupation": "occupation",
              "income": "income",
              "category": "category",
              "education": "education_level"
            };
            for (const [key, val] of Object.entries(rawProfile)) {
              if (val !== undefined && val !== null && String(val).trim() !== "" && String(val).trim().toUpperCase() !== "N/A") {
                const backendKey = keyMap[key] || key;
                userProfile[backendKey] = val;
              }
            }
          } catch (e) {
            console.error('Error parsing user profile from localStorage', e);
          }
        }
      }

      const response = await fetch(`${API_BASE_URL}/chat/`, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ 
          message,
          session_id: sessionId,
          profile: userProfile
        }),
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
        return [];
      }

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const result = await response.json();
      if (result.status === 'success' && Array.isArray(result.data)) {
        return result.data;
      } else {
        throw new Error('Invalid history format from server');
      }
    } catch (error) {
      console.error('Error fetching chat history:', error);
      return [];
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
  }
};
