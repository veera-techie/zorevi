import { useEffect } from 'react';

export default function usePageMeta({ title, description, ogTitle, ogDescription }) {
  useEffect(() => {
    const fullTitle = title ? `${title} | Zorevi` : 'Zorevi — Your Personal Stylist. Your Shopping Experience.';
    const desc = description || 'Shop smarter with expert personal fashion stylists who help you find the right look across top malls and brand stores.';
    document.title = fullTitle;

    const setMeta = (selector, attrName, attrVal, content) => {
      let tag = document.querySelector(selector);
      if (!tag) {
        tag = document.createElement('meta');
        tag.setAttribute(attrName, attrVal);
        document.head.appendChild(tag);
      }
      tag.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', 'name', 'description', desc);
    setMeta('meta[property="og:title"]', 'property', 'og:title', ogTitle || fullTitle);
    setMeta('meta[property="og:description"]', 'property', 'og:description', ogDescription || desc);
    setMeta('meta[property="og:type"]', 'property', 'og:type', 'website');
  }, [title, description, ogTitle, ogDescription]);
}
