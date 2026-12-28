// Runs before first paint so the saved theme and view mode never flash the default ones.
export const THEME_KEY = "ant-theme";
export const UPDOWN_KEY = "ant-updown";
export const MODE_KEY = "ant-mode";

const script = `(function(){try{var d=document.documentElement;var t=localStorage.getItem("${THEME_KEY}");if(t)d.dataset.theme=t;var u=localStorage.getItem("${UPDOWN_KEY}");if(u)d.dataset.updown=u;var m=localStorage.getItem("${MODE_KEY}");if(m)d.dataset.mode=m;}catch(e){}})();`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
