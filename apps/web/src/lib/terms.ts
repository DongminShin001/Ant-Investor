// The Terms of Service stay a draft, marked as one and hidden from search, until the owner has
// reviewed them and set all four settings (docs/ACCOUNTS.md, "Terms of Service").

const { TERMS_OWNER: owner, TERMS_STATE: state, TERMS_EFFECTIVE: effective, NEXT_PUBLIC_CONTACT_EMAIL: email } = process.env;

if (effective && !/^\d{4}-\d{2}-\d{2}$/.test(effective)) throw new Error(`TERMS_EFFECTIVE must look like 2027-01-31, not "${effective}".`);

export const TERMS = { owner, state, effective, email };
export const TERMS_READY = Boolean(owner && state && effective && email);
