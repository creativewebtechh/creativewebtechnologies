import { useEffect } from 'react';
import { siteConfig } from '../data/site';

interface DocumentMetaOptions {
  title: string;
  description?: string;
}

function setMeta(attribute: 'name' | 'property', key: string, value: string): void {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`);
  if (element === null) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = value;
}

function setCanonical(url: string): void {
  let element = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (element === null) {
    element = document.createElement('link');
    element.rel = 'canonical';
    document.head.appendChild(element);
  }
  element.href = url;
}

export function useDocumentMeta({ title, description }: DocumentMetaOptions): void {
  useEffect(() => {
    const fullTitle = `${title} | ${siteConfig.name}`;
    const fullDescription = description ?? siteConfig.description;
    const url = window.location.href;

    document.title = fullTitle;
    setMeta('name', 'description', fullDescription);
    setMeta('property', 'og:title', fullTitle);
    setMeta('property', 'og:description', fullDescription);
    setMeta('property', 'og:url', url);
    setCanonical(url);
  }, [title, description]);
}
