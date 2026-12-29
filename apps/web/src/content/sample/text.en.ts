// Sample words for the content that changes over time. Real data replaces this file.
import type { Widen } from "@/i18n/dictionaries/en";

export const textEn = {
  marketSentence: { date: "2026-12-11", text: "Tech stocks led a small gain as chip demand news offset softer retail data." },
  marketNews: { date: "2026-12-11", text: "Shops sold less than expected in November. New inflation numbers come out Tuesday, one day before the Fed decides on interest rates." },
  weekTakeaways: [
    "The market has mostly been rising for months. This week's dips were small.",
    "Chip stocks did most of the lifting. Most other sectors were flat.",
    "Big week ahead: inflation data Tuesday and the Fed decision Wednesday.",
  ],
  numberNotes: {
    cpi: "Prices rising a bit faster than the 2% target",
    fed: "Unchanged at the last meeting",
    jobs: "Job market still fairly strong",
  },
  calendarRecaps: {
    cpi: { date: "2026-11-12", text: "Inflation came in a bit hotter than expected, so stocks dipped and yields rose." },
    fed: { date: "2026-10-28", text: "The Fed held rates steady, as expected." },
    claims: { date: "2026-12-10", text: "Claims stayed low: the job market is still steady." },
    sentiment: { date: "2026-11-20", text: "People felt a little better about spending." },
  },
  weekLines: {
    days: {
      "2026-12-07": "A quiet start ahead of next week's big data.",
      "2026-12-08": "Chip stocks rose on strong demand news.",
      "2026-12-09": "A small dip as some investors took profits.",
      "2026-12-10": "A flat day with few big headlines.",
      "2026-12-11": "Tech led a small gain as chip news offset soft retail data.",
    },
    lastWeek: [
      "Stocks edged up; the long-term uptrend held.",
      "Software and chips did better than the rest.",
      "Jobs data came in steady, which calmed rate worries.",
    ],
  },
  monthLines: {
    "2026-12": "Chips led a slow climb. Inflation data and the Fed decision come next week.",
    "2026-11": "Better-than-expected AI earnings gave tech a lift.",
    "2026-10": "Rising rates shook stocks all month. The long-term trend held.",
    "2026-09": "Hopes for rate cuts lifted most sectors together.",
  },
  yearLine: { year: 2026, text: "Sample data so far." },
  bigMoveSentence: { date: "2026-03-09", text: "The S&P 500 fell 4.2% in one day after hotter-than-expected inflation data raised fears of higher rates." },
  /** What the news said, for a site without prices. */
  news: {
    demandStrong: { easy: "Customers are ordering more than expected.", advanced: "New orders came in higher than expected, and analysts now expect the company to sell more this year. Analysts are people who study companies for banks and investors." },
    demandWorries: { easy: "There are signs that customers are buying less.", advanced: "Analysts lowered their sales estimates after signs of slowing demand. An estimate is a guess about future sales, not a result." },
    analystUpgrade: { easy: "A large bank thinks the business is recovering quickly.", advanced: "The bank gave the company a better rating because it sees a faster recovery. A rating is one bank's opinion, not a fact about the company." },
    productLaunch: { easy: "The company showed a new product.", advanced: "Several big customers said they plan to use it. When it will bring in money was not part of the news." },
    earningsBeat: { easy: "The company sold more last quarter than analysts expected.", advanced: "It also raised its own forecast. Companies report their results every three months." },
  },
  reasons: {
    demandStrong: { easy: "Strong demand news pushed the stock up.", advanced: "New data showed customers are buying more than expected, and analysts raised their sales estimates.", headline: "Analysts raise sales estimates on stronger-than-expected orders" },
    demandWorries: { easy: "Worries about weaker demand pulled it down.", advanced: "Analysts cut sales estimates after signs that customers are buying less.", headline: "Analysts trim forecasts as demand shows signs of slowing" },
    earningsBeat: { easy: "The company earned much more than expected.", advanced: "Quarterly sales and profit both came in well above what analysts expected, and the outlook was raised.", headline: "Quarterly results top estimates; company lifts outlook" },
    earningsMiss: { easy: "The company earned less than expected.", advanced: "Profit per sale shrank more than expected, and the company gave a cautious outlook.", headline: "Margins shrink more than expected in latest quarter" },
    guidanceUp: { easy: "The company raised its yearly forecast.", advanced: "Management said business is running ahead of plan and lifted its full-year targets.", headline: "Company raises full-year targets, citing strong demand" },
    regulation: { easy: "New rules or a legal ruling worried investors.", advanced: "Proposed rules or a court decision could limit part of the business, so investors priced in the risk.", headline: "Proposed rules could restrict part of the business" },
    profitTaking: { easy: "No clear news. It had climbed a lot, so some people may have sold to keep their gains.", advanced: "No major news. After a strong rally, some investors were probably locking in gains.", headline: "" },
    productLaunch: { easy: "A new product launch got a strong reaction.", advanced: "The company showed a new product and several big customers announced plans to use it.", headline: "New product unveiled; major customers announce plans to adopt" },
    rateFears: { easy: "Interest-rate worries hit the whole market.", advanced: "Signs that rates may stay high for longer hit stocks broadly, especially fast-growing companies.", headline: "Stocks slide as rate-cut hopes fade" },
    analystUpgrade: { easy: "A big bank gave the stock a better rating, and it went up.", advanced: "A large bank upgraded the stock, saying the business is recovering faster than expected.", headline: "Major bank upgrades the stock on faster recovery" },
    spendingWorries: { easy: "Heavy spending plans worried investors.", advanced: "The company raised its spending forecast, which could squeeze profits for a while.", headline: "Company raises spending plans; investors weigh profit hit" },
    shortSqueeze: { easy: "No clear news. People who had bet on a fall may have rushed to buy.", advanced: "No big news, but many investors had bet on a fall. As the price rose they may have bought back shares, pushing it higher.", headline: "" },
    buyback: { easy: "The company will pay more money back to its owners, and the stock rose.", advanced: "The company said it will return more cash to shareholders through buybacks or a dividend.", headline: "Company announces larger buyback and dividend" },
    quietDay: { easy: "A quiet day with no major news.", advanced: "The stock moved with the overall market. No company-specific news stood out.", headline: "" },
  },
};

export type SampleText = Widen<typeof textEn>;
