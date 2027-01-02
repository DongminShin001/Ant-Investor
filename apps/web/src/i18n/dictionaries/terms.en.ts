// Terms of Service, added to the main dictionary as `terms`. Must match what the site really does,
// like the privacy page. {owner}, {state} and {email} come from src/lib/owner.ts. After a change
// that matters, also change the date there. The reasons behind the wording: docs/LEGAL.md.
import brand from "../brand.json";
export const terms = {
  title: "Terms of Service",
  link: "Terms",
  intro: `The rules for using ${brand.en}, in plain words. By using the site or making an account, you agree to them.`,
  updated: "Last updated {date}",
  sections: [
    {
      h: "1. Who we are",
      p: [`${brand.en} ("we", "us", "the site") is owned and run by {owner} in {state}, USA. These terms are an agreement between you and us, together with the privacy page. If you don't agree, please don't use the site. The site is made for people in the United States.`],
    },
    {
      h: "2. Facts and education, not financial advice",
      p: [
        `${brand.en} explains company news, filings and economic numbers in plain words, for education and entertainment. Everyone who opens a page gets the same information. It is not written for you personally: we don't know your finances, your goals or how much risk you can take, and using the site does not make us your adviser.`,
        "We are not a registered investment adviser, broker-dealer, financial planner or tax adviser. Nothing here is investment, legal or tax advice, or a recommendation or offer to buy, sell or hold anything.",
        "Showing a stock, a score or a comparison, or letting you add a stock to a list, does not mean we recommend it. Quizzes, ant types and streaks are for fun and are not a test of what investments suit you.",
        "What happened in the past, and any comparison of the past with today, does not tell you what happens next. We don't make predictions.",
        "Your investment decisions, and what comes of them, are yours alone. Investing can lose money, including everything you put in. Check important facts at the original source, and talk to a licensed professional if you need advice.",
      ],
    },
    {
      h: "3. AI can be wrong",
      p: [
        "Some explanations are written by AI and checked by automated rules and a second AI before they appear. A person does not read each one first. They can be wrong, incomplete or out of date. The reason we give for an event is our reading of public sources, not a certainty. Don't rely on it alone for a decision about money.",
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
        "You must be at least 13 to make an account. If you are under 18, a parent or guardian must read these terms and agree to them for you.",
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
        "Please don't break the law with the site, try to get into other people's data, disturb or overload the service, get around its limits, or send false reports.",
        "Without our written permission, don't copy the site in bulk with automated tools, use it to train AI, resell our content or data, or copy our pages to make a competing site. Search engines may index public pages.",
        "We may limit or close an account that breaks these terms.",
      ],
    },
    {
      h: "9. Copyright and names",
      p: [
        `The site's design, code, text, pictures, quizzes and the way they are put together, and the ${brand.en} name, belong to {owner} or to those who let us use them. All rights are reserved. You are welcome to read the site, link to it, quote a short part with a link, and use the share buttons.`,
        "Company names, trademarks and headlines belong to their owners, and government data belongs to the public. Naming a company does not mean it works with us or approves of us.",
        "If you believe something here uses your copyrighted work without permission, write to {email}. Tell us what the work is, the address of the page, your name and how to reach you, and confirm that you believe in good faith the use is not allowed, that what you say is accurate, and that you own the work or act for the owner. We will look at it and remove what should not be there.",
        "If a page says something wrong about you or your company, write to the same address and we will check it.",
      ],
    },
    {
      h: "10. Changes and pauses",
      p: ["The site is free today. We may change, pause or end any part of it at any time. If we ever charge for something, you will see the price and its own terms first, and nothing is charged without your clear yes."],
    },
    {
      h: "11. No warranty",
      p: ["THE SITE IS PROVIDED \"AS IS\" AND \"AS AVAILABLE\", AND YOU USE IT AT YOUR OWN RISK. AS FAR AS THE LAW ALLOWS, WE MAKE NO WARRANTIES, EXPRESS OR IMPLIED, INCLUDING MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE, NON-INFRINGEMENT, AND THAT THE SITE OR ITS INFORMATION IS ACCURATE, COMPLETE, ON TIME, SAFE OR ALWAYS AVAILABLE."],
    },
    {
      h: "12. Limit of liability",
      p: [
        "AS FAR AS THE LAW ALLOWS, WE ARE NOT LIABLE FOR INVESTMENT OR TRADING LOSSES, LOST PROFITS, LOST DATA, OR ANY INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL OR PUNITIVE DAMAGES FROM USING OR NOT BEING ABLE TO USE THE SITE, EVEN IF WE KNEW THEY WERE POSSIBLE. OUR TOTAL LIABILITY FOR ALL CLAIMS IS LIMITED TO THE LARGER OF $100 OR WHAT YOU PAID US IN THE 12 MONTHS BEFORE THE CLAIM.",
        "These limits do not cover fraud, harm we cause on purpose, gross negligence, or anything else that the law says cannot be limited. Some states don't allow some of these limits, so parts may not apply to you.",
      ],
    },
    {
      h: "13. If your actions cause a claim against us",
      p: ["If someone makes a claim against us because you broke the law or these terms, you agree to cover the reasonable costs that follow, as far as the law allows. This does not apply to the part of a claim that is our own fault."],
    },
    {
      h: "14. Law and disagreements",
      p: [
        "Please write to {email} first and tell us what happened and what you want. Both sides agree to try to solve it for 30 days before going to court. Time limits for going to court are paused during those days.",
        "The laws of {state} and US federal law apply, and disputes go to the state or federal courts in {state}. Either side can also use small claims court. You keep any rights that your own state gives you and that a contract cannot take away.",
        "As far as the law allows, a claim must be started within one year after you learned, or should have learned, what happened.",
      ],
    },
    {
      h: "15. Other rules",
      p: [
        "If one part of these terms turns out not to be valid, the rest still applies. If we don't enforce something once, we can still enforce it later.",
        "If the site moves to a new owner, such as a company we set up to run it, these terms move with it, and we will say so here.",
      ],
    },
    {
      h: "16. Changes to these terms",
      p: ["If we change these terms in a way that matters, we will say so here and change the date at least 14 days before the change starts. A change never applies to something that happened before it. If you keep using the site after that, you accept the new terms."],
    },
    {
      h: "17. Languages and contact",
      p: ["We offer these terms in English and Korean. If they differ, the English version applies, as far as the law allows. Questions: {email}"],
    },
  ],
};
