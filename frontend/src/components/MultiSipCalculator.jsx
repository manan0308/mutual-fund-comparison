import React, { useState, useEffect, useRef } from 'react';
import { Trash2, Calculator, AlertTriangle, CheckCircle } from 'lucide-react';
import { XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { apiService } from '../services/api';

import FundSearchDropdown from './FundSearchDropdown';

const MultiSipCalculator = () => {
  const [selectedFunds, setSelectedFunds] = useState([]);
  const [monthlyAmount, setMonthlyAmount] = useState('10000');
  const [duration, setDuration] = useState('60'); // months
  const [startDate, setStartDate] = useState('2020-01-01');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState(null);

  const [error, setError] = useState('');
  const output = useRef(null);
  useEffect(() => {
    if (results) output.current?.focus();
  }, [results]);

  const addFund = (fund) => {
    if (selectedFunds.find(f => f.schemeCode === fund.schemeCode)) {
      setError('Fund already added');
      return;
    }

    if (selectedFunds.length >= 10) {
      setError('Maximum 10 funds allowed');
      return;
    }

    setSelectedFunds([...selectedFunds, { ...fund, allocation: 0 }]);
  };

  const removeFund = (schemeCode) => {
    setSelectedFunds(selectedFunds.filter(f => f.schemeCode !== schemeCode));
  };

  const updateAllocation = (schemeCode, allocation) => {
    setSelectedFunds(selectedFunds.map(fund =>
      fund.schemeCode === schemeCode ? { ...fund, allocation: parseFloat(allocation) || 0 } : fund
    ));
  };

  const getTotalAllocation = () => {
    return selectedFunds.reduce((sum, fund) => sum + fund.allocation, 0);
  };

  const autoBalance = () => {
    if (selectedFunds.length === 0) return;

    const share = Math.floor(10000 / selectedFunds.length);
    setSelectedFunds(selectedFunds.map((fund, i) => ({
      ...fund,
      allocation: (share + (i < 10000 % selectedFunds.length ? 1 : 0)) / 100
    })));
  };

  const calculateSIP = async () => {
    if (selectedFunds.length < 2) {
      setError('Please add at least 2 funds');
      return;
    }

    const totalAllocation = getTotalAllocation();
    if (Math.abs(totalAllocation - 100) > 0.000001) {
      setError(`Total allocation must be 100%. Current allocation is ${totalAllocation.toFixed(2)}%`);
      return;
    }

    setError('');
    setLoading(true);
    try {
      setResults(null);
      setResults(await apiService.calculateSip(selectedFunds, Number(monthlyAmount), Number(duration), startDate));
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  const totalAllocation = getTotalAllocation();
  const isValidAllocation = Math.abs(totalAllocation - 100) < 0.000001;
  const years = Number(duration) / 12;

  return (
    <div className="space-y-6">
      {/* SIP Configuration */}
      <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4 sm:p-6">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-3 sm:mb-5 flex items-center">
          <Calculator className="mr-2 h-6 w-6 text-green-600" />
          Multi-Fund SIP Calculator
        </h2>

        <p className="text-sm text-gray-600 mb-5">Use a completed historical period. Each payment uses the first common NAV on or after its due date. The end value uses the last common NAV before the next monthly payment would be due.</p>
        {/* SIP Parameters */}
        <div className="grid md:grid-cols-3 gap-4 mb-5">
          <div>
            <label htmlFor="multi-amount" className="block text-sm font-medium text-gray-700 mb-2">
              Monthly SIP Amount
            </label>
            <div className="relative">
              <span className="absolute left-3 top-2 text-gray-500">₹</span>
              <input id="multi-amount"
                type="number" inputMode="decimal"
                value={monthlyAmount}
                onChange={(e) => setMonthlyAmount(e.target.value)}
                className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                placeholder="10000"
              />
            </div>
          </div>

          <div>
            <label htmlFor="duration" className="block text-sm font-medium text-gray-700 mb-2">
              SIP Duration
            </label>
            <div className="relative">
              <input id="duration"
                type="number" inputMode="numeric"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full pl-4 pr-20 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                placeholder="60"
                min="12"
                max="600"
              />
              <span className="absolute right-3 top-2 text-gray-500 text-sm">months</span>
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {years.toFixed(1)} years
            </div>
          </div>

          <div>
            <label htmlFor="multi-start" className="block text-sm font-medium text-gray-700 mb-2">
              Start Date
            </label>
            <input id="multi-start"
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
            />
          </div>
        </div>

        {/* Add Funds */}
        <div className="mb-6">
          <label htmlFor="add-multi" className="block text-sm font-medium text-gray-700 mb-2">
            Add Funds to SIP
          </label>
          <FundSearchDropdown id="add-multi"
            placeholder="Search and add funds..."
            value={null}
            onChange={addFund}
            excludeIds={selectedFunds.map(f => f.schemeCode)}
          />
        </div>

        {/* Selected Funds */}
        {selectedFunds.length > 0 && (
          <div className="mb-6">
            <div className="flex flex-wrap gap-2 justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                SIP Allocation ({selectedFunds.length}/10)
              </h3>
              <button
                onClick={autoBalance}
                className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm"
              >
                Auto Balance
              </button>
            </div>

            <div className="space-y-3">
              {selectedFunds.map((fund) => {
                const fundAmount = Math.round((Number(monthlyAmount) * fund.allocation) / 100);
                return (
                  <div key={fund.schemeCode} className="flex flex-col sm:flex-row sm:items-center gap-4 p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <div className="font-medium text-gray-900 text-sm">{fund.name}</div>
                      <div className="text-xs text-gray-500">{fund.category}</div>
                    </div>

                    <div className="allocation-fields flex items-center gap-2">
                      <input
                        type="number" inputMode="decimal"
                        aria-label={`Allocation percentage for ${fund.name}`}
                        value={fund.allocation || ''}
                        onChange={(e) => updateAllocation(fund.schemeCode, e.target.value)}
                        placeholder="0"
                        className="w-20 px-2 py-1 border border-gray-300 rounded text-center"
                        min="0"
                        max="100"
                        step="0.01"
                      />
                      <span className="text-sm text-gray-500">%</span>

                      <div className="text-sm text-gray-600 w-20 text-right">
                        ₹{fundAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
                      </div>

                      <button
                        aria-label={`Remove ${fund.name}`}
                    onClick={() => removeFund(fund.schemeCode)}
                        className="grid place-items-center w-11 h-11 shrink-0 text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Allocation Summary */}
            <div className="mt-4 p-3 bg-gray-100 rounded-lg">
              <div className="flex justify-between items-center">
                <span className="font-medium text-gray-700">Total Allocation:</span>
                <div className="flex items-center gap-2">
                  <span className={`font-semibold ${isValidAllocation ? 'text-green-600' : 'text-red-600'}`}>
                    {totalAllocation.toFixed(2)}%
                  </span>
                  {isValidAllocation ? (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-red-600" />
                  )}
                </div>
              </div>
              {!isValidAllocation && (
                <div className="text-sm text-red-600 mt-1">
                  Allocation must total 100%
                </div>
              )}
            </div>
          </div>
        )}

        {error && <p role="alert" className="mb-3 text-red-700">{error}</p>}
        {/* Calculate Button */}
        <button
          onClick={calculateSIP}
          disabled={selectedFunds.length < 2 || !isValidAllocation || loading}
          className="w-full bg-green-600 text-white py-3 px-6 rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium flex items-center justify-center"
        >
          {loading ? (
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
          ) : (
            <Calculator className="mr-2 h-5 w-5" />
          )}
          {loading ? 'Calculating...' : 'Calculate Multi-Fund SIP'}
        </button>
      </div>

      {/* Results */}
      {results && (
        <div ref={output} role="region" aria-label="SIP results" tabIndex={-1} className="space-y-6">
          {/* Summary Cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4 sm:p-6">
              <h3 className="text-sm font-medium text-gray-500 mb-2">Total Invested</h3>
              <div className="text-2xl font-bold text-blue-600">
                ₹{results.summary.totalInvested.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </div>
              <div className="text-sm text-gray-500">
                ₹{results.summary.amount}/month × {results.summary.months} months
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4 sm:p-6">
              <h3 className="text-sm font-medium text-gray-500 mb-2">End value</h3>
              <div className="text-2xl font-bold text-green-600">
                ₹{results.summary.currentValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </div>
              <div className="text-sm text-gray-500">
                On {results.summary.asOf}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4 sm:p-6">
              <h3 className="text-sm font-medium text-gray-500 mb-2">Gain or loss</h3>
              <div className={`text-2xl font-bold ${results.summary.absoluteReturn >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                ₹{results.summary.absoluteReturn.toLocaleString('en-IN', { maximumFractionDigits: 0 })}
              </div>
              <div className={`text-sm ${results.summary.returnPercentage >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {results.summary.returnPercentage >= 0 ? '+' : '-'}{Math.abs(results.summary.returnPercentage).toFixed(2)}%
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4 sm:p-6">
              <h3 className="text-sm font-medium text-gray-500 mb-2">Payments</h3>
              <div className="text-2xl font-bold text-purple-600">
                {results.summary.months}
              </div>
              <div className="text-sm text-gray-500">
                Monthly contributions
              </div>
            </div>
          </div>

          {/* Fund-wise Breakdown */}
          <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4 sm:p-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Fund-wise Performance</h3>
            <div className="grid sm:grid-cols-2 gap-3 lg:hidden">
              {results.funds.map(fund => (
                <div key={fund.schemeCode} className="border border-slate-200 rounded-lg p-3 text-sm">
                  <p className="font-medium">{fund.name}</p>
                  <p className="text-gray-600 mt-2">{fund.allocation}% · ₹{Math.round(fund.monthlyAmount).toLocaleString('en-IN')} per month</p>
                  <p className="mt-1">₹{Math.round(fund.totalInvested).toLocaleString('en-IN')} → ₹{Math.round(fund.currentValue).toLocaleString('en-IN')} ({fund.returnPercentage.toFixed(2)}%)</p>
                </div>
              ))}
            </div>
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-2">Fund</th>
                    <th className="text-right py-2">Allocation</th>
                    <th className="text-right py-2">Monthly SIP</th>
                    <th className="text-right py-2">Invested</th>
                    <th className="text-right py-2">End value</th>
                    <th className="text-right py-2">Returns</th>
                  </tr>
                </thead>
                <tbody>
                  {results.funds.map((fund, index) => (
                    <tr key={fund.schemeCode} className="border-b border-gray-100">
                      <td className="py-3">
                        <div className="font-medium text-gray-900">{fund.name}</div>
                        <div className="text-gray-500 text-xs">{fund.category}</div>
                      </td>
                      <td className="text-right py-3">{fund.allocation}%</td>
                      <td className="text-right py-3">₹{fund.monthlyAmount.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                      <td className="text-right py-3">₹{fund.totalInvested.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                      <td className="text-right py-3">₹{fund.currentValue.toLocaleString('en-IN', { maximumFractionDigits: 0 })}</td>
                      <td className={`text-right py-3 ${fund.returnPercentage >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {fund.returnPercentage.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Growth Chart */}
          {results.chartData && results.chartData.length > 0 && (
            <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4 sm:p-6">
              <h3 className="text-xl font-semibold text-gray-900 mb-4">Portfolio value on payment dates</h3>
              <div className="h-80">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={results.chartData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" fontSize={12} minTickGap={12} tickFormatter={d => d.slice(0, 7)} />
                    <YAxis width={56} fontSize={12} tickFormatter={(value) => `₹${(value/1000).toFixed(0)}K`} />
                    <Tooltip
                      formatter={(value) => [`₹${value.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`, 'Portfolio Value']}
                      labelFormatter={(label) => `Month: ${label}`}
                    />
                    <Area
                      isAnimationActive={false}
                      type="monotone"
                      dataKey="totalValue"
                      stroke="#10B981"
                      fill="#10B981"
                      fillOpacity={0.3}
                      strokeWidth={2}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

        </div>
      )}
    </div>
  );
};

export default MultiSipCalculator;
