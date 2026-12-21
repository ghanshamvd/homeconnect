'use client';
import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Bot, X, Send, Sparkles, MapPin, ArrowRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { formatPrice } from '@/lib/format';

const QUICK_PROMPTS = [
  'Show properties for sale',
  'Show properties for rent',
  'Villas or plots',
  'How do I list a property?',
];

function parseQueryIntent(text) {
  const lower = text.toLowerCase();
  const intent = {
    listingType: null,
    maxPrice: null,
    minBeds: null,
    keywords: [],
  };

  if (/\b(rent|rental|lease|bhade)\b/.test(lower)) intent.listingType = 'rent';
  else if (/\b(buy|sale|sell|purchase|kharid)\b/.test(lower)) intent.listingType = 'sale';

  // Detect budget like "50 lakh", "50l", "1 cr", "25000"
  const crMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:cr|crore)/);
  const lakhMatch = lower.match(/(\d+(?:\.\d+)?)\s*(?:l|lac|lakh|lakhs)/);
  const numMatch = lower.match(/\b(\d{4,9})\b/);
  if (crMatch) intent.maxPrice = Number(crMatch[1]) * 10000000;
  else if (lakhMatch) intent.maxPrice = Number(lakhMatch[1]) * 100000;
  else if (numMatch) intent.maxPrice = Number(numMatch[1]);

  const bedMatch = lower.match(/(\d)\s*(?:bhk|bed|bedroom|bedrooms)/);
  if (bedMatch) intent.minBeds = Number(bedMatch[1]);

  const stopWords = new Set([
    'show', 'me', 'find', 'search', 'properties', 'property', 'homes', 'home',
    'in', 'at', 'near', 'for', 'under', 'below', 'less', 'than', 'with',
    'sale', 'sell', 'buy', 'rent', 'rental', 'and', 'or', 'the', 'a', 'an',
    'is', 'are', 'any', 'give', 'want', 'looking', 'rs', 'inr', 'price',
    'lakh', 'lakhs', 'lac', 'cr', 'crore', 'bhk', 'bed', 'bedroom', 'bedrooms',
  ]);

  intent.keywords = lower
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2 && !stopWords.has(w) && !/^\d+$/.test(w));

  return intent;
}

