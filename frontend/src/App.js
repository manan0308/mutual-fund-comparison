import React, { useState } from 'react';
import { Calculator, CheckCircle, Target, Briefcase } from 'lucide-react';
import PortfolioBuilder from './components/PortfolioBuilder';
import MultiSipCalculator from './components/MultiSipCalculator';
import FundAnalysis from './components/FundAnalysis';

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
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
            Mutual Fund Regret Calculator
          </h1>
          <p className="text-base md:text-xl text-gray-600">
            What would the same money have been worth in a different fund?
          </p>
        </div>

        {/* Enhanced Tab Navigation */}
        <div className="mb-8">
          <div className="bg-white rounded-xl shadow-lg p-2 max-w-4xl mx-auto">
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={() => handleTabChange('fund-analysis')}
                className={`p-2 text-xs md:p-4 md:text-base rounded-lg font-medium transition-all duration-200 flex flex-col items-center space-y-2 ${
                  activeTab === 'fund-analysis' 
                    ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg transform scale-105' 
                    : 'text-gray-600 hover:bg-blue-50 hover:text-blue-700 hover:scale-102'
                }`}
              >
                <Target className="h-6 w-6" />
                <div>
                  <div className="font-semibold">Fund Analysis</div>
                  <div className="hidden md:block text-xs opacity-75">Compare two funds</div>
                </div>
              </button>
              
              <button
                onClick={() => handleTabChange('portfolio')}
                className={`p-2 text-xs md:p-4 md:text-base rounded-lg font-medium transition-all duration-200 flex flex-col items-center space-y-2 ${
                  activeTab === 'portfolio' 
                    ? 'bg-gradient-to-r from-green-500 to-green-600 text-white shadow-lg transform scale-105' 
                    : 'text-gray-600 hover:bg-green-50 hover:text-green-700 hover:scale-102'
                }`}
              >
                <Briefcase className="h-6 w-6" />
                <div>
                  <div className="font-semibold">Portfolio Builder</div>
                  <div className="hidden md:block text-xs opacity-75">Plan a mix of funds</div>
                </div>
              </button>
              
              <button
                onClick={() => handleTabChange('multisip')}
                className={`p-2 text-xs md:p-4 md:text-base rounded-lg font-medium transition-all duration-200 flex flex-col items-center space-y-2 ${
                  activeTab === 'multisip' 
                    ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-lg transform scale-105' 
                    : 'text-gray-600 hover:bg-purple-50 hover:text-purple-700 hover:scale-102'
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

        {/* Main Content */}
        {activeTab === 'fund-analysis' && (
          <FundAnalysis />
        )}
        
        {activeTab === 'portfolio' && (
          <>
            {portfolioSuccess && (
              <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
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
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }, 100);
            }} />
          </>
        )}
        
        {activeTab === 'multisip' && (
          <MultiSipCalculator />
        )}
        
        {/* Footer */}
        <div className="mt-12 text-center text-gray-500 text-sm">
          <p>Historical NAVs from MFAPI.in. Price indices from Yahoo Finance. Educational simulations only.</p>
          <p className="mt-1">Search terms and scheme codes go to the server. Your amounts, dates and portfolio stay in this browser.</p>
        </div>
      </div>
    </div>
  );
};

export default App;