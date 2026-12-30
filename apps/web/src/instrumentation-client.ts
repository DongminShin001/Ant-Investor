// Next.js runs this before the page becomes interactive, so early errors are caught too.
import { reportCrash } from "@/lib/report-crash";

window.addEventListener("error", (e) => reportCrash(e.error));
window.addEventListener("unhandledrejection", (e) => reportCrash(e.reason));
