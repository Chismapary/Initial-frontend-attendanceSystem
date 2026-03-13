export const API_ENDPOINTS = {
  API_BASE: '/api',
  AUTH: {
    LOGIN: '/api/Auth/login',
    LOGOUT: '/api/Auth/logout',
    REFRESH: '/api/Auth/refresh',
  },
  PERSONS: '/api/Persons',
  SCHEDULES: '/api/Schedules',
  ATTENDANCE: '/api/Attendance',
  REPORTS: '/api/Reports',
  SETTINGS: '/api/Settings',
  USERS: '/api/Users',
} as const; // 'as const' previene mutaciones accidentales
