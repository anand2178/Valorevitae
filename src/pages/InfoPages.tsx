import { useState } from 'react';
import { Clock, Instagram, Mail, MessageCircle, Phone } from 'lucide-react';
import { BRAND_LOGO_URL } from '../data/seed';
import { SiteSettings } from '../types';
import { getInstagramUrl } from '../lib/socialLinks';

export function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-6 py-16 lg:px-8 space-y-10">
      <div className="text-center space-y-4">
        <img
          src={BRAND_LOGO_URL}
          alt="VALOREVITAE Official Crest"
          width={192}
          height={164}
          decoding="async"
          referrerPolicy="no-referrer"
          className="mx-auto h-24 w-auto object-contain bg-[#111111]"
        />
        <p className="text-xs uppercase tracking-[0.24em] text-[#6E5221] font-medium">
          The House of VALOREVITAE
        </p>
        <h1 className="font-editorial text-4xl sm:text-5xl font-medium">
          Elevate Your Presence. Define Your Value.
        </h1>
      </div>

      <div className="space-y-6 text-sm sm:text-base text-[#292929]/85 leading-relaxed">
        <p>
          Conceived for men and women who value quiet distinction over fleeting trends, VALOREVITAE crafts architectural garments uniting rich natural tones, structured tailoring, and enduring comfort.
        </p>
        <p>
          Our inaugural collection brings together breathable cotton-linen shirts, limited-release evening shirting, and hand-embroidered heritage denim across composed palettes of terracotta, forest emerald, slate indigo, crimson ivory, espresso, and obsidian—finished with the woven VALOREVITAE crest.
        </p>
        <p>
          Whether worn inside a boardroom, across a heritage courtyard, or into an evening gathering, VALOREVITAE is designed to speak before you do.
        </p>
      </div>

      <div className="border border-[#111111]/15 bg-[#ECE6DA]/60 p-8 space-y-3">
        <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
          Our Expanding Philosophy · Coming Soon
        </p>
        <h2 className="font-editorial text-3xl font-medium text-[#111111]">
          Perfumes, Handbags &amp; Accessories
        </h2>
        <p className="text-sm sm:text-base text-[#292929]/80 leading-relaxed">
          VALOREVITAE believes true elegance extends across every detail you carry. Soon, the Maison will introduce signature Perfumes, structured calfskin Handbags, and curated Accessories—crafted with the same quiet discipline and timeless character as our apparel.
        </p>
      </div>
    </div>
  );
}

interface ContactPageProps {
  settings: SiteSettings;
  onSubmitInquiry: (data: {
    name: string;
    email: string;
    phone: string;
    message: string;
  }) => Promise<void>;
}

