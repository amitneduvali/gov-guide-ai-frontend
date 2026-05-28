const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:5000/api';

export interface ChatResponse {
  status: string;
  data: {
    response: string;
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
        let storedSession = localStorage.getItem('govguide_session');
        if (!storedSession) {
          storedSession = typeof crypto !== 'undefined' && crypto.randomUUID
            ? crypto.randomUUID()
            : Math.random().toString(36).substring(2) + Date.now().toString(36);
          localStorage.setItem('govguide_session', storedSession);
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

      const response = await fetch(`${API_BASE_URL}/chat/`, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({ 
          message,
          session_id: sessionId
        }),
      });

      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }

      const result: ChatResponse = await response.json();
      
      if (result.status === 'success' && result.data && result.data.response) {
        return result.data.response;
      } else {
        throw new Error('Invalid response format from server');
      }
    } catch (error) {
      console.error('Error sending message:', error);
      throw error; // Rethrow to let the UI handle the error state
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
  async login(email: string, password: string) {
    const response = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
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
