import { compareFunds, simulateSip } from './history';

const API_BASE_URL = process.env.REACT_APP_API_URL || './api';

class ApiService {
  constructor() {
    this.baseURL = API_BASE_URL;
    this.timeout = parseInt(process.env.REACT_APP_API_TIMEOUT) || 30000;
  }

  async makeRequest(endpoint) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeout);
    try {
      const response = await fetch(this.baseURL + endpoint, { signal: controller.signal });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || 'Market data unavailable. Please try again.');
      }
      return await response.json();
    } finally {
      clearTimeout(timer);
    }
  }

  async searchFunds(searchTerm = '', limit = 50) {
    const params = new URLSearchParams();
    if (searchTerm) params.append('search', searchTerm);
    if (limit) params.append('limit', limit.toString());
    
    const queryString = params.toString();
    const endpoint = `/funds${queryString ? `?${queryString}` : ''}`;
    
    const response = await this.makeRequest(endpoint);
    return response.data || response;
  }

  getFundNav(code) {
    return this.makeRequest('/funds/' + code + '/nav');
  }

  async compareFundsWithIndex(params) {
    const [left, right, index] = await Promise.all([
      this.getFundNav(params.currentFundCode),
      this.getFundNav(params.comparisonFundCode),
      this.makeRequest('/indices/' + params.benchmarkIndex + '/history').catch(() => null)
    ]);
    return compareFunds(left, right, index?.data, params);
  }

  async calculateSip(funds, amount, months, start) {
    const history = await Promise.all(funds.map(fund => this.getFundNav(fund.schemeCode)));
    return simulateSip(funds, history, amount, months, start);
  }
}

// Export singleton instance
export const apiService = new ApiService();
export default apiService;