export function ContactPage({ settings, onSubmitInquiry }: ContactPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const cleanWa = settings.whatsappNumber.replace(/[^\d]/g, '');
  const cleanPhone = settings.supportPhone.replace(/[^\d+]/g, '');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();
    if (!cleanName || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) || !cleanMessage) {
      setErrorMsg('Please enter your name, a valid email address, and your message.');
      setStatus('error');
      return;
    }
    setStatus('sending');
    try {
      await onSubmitInquiry({
        name: cleanName.slice(0, 120),
        email: cleanEmail.slice(0, 200),
        phone: phone.trim().slice(0, 30),
        message: cleanMessage.slice(0, 2000),
      });
      setName('');
      setEmail('');
      setPhone('');
      setMessage('');
      setStatus('sent');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to send message right now. Please try again.');
      setStatus('error');
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-16 lg:px-8">
      <div className="border-b border-[#111111]/15 pb-8 mb-12">
        <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">
          Customer Support
        </p>
        <h1 className="mt-2 font-editorial text-4xl sm:text-5xl font-medium">Contact Us</h1>
      </div>

      <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-6 text-sm">
          <div className="flex items-start gap-3">
            <MessageCircle className="h-5 w-5 text-[#6E5221] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">WhatsApp Support</p>
              {cleanWa ? (
                <a
                  href={`https://wa.me/${cleanWa}?text=${encodeURIComponent(
                    'Hello VALOREVITAE, I would like to know more about your collection.'
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#292929]/75 hover:text-[#7A5E2C] underline"
                >
                  {settings.whatsappNumber}
                </a>
              ) : (
                <p className="text-[#292929]/75">Not configured yet — update in Admin Settings.</p>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Phone className="h-5 w-5 text-[#6E5221] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Phone Support</p>
              {cleanPhone ? (
                <a href={`tel:${cleanPhone}`} className="text-[#292929]/80 hover:text-[#6E5221] underline">
                  {settings.supportPhone}
                </a>
              ) : (
                <p className="text-[#292929]/75">Not configured yet — update in Admin Settings.</p>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Mail className="h-5 w-5 text-[#6E5221] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Business Email</p>
              {settings.businessEmail ? (
                <a
                  href={`mailto:${settings.businessEmail}`}
                  className="text-[#292929]/80 hover:text-[#6E5221]"
                >
                  {settings.businessEmail}
                </a>
              ) : (
                <p className="text-[#292929]/75">Not configured yet — update in Admin Settings.</p>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Instagram className="h-5 w-5 text-[#6E5221] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Instagram</p>
              <a
                href={getInstagramUrl(settings.instagramUrl)}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#292929]/80 hover:text-[#6E5221] underline"
              >
                Visit Official Profile
              </a>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <Clock className="h-5 w-5 text-[#6E5221] shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Customer Service Hours</p>
              <p className="text-[#292929]/80">{settings.serviceHours}</p>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <input
              required
              aria-label="Full Name"
              placeholder="Full Name *"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="border border-[#111111]/25 bg-white/70 px-4 py-3 text-sm focus:outline-none focus:border-[#111111]"
            />
            <input
              required
              aria-label="Email Address"
              type="email"
              placeholder="Email Address *"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="border border-[#111111]/25 bg-white/70 px-4 py-3 text-sm focus:outline-none focus:border-[#111111]"
            />
          </div>
          <input
            aria-label="Phone or WhatsApp (Optional)"
            type="tel"
            placeholder="Phone / WhatsApp (Optional)"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full border border-[#111111]/25 bg-white/70 px-4 py-3 text-sm focus:outline-none focus:border-[#111111]"
          />
          <textarea
            required
            aria-label="Your message"
            rows={5}
            placeholder="How can our support team assist you? *"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="w-full border border-[#111111]/25 bg-white/70 px-4 py-3 text-sm focus:outline-none focus:border-[#111111]"
          />
          <button
            type="submit"
            disabled={status === 'sending'}
            className="bg-[#111111] px-8 py-3.5 text-xs uppercase tracking-[0.2em] text-[#F6F2EA] hover:bg-[#292929] disabled:opacity-60 cursor-pointer luxury-transition"
          >
            {status === 'sending' ? 'Sending...' : 'Send Inquiry'}
          </button>
          {status === 'sent' && (
            <p className="text-xs text-[#292929]">Your message has been received. Our team will respond shortly.</p>
          )}
          {status === 'error' && (
            <p className="text-xs text-red-700">
              {errorMsg || 'Unable to send message right now. Please try again.'}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

export function PolicyPage({
  title,
  kicker,
  notice,
  items,
}: {
  title: string;
  kicker: string;
  notice?: string;
  items: { heading: string; body: string }[];
}) {
  return (
    <div className="mx-auto max-w-4xl px-6 py-16 lg:px-8 space-y-8">
      <div className="border-b border-[#111111]/15 pb-6">
        <p className="text-xs uppercase tracking-[0.22em] text-[#6E5221] font-medium">{kicker}</p>
        <h1 className="mt-2 font-editorial text-4xl font-medium">{title}</h1>
      </div>
      {notice && (
        <div className="border border-[#6E5221]/40 bg-[#ECE6DA]/80 px-5 py-4 text-xs leading-relaxed text-[#111111]">
          {notice}
        </div>
      )}
      <div className="space-y-6">
        {items.map((item) => (
          <div key={item.heading} className="space-y-2">
            <h2 className="font-editorial text-2xl font-medium">{item.heading}</h2>
            <p className="text-sm text-[#292929]/85 leading-relaxed whitespace-pre-line">{item.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
