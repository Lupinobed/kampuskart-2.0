// Safe localStorage utilities with error handling

export const safeLocalStorage = {
  getItem(key, defaultValue = null) {
    try {
      const item = localStorage.getItem(key);
      return item ? JSON.parse(item) : defaultValue;
    } catch (error) {
      console.warn(`Error reading localStorage key "${key}":`, error);
      return defaultValue;
    }
  },

  setItem(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.warn(`Error setting localStorage key "${key}":`, error);
      return false;
    }
  },

  removeItem(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.warn(`Error removing localStorage key "${key}":`, error);
      return false;
    }
  },

  clear() {
    try {
      localStorage.clear();
      return true;
    } catch (error) {
      console.warn('Error clearing localStorage:', error);
      return false;
    }
  },
};

// Convenience functions for common patterns
export const getVisitedStores = () => safeLocalStorage.getItem("sm_visited_stores", []);
export const setVisitedStores = (stores) => safeLocalStorage.setItem("sm_visited_stores", stores);
export const getReports = () => safeLocalStorage.getItem("sm_reports", []);
export const setReports = (reports) => safeLocalStorage.setItem("sm_reports", reports);
export const getViews = (userId) => safeLocalStorage.getItem(`sm_views_${userId}`, {});
export const setViews = (userId, views) => safeLocalStorage.setItem(`sm_views_${userId}`, views);
export const getOutOfStock = (userId) => safeLocalStorage.getItem(`oos_${userId}`, {});
export const setOutOfStock = (userId, oos) => safeLocalStorage.setItem(`oos_${userId}`, oos);
export const getWhatsAppClicks = (userId) => safeLocalStorage.getItem(`sm_whatsapp_clicks_${userId}`, {});
export const setWhatsAppClicks = (userId, clicks) => safeLocalStorage.setItem(`sm_whatsapp_clicks_${userId}`, clicks);
