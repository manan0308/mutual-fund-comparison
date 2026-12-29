import React, { useEffect, useRef, useState } from 'react';
import { Calendar, IndianRupee, BarChart3, Target, AlertCircle, TrendingUp, Activity } from 'lucide-react';
import FundSearchDropdown from './FundSearchDropdown';
import { apiService } from '../services/api';
import {
  getDefaultSipAmount,
  getDefaultLumpAmount,
  getDefaultStartDate,
  getDefaultEndDate,
  getDefaultLumpDate,
  getDefaultBenchmarkIndex,
  getDefaultInvestmentType
} from '../utils/formDefaults';

const FundAnalysis = () => {
  const [selectedFund1, setSelectedFund1] = useState(null);
  const [selectedFund2, setSelectedFund2] = useState(null);
  const [benchmarkIndex, setBenchmarkIndex] = useState(getDefaultBenchmarkIndex());
  const [investmentType, setInvestmentType] = useState(getDefaultInvestmentType());
  const [sipAmount, setSipAmount] = useState(getDefaultSipAmount());
  const [lumpAmount, setLumpAmount] = useState(getDefaultLumpAmount());
  const [startDate, setStartDate] = useState(getDefaultStartDate());
  const [endDate, setEndDate] = useState(getDefaultEndDate());
  const [lumpDate, setLumpDate] = useState(getDefaultLumpDate());
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const output = useRef(null);
  useEffect(() => {
    if (results) output.current?.focus();
  }, [results]);

  const availableIndices = {
    nifty50: { name: 'Nifty 50', description: 'Top 50 companies by market cap' },
    sensex: { name: 'Sensex', description: 'BSE 30 stock index' },
    niftybank: { name: 'Nifty Bank', description: 'Banking sector index' },
    niftyit: { name: 'Nifty IT', description: 'IT sector index' }
  };

  const validateForm = () => {
    if (!selectedFund1) {
      setError('Please select Fund 1 to analyze');
      return false;
    }
    if (!selectedFund2) {
      setError('Please select Fund 2 to compare against');
      return false;
    }

    if (selectedFund1.id === selectedFund2.id) {
      setError('Choose two different schemes.');
      return false;
    }
    if (investmentType === 'sip') {
      const amount = parseFloat(sipAmount);
      if (!amount || amount < 500) {
        setError('Minimum SIP amount is ₹500');
        return false;
      }
      if (!startDate || !endDate) {
        setError('Please select start and end dates');
        return false;
      }
      if (new Date(endDate) <= new Date(startDate)) {
        setError('End date must be after start date');
        return false;
      }
    } else {
      const amount = parseFloat(lumpAmount);
      if (!amount || amount < 1000) {
        setError('Minimum lump sum amount is ₹1,000');
        return false;
      }
      if (!lumpDate) {
        setError('Please select investment date');
        return false;
      }
    }

    return true;
  };

  const loadPlanPair = async () => {
    setLoading(true);
    setError(null);
    setResults(null);
    try {
      const [[direct], [regular]] = await Promise.all([
        apiService.searchFunds('122639'), apiService.searchFunds('122640')
      ]);
      if (!direct || !regular) throw new Error('Plan data unavailable. Search for two schemes instead.');
      setSelectedFund1(direct);
      setSelectedFund2(regular);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyze = async () => {
    if (!validateForm()) return;

    setResults(null);
    setLoading(true);
    setError(null);

    try {
      // Use the enhanced comparison API for 3-way comparison
      const comparisonParams = {
        currentFundCode: selectedFund1.schemeCode,
        comparisonFundCode: selectedFund2.schemeCode,
        investmentType,
        amount: investmentType === 'sip' ? parseFloat(sipAmount) : parseFloat(lumpAmount),
        startDate: investmentType === 'sip' ? startDate : lumpDate,
        endDate,
        benchmarkIndex
      };

      const response = await apiService.compareFundsWithIndex(comparisonParams);

      setResults({
        fund1: response.current, fund2: response.comparison, index: response.index,
        benchmark: availableIndices[benchmarkIndex].name,
        metadata: response.metadata,
        comparison: {
          bestPerformer: getBestPerformer(response.current.value, response.comparison.value, response.index?.currentValue)
        }
      });

    } catch (err) {
      setError(err.message || 'Failed to analyze fund. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(amount);
  };

  const formatPercentage = (value) => {
    return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`;
  };

  const getBestPerformer = (fund1Value, fund2Value, indexValue) => {
    if (Math.abs(fund1Value - fund2Value) < 0.5 && (!indexValue || indexValue < fund1Value)) return null;
    if (!indexValue) {
      return fund1Value > fund2Value ? 'fund1' : 'fund2';
    }

    const values = [
      { name: 'fund1', value: fund1Value },
      { name: 'fund2', value: fund2Value },
      { name: 'index', value: indexValue }
    ];

    return values.reduce((best, current) =>
      current.value > best.value ? current : best
    ).name;
  };

  return (
    <div className="space-y-6">
      {/* Fund Analysis Header */}
      <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4 sm:p-6">
        <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-3 sm:mb-5 flex items-center">
          <Target className="mr-2 h-6 w-6 text-blue-600" />
          Compare two funds
        </h2>

        <p className="text-sm sm:text-base text-gray-600 mb-3">
          Search by name or six-digit scheme code. Choose growth plans to compare direct and regular options.
        </p>

        <button type="button" disabled={loading} onClick={loadPlanPair}
          className="w-full sm:w-auto text-blue-800 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg px-3 py-2 mb-4 text-sm font-medium">
          Load Parag Parikh Flexi Cap · Direct vs Regular
        </button>

        {/* Fund Selection */}
        <div className="grid md:grid-cols-3 gap-4 mb-5">
          <div>
            <label htmlFor="first-fund" className="block text-sm font-medium text-gray-700 mb-2">
              Fund 1
            </label>
            <FundSearchDropdown id="first-fund"
              value={selectedFund1}
              onChange={setSelectedFund1}
              placeholder="Search for Fund 1..."
            />
          </div>

          <div>
            <label htmlFor="second-fund" className="block text-sm font-medium text-gray-700 mb-2">
              Fund 2
            </label>
            <FundSearchDropdown id="second-fund"
              value={selectedFund2}
              onChange={setSelectedFund2}
              placeholder="Search for Fund 2..."
              excludeId={selectedFund1?.id}
            />
          </div>

          <div>
            <label htmlFor="benchmark" className="block text-sm font-medium text-gray-700 mb-2">
              Benchmark index
            </label>
            <select id="benchmark"
              value={benchmarkIndex}
              onChange={(e) => setBenchmarkIndex(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              {Object.entries(availableIndices).map(([key, index]) => (
                <option key={key} value={key}>
                  {index.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Investment Type Selection */}
        <div className="mb-6">
          <p id="investment-label" className="text-sm font-medium text-gray-700 mb-2">Investment type</p>
          <div role="group" aria-labelledby="investment-label" className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={investmentType === 'sip'}
              onClick={() => setInvestmentType('sip')}
              className={`py-2 px-1 sm:p-3 text-sm sm:text-base border-2 rounded-lg transition-colors ${
                investmentType === 'sip'
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <Calendar className="h-6 w-6 mx-auto mb-2" />
              <div className="font-medium">SIP (Monthly)</div>
              <div className="hidden md:block text-sm text-gray-500">Systematic Investment Plan</div>
            </button>

            <button
              type="button"
              aria-pressed={investmentType === 'lump'}
              onClick={() => setInvestmentType('lump')}
              className={`py-2 px-1 sm:p-3 text-sm sm:text-base border-2 rounded-lg transition-colors ${
                investmentType === 'lump'
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <IndianRupee className="h-6 w-6 mx-auto mb-2" />
              <div className="font-medium">Lump Sum</div>
              <div className="hidden md:block text-sm text-gray-500">One-time Investment</div>
            </button>
          </div>
        </div>

        {/* Investment Details */}
        {investmentType === 'sip' ? (
          <div className="grid md:grid-cols-3 gap-4 mb-6">
            <div>
              <label htmlFor="sip" className="block text-sm font-medium text-gray-700 mb-2">
                Monthly SIP amount (min ₹500)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-gray-500">₹</span>
                <input id="sip"
                  type="number" inputMode="decimal"
                  value={sipAmount}
                  onChange={(e) => setSipAmount(e.target.value)}
                  className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder={getDefaultSipAmount()}
                  min="500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sip-start" className="block text-sm font-medium text-gray-700 mb-2">Start date</label>
              <input id="sip-start"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                max={new Date().toISOString().split('T')[0]}
              />
            </div>

            <div>
              <label htmlFor="sip-end" className="block text-sm font-medium text-gray-700 mb-2">End date</label>
              <input id="sip-end"
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                max={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-4 mb-6">
            <div>
              <label htmlFor="total-amount" className="block text-sm font-medium text-gray-700 mb-2">
                Lump sum (min ₹1,000)
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2 text-gray-500">₹</span>
                <input id="total-amount"
                  type="number" inputMode="decimal"
                  value={lumpAmount}
                  onChange={(e) => setLumpAmount(e.target.value)}
                  className="w-full pl-8 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder={getDefaultLumpAmount()}
                  min="1000"
                />
              </div>
            </div>

            <div>
              <label htmlFor="purchase" className="block text-sm font-medium text-gray-700 mb-2">Investment date</label>
              <input id="purchase"
                type="date"
                value={lumpDate}
                onChange={(e) => setLumpDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                max={new Date().toISOString().split('T')[0]}
              />
            </div>
            <div>
              <label htmlFor="lump-end" className="block text-sm font-medium text-gray-700 mb-2">End date</label>
              <input id="lump-end" type="date" value={endDate} onChange={e => setEndDate(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg" max={getDefaultEndDate()} />
            </div>
          </div>
        )}

        {/* Error Display */}
        {error && (
          <div role="alert" className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-red-600 mr-2" />
              <span className="text-sm text-red-700">{error}</span>
            </div>
          </div>
        )}

        {/* Analyze Button */}
        <button
          onClick={handleAnalyze}
          disabled={loading || !selectedFund1 || !selectedFund2}
          className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors font-medium flex items-center justify-center"
        >
          {loading ? (
            <>
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
              Analyzing...
            </>
          ) : (
            <>
              <BarChart3 className="mr-2 h-5 w-5" />
              Compare funds
            </>
          )}
        </button>
        <p className="text-sm text-gray-600 mt-3">Values exclude taxes, exit loads and cash payouts. The optional price index excludes dividends.</p>
      </div>

      {/* Results Display */}
      {results && (
        <div className="space-y-6">
          <section ref={output} tabIndex={-1} aria-label="Comparison result" className="bg-indigo-900 text-white rounded-xl p-4 sm:p-6" aria-live="polite">
            <h3 className="text-sm font-medium text-indigo-100">Difference at {results.metadata.asOf}</h3>
            <p className="text-2xl sm:text-3xl font-semibold mt-2">
              {formatCurrency(Math.abs(results.fund2.value - results.fund1.value))}
              {Math.round(results.fund2.value - results.fund1.value) === 0 ? ' difference' :
                results.fund2.value > results.fund1.value ? ' more with Fund 2' : ' more with Fund 1'}
            </p>
            <p className="text-sm text-indigo-100 mt-3">
              {results.metadata.payments} payment{results.metadata.payments > 1 ? 's' : ''} from {results.metadata.firstPurchase}.
              Purchases use the next common NAV on or after each due date. Both funds use the same valuation date.
            </p>
            {!results.index && <p className="mt-2 text-sm text-indigo-100">
              {results.benchmark} prices were unavailable for one or more dates, so this comparison covers the funds only.
            </p>}
          </section>
          {/* Performance Comparison */}
          <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-4 sm:p-6">
            <h3 className="text-lg sm:text-xl font-semibold text-gray-900 mb-4 flex items-center">
              <TrendingUp className="mr-2 h-5 w-5 text-green-600" />
              Performance Comparison
            </h3>

            <div className={`result-grid grid gap-4 ${results.index ? 'lg:grid-cols-3' : 'md:grid-cols-2'}`}>
              {/* Fund 1 Performance */}
              <div className="p-4 bg-blue-50 rounded-lg">
                <h4 className="font-semibold text-blue-900 mb-3 flex items-center">
                  <Target className="mr-2 h-4 w-4" />
                  Fund 1: {results.fund1.fund}
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-blue-700">Investment:</span>
                    <span className="font-medium">{formatCurrency(results.fund1.invested)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">End value:</span>
                    <span className="font-medium">{formatCurrency(results.fund1.value)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">Absolute Return:</span>
                    <span className={`font-medium ${results.fund1.value > results.fund1.invested ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(results.fund1.value - results.fund1.invested)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">Return %:</span>
                    <span className={`font-medium ${results.fund1.value > results.fund1.invested ? 'text-green-600' : 'text-red-600'}`}>
                      {formatPercentage(((results.fund1.value - results.fund1.invested) / results.fund1.invested) * 100)}
                    </span>
                  </div>
                  {results.comparison.bestPerformer === 'fund1' && (
                    <div className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded mt-2">
                      🏆 Best Performer
                    </div>
                  )}
                </div>
              </div>

              {/* Fund 2 Performance */}
              <div className="p-4 bg-purple-50 rounded-lg">
                <h4 className="font-semibold text-purple-900 mb-3 flex items-center">
                  <Target className="mr-2 h-4 w-4" />
                  Fund 2: {results.fund2.fund}
                </h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-purple-700">Investment:</span>
                    <span className="font-medium">{formatCurrency(results.fund2.invested)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-purple-700">End value:</span>
                    <span className="font-medium">{formatCurrency(results.fund2.value)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-purple-700">Absolute Return:</span>
                    <span className={`font-medium ${results.fund2.value > results.fund2.invested ? 'text-green-600' : 'text-red-600'}`}>
                      {formatCurrency(results.fund2.value - results.fund2.invested)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-purple-700">Return %:</span>
                    <span className={`font-medium ${results.fund2.value > results.fund2.invested ? 'text-green-600' : 'text-red-600'}`}>
                      {formatPercentage(((results.fund2.value - results.fund2.invested) / results.fund2.invested) * 100)}
                    </span>
                  </div>
                  {results.comparison.bestPerformer === 'fund2' && (
                    <div className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded mt-2">
                      🏆 Best Performer
                    </div>
                  )}
                </div>
              </div>

              {/* Index Performance */}
              {results.index && (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h4 className="font-semibold text-gray-900 mb-3 flex items-center">
                    <Activity className="mr-2 h-4 w-4" />
                    {results.benchmark}
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-gray-700">Investment:</span>
                      <span className="font-medium">{formatCurrency(results.index.invested)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-700">End value:</span>
                      <span className="font-medium">{formatCurrency(results.index.currentValue)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-700">Absolute Return:</span>
                      <span className={`font-medium ${results.index.currentValue > results.index.invested ? 'text-green-600' : 'text-red-600'}`}>
                        {formatCurrency(results.index.absoluteReturn)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-700">Return %:</span>
                      <span className={`font-medium ${results.index.returnPercentage > 0 ? 'text-green-600' : 'text-red-600'}`}>
                        {formatPercentage(results.index.returnPercentage)}
                      </span>
                    </div>
                    {results.comparison.bestPerformer === 'index' && (
                      <div className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded mt-2">
                        🏆 Best Performer
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>

        </div>
      )}
    </div>
  );
};

export default FundAnalysis;
