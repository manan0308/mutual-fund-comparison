import React, { lazy, Suspense, useState } from 'react';
import { Calculator, CheckCircle, Target, Briefcase } from 'lucide-react';
import FundAnalysis from './components/FundAnalysis';

// Keep the charting library out of the initial fund comparison download.
const PortfolioBuilder = lazy(() => import('./components/PortfolioBuilder'));
const MultiSipCalculator = lazy(() => import('./components/MultiSipCalculator'));

const App = () => {
  const [activeTab, setActiveTab] = useState('fund-analysis'); // fund-analysis, portfolio, multisip
  const [portfolioSuccess, setPortfolioSuccess] = useState(null);

  // Clear success messages when switching tabs
  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setPortfolioSuccess(null);

  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="calculator mx-auto px-3 py-5 sm:px-6 sm:py-8 max-w-6xl">
        {/* Header */}
        <header className="text-center mb-5 md:mb-8">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold tracking-tight text-gray-900 mb-2">
            Mutual Fund Regret Calculator
          </h1>
          <p className="text-sm sm:text-base md:text-xl text-gray-600">
            What would the same money have been worth in a different fund?
          </p>
        </header>

        {/* Calculator modes */}
        <div className="mb-4 sm:mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-blue-100 p-1.5 max-w-4xl mx-auto">
            <div role="group" aria-label="Calculator mode" className="mode-switch grid grid-cols-3 gap-1.5">
              <button
                aria-pressed={activeTab === 'fund-analysis'}
                onClick={() => handleTabChange('fund-analysis')}
                className={`px-1 py-2 text-xs sm:text-sm md:p-3 md:text-base rounded-lg font-medium transition-colors flex flex-col items-center space-y-1 ${
                  activeTab === 'fund-analysis'
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-sm'
                    : 'text-gray-600 hover:bg-blue-50 hover:text-blue-700 '
                }`}
              >
                <Target className="h-6 w-6" />
                <div>
                  <div className="font-semibold">Fund Analysis</div>
                  <div className="hidden md:block text-xs opacity-75">Compare two funds</div>
                </div>
              </button>

              <button
                aria-pressed={activeTab === 'portfolio'}
                onClick={() => handleTabChange('portfolio')}
                className={`px-1 py-2 text-xs sm:text-sm md:p-3 md:text-base rounded-lg font-medium transition-colors flex flex-col items-center space-y-1 ${
                  activeTab === 'portfolio'
                    ? 'bg-gradient-to-r from-green-700 to-green-800 text-white shadow-sm'
                    : 'text-gray-600 hover:bg-green-50 hover:text-green-700 '
                }`}
              >
                <Briefcase className="h-6 w-6" />
                <div>
                  <div className="font-semibold">Portfolio Builder</div>
                  <div className="hidden md:block text-xs opacity-75">Plan a mix of funds</div>
                </div>
              </button>

              <button
                aria-pressed={activeTab === 'multisip'}
                onClick={() => handleTabChange('multisip')}
                className={`px-1 py-2 text-xs sm:text-sm md:p-3 md:text-base rounded-lg font-medium transition-colors flex flex-col items-center space-y-1 ${
                  activeTab === 'multisip'
                    ? 'bg-gradient-to-r from-purple-600 to-purple-700 text-white shadow-sm'
                    : 'text-gray-600 hover:bg-purple-50 hover:text-purple-700 '
                }`}
              >
                <Calculator className="h-6 w-6" />
                <div>
                  <div className="font-semibold">Multi-SIP Calculator</div>
                  <div className="hidden md:block text-xs opacity-75">Replay a historical SIP</div>
                </div>
              </button>
            </div>
          </div>
        </div>

        <main>
          <Suspense fallback={<p role="status">Loading calculator…</p>}>
        {activeTab === 'fund-analysis' && (
          <FundAnalysis />
        )}

        {activeTab === 'portfolio' && (
          <>
            {portfolioSuccess && (
              <div id="portfolio-saved" tabIndex={-1} role="status" className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center">
                  <CheckCircle className="h-5 w-5 text-green-600 mr-2" />
                  <div className="flex-1">
                    <h3 className="text-sm font-medium text-green-800">Portfolio summary · kept in this tab</h3>
                    <p className="text-sm text-green-700 mt-1">
                      "{portfolioSuccess.portfolio.name}" with {portfolioSuccess.portfolio.funds.length} funds
                    </p>
                    <div className="mt-2 text-xs text-green-600">
                      {portfolioSuccess.portfolio.totalMonthlyInvestment > 0 &&
                        `Monthly SIP: ₹${portfolioSuccess.portfolio.totalMonthlyInvestment.toLocaleString()}`
                      }
                      {portfolioSuccess.portfolio.totalLumpSumInvestment > 0 &&
                        ` | Lump Sum: ₹${portfolioSuccess.portfolio.totalLumpSumInvestment.toLocaleString()}`
                      }
                    </div>
                  </div>
                  <button
                    onClick={() => setPortfolioSuccess(null)}
                    className="ml-4 px-3 py-1 bg-green-600 text-white text-sm rounded hover:bg-green-700 transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            )}
            <PortfolioBuilder onPortfolioCreate={(portfolio) => {
              setPortfolioSuccess(portfolio);
              // Auto-scroll to success message
              setTimeout(() => {
                document.getElementById('portfolio-saved')?.focus();
              }, 100);
            }} />
          </>
        )}

        {activeTab === 'multisip' && (
          <MultiSipCalculator />
        )}

          </Suspense>
        </main>
        <footer className="mt-6 text-center text-gray-600 text-sm">
          <p>Historical NAVs from MFAPI.in. Price indices from Yahoo Finance. Educational simulations only.</p>
          <p className="mt-1">Search terms and scheme codes go to the server. Your amounts, dates and portfolio stay in this browser.</p>
        </footer>
      </div>
    </div>
  );
};

export default App;
