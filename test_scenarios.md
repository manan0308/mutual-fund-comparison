# Check a local calculator build

[Set up the app](LOCAL_SETUP.md) and open the production build. The automated tests use fixed NAVs and mocked HTTP responses. These manual checks exercise the live providers, whose prices and available dates can change.

## Compare growth plans

1. Choose **Load Parag Parikh Flexi Cap · Direct vs Regular**. Verify that the two plan names and scheme codes differ.
2. Enter a monthly SIP of ₹10,000 from 1 January 2021 through 31 December 2025. Choose **Compare funds**. With complete coverage, 60 payments total ₹6,00,000 per fund. Check the first purchase and valuation dates shown.
3. Change to **Lump Sum** and compare ₹1,00,000 using the same date range. Confirm one payment per plan. The rupee difference should agree with the two end values, allowing for rounding.
4. A missing index quote may omit the optional index. Both growth plans should remain visible when both NAV histories are complete.

## Check the other modes

- In **Portfolio Builder**, name a plan, add two funds, change one to a lump sum, and download the plan. Inspect the downloaded JSON for the chosen fund codes, amounts and dates. Switching modes clears the in-browser draft.
- In **Multi-SIP Calculator**, add the same two plans separately by code. Try ₹10,000 monthly for 60 months from 1 January 2020. **Auto Balance** should allocate 50% to each. The combined investment should be ₹6,00,000 with complete history.
- Try a start date before a selected scheme existed. An explanation of missing history should appear instead of a partial valuation.

## Check mobile, keyboard and privacy

Use a 320-pixel phone width and a 768-pixel tablet width. Confirm you can select a search result by touch, edit an amount and inspect the charts without horizontal page scrolling. At a keyboard, use Tab to reach the search, arrows to change the highlighted fund, Enter to choose and Escape to close.

In the browser network panel, verify that searches and scheme or index identifiers are the only investment-related values sent to the data service. Amounts, dates, allocations, the plan name and the downloaded file stay local.
