// Terms of Service, added to the main dictionary as `terms`. A draft until the owner fills in the
// blanks (see src/lib/terms.ts). Must match what the site really does, like the privacy page.
// {owner}, {state} and {email} are filled in on the page.
import brand from "../brand.json";
export const terms = {
  title: "Terms of Service",
  link: "Terms",
  intro: `The rules for using ${brand.en}, in plain words. By using the site, you agree to them.`,
  effective: "In effect since {date}",
  draftTitle: "Draft, not in effect yet",
  draftBody: "These terms are still being reviewed. Parts in [brackets] will be filled in first.",
  blanks: { owner: "[business or legal name]", state: "[state]", email: "[contact email]" },
  sections: [
    {
      h: "1. Who we are",
      p: [`${brand.en} ("we", "us") is run by {owner}. These terms are an agreement between you and us. If you don't agree, please don't use the site.`],
    },
    {
      h: "2. Facts and education, not financial advice",
      p: [
        `${brand.en} explains company news, filings and economic numbers in plain words. Everyone who opens a page gets the same information. It is not written for you personally: we don't know your finances, your goals or how much risk you can take.`,
        "We are not a registered investment adviser, broker-dealer, financial planner or tax adviser. Nothing here is investment, legal or tax advice, or a recommendation or offer to buy, sell or hold anything.",
        "Showing a stock, or letting you add it to a list, does not mean we recommend it. Quizzes, ant types and streaks are for fun and are not a test of what investments suit you.",
        "Your investment decisions are yours alone. Investing can lose money, including everything you put in, and the past does not tell you the future. Check important facts at the original source, and talk to a licensed professional if you need advice.",
      ],
    },
    {
      h: "3. AI can be wrong",
      p: [
        "Some explanations are written by AI and checked by automated rules and a second AI before they appear. They can still be wrong, incomplete or out of date. The reason we give for an event is our reading of public sources, not a certainty.",
        "If you see a mistake, please use the report button. We publish how often we were wrong and what we corrected, once we have checked real explanations.",
      ],
    },
    {
      h: "4. Information from others",
      p: [
        "News headlines, filings, economic numbers and any prices come from other sources. They can be late, missing or wrong, and prices, where shown, are not real time. Don't use the site to time a trade.",
        "Links lead to sites we don't control and don't answer for.",
      ],
    },
    {
      h: "5. Your account",
      p: [
        "You must be at least 13 to make an account. If you are under 18, you need a parent or guardian who agrees to these terms.",
        "You sign in with a code sent to your email, so keep your email account safe and don't share your codes. Tell us if you think someone else is using your account.",
        "You can delete your account at any time on the account page.",
      ],
    },
    {
      h: "6. Your notes stay yours",
      p: [
        "You own what you write, such as your diary, rules and plans. You only allow us to store it, sync it and show it back to you, so the service works. The privacy page explains what we store and who can see it.",
        "Your diary is not a backup. Download your data now and then if it matters to you.",
        "If you send us a report or an idea, we may use it to improve the site without paying you.",
      ],
    },
    {
      h: "7. Friends and emails",
      p: [
        "Friends you connect with see your name and the days you came. Please choose a name that is not offensive and does not pretend to be someone else, and send invite links only to people who would want them.",
        "The morning email is sent only if you turn it on, and every one has an unsubscribe link.",
      ],
    },
    {
      h: "8. Fair use",
      p: [
        "Please don't break the law with the site, try to get into other people's data, disturb or overload the service, copy it in bulk with automated tools, send false reports, or resell our content or data. Search engines may index public pages.",
        "We may limit or close an account that does these things.",
      ],
    },
    {
      h: "9. Our work and other people's",
      p: [
        "The site's name, design, explanations and quizzes belong to us or to those who let us use them. You are welcome to read them, link to them and share them for personal use, with the share buttons for example.",
        "Company names and headlines belong to their owners. Naming a company does not mean it works with us or approves of us.",
      ],
    },
    {
      h: "10. Changes and pauses",
      p: ["The site is free today. We may change, pause or end any part of it. If we ever charge for something, you will see the price and its own terms first, and nothing is charged without your clear yes."],
    },
    {
      h: "11. No warranty",
      p: ["THE SITE IS PROVIDED \"AS IS\" AND \"AS AVAILABLE\". AS FAR AS THE LAW ALLOWS, WE MAKE NO WARRANTIES, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, NON-INFRINGEMENT, AND THAT THE SITE OR ITS INFORMATION IS ACCURATE, COMPLETE, ON TIME OR ALWAYS AVAILABLE."],
    },
    {
      h: "12. Limit of liability",
      p: [
        "AS FAR AS THE LAW ALLOWS, WE ARE NOT LIABLE FOR INVESTMENT OR TRADING LOSSES, LOST PROFITS, LOST DATA, OR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL OR PUNITIVE DAMAGES FROM USING THE SITE. OUR TOTAL LIABILITY FOR ALL CLAIMS IS LIMITED TO THE LARGER OF $100 OR WHAT YOU PAID US IN THE 12 MONTHS BEFORE THE CLAIM.",
        "Some states don't allow some of these limits, so parts may not apply to you. Nothing here limits rights that the law says cannot be limited.",
      ],
    },
    {
      h: "13. Law and disagreements",
      p: [
        "Please write to us first, so we can try to fix the problem within 30 days. The laws of {state} and US federal law apply, and disputes go to the state or federal courts in {state}. You can also use small claims court where you live, and you keep any consumer rights your own state gives you.",
        "If one part of these terms turns out not to be valid, the rest still applies.",
      ],
    },
    {
      h: "14. Changes to these terms",
      p: ["If we change these terms in a way that matters, we will say so here and change the date at least 14 days before the change starts. If you keep using the site after that, you accept the new terms."],
    },
    {
      h: "15. Languages and contact",
      p: ["We offer these terms in English and Korean. If they differ, the English version applies, as far as the law allows. Questions: {email}"],
    },
  ],
};
