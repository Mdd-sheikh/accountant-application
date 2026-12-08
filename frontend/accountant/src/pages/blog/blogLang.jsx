import React, { useSyncExternalStore } from "react";

// The language the blog is shown in ("en" or "hi"). It is remembered on this device and shared by the blog
// list, every article and the switch, so changing it in one place changes it everywhere.

const KEY = "blog-lang";
const listeners = new Set();
const read = () => { try { return localStorage.getItem(KEY) === "hi" ? "hi" : "en"; } catch { return "en"; } };
let current = read();

export const setBlogLang = (lang) => {
  current = lang === "hi" ? "hi" : "en";
  try { localStorage.setItem(KEY, current); } catch { /* the choice just is not remembered */ }
  listeners.forEach((l) => l());
};
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l); };

export const useBlogLang = () => [useSyncExternalStore(subscribe, () => current, () => "en"), setBlogLang];

/** The words around the articles (the articles themselves are translated on the server). */
export const TEXT = {
  en: {
    eyebrow: "Blog", title: "GST, invoicing and getting paid", lead: "Short, practical articles for Indian business owners and freelancers.",
    all: "All", loadMore: "Load more articles", listError: "We couldn't load the articles right now. Please try again in a moment.",
    noTag: "No articles with that topic yet.", empty: "Articles are on the way. Check back soon.", filter: "Filter by topic",
    minRead: (n) => `${n} min read`, allArticles: "All articles", language: "Language",
    missingTitle: "We couldn't find that article", missingText: "It may have been moved or unpublished.",
    errorTitle: "Something went wrong", errorText: "Please try again in a moment.",
    translating: "Translating this article into Hindi…", translatingNote: "The first time takes up to a minute. After that it opens instantly.",
    hiFailTitle: "The Hindi version isn't ready right now", hiFailText: "Please try again in a minute, or read the article in English.",
    tryAgain: "Try again", readEnglish: "Read in English",
    share: "Share", copyLink: "Copy link", copied: "Copied",
    ctaTitle: "Create GST invoices in under a minute", ctaText: "Paste a WhatsApp message, snap a bill or just speak. Free to start.", ctaButton: "Create your first invoice free",
    keepReading: "Keep reading", dateLocale: "en-IN",
  },
  hi: {
    eyebrow: "ब्लॉग", title: "GST, इनवॉइसिंग और समय पर पेमेंट पाना", lead: "भारतीय व्यापारियों और फ्रीलांसरों के लिए छोटे, काम के लेख।",
    all: "सभी", loadMore: "और लेख देखें", listError: "अभी लेख लोड नहीं हो सके। कृपया थोड़ी देर बाद फिर कोशिश करें।",
    noTag: "इस विषय पर अभी कोई लेख नहीं है।", empty: "लेख जल्द आ रहे हैं। कुछ समय बाद देखें।", filter: "विषय के अनुसार छाँटें",
    minRead: (n) => `${n} मिनट में पढ़ें`, allArticles: "सभी लेख", language: "भाषा",
    missingTitle: "यह लेख नहीं मिला", missingText: "इसे हटाया गया हो सकता है या अभी प्रकाशित नहीं है।",
    errorTitle: "कुछ गड़बड़ हो गई", errorText: "कृपया थोड़ी देर बाद फिर कोशिश करें।",
    translating: "इस लेख का हिंदी में अनुवाद हो रहा है…", translatingNote: "पहली बार में एक मिनट तक लग सकता है। इसके बाद यह तुरंत खुलेगा।",
    hiFailTitle: "हिंदी संस्करण अभी तैयार नहीं है", hiFailText: "कृपया एक मिनट बाद फिर कोशिश करें, या लेख अंग्रेज़ी में पढ़ें।",
    tryAgain: "फिर कोशिश करें", readEnglish: "अंग्रेज़ी में पढ़ें",
    share: "शेयर करें", copyLink: "लिंक कॉपी करें", copied: "कॉपी हो गया",
    ctaTitle: "एक मिनट से कम में GST इनवॉइस बनाएं", ctaText: "WhatsApp मैसेज पेस्ट करें, बिल की फ़ोटो लें या बस बोलें। शुरुआत मुफ़्त है।", ctaButton: "अपना पहला इनवॉइस मुफ़्त बनाएं",
    keepReading: "और पढ़ें", dateLocale: "hi-IN",
  },
};

/** English | हिन्दी switch. */
export const LangSwitch = ({ className = "" }) => {
  const [lang, setLang] = useBlogLang();
  return (
    <div className={`bl-lang ${className}`} role="radiogroup" aria-label={TEXT[lang].language}>
      <i className="fa-solid fa-language" aria-hidden="true" />
      {[["en", "English"], ["hi", "हिन्दी"]].map(([k, label]) => (
        <button key={k} type="button" role="radio" aria-checked={lang === k} className={lang === k ? "on" : ""} onClick={() => setLang(k)}>{label}</button>
      ))}
    </div>
  );
};
