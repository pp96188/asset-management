import axios from 'axios'

const api = axios.create({
  baseURL: '/api/v1',
  timeout: 10000,
})

// 请求拦截器
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  }
)

// 响应拦截器
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(error)
  }
)

// ========== 用户 API ==========
export const userApi = {
  login: (data: { username: string; password: string }) =>
    api.post('/users/login', data),
  
  getMe: () => api.get('/users/me'),
  
  getUsers: (params?: { page?: number; page_size?: number; username?: string }) =>
    api.get('/users/', { params }),
  
  getUser: (id: number) => api.get(`/users/${id}`),
  
  createUser: (data: any) => api.post('/users/', data),
  
  updateUser: (id: number, data: any) => api.put(`/users/${id}`, data),
  
  deleteUser: (id: number) => api.delete(`/users/${id}`),
}

// ========== 部门 API ==========
export const departmentApi = {
  getDepartments: () => api.get('/users/departments/list'),
  
  createDepartment: (data: any) => api.post('/users/departments/', data),
  
  updateDepartment: (id: number, data: any) => api.put(`/users/departments/${id}`, data),
  
  deleteDepartment: (id: number) => api.delete(`/users/departments/${id}`),
}

// ========== 资产 API ==========
export const assetApi = {
  getAssets: (params?: any) => api.get('/assets/', { params }),
  
  getAsset: (id: number) => api.get(`/assets/${id}`),
  
  createAsset: (data: any) => api.post('/assets/', data),
  
  updateAsset: (id: number, data: any) => api.put(`/assets/${id}`, data),
  
  deleteAsset: (id: number) => api.delete(`/assets/${id}`),
  
  getStats: () => api.get('/assets/stats/overview'),
  
  getStatsByDepartment: () => api.get('/assets/stats/by-department'),

  // 领用归还
  distribute: (assetId: number, data: any) => api.post(`/assets/${assetId}/distribute`, data),
  
  returnAsset: (assetId: number, data?: any) => api.post(`/assets/${assetId}/return`, data || {}),
  
  getMyAssets: () => api.get('/assets/my/assets'),
}

// ========== 分类 API ==========
export const categoryApi = {
  getCategories: () => api.get('/assets/categories/list'),
  
  createCategory: (data: any) => api.post('/assets/categories/', data),
  
  updateCategory: (id: number, data: any) => api.put(`/assets/categories/${id}`, data),
  
  deleteCategory: (id: number) => api.delete(`/assets/categories/${id}`),
}

// ========== 记录 API ==========
export const recordApi = {
  getAssetRecords: (assetId: number) => api.get(`/assets/${assetId}/records/`),
  
  createRecord: (data: any) => api.post('/assets/records/', data),
  
  getMaintenanceRecords: (assetId: number) => api.get(`/assets/${assetId}/maintenance/`),
  
  createMaintenanceRecord: (data: any) => api.post('/assets/maintenance/', data),
}

export default api