export default function PropertyAssistant() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([
    {
      id: 1,
      role: 'bot',
      text: 'Hi! I am your HomeConnect Property Assistant. Ask me for properties by city, village, area, budget, or type (e.g. "Deola", "Villa in Pune", "Rent under 30000").',
      matches: [],
    },
  ]);

  const endRef = useRef(null);

  useEffect(() => {
    if (open) {
      endRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, open]);

  async function handleAsk(rawText) {
    const query = (rawText ?? input).trim();
    if (!query || busy) return;

    setInput('');
    const userMsg = { id: Date.now(), role: 'user', text: query };
    setMessages((prev) => [...prev, userMsg]);
    setBusy(true);

    const lower = query.toLowerCase();

    // Handle general portal help questions
    if (/\b(how|list|post|upload|sell my|add property)\b/.test(lower) && !/\b(show|find|in|near)\b/.test(lower)) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'bot',
          text: 'To list your property: 1) Sign up or Log in, 2) Click "List Property" in the top bar, 3) Add photos, price, details, and drop a pin on the map. Once approved by Admin, it goes live!',
          matches: [],
        },
      ]);
      setBusy(false);
      return;
    }

    const intent = parseQueryIntent(query);

    const { data, error } = await supabase
      .from('properties')
      .select('id, title, city, address, description, property_type, listing_type, price, bedrooms, property_images(image_url)')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          role: 'bot',
          text: 'Sorry, I could not load listings right now. Please try using the search bar above.',
          matches: [],
        },
      ]);
      setBusy(false);
      return;
    }

    let results = data || [];

    if (intent.listingType) {
      results = results.filter((p) => p.listing_type === intent.listingType);
    }
    if (intent.maxPrice != null) {
      results = results.filter((p) => Number(p.price) <= intent.maxPrice);
    }
    if (intent.minBeds != null) {
      results = results.filter((p) => (p.bedrooms || 0) >= intent.minBeds);
    }
    if (intent.keywords.length > 0) {
      results = results.filter((p) => {
        const haystack = [
          p.title,
          p.city,
          p.address,
          p.description,
          p.property_type,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return intent.keywords.every((kw) => haystack.includes(kw));
      });
    }

    const top = results.slice(0, 4);
    const replyText =
      top.length > 0
        ? `I found ${results.length} matching ${results.length === 1 ? 'property' : 'properties'}:`
        : `No live properties matched "${query}". Try searching a different city/area name or clearing price limits.`;

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now() + 1,
        role: 'bot',
        text: replyText,
        matches: top,
      },
    ]);
    setBusy(false);
  }

  return (
    <div className="fixed bottom-20 right-4 sm:bottom-5 sm:right-5 z-[950]">
      {open ? (
        <div className="flex h-[460px] max-h-[75vh] w-[calc(100vw-2rem)] sm:w-96 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl ring-1 ring-slate-900/10">
          {/* Header */}
          <div className="flex items-center justify-between bg-gradient-to-r from-slate-950 via-brand-900 to-teal-900 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-400/20 text-teal-300 ring-1 ring-teal-300/30">
                <Bot className="h-4 w-4" />
              </span>
              <div>
                <p className="font-display text-sm font-bold leading-tight">Property Assistant</p>
                <p className="text-[11px] text-teal-200/90">Instant property finder</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Property Assistant"
              className="rounded-lg p-1 text-slate-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-3.5">
            {messages.map((m) => (
              <div key={m.id} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                    m.role === 'user'
                      ? 'bg-brand-600 text-white rounded-br-sm'
                      : 'bg-white text-slate-700 border border-slate-200 rounded-bl-sm'
                  }`}
                >
                  {m.text}
                </div>

                {m.matches?.length > 0 && (
                  <div className="mt-2 w-full space-y-1.5">
                    {m.matches.map((p) => (
                      <Link
                        key={p.id}
                        href={`/properties/${p.id}`}
                        onClick={() => setOpen(false)}
                        className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-2.5 text-left shadow-sm hover:border-brand-500 transition-colors"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-900">{p.title}</p>
                          <p className="flex items-center gap-1 truncate text-[11px] text-slate-500">
                            <MapPin className="h-3 w-3 shrink-0 text-brand-500" />
                            {[p.address, p.city].filter(Boolean).join(', ') || 'Location'}
                          </p>
                          <p className="mt-0.5 text-xs font-bold text-brand-600">
                            {formatPrice(p.price, p.listing_type)}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 shrink-0 text-slate-400" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {busy && (
              <div className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-500">
                <Sparkles className="h-3.5 w-3.5 animate-pulse text-brand-500" />
                Searching listings…
              </div>
            )}
            <div ref={endRef} />
          </div>

          {/* Quick prompts */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-slate-100 bg-white px-3 py-2">
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => handleAsk(q)}
                className="shrink-0 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:border-brand-500 hover:bg-brand-50"
              >
                {q}
              </button>
            ))}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAsk();
            }}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask city, village, budget…"
              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-base sm:text-xs text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-500 text-white hover:bg-brand-600 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Open Property Assistant"
          className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-slate-950 via-brand-900 to-teal-800 px-4 py-3 text-sm font-semibold text-white shadow-xl ring-1 ring-teal-400/30 hover:scale-105 active:scale-95 transition-all"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-teal-400/20 text-teal-300">
            <Bot className="h-4 w-4" />
          </span>
          <span className="hidden sm:inline">Property Assistant</span>
          <Sparkles className="h-3.5 w-3.5 text-amber-300" />
        </button>
      )}
    </div>
  );
}
